'use server'

import {
    canUseDailyFeature,
    recordDailyUsage,
    COACH_DAILY_LIMITS,
} from '@/lib/ai-usage';
import {
    buildIsolatedAthleteRagContext,
    buildCoachSystemPrompt,
    evaluateDomainGuard,
} from '@/lib/coach-rag';
import {
    invokeResilientCoachLLM,
    type ChatTurn,
    type CoachEscalation,
    type CoachWorkout,
} from '@/lib/coach-llm';
import { RIVAL_CONTACT } from '@/lib/contact';

export interface CoachActionResponse {
    replyText: string;
    workout: CoachWorkout | null;
    escalation?: CoachEscalation;
    dailyLimitReached?: boolean;
    remainingToday?: number;
    workoutRemainingToday?: number;
    ragMeta?: {
        prsCount: number;
        workoutsCount: number;
        postsCount: number;
        level: string;
        mainSport: string;
        provider?: string;
    };
}

/**
 * Futuro hook para versión de pago ilimitada del Coach Online.
 * Actualmente todos los usuarios operan bajo el límite estándar (5 preguntas/día y 1 entreno/día).
 */
function hasUnlimitedCoachPlan(_subscriptionTier?: string | null): boolean {
    return false;
}

/**
 * Devuelve un resumen ligero del contexto RAG del atleta autenticado
 * para mostrar en la interfaz qué datos tiene conectados el Coach y sus cuotas de hoy.
 */
export async function getCoachRagSummary() {
    const ctx = await buildIsolatedAthleteRagContext();
    if (!ctx) return null;

    const isUnlimited = hasUnlimitedCoachPlan();
    const maxQuestions = COACH_DAILY_LIMITS.MAX_QUESTIONS_PER_DAY;
    const maxWorkouts = COACH_DAILY_LIMITS.MAX_WORKOUTS_PER_DAY;

    const [questionsQuota, workoutQuota] = await Promise.all([
        canUseDailyFeature('coach', maxQuestions),
        canUseDailyFeature('coach_workout', maxWorkouts),
    ]);

    return {
        fullName: ctx.fullName,
        level: ctx.level,
        mainSport: ctx.mainSport,
        fatiguePct: ctx.fatiguePct,
        sourcesCount: ctx.sourcesCount,
        remainingToday: isUnlimited ? maxQuestions : questionsQuota.remaining,
        dailyLimit: maxQuestions,
        workoutRemainingToday: isUnlimited ? maxWorkouts : workoutQuota.remaining,
        workoutDailyLimit: maxWorkouts,
    };
}

/**
 * Server Action principal del Coach Virtual RAG.
 * - Aislamiento estricto: ignora cualquier perfil enviado por el cliente y lee
 *   exclusivamente los datos del usuario autenticado desde Supabase.
 * - Guardrail de dominio: solo responde temas de entrenamiento y progreso personal.
 * - Control anti-abuso: máximo 5 preguntas/día y máximo 1 entrenamiento recomendado/día.
 * - Resiliencia: Gemini 2.5 Flash -> Groq GPT-OSS 120B -> Groq GPT-OSS 20B (100% gratuitos).
 * - Escalado humano: deriva a /dashboard/gyms?type=personal_trainer o al CEO/Coach.
 */
export async function generateCoachResponse(
    userMessage: string,
    _legacyClientProfile?: unknown,
    chatHistory: Array<{ role: string; content?: string; parts?: Array<{ text?: string }> }> = []
): Promise<CoachActionResponse> {
    const cleanMessage = (userMessage || '').trim();
    if (!cleanMessage) {
        return {
            replyText: 'Cuéntame qué quieres entrenar hoy o qué aspecto de tu progreso quieres revisar, y nos ponemos a ello.',
            workout: null,
        };
    }

    // 1. Recuperar contexto RAG aislado del atleta autenticado en servidor
    const ctx = await buildIsolatedAthleteRagContext();
    if (!ctx) {
        return {
            replyText: 'Necesitas iniciar sesión para que pueda consultar tu perfil y preparar tu entrenamiento personalizado.',
            workout: null,
        };
    }

    // 2. Guardrail de dominio (NO consume cuota si la pregunta está fuera de tema)
    const guard = evaluateDomainGuard(cleanMessage);
    if (!guard.allowed) {
        return {
            replyText:
                `¡Buenas, ${ctx.fullName.split(' ')[0]}! Como tu Coach Virtual de RivalFit estoy enfocado al 100% en tu entrenamiento, tu progreso y tu rendimiento deportivo.\n\n` +
                `Ese tema queda fuera de mi terreno, pero si quieres podemos diseñar tu sesión de ${ctx.mainSport}, analizar tus marcas o ajustar tu recuperación de esta semana. ¿Por dónde empezamos?`,
            workout: null,
            escalation: { showProfessionals: false, showCeoContact: false },
            ragMeta: {
                prsCount: ctx.sourcesCount.prs,
                workoutsCount: ctx.sourcesCount.workouts,
                postsCount: ctx.sourcesCount.posts,
                level: ctx.level,
                mainSport: ctx.mainSport,
            },
        };
    }

    // 3. Verificar cuotas diarias (máx 5 preguntas/día y máx 1 entreno/día)
    const isUnlimited = hasUnlimitedCoachPlan();
    const maxQuestions = COACH_DAILY_LIMITS.MAX_QUESTIONS_PER_DAY;
    const maxWorkouts = COACH_DAILY_LIMITS.MAX_WORKOUTS_PER_DAY;

    const [questionsQuota, workoutQuota] = await Promise.all([
        canUseDailyFeature('coach', maxQuestions),
        canUseDailyFeature('coach_workout', maxWorkouts),
    ]);

    if (!isUnlimited && !questionsQuota.allowed) {
        return {
            replyText:
                `${ctx.fullName.split(' ')[0]}, ya completaste tus ${maxQuestions} consultas diarias del Coach Virtual. ¡Ahora toca ejecutar y descansar bien para mañana!\n\n` +
                `Muy pronto lanzaremos la versión ilimitada del chat. Mientras tanto, si necesitas seguimiento continuo 1 a 1, puedes conectar con un entrenador en **Profesionales** o escribir directamente a nuestro CEO & Coach en ${RIVAL_CONTACT.ceoCoachEmail}.`,
            workout: null,
            dailyLimitReached: true,
            remainingToday: 0,
            workoutRemainingToday: workoutQuota.remaining,
            escalation: { showProfessionals: true, showCeoContact: true },
        };
    }

    const workoutQuotaExhausted = !isUnlimited && !workoutQuota.allowed;

    // 4. Construir prompt RAG con conocimiento recuperado + datos reales del atleta
    const seed = Math.random().toString(36).substring(2, 8);
    const forceMedicalEscalation = guard.reason === 'medical_escalation';
    const { systemPrompt } = buildCoachSystemPrompt(
        ctx,
        cleanMessage,
        seed,
        forceMedicalEscalation,
        workoutQuotaExhausted
    );

    // Normalizar historial de conversación (últimos turnos)
    const normalizedHistory: ChatTurn[] = chatHistory
        .filter((m) => m && (m.role === 'user' || m.role === 'assistant' || m.role === 'model'))
        .map((m) => ({
            role: (m.role === 'model' ? 'assistant' : m.role) as 'user' | 'assistant',
            content: Array.isArray(m.parts)
                ? m.parts.map((p) => p.text ?? '').join('')
                : String(m.content ?? ''),
        }))
        .filter((m) => m.content.trim().length > 0)
        .slice(-8);

    try {
        const result = await invokeResilientCoachLLM(systemPrompt, normalizedHistory, cleanMessage);

        // Hard enforcement en servidor: nunca entregar más de 1 entreno al día ni en alertas médicas
        const finalWorkout =
            forceMedicalEscalation || workoutQuotaExhausted ? null : result.workout;

        // Registrar uso exitoso (no penaliza si todos los proveedores fallaron)
        if (!isUnlimited) {
            await recordDailyUsage('coach');
            if (finalWorkout) {
                await recordDailyUsage('coach_workout');
            }
        }

        // Reforzar escalado humano si fue detectada alerta médica/lesión
        const finalEscalation: CoachEscalation = {
            showProfessionals: Boolean(result.escalation.showProfessionals || forceMedicalEscalation),
            showCeoContact: Boolean(result.escalation.showCeoContact || forceMedicalEscalation),
        };

        return {
            replyText: result.replyText,
            workout: finalWorkout,
            escalation: finalEscalation,
            remainingToday: isUnlimited ? maxQuestions : Math.max(0, questionsQuota.remaining - 1),
            workoutRemainingToday: isUnlimited
                ? maxWorkouts
                : finalWorkout
                    ? Math.max(0, workoutQuota.remaining - 1)
                    : workoutQuota.remaining,
            ragMeta: {
                prsCount: ctx.sourcesCount.prs,
                workoutsCount: ctx.sourcesCount.workouts,
                postsCount: ctx.sourcesCount.posts,
                level: ctx.level,
                mainSport: ctx.mainSport,
                provider: result.providerUsed,
            },
        };
    } catch {
        return {
            replyText:
                `Ahora mismo nuestros servidores de IA están recibiendo mucha demanda y no quiero darte una respuesta a medias.\n\n` +
                `Inténtalo de nuevo en unos segundos. Si necesitas una recomendación personalizada ya mismo, puedes conectar con un entrenador en **Profesionales** o escribir directamente a nuestro CEO & Coach en ${RIVAL_CONTACT.ceoCoachEmail}.`,
            workout: null,
            escalation: { showProfessionals: true, showCeoContact: true },
            remainingToday: questionsQuota.remaining,
            workoutRemainingToday: workoutQuota.remaining,
        };
    }
}
