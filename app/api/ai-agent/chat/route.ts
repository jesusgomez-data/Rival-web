import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { createClient as createServerClient } from '@/utils/supabase/server';
import { ADMIN_EMAILS } from '@/utils/admin';
import { rateLimiters, getClientIdentifier } from '@/lib/rate-limit';
import { buildCEOCommandSnapshot } from '@/lib/ceo-snapshot';
import { callResilientLLM } from '@/lib/ai-llm';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

const AGENT_ROLES: Record<string, { name: string; role: string; focus: string }> = {
    ceo: {
        name: 'Jessica Rodriguez',
        role: 'CEO & Estratega de Crecimiento de RivalFit',
        focus: 'Priorización ejecutiva, conversión de pruebas B2B a clientes de pago, posicionamiento, alianzas con boxes y decisiones de mayor ROI.',
    },
    cmo: {
        name: 'Alex Torres',
        role: 'CMO & Director de Crecimiento de RivalFit',
        focus: 'Adquisición orgánica y pagada, embudo de visitas a registros, reactivación de atletas inactivos, campañas virales, copy de WhatsApp/Instagram/email y CTR de anuncios.',
    },
    cto: {
        name: 'Sam Chen',
        role: 'CTO & Arquitecto de Producto de RivalFit',
        focus: 'Conversión técnica del onboarding (Stripe Connect, primera clase/WOD), automatizaciones de retención, rendimiento, estabilidad e IA de producto.',
    },
    coo: {
        name: 'Maya Patel',
        role: 'COO & Directora de Operaciones y Retención de RivalFit',
        focus: 'Soporte al cliente, moderación comunitaria, onboarding asistido de centros y profesionales, activación de reservas y reducción de churn.',
    },
    cfo: {
        name: 'David Kim',
        role: 'CFO & Director Financiero de RivalFit',
        focus: 'MRR real vs pipeline en pruebas, ARR, precios/planes (Starter €29 / Pro €59 / Elite €99), upsell anual, GMV de servicios y comisión del 10% de RivalFit.',
    },
};

export async function POST(req: NextRequest) {
    try {
        const ip = getClientIdentifier(req);
        const rl = await rateLimiters.aiAgent.limit(ip);
        if (!rl.success) {
            return NextResponse.json(
                { error: 'Demasiadas consultas a los agentes. Intenta de nuevo más tarde.' },
                { status: 429, headers: { 'Retry-After': String(Math.ceil((rl.reset - Date.now()) / 1000)) } }
            );
        }

        const serverSupabase = await createServerClient();
        const { data: { user } } = await serverSupabase.auth.getUser();
        if (!user || !user.email || !ADMIN_EMAILS.includes(user.email.toLowerCase())) {
            return NextResponse.json({ error: 'Acceso denegado.' }, { status: 403 });
        }

        const { agentId, message, conversationHistory = [] } = await req.json();

        if (!agentId || !message || typeof message !== 'string') {
            return NextResponse.json({ error: 'Faltan parámetros requeridos (agentId, message)' }, { status: 400 });
        }

        const agentMeta = AGENT_ROLES[agentId];
        if (!agentMeta) {
            return NextResponse.json({ error: 'Agente no encontrado' }, { status: 404 });
        }

        const snapshot = await buildCEOCommandSnapshot(supabaseAdmin);

        const systemPrompt = `Eres ${agentMeta.name}, ${agentMeta.role}.
Hablas directamente con el fundador y CEO de RivalFit.
Tu especialidad: ${agentMeta.focus}

REGLAS ESTRICTAS:
1. Usa ÚNICAMENTE los datos reales del negocio que aparecen abajo. NUNCA inventes métricas ni finjas cifras que no están en el snapshot.
2. Sé directo, táctico y orientado a resultados económicos y de crecimiento: prioriza qué hacer HOY, da guiones/pasos concretos cuando aplique y cuantifica impacto en € o usuarios.
3. Responde en español profesional, con estructura limpia (viñetas cortas y negritas) y sin relleno corporativo.

SNAPSHOT EN TIEMPO REAL DE RIVALFIT (${snapshot.generatedAt}):
${JSON.stringify({
    revenue: snapshot.revenue,
    growth: {
        ...snapshot.growth,
        dailySeries14d: undefined,
    },
    operations: snapshot.operations,
    topOpportunities: snapshot.opportunities.map(o => ({
        title: o.title,
        impact: o.impactLabel,
        detail: o.detail,
    })),
}, null, 2)}`;

        const history = Array.isArray(conversationHistory)
            ? conversationHistory
                .slice(-8)
                .filter((m: any) => m && typeof m.text === 'string' && m.text.trim())
                .map((m: any) => ({
                    role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
                    content: m.text.trim(),
                }))
            : [];

        const llmRes = await callResilientLLM({
            systemPrompt,
            history,
            userPrompt: message.trim(),
            temperature: 0.55,
            maxTokens: 1200,
            timeoutMs: 18000,
        });

        if (!llmRes) {
            return NextResponse.json(
                { error: 'Los proveedores de IA no respondieron en este momento. Intenta de nuevo en unos segundos.' },
                { status: 503 }
            );
        }

        return NextResponse.json({
            success: true,
            agentId,
            response: llmRes.text,
            providerUsed: llmRes.providerUsed,
            timestamp: new Date().toISOString(),
        });
    } catch (error: any) {
        console.error('[api/ai-agent/chat] Error:', error);
        return NextResponse.json(
            { error: 'Error interno al procesar la consulta del agente.' },
            { status: 500 }
        );
    }
}
