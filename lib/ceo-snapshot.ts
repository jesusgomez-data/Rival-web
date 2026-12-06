import type { SupabaseClient } from '@supabase/supabase-js';
import { isProfessional } from '@/lib/professional-types';

export interface ExpiringTrialOrg {
    id: string;
    name: string;
    plan: string;
    city: string | null;
    daysLeft: number;
    potentialMrr: number;
    isPro: boolean;
}

export interface CEOOpportunity {
    id: string;
    agent: 'ceo' | 'cfo' | 'cmo' | 'coo' | 'cto';
    priority: 'alta' | 'media' | 'oportunidad';
    title: string;
    detail: string;
    impactLabel: string;
    actionType: 'filter_trials' | 'open_broadcast' | 'open_support' | 'open_reports' | 'ask_agent';
    actionLabel: string;
    agentPrompt?: string;
}

export interface DailySeriesPoint {
    date: string;
    label: string;
    users: number;
    workouts: number;
}

export interface CEOCommandSnapshot {
    generatedAt: string;
    revenue: {
        mrr: number;
        arr: number;
        pipelineTrialMrr: number;
        payingOrgs: number;
        trialOrgs: number;
        freeOrgs: number;
        expiredOrgs: number;
        servicesGmvTotal: number;
        servicesGmv30d: number;
        platformCommissionTotal: number;
        platformCommission30d: number;
        stripeConnectedOrgs: number;
        planDistribution: {
            free: number;
            starter: number;
            pro: number;
            elite: number;
        };
    };
    growth: {
        totalUsers: number;
        newUsers7d: number;
        newUsers30d: number;
        userGrowthMoMPct: number;
        totalOrgs: number;
        centersCount: number;
        professionalsCount: number;
        newOrgs7d: number;
        newOrgs30d: number;
        dau: number;
        wau: number;
        mau: number;
        activationRatePct: number;
        totalWorkouts: number;
        workouts7d: number;
        totalPosts: number;
        posts7d: number;
        totalVisits: number;
        visits30d: number;
        visits7d: number;
        premiumAthletes: number;
        dailySeries14d: DailySeriesPoint[];
    };
    operations: {
        openTickets: number;
        pendingReports: number;
        churnEvents30d: number;
        activeBookings: number;
        activeServices: number;
        activeAds: number;
        adImpressions: number;
        adClicks: number;
        adCtrPct: number;
        expiringTrials: ExpiringTrialOrg[];
    };
    opportunities: CEOOpportunity[];
}

export function getOrgPlanMonthlyPrice(plan?: string | null, monthlyRevenue?: number | null): number {
    const p = (plan || '').toLowerCase();
    if (p === 'starter') return 29;
    if (p === 'pro') return 59;
    if (p === 'elite' || p === 'enterprise') return 99;
    return Number(monthlyRevenue) || 0;
}

export async function buildCEOCommandSnapshot(supabaseAdmin: SupabaseClient): Promise<CEOCommandSnapshot> {
    const now = new Date();
    const d1 = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000).toISOString();
    const d7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
    const d14 = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString();
    const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const [
        totalUsersRes,
        newUsers7dRes,
        newUsers30dRes,
        premiumAthletesRes,
        recentUsers14dRes,
        orgsRes,
        totalWorkoutsRes,
        workouts7dRes,
        workouts30dRes,
        totalPostsRes,
        posts7dRes,
        posts30dRes,
        totalVisitsRes,
        visits30dRes,
        visits7dRes,
        openTicketsRes,
        pendingReportsRes,
        churn30dRes,
        bookingsRes,
        activeServicesRes,
        adsRes,
    ] = await Promise.all([
        supabaseAdmin.from('profiles').select('id', { count: 'exact', head: true }),
        supabaseAdmin.from('profiles').select('id', { count: 'exact', head: true }).gte('created_at', d7),
        supabaseAdmin.from('profiles').select('id', { count: 'exact', head: true }).gte('created_at', d30),
        supabaseAdmin.from('profiles').select('id', { count: 'exact', head: true }).in('subscription_tier', ['premium', 'elite']),
        supabaseAdmin.from('profiles').select('created_at').gte('created_at', d14),
        supabaseAdmin.from('organizations').select('id, name, city, plan, monthly_revenue, subscription_status, trial_ends_at, center_type, stripe_onboarding_complete, created_at'),
        supabaseAdmin.from('workouts').select('id', { count: 'exact', head: true }),
        supabaseAdmin.from('workouts').select('id', { count: 'exact', head: true }).gte('created_at', d7),
        supabaseAdmin.from('workouts').select('user_id, created_at').gte('created_at', d30),
        supabaseAdmin.from('posts').select('id', { count: 'exact', head: true }),
        supabaseAdmin.from('posts').select('id', { count: 'exact', head: true }).gte('created_at', d7),
        supabaseAdmin.from('posts').select('user_id, created_at').gte('created_at', d30),
        supabaseAdmin.from('site_visits').select('id', { count: 'exact', head: true }),
        supabaseAdmin.from('site_visits').select('id', { count: 'exact', head: true }).gte('created_at', d30),
        supabaseAdmin.from('site_visits').select('id', { count: 'exact', head: true }).gte('created_at', d7),
        supabaseAdmin.from('support_tickets').select('id', { count: 'exact', head: true }).in('status', ['open', 'in_progress']),
        supabaseAdmin.from('moderation_reports').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabaseAdmin.from('subscription_logs').select('id', { count: 'exact', head: true }).in('event_type', ['cancel', 'downgrade']).gte('created_at', d30),
        supabaseAdmin.from('service_bookings').select('status, service_price, platform_fee_amount, platform_fee_pct, created_at, completed_at'),
        supabaseAdmin.from('professional_services').select('id', { count: 'exact', head: true }).eq('is_active', true),
        supabaseAdmin.from('advertisements').select('is_active, views_count, clicks_count'),
    ]);

    const orgs = orgsRes.data ?? [];
    let mrr = 0;
    let pipelineTrialMrr = 0;
    let payingOrgs = 0;
    let trialOrgs = 0;
    let freeOrgs = 0;
    let expiredOrgs = 0;
    let centersCount = 0;
    let professionalsCount = 0;
    let newOrgs7d = 0;
    let newOrgs30d = 0;
    let stripeConnectedOrgs = 0;
    const planDistribution = { free: 0, starter: 0, pro: 0, elite: 0 };
    const expiringTrials: ExpiringTrialOrg[] = [];

    for (const org of orgs as any[]) {
        const isProOrg = isProfessional(org.center_type);
        if (isProOrg) professionalsCount++;
        else centersCount++;

        if (org.created_at && org.created_at >= d7) newOrgs7d++;
        if (org.created_at && org.created_at >= d30) newOrgs30d++;
        if (org.stripe_onboarding_complete) stripeConnectedOrgs++;

        const planKey = (org.plan || 'free').toLowerCase();
        if (planKey === 'starter') planDistribution.starter++;
        else if (planKey === 'pro') planDistribution.pro++;
        else if (planKey === 'elite' || planKey === 'enterprise') planDistribution.elite++;
        else planDistribution.free++;

        const status = (org.subscription_status || 'free').toLowerCase();
        const planPrice = getOrgPlanMonthlyPrice(org.plan, org.monthly_revenue);

        if (status === 'active') {
            payingOrgs++;
            mrr += planPrice;
        } else if (status === 'trial') {
            trialOrgs++;
            const potential = planPrice > 0 ? planPrice : 29;
            pipelineTrialMrr += potential;
            if (org.trial_ends_at) {
                const daysLeft = Math.ceil((new Date(org.trial_ends_at).getTime() - now.getTime()) / (24 * 60 * 60 * 1000));
                if (daysLeft <= 14) {
                    expiringTrials.push({
                        id: org.id,
                        name: org.name || 'Centro sin nombre',
                        plan: org.plan || 'starter',
                        city: org.city || null,
                        daysLeft,
                        potentialMrr: potential,
                        isPro: isProOrg,
                    });
                }
            }
        } else if (status === 'expired' || status === 'cancelled' || status === 'past_due') {
            expiredOrgs++;
        } else {
            freeOrgs++;
        }
    }

    expiringTrials.sort((a, b) => a.daysLeft - b.daysLeft);

    // Marketplace GMV & Rival 10% commission
    const paidBookingStatuses = new Set(['paid', 'in_progress', 'completed_by_pro', 'completed_by_client', 'completed', 'paid_out']);
    const activeBookingStatuses = new Set(['pending', 'accepted', 'paid', 'in_progress']);
    let servicesGmvTotal = 0;
    let servicesGmv30d = 0;
    let platformCommissionTotal = 0;
    let platformCommission30d = 0;
    let activeBookings = 0;

    for (const b of (bookingsRes.data ?? []) as any[]) {
        if (activeBookingStatuses.has(b.status)) activeBookings++;
        if (paidBookingStatuses.has(b.status)) {
            const price = Number(b.service_price) || 0;
            const fee = Number(b.platform_fee_amount) || (price * ((Number(b.platform_fee_pct) || 10) / 100));
            servicesGmvTotal += price;
            platformCommissionTotal += fee;
            const refDate = b.completed_at || b.created_at;
            if (refDate && refDate >= d30) {
                servicesGmv30d += price;
                platformCommission30d += fee;
            }
        }
    }

    // DAU / WAU / MAU from workouts + posts
    const dauSet = new Set<string>();
    const wauSet = new Set<string>();
    const mauSet = new Set<string>();
    const workoutsByDay = new Map<string, number>();

    for (const w of (workouts30dRes.data ?? []) as any[]) {
        if (!w.user_id || !w.created_at) continue;
        mauSet.add(w.user_id);
        if (w.created_at >= d7) wauSet.add(w.user_id);
        if (w.created_at >= d1) dauSet.add(w.user_id);
        const dayKey = w.created_at.slice(0, 10);
        workoutsByDay.set(dayKey, (workoutsByDay.get(dayKey) || 0) + 1);
    }
    for (const p of (posts30dRes.data ?? []) as any[]) {
        if (!p.user_id || !p.created_at) continue;
        mauSet.add(p.user_id);
        if (p.created_at >= d7) wauSet.add(p.user_id);
        if (p.created_at >= d1) dauSet.add(p.user_id);
    }

    const usersByDay = new Map<string, number>();
    for (const u of (recentUsers14dRes.data ?? []) as any[]) {
        if (!u.created_at) continue;
        const dayKey = u.created_at.slice(0, 10);
        usersByDay.set(dayKey, (usersByDay.get(dayKey) || 0) + 1);
    }

    const dailySeries14d: DailySeriesPoint[] = [];
    for (let i = 13; i >= 0; i--) {
        const dt = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const key = dt.toISOString().slice(0, 10);
        const label = dt.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
        dailySeries14d.push({
            date: key,
            label,
            users: usersByDay.get(key) || 0,
            workouts: workoutsByDay.get(key) || 0,
        });
    }

    const totalUsers = totalUsersRes.count || 0;
    const newUsers30d = newUsers30dRes.count || 0;
    const prevUsers = Math.max(totalUsers - newUsers30d, 0);
    const userGrowthMoMPct = prevUsers > 0 ? Math.round((newUsers30d / prevUsers) * 100) : (newUsers30d > 0 ? 100 : 0);
    const activationRatePct = totalUsers > 0 ? Math.round((mauSet.size / totalUsers) * 100) : 0;

    // Ads stats
    const ads = (adsRes.data ?? []) as any[];
    const activeAds = ads.filter(a => a.is_active).length;
    const adImpressions = ads.reduce((s, a) => s + (Number(a.views_count) || 0), 0);
    const adClicks = ads.reduce((s, a) => s + (Number(a.clicks_count) || 0), 0);
    const adCtrPct = adImpressions > 0 ? Number(((adClicks / adImpressions) * 100).toFixed(2)) : 0;

    const openTickets = openTicketsRes.count || 0;
    const pendingReports = pendingReportsRes.count || 0;
    const churnEvents30d = churn30dRes.count || 0;

    // Real-time deterministic CEO Opportunities (zero hallucination, concrete € impact)
    const opportunities: CEOOpportunity[] = [];

    if (trialOrgs > 0) {
        const urgentCount = expiringTrials.filter(t => t.daysLeft <= 7).length;
        opportunities.push({
            id: 'convert-trials',
            agent: 'cfo',
            priority: urgentCount > 0 ? 'alta' : 'oportunidad',
            title: urgentCount > 0
                ? `${urgentCount} prueba${urgentCount > 1 ? 's' : ''} vence${urgentCount > 1 ? 'n' : ''} en ≤7 días`
                : `Convierte ${trialOrgs} centro${trialOrgs > 1 ? 's' : ''} en prueba`,
            detail: `Tienes €${pipelineTrialMrr}/mes en pipeline de pruebas activas. Contactar antes del cierre multiplica la conversión B2B.`,
            impactLabel: `+€${pipelineTrialMrr}/mes potencial`,
            actionType: 'filter_trials',
            actionLabel: 'Ver pruebas',
            agentPrompt: `Tengo ${trialOrgs} centros en periodo de prueba (€${pipelineTrialMrr}/mes en pipeline, ${urgentCount} vencen en <=7 días). Dame un guion directo de WhatsApp y correo para cerrarlos hoy.`,
        });
    }

    const orgsWithoutStripe = Math.max(orgs.length - stripeConnectedOrgs, 0);
    if (orgsWithoutStripe > 0) {
        opportunities.push({
            id: 'activate-stripe',
            agent: 'coo',
            priority: 'media',
            title: `${orgsWithoutStripe} centro${orgsWithoutStripe > 1 ? 's' : ''}/pro sin cobros Stripe`,
            detail: `Solo ${stripeConnectedOrgs} de ${orgs.length} tienen Stripe Connect activo. Sin cobros activos no generas comisión del 10%.`,
            impactLabel: 'Desbloquea comisión 10%',
            actionType: 'ask_agent',
            actionLabel: 'Plan de activación',
            agentPrompt: `Solo ${stripeConnectedOrgs} de ${orgs.length} centros y profesionales han completado Stripe Connect. Diseña una secuencia de 3 pasos para que activen cobros esta semana.`,
        });
    }

    if (openTickets > 0) {
        opportunities.push({
            id: 'resolve-tickets',
            agent: 'coo',
            priority: 'alta',
            title: `${openTickets} ticket${openTickets > 1 ? 's' : ''} de soporte pendiente${openTickets > 1 ? 's' : ''}`,
            detail: 'Responder en menos de 2h reduce drásticamente el churn temprano en centros nuevos.',
            impactLabel: 'Retención inmediata',
            actionType: 'open_support',
            actionLabel: 'Ir a soporte',
        });
    }

    if (pendingReports > 0) {
        opportunities.push({
            id: 'review-reports',
            agent: 'coo',
            priority: 'alta',
            title: `${pendingReports} reporte${pendingReports > 1 ? 's' : ''} de moderación sin revisar`,
            detail: 'Mantener la comunidad limpia protege la retención de atletas y la reputación de marca.',
            impactLabel: 'Salud comunidad',
            actionType: 'open_reports',
            actionLabel: 'Revisar reportes',
        });
    }

    if (totalUsers > 0 && activationRatePct < 50) {
        opportunities.push({
            id: 'boost-activation',
            agent: 'cmo',
            priority: 'oportunidad',
            title: `Activación mensual al ${activationRatePct}% (${mauSet.size}/${totalUsers})`,
            detail: `Lanza un reto o comunicado global para reactivar a los ${totalUsers - mauSet.size} atletas que no registraron actividad en 30 días.`,
            impactLabel: `+${Math.max(1, Math.round((totalUsers - mauSet.size) * 0.25))} atletas activos`,
            actionType: 'open_broadcast',
            actionLabel: 'Lanzar comunicado',
            agentPrompt: `Nuestra activación mensual (MAU/Total) es del ${activationRatePct}% (${mauSet.size} activos de ${totalUsers} atletas). Diseña una campaña de reactivación y notificación push de alto impacto.`,
        });
    }

    if (opportunities.length < 3) {
        opportunities.push({
            id: 'scale-b2b',
            agent: 'ceo',
            priority: 'oportunidad',
            title: `Escalar de €${mrr} a €${Math.max(500, mrr + 300)} MRR`,
            detail: `Con ${payingOrgs} centros de pago y ${professionalsCount} profesionales, cerrar 5 boxes en plan Pro (+€295/mes) dispara el ARR.`,
            impactLabel: '+€3.540 ARR',
            actionType: 'ask_agent',
            actionLabel: 'Pedir playbook CEO',
            agentPrompt: `Actualmente tenemos €${mrr} MRR real, ${payingOrgs} centros pagando, ${trialOrgs} en prueba, ${professionalsCount} profesionales y ${totalUsers} atletas. Dame un plan de acción de 14 días para sumar +€300 MRR.`,
        });
    }

    return {
        generatedAt: now.toISOString(),
        revenue: {
            mrr,
            arr: mrr * 12,
            pipelineTrialMrr,
            payingOrgs,
            trialOrgs,
            freeOrgs,
            expiredOrgs,
            servicesGmvTotal,
            servicesGmv30d,
            platformCommissionTotal,
            platformCommission30d,
            stripeConnectedOrgs,
            planDistribution,
        },
        growth: {
            totalUsers,
            newUsers7d: newUsers7dRes.count || 0,
            newUsers30d,
            userGrowthMoMPct,
            totalOrgs: orgs.length,
            centersCount,
            professionalsCount,
            newOrgs7d,
            newOrgs30d,
            dau: dauSet.size,
            wau: wauSet.size,
            mau: mauSet.size,
            activationRatePct,
            totalWorkouts: totalWorkoutsRes.count || 0,
            workouts7d: workouts7dRes.count || 0,
            totalPosts: totalPostsRes.count || 0,
            posts7d: posts7dRes.count || 0,
            totalVisits: totalVisitsRes.count || 0,
            visits30d: visits30dRes.count || 0,
            visits7d: visits7dRes.count || 0,
            premiumAthletes: premiumAthletesRes.count || 0,
            dailySeries14d,
        },
        operations: {
            openTickets,
            pendingReports,
            churnEvents30d,
            activeBookings,
            activeServices: activeServicesRes.count || 0,
            activeAds,
            adImpressions,
            adClicks,
            adCtrPct,
            expiringTrials,
        },
        opportunities: opportunities.slice(0, 4),
    };
}
