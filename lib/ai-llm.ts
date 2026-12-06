import { GoogleGenerativeAI } from '@google/generative-ai';

export interface LLMMessage {
    role: 'user' | 'assistant';
    content: string;
}

export interface LLMCallOptions {
    systemPrompt: string;
    userPrompt?: string;
    history?: LLMMessage[];
    temperature?: number;
    maxTokens?: number;
    jsonMode?: boolean;
    timeoutMs?: number;
}

export interface LLMResult {
    text: string;
    providerUsed: string;
}

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

async function callGemini(opts: LLMCallOptions): Promise<string | null> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) return null;

    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        systemInstruction: opts.systemPrompt,
        generationConfig: {
            temperature: opts.temperature ?? 0.5,
            maxOutputTokens: opts.maxTokens ?? 1800,
            ...(opts.jsonMode ? { responseMimeType: 'application/json' } : {}),
        },
    });

    const contents: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const m of (opts.history ?? []).slice(-8)) {
        contents.push({
            role: m.role === 'assistant' ? 'model' : 'user',
            parts: [{ text: m.content }],
        });
    }
    if (opts.userPrompt) {
        contents.push({ role: 'user', parts: [{ text: opts.userPrompt }] });
    }
    if (contents.length === 0) return null;

    const timeoutMs = opts.timeoutMs ?? 18000;
    const timeoutPromise = new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('Gemini timeout')), timeoutMs)
    );

    const result = await Promise.race([
        model.generateContent({ contents }),
        timeoutPromise,
    ]);

    const text = result.response.text()?.trim();
    return text || null;
}

async function callGroq(modelName: string, opts: LLMCallOptions): Promise<string | null> {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey) return null;

    const messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }> = [
        { role: 'system', content: opts.systemPrompt },
        ...(opts.history ?? []).slice(-8).map(m => ({
            role: m.role,
            content: m.content,
        })),
    ];
    if (opts.userPrompt) {
        messages.push({ role: 'user', content: opts.userPrompt });
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opts.timeoutMs ?? 15000);

    try {
        const res = await fetch(GROQ_API_URL, {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: modelName,
                messages,
                temperature: opts.temperature ?? 0.5,
                max_tokens: opts.maxTokens ?? 1800,
                ...(opts.jsonMode ? { response_format: { type: 'json_object' } } : {}),
            }),
            signal: controller.signal,
        });

        if (!res.ok) {
            const errTxt = await res.text().catch(() => '');
            console.warn(`[ai-llm] Groq ${modelName} HTTP ${res.status}: ${errTxt.slice(0, 180)}`);
            return null;
        }

        const data = await res.json();
        const text = data.choices?.[0]?.message?.content?.trim();
        return text || null;
    } catch (err: any) {
        console.warn(`[ai-llm] Groq ${modelName} error:`, err?.message || err);
        return null;
    } finally {
        clearTimeout(timer);
    }
}

/**
 * Cadena resiliente gratuita verificada en producción:
 * 1. Gemini 2.5 Flash
 * 2. Groq openai/gpt-oss-120b
 * 3. Groq openai/gpt-oss-20b
 */
export async function callResilientLLM(opts: LLMCallOptions): Promise<LLMResult | null> {
    try {
        const geminiText = await callGemini(opts);
        if (geminiText) {
            return { text: geminiText, providerUsed: 'gemini-2.5-flash' };
        }
    } catch (err: any) {
        console.warn('[ai-llm] Gemini 2.5 Flash failed:', err?.message || err);
    }

    for (const groqModel of ['openai/gpt-oss-120b', 'openai/gpt-oss-20b']) {
        const groqText = await callGroq(groqModel, opts);
        if (groqText) {
            return { text: groqText, providerUsed: `groq:${groqModel}` };
        }
    }

    return null;
}

export function extractJsonObject<T = any>(rawText: string): T | null {
    if (!rawText || typeof rawText !== 'string') return null;
    let candidate = rawText.trim();

    const fenceMatch = candidate.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenceMatch && fenceMatch[1]) {
        candidate = fenceMatch[1].trim();
    }

    const firstBrace = candidate.indexOf('{');
    const lastBrace = candidate.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
        candidate = candidate.slice(firstBrace, lastBrace + 1);
    }

    try {
        return JSON.parse(candidate) as T;
    } catch {
        return null;
    }
}
