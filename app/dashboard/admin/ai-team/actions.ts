'use server';

import { createClient } from '@supabase/supabase-js';
import { isUserAdmin } from '@/utils/admin';
import { buildCEOCommandSnapshot, type CEOCommandSnapshot } from '@/lib/ceo-snapshot';
import { callResilientLLM, extractJsonObject } from '@/lib/ai-llm';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export interface AgentKPI {
    label: string;
    value: string;
    change: string;
    positive: boolean;
}

export interface AgentTask {
    id: string;
    title: string;
    priority: 'high' | 'medium' | 'low';
    progress: number;
}

export interface AgentDynamicPayload {
    status: 'active' | 'thinking' | 'idle';
    kpis: AgentKPI[];
    tasks: AgentTask[];
    terminalLines: string[];
    recommendations: string[];
}

export type AITeamPayload = {
    ceo: AgentDynamicPayload;
    cmo: AgentDynamicPayload;
    cto: AgentDynamicPayload;
    coo: AgentDynamicPayload;
    cfo: AgentDynamicPayload;
    meta: {
        generatedAt: string;
        providerUsed: string;
        snapshot: CEOCommandSnapshot;
    };
};

function buildDeterministicAgents(s: CEOCommandSnapshot): Omit<AITeamPayload, 'meta'> {
    const rev = s.revenue;
    const gr = s.growth;
    const op = s.operations;
    const urgentTrials = op.expiringTrials.filter(t => t.daysLeft <= 7).length;
    const topTrialNames = op.expiringTrials.slice(0, 3).map(t => `${t.name} (${t.daysLeft}d)`).join(', ');
    const orgsWithoutStripe = Math.max(gr.totalOrgs - rev.stripeConnectedOrgs, 0);

    return {
        ceo: {
            status: 'active',
            kpis: [
                { label: 'MRR Real', value: `€${Math.round(rev.mrr).toLocaleString('es-ES')}`, change: `ARR €${Math.round(rev.arr).toLocaleString('es-ES')}`, positive: rev.mrr > 0 },
                { label: 'Pipeline Pruebas', value: `€${Math.round(rev.pipelineTrialMrr).toLocaleString('es-ES')}`, change: `${rev.trialOrgs} en prueba`, positive: rev.trialOrgs > 0 },
                { label: 'Centros / Pros', value: `${gr.centersCount} / ${gr.professionalsCount}`, change: `+${gr.newOrgs7d} (7d)`, positive: gr.newOrgs7d >= 0 },
                { label: 'Atletas Activos', value: `${gr.wau} WAU`, change: `${gr.activationRatePct}% MAU`, positive: gr.activationRatePct >= 30 },
            ],
            tasks: [
                { id: 'ceo-1', title: `Convertir ${rev.trialOrgs} centros en prueba (€${rev.pipelineTrialMrr}/mes)`, priority: 'high', progress: rev.payingOrgs > 0 ? Math.min(90, Math.round((rev.payingOrgs / Math.max(rev.payingOrgs + rev.trialOrgs, 1)) * 100)) : 15 },
                { id: 'ceo-2', title: `Escalar MRR de €${rev.mrr} hacia €${Math.max(500, rev.mrr + 300)}`, priority: 'high', progress: Math.min(95, Math.round((rev.mrr / Math.max(500, rev.mrr + 300)) * 100)) },
                { id: 'ceo-3', title: `Subir activación mensual de atletas (${gr.activationRatePct}% actual)`, priority: 'medium', progress: gr.activationRatePct },
                { id: 'ceo-4', title: `Activar Stripe Connect en ${orgsWithoutStripe} cuentas pendientes`, priority: 'medium', progress: gr.totalOrgs > 0 ? Math.round((rev.stripeConnectedOrgs / gr.totalOrgs) * 100) : 0 },
            ],
            terminalLines: [
                `> Sincronizando snapshot ejecutivo real de RivalFit...`,
                `> [OK] MRR activo confirmado: €${rev.mrr.toFixed(2)} | ARR: €${rev.arr.toFixed(2)} (${rev.payingOrgs} cuentas pagando).`,
                `> [PIPELINE] ${rev.trialOrgs} cuentas en prueba = €${rev.pipelineTrialMrr}/mes potenciales${urgentTrials > 0 ? ` (${urgentTrials} vencen en <=7 días)` : ''}.`,
                `> [COMUNIDAD] ${gr.totalUsers} atletas totales | DAU: ${gr.dau} · WAU: ${gr.wau} · MAU: ${gr.mau} (${gr.activationRatePct}%).`,
                `> [MARKETPLACE] GMV servicios: €${rev.servicesGmvTotal.toFixed(2)} | Comisión Rival (10%): €${rev.platformCommissionTotal.toFixed(2)}.`,
                `> Junta directiva sincronizada y lista para consulta estratégica.`,
            ],
            recommendations: [
                urgentTrials > 0
                    ? `Cierra hoy los ${urgentTrials} centros cuya prueba vence en ≤7 días (${topTrialNames}) para asegurar +€${rev.pipelineTrialMrr}/mes.`
                    : `Contacta 1-a-1 a los ${rev.trialOrgs} centros en prueba con una llamada de 10 min para acelerar su paso a plan de pago.`,
                `Prioriza el onboarding de Stripe Connect en los ${orgsWithoutStripe} centros/profesionales pendientes para activar ingresos por comisión del 10%.`,
                `Lanza un reto comunitario semanal dirigido a los ${Math.max(gr.totalUsers - gr.mau, 0)} atletas inactivos para elevar la retención.`,
            ],
        },
        cmo: {
            status: 'active',
            kpis: [
                { label: 'Nuevos (30d)', value: `+${gr.newUsers30d}`, change: `${gr.userGrowthMoMPct >= 0 ? '+' : ''}${gr.userGrowthMoMPct}% MoM`, positive: gr.newUsers30d > 0 },
                { label: 'Visitas (30d)', value: gr.visits30d.toLocaleString('es-ES'), change: `+${gr.visits7d} (7d)`, positive: gr.visits7d > 0 },
                { label: 'Contenido (7d)', value: `${gr.posts7d} posts`, change: `${gr.workouts7d} WODs`, positive: gr.posts7d + gr.workouts7d > 0 },
                { label: 'CTR Anuncios', value: `${op.adCtrPct}%`, change: `${op.activeAds} activos`, positive: op.adCtrPct >= 1 },
            ],
            tasks: [
                { id: 'cmo-1', title: `Campaña de reactivación para ${Math.max(gr.totalUsers - gr.mau, 0)} atletas inactivos`, priority: 'high', progress: gr.activationRatePct },
                { id: 'cmo-2', title: `Convertir tráfico de ${gr.visits30d} visitas/30d en registros`, priority: 'high', progress: gr.visits30d > 0 ? Math.min(100, Math.round((gr.newUsers30d / gr.visits30d) * 1000)) : 10 },
                { id: 'cmo-3', title: `Captación B2B de boxes y entrenadores (+${gr.newOrgs30d} últimos 30d)`, priority: 'medium', progress: Math.min(90, gr.totalOrgs * 10) },
                { id: 'cmo-4', title: `Optimizar creatividades de anuncios (${op.adImpressions} imp / ${op.adClicks} clics)`, priority: 'low', progress: Math.min(100, Math.round(op.adCtrPct * 20)) },
            ],
            terminalLines: [
                `> Analizando embudo de adquisición y engagement (30 días)...`,
                `> [TRAFICO] ${gr.visits30d.toLocaleString('es-ES')} visitas últimos 30d (${gr.visits7d} esta semana) | Total histórico: ${gr.totalVisits.toLocaleString('es-ES')}.`,
                `> [ALTAS] +${gr.newUsers7d} atletas en 7d | +${gr.newUsers30d} en 30d (+${gr.userGrowthMoMPct}% MoM).`,
                `> [CONTENIDO] ${gr.totalPosts} publicaciones totales (${gr.posts7d} últimos 7d) y ${gr.workouts7d} entrenamientos registrados esta semana.`,
                `> [ADS] ${op.activeAds} campañas activas | ${op.adImpressions} impresiones | ${op.adClicks} clics | CTR ${op.adCtrPct}%.`,
            ],
            recommendations: [
                `Convierte el tráfico actual (${gr.visits30d} visitas/30d) añadiendo un incentivo inmediato en el primer registro (ej. reto de 7 días con badge).`,
                `Crea 3 casos de uso cortos en video mostrando el Coach Online y las Competencias para captar nuevos boxes en España.`,
                `Activa notificaciones segmentadas los días de menor actividad para duplicar los ${gr.workouts7d} entrenamientos semanales.`,
            ],
        },
        cto: {
            status: 'active',
            kpis: [
                { label: 'Workouts DB', value: gr.totalWorkouts.toLocaleString('es-ES'), change: `+${gr.workouts7d} (7d)`, positive: true },
                { label: 'Posts DB', value: gr.totalPosts.toLocaleString('es-ES'), change: `+${gr.posts7d} (7d)`, positive: true },
                { label: 'Stripe Ready', value: `${rev.stripeConnectedOrgs}/${gr.totalOrgs}`, change: `${gr.totalOrgs > 0 ? Math.round((rev.stripeConnectedOrgs / gr.totalOrgs) * 100) : 0}% orgs`, positive: rev.stripeConnectedOrgs > 0 },
                { label: 'LLM Motor', value: '3 Capas', change: 'Gemini+Groq', positive: true },
            ],
            tasks: [
                { id: 'cto-1', title: 'Monitorizar cadena resiliente Gemini 2.5 Flash + Groq OSS', priority: 'high', progress: 100 },
                { id: 'cto-2', title: `Reducir fricción de onboarding Stripe (${orgsWithoutStripe} pendientes)`, priority: 'high', progress: gr.totalOrgs > 0 ? Math.round((rev.stripeConnectedOrgs / gr.totalOrgs) * 100) : 0 },
                { id: 'cto-3', title: 'Automatizar alertas de expiración de trials B2B', priority: 'medium', progress: 65 },
                { id: 'cto-4', title: 'Telemetría de embudo visita → registro → primer workout', priority: 'medium', progress: 50 },
            ],
            terminalLines: [
                `> Verificando salud técnica e integridad de tablas Supabase...`,
                `> [DB] ${gr.totalUsers} profiles · ${gr.totalOrgs} organizations · ${gr.totalWorkouts} workouts · ${gr.totalPosts} posts.`,
                `> [IA] Cadena resiliente activa: gemini-2.5-flash -> groq:openai/gpt-oss-120b -> groq:openai/gpt-oss-20b.`,
                `> [PAGOS] ${rev.stripeConnectedOrgs} de ${gr.totalOrgs} organizaciones con Stripe Connect completado.`,
                `> [MOD] ${op.pendingReports} reportes pendientes · ${op.openTickets} tickets abiertos en cola.`,
            ],
            recommendations: [
                `Añade recordatorios automáticos por correo/notificación cuando a un centro le queden 7 y 2 días de prueba gratuita.`,
                `Instrumenta eventos de conversión en el flujo de registro para saber exactamente dónde abandonan las ${gr.visits30d} visitas mensuales.`,
                `Simplifica el paso de Stripe Connect dentro del checklist inicial para elevar la tasa del ${gr.totalOrgs > 0 ? Math.round((rev.stripeConnectedOrgs / gr.totalOrgs) * 100) : 0}% actual.`,
            ],
        },
        coo: {
            status: 'active',
            kpis: [
                { label: 'Tickets Abiertos', value: String(op.openTickets), change: op.openTickets === 0 ? 'Al día' : 'Atender hoy', positive: op.openTickets === 0 },
                { label: 'Moderación', value: String(op.pendingReports), change: op.pendingReports === 0 ? 'Limpio' : 'Revisar', positive: op.pendingReports === 0 },
                { label: 'Reservas Activas', value: String(op.activeBookings), change: `${op.activeServices} servicios`, positive: true },
                { label: 'Bajas (30d)', value: String(op.churnEvents30d), change: 'cancel/down', positive: op.churnEvents30d === 0 },
            ],
            tasks: [
                { id: 'coo-1', title: `Resolver ${op.openTickets} tickets abiertos en Bandeja de Soporte`, priority: op.openTickets > 0 ? 'high' : 'low', progress: op.openTickets === 0 ? 100 : 30 },
                { id: 'coo-2', title: `Revisar ${op.pendingReports} reportes pendientes de moderación`, priority: op.pendingReports > 0 ? 'high' : 'low', progress: op.pendingReports === 0 ? 100 : 25 },
                { id: 'coo-3', title: `Seguimiento de onboarding a ${rev.trialOrgs} centros en prueba`, priority: 'high', progress: 50 },
                { id: 'coo-4', title: `Impulsar reservas en ${op.activeServices} servicios profesionales publicados`, priority: 'medium', progress: op.activeBookings > 0 ? 60 : 20 },
            ],
            terminalLines: [
                `> Escaneando operaciones diarias, soporte y experiencia de cliente...`,
                `> [SOPORTE] ${op.openTickets} tickets abiertos o en progreso.`,
                `> [MODERACION] ${op.pendingReports} reportes pendientes de revisión.`,
                `> [SERVICIOS] ${op.activeServices} servicios activos publicados por ${gr.professionalsCount} profesionales (${op.activeBookings} reservas activas).`,
                `> [RETENCION] ${op.churnEvents30d} eventos de baja/downgrade en los últimos 30 días.`,
            ],
            recommendations: [
                op.openTickets > 0
                    ? `Resuelve hoy los ${op.openTickets} tickets pendientes para mantener un tiempo de respuesta líder en el sector.`
                    : `Bandeja de soporte limpia: aprovecha para hacer llamadas de éxito de cliente a tus ${rev.payingOrgs + rev.trialOrgs} centros.`,
                `Acompaña a los ${gr.professionalsCount} profesionales a compartir su enlace público de reservas para multiplicar las ${op.activeBookings} reservas activas.`,
                `Estandariza un checklist de 48h tras cada alta de centro para garantizar que publiquen su primer WOD y horario.`,
            ],
        },
        cfo: {
            status: 'active',
            kpis: [
                { label: 'MRR Activo', value: `€${Math.round(rev.mrr).toLocaleString('es-ES')}`, change: `${rev.payingOrgs} pagando`, positive: rev.mrr > 0 },
                { label: 'ARR Proyectado', value: `€${Math.round(rev.arr).toLocaleString('es-ES')}`, change: '12 meses', positive: rev.arr > 0 },
                { label: 'GMV Servicios', value: `€${Math.round(rev.servicesGmvTotal).toLocaleString('es-ES')}`, change: `€${rev.servicesGmv30d.toFixed(0)} (30d)`, positive: rev.servicesGmvTotal > 0 },
                { label: 'Comisión 10%', value: `€${rev.platformCommissionTotal.toFixed(2)}`, change: `€${rev.platformCommission30d.toFixed(2)} (30d)`, positive: rev.platformCommissionTotal > 0 },
            ],
            tasks: [
                { id: 'cfo-1', title: `Capturar €${rev.pipelineTrialMrr}/mes de pipeline en pruebas activas`, priority: 'high', progress: rev.payingOrgs > 0 ? 45 : 15 },
                { id: 'cfo-2', title: `Aumentar ticket medio migrando Starter (${rev.planDistribution.starter}) a Pro (€59)`, priority: 'high', progress: rev.planDistribution.pro > 0 ? 50 : 10 },
                { id: 'cfo-3', title: `Escalar volumen transaccional de servicios (comisión actual €${rev.platformCommissionTotal.toFixed(2)})`, priority: 'medium', progress: rev.servicesGmvTotal > 0 ? 40 : 10 },
                { id: 'cfo-4', title: `Monetizar atletas B2C (${gr.premiumAthletes} cuentas premium/elite actuales)`, priority: 'medium', progress: gr.totalUsers > 0 ? Math.round((gr.premiumAthletes / gr.totalUsers) * 100) : 0 },
            ],
            terminalLines: [
                `> Calculando balance financiero real (solo suscripciones 'active')...`,
                `> [SAAS B2B] MRR real: €${rev.mrr.toFixed(2)} | ARR: €${rev.arr.toFixed(2)} | Pagando: ${rev.payingOrgs} | Pruebas: ${rev.trialOrgs} | Free: ${rev.freeOrgs}.`,
                `> [PLANES] Free: ${rev.planDistribution.free} · Starter: ${rev.planDistribution.starter} · Pro: ${rev.planDistribution.pro} · Elite: ${rev.planDistribution.elite}.`,
                `> [PIPELINE] €${rev.pipelineTrialMrr.toFixed(2)}/mes en pruebas activas (conversión al 50% = +€${Math.round(rev.pipelineTrialMrr * 0.5)}/mes).`,
                `> [MARKETPLACE] GMV total: €${rev.servicesGmvTotal.toFixed(2)} | Comisión neta Rival (10%): €${rev.platformCommissionTotal.toFixed(2)}.`,
            ],
            recommendations: [
                `Ofrece un 20% de descuento por pago anual a tus centros activos y en prueba para adelantar caja hoy y blindar retención.`,
                `Cada centro que pasa de Starter (€29) a Pro (€59) añade +€360 ARR sin coste de adquisición: haz upsell con Box TV y Radar de Churn.`,
                `Impulsa los servicios profesionales con Stripe Connect: €10.000 de GMV mensual en entrenadores/fisios te generan €1.000/mes recurrentes en comisiones.`,
            ],
        },
    };
}

export async function getAITeamKPIs(): Promise<AITeamPayload> {
    if (!(await isUserAdmin())) throw new Error('Unauthorized');

    const snapshot = await buildCEOCommandSnapshot(supabaseAdmin);
    const baseAgents = buildDeterministicAgents(snapshot);

    // Enriquecemos recomendaciones estratégicas con el motor LLM resiliente (Gemini 2.5 Flash -> Groq OSS)
    // manteniendo TODOS los KPIs numéricos 100% factuales de Supabase (cero alucinaciones).
    const systemPrompt = `Eres la Junta Directiva IA de RivalFit (plataforma fitness B2B para boxes/centros + marketplace de entrenadores/fisios + red social de atletas).
Responde EXCLUSIVAMENTE con un JSON válido (sin markdown) con las claves "ceo", "cmo", "cto", "coo", "cfo".
Cada clave debe contener únicamente: { "recommendations": ["rec 1", "rec 2", "rec 3"] }.
Cada recomendación debe ser concreta, accionable hoy, en español profesional y basada SOLO en las cifras reales proporcionadas. Nunca inventes cifras que no estén en el snapshot.`;

    const userPrompt = `Snapshot REAL actual de RivalFit (${snapshot.generatedAt}):
- MRR real (solo activos): €${snapshot.revenue.mrr} | ARR: €${snapshot.revenue.arr}
- Cuentas pagando: ${snapshot.revenue.payingOrgs} | En prueba: ${snapshot.revenue.trialOrgs} (pipeline €${snapshot.revenue.pipelineTrialMrr}/mes) | Free: ${snapshot.revenue.freeOrgs} | Expiradas: ${snapshot.revenue.expiredOrgs}
- Pruebas venciendo pronto: ${snapshot.operations.expiringTrials.map(t => `${t.name} (${t.plan}, ${t.daysLeft}d)`).join(', ') || 'ninguna'}
- Centros: ${snapshot.growth.centersCount} | Profesionales: ${snapshot.growth.professionalsCount} | Stripe Connect activos: ${snapshot.revenue.stripeConnectedOrgs}/${snapshot.growth.totalOrgs}
- Servicios GMV total: €${snapshot.revenue.servicesGmvTotal} (30d: €${snapshot.revenue.servicesGmv30d}) | Comisión Rival 10%: €${snapshot.revenue.platformCommissionTotal.toFixed(2)}
- Atletas totales: ${snapshot.growth.totalUsers} (+${snapshot.growth.newUsers7d} en 7d, +${snapshot.growth.newUsers30d} en 30d) | DAU: ${snapshot.growth.dau} | WAU: ${snapshot.growth.wau} | MAU: ${snapshot.growth.mau} (${snapshot.growth.activationRatePct}% activación)
- Visitas 30d: ${snapshot.growth.visits30d} | Workouts 7d: ${snapshot.growth.workouts7d} | Posts 7d: ${snapshot.growth.posts7d}
- Tickets soporte abiertos: ${snapshot.operations.openTickets} | Reportes pendientes: ${snapshot.operations.pendingReports} | Bajas 30d: ${snapshot.operations.churnEvents30d} | Anuncios CTR: ${snapshot.operations.adCtrPct}%

Genera 3 recomendaciones quirúrgicas de alto impacto para cada rol (ceo, cmo, cto, coo, cfo) enfocadas en hacer crecer ingresos (MRR + comisiones) y retención esta semana.`;

    let providerUsed = 'snapshot-direct';

    try {
        const llmRes = await callResilientLLM({
            systemPrompt,
            userPrompt,
            temperature: 0.45,
            maxTokens: 1200,
            jsonMode: true,
            timeoutMs: 12000,
        });

        if (llmRes?.text) {
            const parsed = extractJsonObject<Record<string, { recommendations?: string[] }>>(llmRes.text);
            if (parsed) {
                providerUsed = llmRes.providerUsed;
                for (const key of ['ceo', 'cmo', 'cto', 'coo', 'cfo'] as const) {
                    const recs = parsed[key]?.recommendations;
                    if (Array.isArray(recs) && recs.length >= 2) {
                        baseAgents[key].recommendations = recs
                            .filter((r): r is string => typeof r === 'string' && r.trim().length > 8)
                            .slice(0, 3);
                    }
                }
            }
        }
    } catch (err) {
        console.warn('[ai-team/actions] LLM enrichment fallback to deterministic:', err);
    }

    return {
        ...baseAgents,
        meta: {
            generatedAt: snapshot.generatedAt,
            providerUsed,
            snapshot,
        },
    };
}
