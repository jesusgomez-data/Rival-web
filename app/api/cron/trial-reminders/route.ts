import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { createAdminClient } from '@/utils/supabase/admin';
import { createNotification } from '@/lib/notifications-server';
import { buildTrialReminderCopy, classifyTrialMilestone } from '@/lib/trial-reminders';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    // SECURITY: fail-closed si falta CRON_SECRET
    const cronSecret = process.env.CRON_SECRET;
    const authHeader = request.headers.get('authorization');

    if (!cronSecret) {
      console.error('[trial-reminders] CRON_SECRET is not configured — blocking request');
      return new NextResponse('Misconfigured', { status: 500 });
    }
    if (authHeader !== `Bearer ${cronSecret}`) {
      return new NextResponse('Unauthorized', { status: 401 });
    }

    const admin = createAdminClient();
    const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;
    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://rivalfit.app').replace(/\/$/, '');

    const now = new Date();
    const todayStartIso = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())).toISOString();
    const in16DaysIso = new Date(now.getTime() + 16 * 24 * 60 * 60 * 1000).toISOString();

    const { data: trialOrgs, error: orgsErr } = await admin
      .from('organizations')
      .select('id, name, email, owner_id, subscription_status, trial_ends_at')
      .neq('subscription_status', 'active')
      .not('trial_ends_at', 'is', null)
      .gte('trial_ends_at', todayStartIso)
      .lte('trial_ends_at', in16DaysIso);

    if (orgsErr) {
      console.error('[trial-reminders] Error fetching trial organizations:', orgsErr);
      return NextResponse.json({ error: orgsErr.message }, { status: 500 });
    }

    let notificationsSent = 0;
    let emailsSent = 0;

    // Collect milestones fired this run to send one admin summary notification
    const adminAlerts: Array<{ name: string; daysLeft: number }> = [];

    for (const org of trialOrgs || []) {
      const milestone = classifyTrialMilestone(org.trial_ends_at, org.subscription_status, now);
      if (!milestone || !org.owner_id) continue;

      const billingPath = `/dashboard/gyms/${org.id}/settings/billing`;

      // Idempotencia diaria: si ya enviamos hoy un aviso trial_expiring para este centro, omitir
      const { count: alreadyNotifiedToday } = await admin
        .from('notifications')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', org.owner_id)
        .eq('type', 'trial_expiring')
        .eq('link', billingPath)
        .gte('created_at', todayStartIso);

      if ((alreadyNotifiedToday ?? 0) > 0) continue;

      const [{ count: activeMembers }, { count: totalClasses }, { data: ownerProfile }] = await Promise.all([
        admin.from('members').select('id', { count: 'exact', head: true }).eq('center_id', org.id).eq('status', 'active'),
        admin.from('classes').select('id', { count: 'exact', head: true }).eq('organization_id', org.id),
        admin.from('profiles').select('full_name, email').eq('id', org.owner_id).maybeSingle(),
      ]);

      const copy = buildTrialReminderCopy({
        milestone,
        centerName: org.name || 'Tu Centro',
        ownerName: ownerProfile?.full_name,
        activeMembers: activeMembers || 0,
        totalClasses: totalClasses || 0,
        billingUrl: `${appUrl}${billingPath}`,
      });

      await createNotification({
        userId: org.owner_id,
        type: 'trial_expiring',
        title: copy.notificationTitle,
        content: copy.notificationBody,
        link: billingPath,
      });
      notificationsSent++;

      const daysLeft = milestone === '14d' ? 14 : milestone === '5d' ? 5 : 1;
      adminAlerts.push({ name: org.name || 'Centro sin nombre', daysLeft });

      const recipientEmail = org.email || ownerProfile?.email;
      if (resend && recipientEmail) {
        const { error: mailErr } = await resend.emails.send({
          from: 'Rival Fit <notifications@rivalfit.app>',
          to: [recipientEmail],
          subject: copy.subject,
          html: copy.html,
        });
        if (mailErr) {
          console.error(`[trial-reminders] Error sending email for org ${org.id}:`, mailErr);
        } else {
          emailsSent++;
        }
      }
    }

    // Notify all admins with a consolidated summary of trials expiring today
    if (adminAlerts.length > 0) {
      const { data: adminProfiles } = await admin
        .from('profiles')
        .select('id')
        .eq('is_admin', true);

      if (adminProfiles && adminProfiles.length > 0) {
        const urgent = adminAlerts.filter(a => a.daysLeft <= 5);
        const title = urgent.length > 0
          ? `⚠️ ${urgent.length} centro${urgent.length > 1 ? 's' : ''} vence${urgent.length === 1 ? '' : 'n'} en ≤5 días`
          : `${adminAlerts.length} centro${adminAlerts.length > 1 ? 's' : ''} en prueba con aviso hoy`;
        const content = adminAlerts.map(a => `${a.name} — ${a.daysLeft}d restantes`).join(' · ');

        await Promise.all(
          adminProfiles.map(ap =>
            createNotification({
              userId: ap.id,
              type: 'trial_expiring',
              title,
              content,
              link: '/dashboard/admin',
            })
          )
        );
      }
    }

    return NextResponse.json({
      success: true,
      evaluated: (trialOrgs || []).length,
      notificationsSent,
      emailsSent,
    });
  } catch (err: any) {
    console.error('[trial-reminders] Unexpected error:', err);
    return NextResponse.json({ error: err.message || 'Unknown error' }, { status: 500 });
  }
}
