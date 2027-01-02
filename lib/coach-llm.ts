import { GoogleGenerativeAI } from '@google/generative-ai';

export interface CoachWorkoutExercise {
    name: string;
    sets: string;
    reps: string;
    notes?: string;
    weight_scaled?: string;
    weight_intermediate?: string;
    weight_rx?: string;
}

export interface CoachWorkout {
    title: string;
    duration: string;
    intensity: string;
    sportType?: string;
    description?: string;
    exercises: CoachWorkoutExercise[];
}

export interface CoachEscalation {
    showProfessionals: boolean;
    showCeoContact: boolean;
}

export interface ParsedCoachOutput {
    replyText: string;
    workout: CoachWorkout | null;
    escalation: CoachEscalation;
    providerUsed?: string;
}

export interface ChatTurn {
    role: 'user' | 'assistant';
    content: string;
}

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

/**
 * Extrae y valida JSON devuelto por cualquier LLM (tolera bloques ```json o texto alrededor).
 */
export function parseCoachJsonResponse(rawText: string): ParsedCoachOutput | null {
    if (!rawText || typeof rawText !== 'string') return null;

    let candidate = rawText.trim();

    // Eliminar fences ```json ... ```
    const fenceMatch = candidate.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenceMatch && fenceMatch[1]) {
        candidate = fenceMatch[1].trim();
    }

    // Si hay texto alrededor del objeto JSON, extraer desde la primera { hasta la última }
    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
        candidate = candidate.slice(firstBrace, lastBrace + 1);
    }

    try {
        const parsed = JSON.parse(candidate);
        if (!parsed || typeof parsed !== 'object') return null;

        const replyText =
            typeof parsed.replyText === 'string' && parsed.replyText.trim().length > 0
                ? parsed.replyText.trim()
                : null;

        if (!replyText) return null;

        let workout: CoachWorkout | null = null;
        if (parsed.workout && typeof parsed.workout === 'object' && parsed.workout.title) {
            const rawExercises = Array.isArray(parsed.workout.exercises) ? parsed.workout.exercises : [];
            const exercises: CoachWorkoutExercise[] = rawExercises
                .filter((ex: any) => ex && typeof ex.name === 'string' && ex.name.trim())
                .map((ex: any) => ({
                    name: String(ex.name).trim(),
                    sets: String(ex.sets ?? '---').trim(),
                    reps: String(ex.reps ?? '---').trim(),
                    notes: ex.notes ? String(ex.notes).trim() : undefined,
                    weight_scaled: ex.weight_scaled ? String(ex.weight_scaled) : undefined,
                    weight_intermediate: ex.weight_intermediate ? String(ex.weight_intermediate) : undefined,
                    weight_rx: ex.weight_rx ? String(ex.weight_rx) : undefined,
                }));

            workout = {
                title: String(parsed.workout.title).trim(),
                duration: String(parsed.workout.duration || '60 min').trim(),
                intensity: String(parsed.workout.intensity || 'Intermedio').trim(),
                sportType: parsed.workout.sportType ? String(parsed.workout.sportType).trim() : undefined,
                description: parsed.workout.description ? String(parsed.workout.description).trim() : undefined,
                exercises,
            };
        }

        const escalation: CoachEscalation = {
            showProfessionals: Boolean(parsed.escalation?.showProfessionals),
            showCeoContact: Boolean(parsed.escalation?.showCeoContact),
        };

        return { replyText, workout, escalation };
    } catch {
        return null;
    }
}

async function callGroqModel(
    model: string,
    systemPrompt: string,
    history: ChatTurn[],
    userMessage: string,
    timeoutMs: number = 14000
): Promise<ParsedCoachOutput> {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) throw new Error('GROQ_API_KEY no configurada');

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
        const response = await fetch(GROQ_API_URL, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    ...history.slice(-8),
                    { role: 'user', content: userMessage },
                ],
                temperature: 0.45,
                max_tokens: 2600,
                response_format: { type: 'json_object' },
            }),
            signal: controller.signal,
        });

        const data = await response.json();
        if (!response.ok || data?.error) {
            throw new Error(`Groq(${model}) HTTP ${response.status}: ${data?.error?.message || 'Error desconocido'}`);
        }

        const content = data?.choices?.[0]?.message?.content;
        const parsed = parseCoachJsonResponse(content);
        if (!parsed) {
            throw new Error(`Groq(${model}): respuesta JSON inválida`);
        }

        return { ...parsed, providerUsed: `groq:${model}` };
    } finally {
        clearTimeout(timeout);
    }
}

async function callGeminiModel(
    modelName: string,
    systemPrompt: string,
    history: ChatTurn[],
    userMessage: string
): Promise<ParsedCoachOutput> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY no configurada');

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
        model: modelName,
        systemInstruction: systemPrompt,
        generationConfig: {
            temperature: 0.45,
            responseMimeType: 'application/json',
        },
    });

    const formattedHistory = history.slice(-8).map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
    }));

    const chat = model.startChat({ history: formattedHistory });
    const result = await chat.sendMessage(userMessage);
    const text = result.response.text();

    const parsed = parseCoachJsonResponse(text);
    if (!parsed) {
        throw new Error(`Gemini(${modelName}): respuesta JSON inválida`);
    }

    return { ...parsed, providerUsed: `gemini:${modelName}` };
}

/**
 * Cadena resiliente de modelos GRATUITOS verificados en producción (HTTP 200):
 * 1. Google Gemini 2.5 Flash (primario: gratis, JSON nativo, 1M contexto, excelente español)
 * 2. Groq openai/gpt-oss-120b (respaldo cross-provider, 120B parámetros, ~700ms, gratis)
 * 3. Groq openai/gpt-oss-20b (último respaldo ultrarrápido en Groq, ~250ms, gratis)
 */
export async function invokeResilientCoachLLM(
    systemPrompt: string,
    history: ChatTurn[],
    userMessage: string
): Promise<ParsedCoachOutput> {
    const attempts: Array<{ name: string; run: () => Promise<ParsedCoachOutput> }> = [];

    if (process.env.GEMINI_API_KEY) {
        attempts.push({
            name: 'gemini:gemini-2.5-flash',
            run: () => callGeminiModel('gemini-2.5-flash', systemPrompt, history, userMessage),
        });
    }

    if (process.env.GROQ_API_KEY) {
        attempts.push({
            name: 'groq:openai/gpt-oss-120b',
            run: () => callGroqModel('openai/gpt-oss-120b', systemPrompt, history, userMessage, 14000),
        });
        attempts.push({
            name: 'groq:openai/gpt-oss-20b',
            run: () => callGroqModel('openai/gpt-oss-20b', systemPrompt, history, userMessage, 10000),
        });
    }

    const errors: string[] = [];

    for (const attempt of attempts) {
        try {
            return await attempt.run();
        } catch (err: any) {
            const msg = err?.message || String(err);
            errors.push(`${attempt.name} -> ${msg}`);
            console.warn(`[CoachLLM] Falló ${attempt.name}, probando fallback...`, msg);
        }
    }

    console.error('[CoachLLM] Todos los proveedores fallaron:', errors.join(' | '));
    throw new Error('ALL_PROVIDERS_FAILED');
}
