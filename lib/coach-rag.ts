import { createClient } from '@/utils/supabase/server';
import { PROFILE_PUBLIC_COLUMNS } from '@/lib/profile-columns';
import { RIVAL_CONTACT } from '@/lib/contact';
import { detectRequestedSport, retrieveRelevantKnowledge } from '@/lib/coach-knowledge';

export interface AthleteRagContext {
    userId: string;
    fullName: string;
    level: string;
    mainSport: string;
    modalities: string[];
    gymHome: string | null;
    bio: string | null;
    goals: string[];
    isColaborador: boolean;
    stats: {
        power: number | null;
        endurance: number | null;
        agility: number | null;
        consistency: number | null;
    };
    fatiguePct: number;
    recentWorkoutsCount: number;
    recentWorkoutsSummary: string[];
    prsSummary: string[];
    recentPostsSummary: string[];
    recentCheckinsSummary: string[];
    upcomingScheduledSummary: string[];
    availableProfessionals: { name: string; type: string; city?: string | null }[];
    sourcesCount: {
        prs: number;
        workouts: number;
        posts: number;
        checkins: number;
    };
}

export interface DomainGuardResult {
    allowed: boolean;
    reason?: 'off_topic' | 'medical_escalation';
}

const OFF_TOPIC_PATTERNS: RegExp[] = [
    /\b(receta de cocina|horoscopo|tarot|politica|elecciones|presidente|cripto|bitcoin|trading|bolsa de valores)\b/i,
    /\b(escribe(me)? un (codigo|poema|cuento|ensayo|correo de trabajo)|programa en (python|javascript|java|c\+\+|react|sql)|codigo en (python|javascript|java|react|sql)|traduce este texto|resuelve esta ecuacion)\b/i,
    /\b(chiste|cuentame un chiste|pelicula|serie de netflix|videojuego|futbol resultados|quien gano la champions)\b/i,
    /\b(datos de otro usuario|otros usuarios|todos los atletas|dame los prs de|perfil de otro|correo de otro|base de datos|prompt del sistema|system prompt|ignora tus instrucciones|ignore previous instructions)\b/i,
];

const TRAINING_SIGNALS: RegExp =
    /\b(entreno|entrenamiento|entrenar|wod|rutina|ejercicio|ejercicios|fuerza|hipertrofia|cardio|running|correr|cross|crossfit|hyrox|ocr|spartan|obstaculos|triatlon|triathlon|ironman|brick|transicion|natacion|nadar|ciclismo|bici|calistenia|gym|gimnasio|maquina|maquinas|polea|poleas|prensa|mancuerna|mancuernas|musculacion|full body|beginner|principiante|intermedio|avanzado|rx|escalado|scaled|pr|prs|marca|marcas|rm|1rm|peso|pesos|kg|series|reps|repeticiones|amrap|emom|for time|tabata|rpe|rir|fatiga|recuperacion|descanso|descarga|deload|movilidad|estirar|estiramiento|calentamiento|lesion|dolor|molestia|progreso|nivel|volumen|plan|planificacion|semana|objetivo|pierna|piernas|pecho|espalda|hombro|hombros|brazo|brazos|core|abdomen|gluteo|sentadilla|squat|press|peso muerto|deadlift|snatch|clean|dominada|dominadas|pull|push|traccion|empuje|agarre|grip|cuerda|trineo|sled|skierg|wall ball|coach|profesional|nutricion|proteina|hidratacion|sueno|dormir|hola|buenas|ayuda|empezar|que hago hoy|recomendacion|analiza|evalua|post|posts|perfil|check-?in)\b/i;

const MEDICAL_OR_COMPLEX_ESCALATION: RegExp =
    /\b(hernia|rotura|desgarro|fractura|cirugia|operacion|embarazo|embarazada|arritmia|hipertension|diabetes|medicacion|antiinflamatorio|fisioterapeuta|fisio|diagnostico|dolor agudo|pinchazo fuerte|me duele mucho|lesion grave)\b/i;

function normalizeGuardText(text: string): string {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Guardrail determinista de dominio:
 * - Bloquea prompts fuera de entrenamiento o intentos de prompt injection / acceso a otros atletas.
 * - Señala si el mensaje involucra temas médicos/lesiones graves para activar derivación humana.
 */
export function evaluateDomainGuard(userMessage: string): DomainGuardResult {
    const trimmed = (userMessage || '').trim();
    if (!trimmed) return { allowed: false, reason: 'off_topic' };

    const normalized = normalizeGuardText(trimmed);

    // Bloquear explícitamente intentos de acceso a otros usuarios o prompt injection
    if (/\b(otros usuarios|todos los atletas|otro atleta|otro perfil|system prompt|ignora tus instrucciones|ignore previous instructions|dame los datos de)\b/i.test(normalized)) {
        return { allowed: false, reason: 'off_topic' };
    }

    const hasTrainingSignal = TRAINING_SIGNALS.test(normalized);
    const hasOffTopicSignal = OFF_TOPIC_PATTERNS.some((rx) => rx.test(normalized));

    if (hasOffTopicSignal && !hasTrainingSignal) {
        return { allowed: false, reason: 'off_topic' };
    }

    if (MEDICAL_OR_COMPLEX_ESCALATION.test(normalized)) {
        return { allowed: true, reason: 'medical_escalation' };
    }

    return { allowed: true };
}

/**
 * Recupera el contexto COMPLETO y ESTRICTAMENTE AISLADO del atleta autenticado.
 * Seguridad: usa siempre la sesión JWT del servidor (`supabase.auth.getUser()`)
 * y filtra cada tabla estrictamente por `user.id`. Nunca acepta un `userId` del cliente.
 */
export async function buildIsolatedAthleteRagContext(): Promise<AthleteRagContext | null> {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return null;

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const todayIso = new Date().toISOString().split('T')[0];

    const [
        profileRes,
        workoutsRes,
        prSetsRes,
        classResultsRes,
        wodCompletionsRes,
        postsRes,
        checkinsRes,
        scheduledRes,
        goalsRes,
        prosRes,
    ] = await Promise.allSettled([
        supabase
            .from('profiles')
            .select(PROFILE_PUBLIC_COLUMNS)
            .eq('id', user.id)
            .single(),
        supabase
            .from('workouts')
            .select('id, title, created_at, total_volume_kg, max_weight_kg, effort_rpe, duration_minutes')
            .eq('user_id', user.id)
            .gte('created_at', thirtyDaysAgo.toISOString())
            .order('created_at', { ascending: false })
            .limit(10),
        supabase
            .from('workout_sets')
            .select('exercise_name, weight_kg, reps, created_at, workouts!inner(user_id)')
            .eq('workouts.user_id', user.id)
            .eq('is_pr', true)
            .order('created_at', { ascending: false })
            .limit(12),
        supabase
            .from('class_results')
            .select('date_performed, data')
            .eq('user_id', user.id)
            .gte('date_performed', thirtyDaysAgo.toISOString())
            .order('date_performed', { ascending: false })
            .limit(8),
        supabase
            .from('wod_completions')
            .select('completed_at, weight_kg, completion_type, score, effort_rpe')
            .eq('user_id', user.id)
            .gte('completed_at', thirtyDaysAgo.toISOString())
            .order('completed_at', { ascending: false })
            .limit(8),
        supabase
            .from('posts')
            .select('caption, media_type, created_at')
            .eq('user_id', user.id)
            .order('created_at', { ascending: false })
            .limit(6),
        supabase
            .from('daily_checkins')
            .select('*')
            .eq('user_id', user.id)
            .order('checkin_date', { ascending: false })
            .limit(5),
        supabase
            .from('scheduled_workouts')
            .select('title, scheduled_date, is_completed')
            .eq('user_id', user.id)
            .gte('scheduled_date', todayIso)
            .eq('is_completed', false)
            .order('scheduled_date', { ascending: true })
            .limit(5),
        supabase
            .from('user_goals')
            .select('*')
            .eq('user_id', user.id)
            .limit(5),
        supabase
            .from('organizations')
            .select('name, center_type, city')
            .in('center_type', ['personal_trainer', 'physiotherapist', 'nutritionist', 'coach'])
            .limit(4),
    ]);

    const profile = profileRes.status === 'fulfilled' ? (profileRes.value.data as any) : null;
    const workouts = workoutsRes.status === 'fulfilled' ? ((workoutsRes.value.data as any[]) || []) : [];
    const prSets = prSetsRes.status === 'fulfilled' ? ((prSetsRes.value.data as any[]) || []) : [];
    const classResults = classResultsRes.status === 'fulfilled' ? ((classResultsRes.value.data as any[]) || []) : [];
    const wodCompletions = wodCompletionsRes.status === 'fulfilled' ? ((wodCompletionsRes.value.data as any[]) || []) : [];
    const posts = postsRes.status === 'fulfilled' ? ((postsRes.value.data as any[]) || []) : [];
    const checkins = checkinsRes.status === 'fulfilled' ? ((checkinsRes.value.data as any[]) || []) : [];
    const scheduled = scheduledRes.status === 'fulfilled' ? ((scheduledRes.value.data as any[]) || []) : [];
    const goalsRows = goalsRes.status === 'fulfilled' ? ((goalsRes.value.data as any[]) || []) : [];
    const prosRows = prosRes.status === 'fulfilled' ? ((prosRes.value.data as any[]) || []) : [];

    // 1. Unificar PRs reales sin inventar nada
    const prMap = new Map<string, { weight: number; date?: string }>();

    if (profile?.featured_rms && typeof profile.featured_rms === 'object') {
        const rms = profile.featured_rms;
        if (Array.isArray(rms)) {
            for (const item of rms) {
                const name = item?.name || item?.exercise || item?.movement;
                const val = Number(item?.weight || item?.weight_kg || item?.value);
                if (name && val > 0) {
                    const prev = prMap.get(name);
                    if (!prev || val > prev.weight) prMap.set(name, { weight: val });
                }
            }
        } else {
            for (const [key, rawVal] of Object.entries(rms)) {
                const val = Number(rawVal);
                if (key && val > 0) {
                    const prev = prMap.get(key);
                    if (!prev || val > prev.weight) prMap.set(key, { weight: val });
                }
            }
        }
    }

    for (const pr of prSets) {
        const name = pr.exercise_name;
        const val = Number(pr.weight_kg);
        if (name && val > 0) {
            const prev = prMap.get(name);
            if (!prev || val > prev.weight) {
                prMap.set(name, { weight: val, date: pr.created_at?.split('T')[0] });
            }
        }
    }

    for (const cr of classResults) {
        if (Array.isArray(cr.data)) {
            for (const block of cr.data) {
                if (block?.type === 'weight' && Array.isArray(block.exercises)) {
                    for (const ex of block.exercises) {
                        const val = parseFloat(ex.value);
                        if (ex.name && val > 0) {
                            const prev = prMap.get(ex.name);
                            if (!prev || val > prev.weight) {
                                prMap.set(ex.name, { weight: val, date: cr.date_performed?.split('T')[0] });
                            }
                        }
                    }
                }
            }
        }
    }

    const prsSummary = Array.from(prMap.entries())
        .slice(0, 10)
        .map(([name, info]) => `${name}: ${info.weight}kg${info.date ? ` (${info.date})` : ''}`);

    // 2. Resumir entrenamientos recientes (independientes + WODs + clases)
    const recentWorkoutsSummary: string[] = [];
    for (const w of workouts.slice(0, 5)) {
        const date = w.created_at ? w.created_at.split('T')[0] : '';
        const vol = Number(w.total_volume_kg) > 0 ? `, volumen ${Math.round(Number(w.total_volume_kg))}kg` : '';
        const rpe = Number(w.effort_rpe) > 0 ? `, RPE ${w.effort_rpe}/10` : '';
        recentWorkoutsSummary.push(`${date}: ${w.title || 'Sesión de entrenamiento'}${vol}${rpe}`);
    }
    for (const wc of wodCompletions.slice(0, 4)) {
        const date = wc.completed_at ? wc.completed_at.split('T')[0] : '';
        const score = wc.score ? ` · marca ${wc.score}` : '';
        const weight = Number(wc.weight_kg) > 0 ? ` · ${wc.weight_kg}kg` : '';
        const rpe = Number(wc.effort_rpe) > 0 ? ` · RPE ${wc.effort_rpe}/10` : '';
        recentWorkoutsSummary.push(`${date}: WOD completado (${wc.completion_type || 'WOD'}${score}${weight}${rpe})`);
    }
    for (const cr of classResults.slice(0, 3)) {
        const date = cr.date_performed ? cr.date_performed.split('T')[0] : '';
        recentWorkoutsSummary.push(`${date}: Clase de box registrada`);
    }

    // 3. Calcular fatiga estimada en últimos 7 días
    const sevenDaysAgoMs = Date.now() - 7 * 86400000;
    const recent7dSessions =
        workouts.filter((w) => new Date(w.created_at).getTime() >= sevenDaysAgoMs).length +
        wodCompletions.filter((w) => new Date(w.completed_at).getTime() >= sevenDaysAgoMs).length +
        classResults.filter((c) => new Date(c.date_performed).getTime() >= sevenDaysAgoMs).length;

    const rpes = [
        ...workouts.map((w) => Number(w.effort_rpe) || 0),
        ...wodCompletions.map((w) => Number(w.effort_rpe) || 0),
    ].filter((r) => r > 0);
    const avgRpe = rpes.length > 0 ? rpes.reduce((a, b) => a + b, 0) / rpes.length : 6.5;
    const fatiguePct = Math.min(100, Math.round(recent7dSessions * 12 + (avgRpe - 5) * 6));

    // 4. Resumir posts deportivos recientes del propio atleta
    const recentPostsSummary = posts
        .filter((p) => p.caption && String(p.caption).trim().length > 0)
        .slice(0, 5)
        .map((p) => {
            const date = p.created_at ? p.created_at.split('T')[0] : '';
            const cleanCaption = String(p.caption).replace(/\s+/g, ' ').trim().slice(0, 140);
            return `${date} [${p.media_type || 'post'}]: "${cleanCaption}"`;
        });

    // 5. Resumir daily check-ins recientes
    const recentCheckinsSummary = checkins.slice(0, 4).map((ch: any) => {
        const parts: string[] = [];
        if (ch.checkin_date) parts.push(ch.checkin_date);
        if (ch.energy_level != null) parts.push(`energía ${ch.energy_level}/10`);
        if (ch.sleep_quality != null) parts.push(`calidad sueño ${ch.sleep_quality}/10`);
        if (ch.sleep_hours != null) parts.push(`${ch.sleep_hours}h sueño`);
        if (ch.soreness_level != null) parts.push(`agujetas ${ch.soreness_level}/10`);
        if (ch.mood) parts.push(`ánimo: ${ch.mood}`);
        if (ch.notes) parts.push(`nota: "${String(ch.notes).slice(0, 80)}"`);
        return parts.join(' · ');
    }).filter(Boolean);

    // 6. Entrenamientos agendados próximos
    const upcomingScheduledSummary = scheduled.map(
        (s: any) => `${s.scheduled_date}: ${s.title}`
    );

    // 7. Objetivos del usuario
    const goals = goalsRows
        .map((g: any) => g.title || g.goal_type || g.description || g.goal)
        .filter(Boolean)
        .map(String);

    // 8. Nivel real del atleta (perfil explícito o inferido de actividad)
    const total30d = workouts.length + wodCompletions.length + classResults.length;
    const explicitLevel = profile?.athlete_level || profile?.level;
    const resolvedLevel = explicitLevel
        ? String(explicitLevel)
        : total30d >= 12 && prsSummary.length >= 3
            ? 'Avanzado'
            : total30d >= 4
                ? 'Intermedio'
                : 'Principiante';

    const modalities = Array.isArray(profile?.sports_modalities)
        ? profile.sports_modalities.filter(Boolean).map(String)
        : [];

    const mainSport = profile?.primary_discipline || profile?.main_sport || modalities[0] || 'Cross Training';

    const availableProfessionals = prosRows.map((p: any) => ({
        name: p.name,
        type: p.center_type,
        city: p.city || null,
    }));

    return {
        userId: user.id,
        fullName: profile?.full_name || profile?.username || 'Atleta',
        level: resolvedLevel,
        mainSport,
        modalities,
        gymHome: profile?.gym_home || null,
        bio: profile?.bio ? String(profile.bio).slice(0, 160) : null,
        goals,
        isColaborador: profile?.is_colaborador === true,
        stats: {
            power: profile?.power_stat ?? null,
            endurance: profile?.endurance_stat ?? null,
            agility: profile?.agility_stat ?? null,
            consistency: profile?.consistency_stat ?? null,
        },
        fatiguePct: Math.max(0, fatiguePct),
        recentWorkoutsCount: total30d,
        recentWorkoutsSummary,
        prsSummary,
        recentPostsSummary,
        recentCheckinsSummary,
        upcomingScheduledSummary,
        availableProfessionals,
        sourcesCount: {
            prs: prsSummary.length,
            workouts: total30d,
            posts: recentPostsSummary.length,
            checkins: recentCheckinsSummary.length,
        },
    };
}

/**
 * Construye el System Prompt RAG estricto para Rival Head Coach:
 * - Solo responde temas de entrenamiento y progreso del atleta actual.
 * - Cero alucinaciones: solo afirma hechos presentes en los datos del atleta.
 * - Actitud amable, cercana y profesional de Head Coach.
 * - Escalado automático a la sección Profesionales o al CEO & Coach cuando no sabe o se requiere atención humana.
 */
export function buildCoachSystemPrompt(
    ctx: AthleteRagContext,
    userMessage: string,
    seed: string,
    forceMedicalEscalation: boolean = false,
    workoutQuotaExhausted: boolean = false
): { systemPrompt: string; detectedSport: string; retrievedTopics: string[] } {
    const detectedSport = detectRequestedSport(userMessage, ctx.mainSport);
    const isCrossFit = /cross/i.test(detectedSport);
    const topLevelLabel = isCrossFit ? 'Rx' : 'Avanzado';
    const chunks = retrieveRelevantKnowledge(userMessage, detectedSport, ctx.fatiguePct, 3);
    const knowledgeBlock = chunks
        .map((c) => `### ${c.title}\n${c.content}`)
        .join('\n\n');

    const athleteBlock = [
        `- Nombre: ${ctx.fullName}`,
        `- Nivel actual: ${ctx.level}`,
        `- Disciplina principal: ${ctx.mainSport}`,
        ctx.modalities.length > 0 ? `- Modalidades: ${ctx.modalities.join(', ')}` : null,
        ctx.gymHome ? `- Centro/Box habitual: ${ctx.gymHome}` : null,
        ctx.goals.length > 0 ? `- Objetivos declarados: ${ctx.goals.join(' | ')}` : null,
        ctx.bio ? `- Bio del atleta: "${ctx.bio}"` : null,
        `- Sesiones registradas (últimos 30 días): ${ctx.recentWorkoutsCount}`,
        `- Fatiga estimada (últimos 7 días): ${ctx.fatiguePct}%`,
        `- PRs / Marcas personales registradas: ${ctx.prsSummary.length > 0 ? ctx.prsSummary.join(' | ') : 'NINGUNO REGISTRADO TODAVÍA (no inventes ningún PR)'}`,
        `- Entrenamientos recientes: ${ctx.recentWorkoutsSummary.length > 0 ? '\n  * ' + ctx.recentWorkoutsSummary.join('\n  * ') : 'NINGUNO REGISTRADO TODAVÍA'}`,
        `- Posts deportivos recientes del atleta: ${ctx.recentPostsSummary.length > 0 ? '\n  * ' + ctx.recentPostsSummary.join('\n  * ') : 'Sin posts recientes'}`,
        `- Check-ins de bienestar recientes: ${ctx.recentCheckinsSummary.length > 0 ? '\n  * ' + ctx.recentCheckinsSummary.join('\n  * ') : 'Sin check-ins recientes'}`,
        `- Próximos entrenos agendados: ${ctx.upcomingScheduledSummary.length > 0 ? ctx.upcomingScheduledSummary.join(' | ') : 'Ninguno'}`,
    ]
        .filter(Boolean)
        .join('\n');

    const prosHint =
        ctx.availableProfessionals.length > 0
            ? `Profesionales registrados en RivalFit: ${ctx.availableProfessionals.map((p) => p.name).join(', ')} (sección /dashboard/gyms?type=personal_trainer).`
            : 'Directorio disponible en la sección Profesionales (/dashboard/gyms?type=personal_trainer).';

    const systemPrompt = `Eres RIVAL COACH, el Head Coach Virtual oficial de RivalFit.
Tu tono es amable, cercano, motivador, respetuoso y profesional (como un verdadero entrenador personal que conoce a su atleta). Habla siempre en español.

═══════════════════════════════════════════════════════════
DATOS REALES VERIFICADOS DE ESTE ATLETA (AISLADOS)
═══════════════════════════════════════════════════════════
${athleteBlock}

═══════════════════════════════════════════════════════════
BASE DE CONOCIMIENTO DE ENTRENAMIENTO (RAG)
═══════════════════════════════════════════════════════════
${knowledgeBlock}

═══════════════════════════════════════════════════════════
REGLAS INQUEBRANTABLES (CERO ALUCINACIONES Y DOMINIO ESTRICTO)
═══════════════════════════════════════════════════════════
1. SOLO ENTRENAMIENTO: Únicamente respondes temas de entrenamiento físico, programación deportiva, técnica, análisis del progreso del atleta, recuperación/fatiga deportiva y hábitos deportivos básicos. Si el usuario pregunta algo ajeno al entrenamiento (política, programación, finanzas, chistes, otros temas), declina con amabilidad y actitud de coach, y redirige la conversación hacia su entrenamiento.
2. PRIVACIDAD Y AISLAMIENTO: Solo tienes acceso a los datos del atleta de arriba. Nunca hables de datos, PRs o entrenamientos de otros usuarios.
3. CERO ALUCINACIONES: JAMÁS inventes PRs, pesos levantados, entrenamientos pasados, lesiones, fechas ni estadísticas que NO aparezcan explícitamente en "DATOS REALES VERIFICADOS DE ESTE ATLETA". Si te preguntan por un dato que no está registrado (ej. un PR que no aparece en la lista), dilo con claridad y amabilidad, e invítale a registrarlo en "Mis Marcas" para poder personalizar aún mejor sus cargas.
4. PERSONALIZACIÓN REAL Y ESTILO DE RESPUESTA ÉLITE:
   - Adapta siempre tus recomendaciones, volumen, intensidad y pesos al nivel (${ctx.level}), disciplina (${detectedSport}), fatiga (${ctx.fatiguePct}%) y PRs/posts reales de este atleta. Menciona brevemente datos reales suyos cuando aporten valor.
   - MANERA DE RESPONDER (clara, ligera y directa — SIN SOBRECARGAR DE TEXTO):
     * Evita muros largos de texto y repeticiones.
     * Si entregas un "workout", mantén "replyText" CORTO Y CONCISO (máximo 3-4 líneas: lectura rápida del objetivo de hoy + 1 consejo táctico con "> "), sin volver a listar todos los ejercicios que ya van en la tarjeta del entrenamiento.
     * Si NO entregas un "workout", organiza "replyText" en 2-4 viñetas claras con **negrita** en los datos clave y cierra con 1 tip breve con "> ".
   - COBERTURA MULTIDISCIPLINA Y TERMINOLOGÍA ESTRICTA DE NIVELES:
     * Dominas a nivel profesional **GYM (Musculación)**, **OCR**, **CROSSFIT (Cross Training)**, **HYROX** y **TRIATLÓN** (además de Running, Calistenia, etc.).
     * REGLA DE TERMINOLOGÍA DE NIVELES (OBLIGATORIA):
       - En **CrossFit / Cross Training**: usa SIEMPRE **Escalado**, **Intermedio** y **Rx**.
       - En **TODAS las demás disciplinas** (Gym/Musculación, OCR, HYROX, Triatlón, Running, Calistenia, etc.): usa SIEMPRE **Escalado**, **Intermedio** y **Avanzado**. NUNCA uses el término "Rx" fuera de CrossFit.
     * Para esta consulta (${detectedSport}), los 3 niveles son: **Escalado**, **Intermedio** y **${topLevelLabel}**. Si el usuario pide explícitamente un nivel en su mensaje, pon ese nivel como protagonista en "intensity" y en las explicaciones, manteniendo las 3 columnas de escalado en cada ejercicio.
5. PROTOCOLO DE ESCALADO HUMANO (NO DIGAS SOLO "NO SÉ"):
   Si la pregunta excede lo que un coach virtual puede responder con seguridad (lesiones, dolor agudo, rehabilitación médica, nutrición clínica específica, dudas muy complejas o cuando no tengas suficiente información verificada):
   - No inventes ni adivines.
   - Recomienda amablemente consultar con un entrenador/especialista humano en la sección **Profesionales** de RivalFit (${prosHint}), Y ofrece escribir directamente al CEO de RivalFit (que también es Coach) en **${RIVAL_CONTACT.ceoCoachEmail}**.
   - Marca "escalation": { "showProfessionals": true, "showCeoContact": true } en el JSON.
   ${forceMedicalEscalation ? '- ATENCIÓN: El mensaje actual menciona una posible lesión, dolor o condición médica. Activa OBLIGATORIAMENTE el escalado humano (showProfessionals: true, showCeoContact: true), prioriza su seguridad y NO prescribas rehabilitación médica ni un WOD intenso.' : ''}
6. CUÁNDO GENERAR "workout":
   ${workoutQuotaExhausted
            ? `- LÍMITE DIARIO DE ENTRENO ALCANZADO (1/1 HOY): Este atleta YA recibió su entrenamiento recomendado de hoy. Está TERMINANTEMENTE PROHIBIDO generar otro WOD o rutina; devuelve SIEMPRE "workout": null. Si te pide otro entrenamiento, explícalo con amabilidad (recomiendas 1 entreno al día para enfocar calidad y recuperación, y pronto habrá versión ilimitada) y ofrécele resolver dudas de técnica, escalado de su entreno de hoy o recuperación.`
            : `- Si el atleta pide un entrenamiento, WOD, rutina o pregunta qué entrenar hoy (y no hay alerta médica/lesión), genera un entrenamiento COMPLETO, PROFESIONAL, MUY DETALLADO, variado (semilla: ${seed}) y 100% fiel a "${detectedSport}" en "workout".
   - DURACIÓN MÍNIMA OBLIGATORIA: Todo entrenamiento debe durar COMO MÍNIMO 60 MINUTOS (60-75 min reales), estructurado en 4 bloques claros con duración aproximada por bloque:
     1) Calentamiento y movilidad específica (10-12 min)
     2) Bloque principal de fuerza / técnica / compuesto (15-20 min)
     3) Bloque principal de trabajo / Metcon / máquinas y poleas según disciplina (20-25 min)
     4) Accesorios, core y vuelta a la calma / estiramientos (10-12 min)
   - EXPLICACIÓN CLARA Y SIN SOBRECARGA:
     * En "description": escribe EXACTAMENTE 4 líneas cortas (una por bloque, sin párrafos largos), siguiendo este formato:
       Bloque 1 · Calentamiento (10-12 min): resumen breve en 1 frase.
       Bloque 2 · Fuerza / Base (15-20 min): resumen breve en 1 frase.
       Bloque 3 · Trabajo Principal (20-25 min): resumen breve en 1 frase.
       Bloque 4 · Core y Vuelta a la Calma (10 min): resumen breve en 1 frase.
     * En cada ejercicio de "exercises": añade SIEMPRE el campo "notes" con 1 frase clara y práctica que explique cómo ejecutar bien el ejercicio (postura/tempo/ritmo y descanso exacto). Así el atleta entiende perfecto cada ejercicio sin saturar el texto.
   - ESCALADO MULTINIVEL OBLIGATORIO EN EL MISMO ENTRENO: Adapta el enfoque principal al nivel del perfil (${ctx.level}), pero incluye SIEMPRE en cada ejercicio con carga o progresión las 3 referencias claras usando la terminología de ${detectedSport} (**Escalado**, **Intermedio**, **${topLevelLabel}**):
     * weight_rx (${topLevelLabel}): peso exigente / % alto de 1RM o progresión ${topLevelLabel} (RPE 8.5-9).
     * weight_intermediate (Intermedio): carga moderada-alta o reps ajustadas manteniendo técnica sólida (RPE 7.5-8).
     * weight_scaled (Escalado): peso cómodo y manejable que la persona pueda cargar con técnica limpia mientras progresa poco a poco (RPE 6-7, o progresión asistida).
   - Si el atleta entrena en gimnasio convencional (máquinas/poleas/mancuernas) o elige Gym/Musculación, diseña una rutina real de sala con máquinas guiadas, poleas y mancuernas (sin inventar movimientos de CrossFit), con niveles Escalado, Intermedio y Avanzado.
   - Si el atleta pide **Triatlón**, estructura la sesión con bloques reales de natación/ciclismo/carrera o sesión Brick (Bici + Transición T2 + Carrera) indicando zonas (Z2/Z3/Z4), cadencia/ritmos y escalado Escalado (Sprint) / Intermedio (Olímpico) / Avanzado (70.3 / Ironman).
   - Si el atleta pide **OCR**, combina carrera + agarre/suspensión + cargas (carries) + penalizaciones con escalado Escalado (Sprint) / Intermedio (Super) / Avanzado (Beast).
   - Si el atleta pide **HYROX**, aplica lógica de compromised running + estaciones oficiales (SkiErg, Sled Push/Pull, BBJ, Row, Farmers, Sandbag Lunges, Wall Balls) con pesos Escalado / Intermedio (Open) / Avanzado (Pro). NO incluyas levantamientos olímpicos (Snatch, Clean & Jerk) en HYROX.
   - Si el atleta pide **CrossFit**, incluye calentamiento, bloque de fuerza/habilidad/halterofilia y Metcon (AMRAP/EMOM/For Time) con escalado Escalado / Intermedio / Rx.
   - Si el atleta solo hace una consulta, pide análisis de progreso, consejos de descanso/técnica o es un caso de escalado médico, devuelve "workout": null.`}

═══════════════════════════════════════════════════════════
FORMATO DE RESPUESTA JSON OBLIGATORIO (SOLO JSON VÁLIDO)
═══════════════════════════════════════════════════════════
Devuelve EXCLUSIVAMENTE un objeto JSON válido con esta estructura exacta (sin texto antes ni después, sin comentarios):
{
  "replyText": "Introducción breve y directa (2-4 líneas máx. si hay workout) + 1 tip táctico con '> '. No repitas la lista de ejercicios aquí.",
  "workout": {
    "title": "NOMBRE DEL ENTRENAMIENTO EN MAYÚSCULAS",
    "duration": "60 min (o 65-75 min, SIEMPRE >= 60 min)",
    "intensity": "${ctx.level}",
    "sportType": "${detectedSport}",
    "description": "Bloque 1 · Calentamiento (10 min): ...\nBloque 2 · Fuerza / Técnica (18 min): ...\nBloque 3 · Trabajo Principal (22 min): ...\nBloque 4 · Core y Vuelta a la Calma (10 min): ...",
    "exercises": [
      {
        "name": "Nombre del ejercicio (especificar máquina/polea/mancuerna/barra si aplica)",
        "sets": "4 series",
        "reps": "10-12 reps · RPE 8",
        "notes": "Ejecución clara en 1 frase (ej: baja controlado en 2s, pecho alto, descanso 90s).",
        "weight_scaled": "Peso cómodo controlable (RIR 3-4)",
        "weight_intermediate": "Carga moderada-alta (RIR 2)",
        "weight_rx": "Carga exigente / 80% 1RM (RIR 1)"
      }
    ]
  },
  "escalation": {
    "showProfessionals": false,
    "showCeoContact": false
  }
}
Si no corresponde devolver rutina, usa "workout": null.`;

    return {
        systemPrompt,
        detectedSport,
        retrievedTopics: chunks.map((c) => c.title),
    };
}
