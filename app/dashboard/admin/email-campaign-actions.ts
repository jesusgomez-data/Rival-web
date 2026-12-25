'use server';

import { createClient } from '@supabase/supabase-js';
import { createClient as createServerClient } from '@/utils/supabase/server';
import { Resend } from 'resend';
import { isUserAdmin } from '@/utils/admin';
import { isProfessional } from '@/lib/professional-types';
import { broadcastNotifications } from '@/lib/notifications-server';
import { readFileSync } from 'fs';
import { join } from 'path';

// Embed the full RIVALFIT wordmark SVG as a data URI (works in all email clients)
const _logoSvgRaw = (() => {
    try {
        return readFileSync(join(process.cwd(), 'public', 'logo_transparent.svg'), 'utf-8');
    } catch {
        return null;
    }
})();
const LOGO_DATA_URI = _logoSvgRaw
    ? `data:image/svg+xml;base64,${Buffer.from(_logoSvgRaw).toString('base64')}`
    : null;

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export type EmailAudienceSegment =
    | 'users_all'
    | 'users_inactive'
    | 'users_pro'
    | 'orgs_all'
    | 'orgs_trial'
    | 'orgs_active'
    | 'orgs_professionals'
    | 'ecosystem_all'
    | 'custom';

export interface EmailRecipient {
    id: string;
    userId: string | null;
    email: string;
    name: string;
    kind: 'athlete' | 'center' | 'professional';
    meta: string;
}

export interface EmailAudienceDirectory {
    adminEmail: string;
    resendConfigured: boolean;
    counts: Record<Exclude<EmailAudienceSegment, 'custom'>, number>;
    recipients: EmailRecipient[];
    history: Array<{
        id: string;
        createdAt: string;
        subject: string;
        segment: string;
        sentCount: number;
        failedCount: number;
    }>;
}

function escapeHtml(str: string): string {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

function renderRivalEmailHtml(params: {
    recipientName: string;
    eyebrow: string;
    headline: string;
    bodyText: string;
    ctaLabel?: string;
    ctaUrl?: string;
}): string {
    const cleanName = params.recipientName?.trim() || 'Atleta';
    const personalizedHeadline = params.headline.replace(/\{\{\s*nombre\s*\}\}/gi, cleanName);
    const personalizedBody = params.bodyText.replace(/\{\{\s*nombre\s*\}\}/gi, cleanName);

    const safeEyebrow = escapeHtml(params.eyebrow || 'RIVALFIT · COMUNICADO OFICIAL');
    const safeHeadline = escapeHtml(personalizedHeadline);
    const paragraphsHtml = personalizedBody
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
        .map((p) => {
            const lines = p.split(/\n/).map((line) => {
                const bulletMatch = line.match(/^[•\-]\s+(.*)/);
                if (bulletMatch) {
                    // Bold the text before the first colon or period if it looks like a feature name
                    const content = escapeHtml(bulletMatch[1]);
                    const withBold = content.replace(/^([^.:,]{3,40})(?=\s+(con|—|-)|\s+renovad|\s+actualiz|\s+sincron|\s+integrad|\s+directa)/, '<strong>$1</strong>');
                    return `<li style="margin:0 0 10px 0;font-size:14px;line-height:1.65;color:#334155;">${withBold}</li>`;
                }
                return `<span style="display:block;margin:0 0 4px 0;font-size:15px;line-height:1.7;color:#334155;">${escapeHtml(line)}</span>`;
            });
            const hasBullets = lines.some((l) => l.startsWith('<li'));
            if (hasBullets) {
                return `<ul style="margin:0 0 20px 0;padding-left:20px;">${lines.join('')}</ul>`;
            }
            return `<p style="margin:0 0 18px 0;font-size:15px;line-height:1.7;color:#334155;">${lines.join('')}</p>`;
        })
        .join('');

    const safeCtaUrl = params.ctaUrl?.trim() ? escapeHtml(params.ctaUrl.trim()) : '';
    const safeCtaLabel = params.ctaLabel?.trim() ? escapeHtml(params.ctaLabel.trim()) : '';

    return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0;padding:0;background-color:#F1F5F9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F1F5F9;padding:32px 16px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FFFFFF;border-radius:16px;overflow:hidden;border:1px solid #E2E8F0;">
          <!-- Header -->
          <tr>
            <td style="background-color:#09090B;padding:20px 32px;border-bottom:3px solid #EF4444;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="vertical-align:middle;">
                    ${LOGO_DATA_URI
                        ? `<img src="${LOGO_DATA_URI}" alt="RivalFit" width="68" height="68" style="display:block;border:0;" />`
                        : `<span style="font-size:24px;font-weight:900;font-style:italic;letter-spacing:-1px;color:#FFFFFF;text-transform:uppercase;">RIVAL</span><span style="font-size:24px;font-weight:900;font-style:italic;letter-spacing:-1px;color:#EF4444;text-transform:uppercase;">FIT</span>`
                    }
                  </td>
                  <td align="right" style="vertical-align:middle;">
                    <span style="font-family:monospace;font-size:10px;font-weight:700;letter-spacing:1.5px;color:#A1A1AA;text-transform:uppercase;">${safeEyebrow}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding:36px 32px 28px 32px;">
              <h1 style="margin:0 0 20px 0;font-size:24px;line-height:1.25;font-weight:800;color:#0F172A;letter-spacing:-0.02em;">
                ${safeHeadline}
              </h1>
              ${paragraphsHtml}
              ${
                  safeCtaUrl && safeCtaLabel
                      ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:28px 0 8px 0;">
                <tr>
                  <td style="border-radius:10px;background-color:#DC2626;">
                    <a href="${safeCtaUrl}" target="_blank" style="display:inline-block;padding:14px 28px;font-size:13px;font-weight:800;letter-spacing:0.08em;text-transform:uppercase;color:#FFFFFF;text-decoration:none;">
                      ${safeCtaLabel} &rarr;
                    </a>
                  </td>
                </tr>
              </table>`
                      : ''
              }
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:20px 32px;background-color:#F8FAFC;border-top:1px solid #E2E8F0;">
              <p style="margin:0 0 8px 0;font-size:12px;line-height:1.6;color:#64748B;">
                Enviado por el equipo de <strong>RivalFit</strong> · <a href="https://rivalfit.app" style="color:#DC2626;text-decoration:none;">rivalfit.app</a>
              </p>
              <p style="margin:0;font-size:11px;line-height:1.5;color:#94A3B8;">
                Si no quieres recibir estos avisos, responde a este correo con el asunto «Baja».
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function collectFullRecipientPool() {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

    const [authUsersRes, profilesRes, orgsRes, recentWorkoutsRes] = await Promise.all([
        supabaseAdmin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
        supabaseAdmin.from('profiles').select('id, full_name, username, email, subscription_tier'),
        supabaseAdmin.from('organizations').select('id, name, email, owner_id, plan, subscription_status, center_type, city'),
        supabaseAdmin.from('workouts').select('user_id').gte('created_at', thirtyDaysAgo),
    ]);

    const authEmailMap = new Map<string, string>();
    for (const u of authUsersRes.data?.users || []) {
        if (u.id && u.email) {
            authEmailMap.set(u.id, u.email.trim().toLowerCase());
        }
    }

    const activeUserIds30d = new Set<string>(
        (recentWorkoutsRes.data || []).map((w: any) => w.user_id).filter(Boolean)
    );

    const profileMap = new Map<string, any>();
    for (const p of profilesRes.data || []) {
        profileMap.set(p.id, p);
    }

    // Build Athletes list (covering both profiles and auth.users)
    const athleteByEmail = new Map<string, EmailRecipient & { tier: string; active30d: boolean }>();
    const allUserIds = new Set<string>([...authEmailMap.keys(), ...profileMap.keys()]);

    for (const uid of allUserIds) {
        const p = profileMap.get(uid);
        const rawEmail = (authEmailMap.get(uid) || p?.email || '').trim().toLowerCase();
        if (!rawEmail || !rawEmail.includes('@')) continue;

        const name = p?.full_name || p?.username || rawEmail.split('@')[0];
        const tier = (p?.subscription_tier || 'free').toLowerCase();
        const active30d = activeUserIds30d.has(uid);

        athleteByEmail.set(rawEmail, {
            id: `user:${uid}`,
            userId: uid,
            email: rawEmail,
            name,
            kind: 'athlete',
            meta: `Atleta · Plan ${tier.toUpperCase()}`,
            tier,
            active30d,
        });
    }

    // Build Affiliated Centers & Professionals list
    const orgRecipients: Array<
        EmailRecipient & { status: string; plan: string; isProOrg: boolean }
    > = [];
    const seenOrgEmails = new Set<string>();

    for (const org of (orgsRes.data || []) as any[]) {
        const ownerEmail = org.owner_id ? authEmailMap.get(org.owner_id) || profileMap.get(org.owner_id)?.email : null;
        const rawEmail = String(org.email || ownerEmail || '').trim().toLowerCase();
        if (!rawEmail || !rawEmail.includes('@') || seenOrgEmails.has(`${rawEmail}::${org.id}`)) continue;
        seenOrgEmails.add(`${rawEmail}::${org.id}`);

        const proOrg = isProfessional(org.center_type);
        const status = (org.subscription_status || 'free').toLowerCase();
        const plan = (org.plan || 'free').toLowerCase();

        orgRecipients.push({
            id: `org:${org.id}`,
            userId: org.owner_id || null,
            email: rawEmail,
            name: org.name || 'Centro afiliado',
            kind: proOrg ? 'professional' : 'center',
            meta: `${proOrg ? 'Profesional' : 'Centro'} · Plan ${plan.toUpperCase()} (${status})${org.city ? ` · ${org.city}` : ''}`,
            status,
            plan,
            isProOrg: proOrg,
        });
    }

    return {
        athletes: Array.from(athleteByEmail.values()),
        orgs: orgRecipients,
    };
}

function filterBySegment(
    segment: Exclude<EmailAudienceSegment, 'custom'>,
    pool: Awaited<ReturnType<typeof collectFullRecipientPool>>
): EmailRecipient[] {
    const dedupeByEmail = (items: EmailRecipient[]) => {
        const map = new Map<string, EmailRecipient>();
        for (const item of items) {
            if (!map.has(item.email)) map.set(item.email, item);
        }
        return Array.from(map.values());
    };

    switch (segment) {
        case 'users_all':
            return dedupeByEmail(pool.athletes);
        case 'users_inactive':
            return dedupeByEmail(pool.athletes.filter((a) => !a.active30d));
        case 'users_pro':
            return dedupeByEmail(pool.athletes.filter((a) => a.tier === 'premium' || a.tier === 'elite'));
        case 'orgs_all':
            return dedupeByEmail(pool.orgs);
        case 'orgs_trial':
            return dedupeByEmail(pool.orgs.filter((o) => o.status === 'trial'));
        case 'orgs_active':
            return dedupeByEmail(pool.orgs.filter((o) => o.status === 'active'));
        case 'orgs_professionals':
            return dedupeByEmail(pool.orgs.filter((o) => o.isProOrg));
        case 'ecosystem_all':
            return dedupeByEmail([...pool.orgs, ...pool.athletes]);
    }
}

export async function getAdminEmailDirectory(): Promise<EmailAudienceDirectory> {
    if (!(await isUserAdmin())) throw new Error('Unauthorized');

    const serverSupabase = await createServerClient();
    const { data: { user } } = await serverSupabase.auth.getUser();

    const [pool, logsRes] = await Promise.all([
        collectFullRecipientPool(),
        supabaseAdmin
            .from('admin_audit_logs')
            .select('id, created_at, details')
            .eq('action_type', 'send_email_campaign')
            .order('created_at', { ascending: false })
            .limit(25),
    ]);

    const segments: Array<Exclude<EmailAudienceSegment, 'custom'>> = [
        'users_all',
        'users_inactive',
        'users_pro',
        'orgs_all',
        'orgs_trial',
        'orgs_active',
        'orgs_professionals',
        'ecosystem_all',
    ];

    const counts = {} as Record<Exclude<EmailAudienceSegment, 'custom'>, number>;
    for (const seg of segments) {
        counts[seg] = filterBySegment(seg, pool).length;
    }

    // Combined selectable recipients for custom picker (orgs first, then athletes)
    const combined: EmailRecipient[] = [
        ...pool.orgs.map(({ status, plan, isProOrg, ...rest }) => rest),
        ...pool.athletes.map(({ tier, active30d, ...rest }) => rest),
    ];

    const history = (logsRes.data || []).map((row: any) => ({
        id: row.id,
        createdAt: row.created_at,
        subject: row.details?.subject || 'Campaña por correo',
        segment: row.details?.segment || 'users_all',
        sentCount: Number(row.details?.sentCount || 0),
        failedCount: Number(row.details?.failedCount || 0),
    }));

    return {
        adminEmail: user?.email || '',
        resendConfigured: Boolean(process.env.RESEND_API_KEY),
        counts,
        recipients: combined,
        history,
    };
}

export async function sendAdminEmailCampaign(input: {
    mode: 'test' | 'campaign';
    testEmail?: string;
    segment: EmailAudienceSegment;
    selectedIds?: string[];
    extraEmails?: string;
    subject: string;
    eyebrow: string;
    headline: string;
    bodyText: string;
    ctaLabel?: string;
    ctaUrl?: string;
    alsoSendInAppNotification?: boolean;
}) {
    if (!(await isUserAdmin())) throw new Error('Unauthorized');

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
        return { error: 'RESEND_API_KEY no está configurada en las variables de entorno del servidor.' };
    }

    const cleanSubject = input.subject.trim();
    const cleanHeadline = input.headline.trim();
    const cleanBody = input.bodyText.trim();

    if (!cleanSubject || !cleanHeadline || !cleanBody) {
        return { error: 'El asunto, el titular y el mensaje son obligatorios.' };
    }

    const resend = new Resend(apiKey);
    const fromAddress = 'RivalFit <notifications@rivalfit.app>';

    // 1. TEST EMAIL MODE (single preview email to CEO)
    if (input.mode === 'test') {
        const target = (input.testEmail || '').trim().toLowerCase();
        if (!target || !target.includes('@')) {
            return { error: 'Introduce un correo de prueba válido.' };
        }

        const html = renderRivalEmailHtml({
            recipientName: 'Jesus (Vista Previa CEO)',
            eyebrow: input.eyebrow,
            headline: cleanHeadline,
            bodyText: cleanBody,
            ctaLabel: input.ctaLabel,
            ctaUrl: input.ctaUrl,
        });

        const { error } = await resend.emails.send({
            from: fromAddress,
            to: [target],
            subject: `[PRUEBA] ${cleanSubject}`,
            html,
        });

        if (error) {
            return { error: `Error de Resend: ${error.message}` };
        }

        return {
            success: true,
            sentCount: 1,
            failedCount: 0,
            inAppSent: 0,
        };
    }

    // 2. CAMPAIGN MODE
    const pool = await collectFullRecipientPool();
    let targets: EmailRecipient[] = [];

    if (input.segment === 'custom') {
        const idSet = new Set(input.selectedIds || []);
        const allItems = [...pool.orgs, ...pool.athletes];
        const byEmail = new Map<string, EmailRecipient>();

        for (const item of allItems) {
            if (idSet.has(item.id) && !byEmail.has(item.email)) {
                byEmail.set(item.email, item);
            }
        }

        if (input.extraEmails?.trim()) {
            const extras = input.extraEmails
                .split(/[,;\s]+/)
                .map((s) => s.trim().toLowerCase())
                .filter((s) => s.includes('@'));
            for (const mail of extras) {
                if (!byEmail.has(mail)) {
                    byEmail.set(mail, {
                        id: `manual:${mail}`,
                        userId: null,
                        email: mail,
                        name: mail.split('@')[0],
                        kind: 'athlete',
                        meta: 'Manual',
                    });
                }
            }
        }

        targets = Array.from(byEmail.values());
    } else {
        targets = filterBySegment(input.segment, pool);
    }

    // Filtrar emails con formato inválido o dominios ficticios de prueba (example.com, test.com, etc.)
    // para que no rompan resend.batch.send() ni ensucien el contador de fallidos.
    const validEmailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const blockedDomains = new Set(['example.com', 'example.org', 'example.net', 'test.com', 'localhost', 'invalid']);
    const validTargets = targets.filter((t) => {
        const clean = (t.email || '').trim().toLowerCase();
        if (!validEmailRegex.test(clean)) return false;
        const domain = clean.split('@')[1] || '';
        return !blockedDomains.has(domain);
    });

    if (validTargets.length === 0) {
        return { error: 'No hay destinatarios con correo válido en el segmento seleccionado.' };
    }

    let sentCount = 0;
    let failedCount = 0;
    const batchSize = 50;
    const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

    for (let i = 0; i < validTargets.length; i += batchSize) {
        const chunk = validTargets.slice(i, i + batchSize);
        const batchPayload = chunk.map((recipient) => ({
            from: fromAddress,
            to: [recipient.email.trim()],
            subject: cleanSubject,
            html: renderRivalEmailHtml({
                recipientName: recipient.name,
                eyebrow: input.eyebrow,
                headline: cleanHeadline,
                bodyText: cleanBody,
                ctaLabel: input.ctaLabel,
                ctaUrl: input.ctaUrl,
            }),
        }));

        try {
            const { error } = await resend.batch.send(batchPayload);
            if (error) {
                console.error('[sendAdminEmailCampaign] batch error, falling back to throttled individual:', error);
                // Resend limita a 2 req/seg en envíos individuales: enviar con pausa para evitar 429 Too Many Requests
                for (const msg of batchPayload) {
                    let res = await resend.emails.send(msg);
                    if (res.error && String(res.error.message || '').toLowerCase().includes('rate')) {
                        await sleep(1100);
                        res = await resend.emails.send(msg);
                    }
                    if (!res.error) sentCount++;
                    else failedCount++;
                    await sleep(550);
                }
            } else {
                sentCount += chunk.length;
            }
        } catch (err) {
            console.error('[sendAdminEmailCampaign] exception:', err);
            failedCount += chunk.length;
        }

        if (i + batchSize < validTargets.length) {
            await sleep(600);
        }
    }

    // Optional simultaneous in-app + push notification
    let inAppSent = 0;
    if (input.alsoSendInAppNotification) {
        const uniqueUserIds = Array.from(
            new Set(targets.map((t) => t.userId).filter((uid): uid is string => Boolean(uid)))
        );
        if (uniqueUserIds.length > 0) {
            const notifications = uniqueUserIds.map((uid) => ({
                user_id: uid,
                type: 'official_announcement',
                title: cleanSubject,
                content: cleanBody.slice(0, 280),
                link: input.ctaUrl?.trim() || '/dashboard',
                is_read: false,
            }));
            for (let i = 0; i < notifications.length; i += 200) {
                const slice = notifications.slice(i, i + 200);
                await supabaseAdmin.from('notifications').insert(slice);
                broadcastNotifications(slice).catch(() => {});
            }
            inAppSent = uniqueUserIds.length;
        }
    }

    // Audit log for campaign history
    const serverSupabase = await createServerClient();
    const { data: { user } } = await serverSupabase.auth.getUser();
    await supabaseAdmin.from('admin_audit_logs').insert({
        admin_id: user?.id || null,
        action_type: 'send_email_campaign',
        target_type: 'email_campaign',
        target_id: input.segment,
        details: {
            subject: cleanSubject,
            segment: input.segment,
            sentCount,
            failedCount,
            inAppSent,
        },
    });

    return {
        success: true,
        sentCount,
        failedCount,
        inAppSent,
    };
}
