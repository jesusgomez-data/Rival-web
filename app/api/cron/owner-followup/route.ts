import { NextResponse } from 'next/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { createNotification } from '@/lib/notifications-server';
import { computeCenterOnboardingStatus } from '@/lib/center-onboarding';
import { isProfessional } from '@/lib/professional-types';
import {
    sendOwnerFollowupDay3Email,
    sendOwnerFollowupDay7Email,
} from '@/app/dashboard/gyms/email-actions';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://rivalfit.app').replace(/\/$/, '');

export async function GET(request: Request) {
    // SECURITY: fail-closed si falta CRON_SECRET
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = request.headers.get('authorization');
    if (!cronSecret) {
        console.error('[owner-followup] CRON_SECRET no configurado');
        return new NextResponse('Misconfigured', { status: 500 });
    }
    if (authHeader !== `Bearer ${cronSecret}`) {
        return new NextResponse('Unauthorized', { status: 401 });
    }

    const admin = createAdminClient();
    const now = new Date();

    // Ventanas de tiempo: orgs creadas hace exactamente 3 ó 7 días (±12 h)
    function dayWindow(daysAgo: number) {
        const center = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000);
        const from = new Date(center.getTime() - 12 * 60 * 60 * 1000).toISOString();
        const to   = new Date(center.getTime() + 12 * 60 * 60 * 1000).toISOString();
        return { from, to };
    }

    const w3 = dayWindow(3);
    const w7 = dayWindow(7);

    // Orgs creadas hace 3 ó 7 días
    const { data: orgs, error: orgsErr } = await admin
        .from('organizations')
        .select('id, name, email, owner_id, center_type, logo_url, bio, address, created_at')
        .or(
            `and(created_at.gte.${w3.from},created_at.lte.${w3.to}),` +
            `and(created_at.gte.${w7.from},created_at.lte.${w7.to})`
        );

    if (orgsErr) {
        console.error('[owner-followup] Error fetching orgs:', orgsErr);
        return NextResponse.json({ error: orgsErr.message }, { status: 500 });
    }

    let emailsSent = 0;
    let skipped = 0;

    for (const org of orgs || []) {
        if (!org.owner_id) { skipped++; continue; }

        const createdAt = new Date(org.created_at);
        const ageHours = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60);
        const isDay3 = ageHours >= 60 && ageHours < 84;   // 60–84 h = día 3 ±12 h
        const isDay7 = ageHours >= 156 && ageHours < 180; // 156–180 h = día 7 ±12 h
        const notifType = isDay3 ? 'owner_followup_d3' : 'owner_followup_d7';
        const todayStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();

        // Idempotencia: skip si ya enviamos hoy este tipo para esta org
        const { count: alreadySent } = await admin
            .from('notifications')
            .select('id', { count: 'exact', head: true })
            .eq('user_id', org.owner_id)
            .eq('type', notifType)
            .gte('created_at', todayStart);

        if ((alreadySent ?? 0) > 0) { skipped++; continue; }

        // Datos para evaluar onboarding
        const [
            { count: totalClasses },
            { count: totalActiveMembers },
            { count: totalServices },
            { data: ownerProfile },
            { data: stripeRow },
        ] = await Promise.all([
            admin.from('classes').select('id', { count: 'exact', head: true }).eq('organization_id', org.id),
            admin.from('members').select('id', { count: 'exact', head: true }).eq('center_id', org.id).eq('status', 'active'),
            admin.from('services').select('id', { count: 'exact', head: true }).eq('organization_id', org.id),
            admin.from('profiles').select('full_name, email').eq('id', org.owner_id).maybeSingle(),
            admin.from('organizations').select('stripe_onboarding_complete').eq('id', org.id).maybeSingle(),
        ]);

        const isPro = isProfessional(org.center_type);
        const status = computeCenterOnboardingStatus({
            id: org.id,
            logoUrl: org.logo_url,
            bio: org.bio,
            address: org.address,
            isProfessional: isPro,
            totalClasses: totalClasses ?? 0,
            totalActiveMembers: totalActiveMembers ?? 0,
            totalServices: totalServices ?? 0,
            stripeOnboardingComplete: stripeRow?.stripe_onboarding_complete ?? false,
        });

        // Si ya completó todo no hay nada que recordarle
        if (status.isComplete) { skipped++; continue; }

        const pendingSteps = status.steps
            .filter(s => !s.completed)
            .map(s => ({
                emoji: s.id === 'branding' ? '🎨' : s.id === 'first_class' ? '📅' : s.id === 'first_service' ? '💼' : '👥',
                title: s.title,
                cta: s.ctaLabel,
                url: `${APP_URL}${s.href}`,
            }));

        const recipientEmail = org.email || ownerProfile?.email;
        const ownerName = ownerProfile?.full_name || org.name;

        if (recipientEmail) {
            const send = isDay3
                ? sendOwnerFollowupDay3Email
                : sendOwnerFollowupDay7Email;

            const result = await send(recipientEmail, ownerName, org.name, org.id, pendingSteps);
            if (result.error) {
                console.error(`[owner-followup] Error email org ${org.id}:`, result.error);
            } else {
                emailsSent++;
            }
        }

        // Push notification en app
        await createNotification({
            userId: org.owner_id,
            type: notifType,
            title: isDay3
                ? `${org.name} lleva 3 días sin activarse`
                : `${org.name}: 7 días — completa tu configuración`,
            content: `${status.completedCount}/${status.totalCount} pasos completados. ${pendingSteps[0]?.title ?? ''}`,
            link: `/dashboard/gyms/${org.id}`,
        });
    }

    return NextResponse.json({
        success: true,
        evaluated: (orgs || []).length,
        emailsSent,
        skipped,
    });
}
