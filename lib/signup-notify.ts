// SECURITY: fuera de 'use server' a propósito — como server action exportada,
// cualquiera podía llamarla sin sesión para inundar de notificaciones la cuenta
// oficial y registrar leads falsos en JGStudio Analytics.
import { Resend } from 'resend'
import { createAdminClient } from '@/utils/supabase/admin'
import { createNotification } from '@/lib/notifications-server'
import { registrarLeadJGStudio } from '@/lib/analytics/jgstudio'

const CEO_ALERT_EMAILS = ['jesusgomez.s@hotmail.com']
const ADMIN_NOTIFY_EMAILS = ['jesusgomez.s@hotmail.com', 'rival.app.official@gmail.com']
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'https://rivalfit.app'

function escapeHtml(value: string): string {
    return String(value || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
}

async function getAdminRecipientUserIds(): Promise<string[]> {
    const admin = createAdminClient()
    const ids = new Set<string>()

    const [{ data: byUsername }, { data: byEmail }] = await Promise.all([
        admin.from('profiles').select('id').eq('username', 'rivalfit').maybeSingle(),
        admin.from('profiles').select('id').in('email', ADMIN_NOTIFY_EMAILS),
    ])

    if (byUsername?.id) ids.add(byUsername.id)
    for (const row of byEmail || []) {
        if (row?.id) ids.add(row.id)
    }

    // Fallback: si el email del CEO no está copiado en profiles.email, buscarlo en auth.users
    if (ids.size <= 1) {
        try {
            const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 200 })
            for (const u of list?.users || []) {
                if (u.email && ADMIN_NOTIFY_EMAILS.includes(u.email.toLowerCase())) {
                    ids.add(u.id)
                }
            }
        } catch (err) {
            console.warn('[signup-notify] auth.admin.listUsers fallback failed:', err)
        }
    }

    return Array.from(ids)
}

async function sendCEOAlertEmail(params: {
    subject: string
    eyebrow: string
    headline: string
    rows: Array<{ label: string; value: string }>
    ctaLabel: string
    ctaUrl: string
}) {
    const apiKey = process.env.RESEND_API_KEY
    if (!apiKey) return

    const resend = new Resend(apiKey)
    const rowsHtml = params.rows
        .filter((r) => r.value)
        .map(
            (r) => `
            <tr>
                <td style="padding:10px 0;border-bottom:1px solid #e4e4e7;color:#71717a;font-size:12px;font-weight:700;text-transform:uppercase;letter-spacing:0.08em;width:130px;">${escapeHtml(r.label)}</td>
                <td style="padding:10px 0;border-bottom:1px solid #e4e4e7;color:#09090b;font-size:14px;font-weight:600;">${escapeHtml(r.value)}</td>
            </tr>`
        )
        .join('')

    const html = `<!DOCTYPE html>
<html lang="es"><body style="margin:0;padding:24px;background:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
  <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e4e4e7;border-radius:12px;overflow:hidden;">
    <div style="background:#09090b;padding:20px 24px;border-bottom:3px solid #dc2626;display:flex;justify-content:space-between;align-items:center;">
      <span style="color:#ffffff;font-weight:900;font-style:italic;letter-spacing:0.06em;font-size:18px;">RIVAL<span style="color:#dc2626;">FIT</span></span>
      <span style="color:#a1a1aa;font-size:11px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;">${escapeHtml(params.eyebrow)}</span>
    </div>
    <div style="padding:28px 24px;">
      <h1 style="margin:0 0 18px 0;font-size:20px;line-height:1.25;color:#09090b;">${escapeHtml(params.headline)}</h1>
      <table style="width:100%;border-collapse:collapse;margin-bottom:24px;">${rowsHtml}</table>
      <a href="${escapeHtml(params.ctaUrl)}" style="display:inline-block;background:#dc2626;color:#ffffff;text-decoration:none;font-weight:800;font-size:12px;letter-spacing:0.1em;text-transform:uppercase;padding:12px 22px;border-radius:8px;">
        ${escapeHtml(params.ctaLabel)}
      </a>
    </div>
    <div style="background:#fafafa;border-top:1px solid #e4e4e7;padding:14px 24px;color:#71717a;font-size:11px;">
      Alerta automática de <strong>Rival Command</strong> · rivalfit.app
    </div>
  </div>
</body></html>`

    try {
        await resend.emails.send({
            from: 'Rival Command <notifications@rivalfit.app>',
            to: CEO_ALERT_EMAILS,
            subject: params.subject,
            html,
        })
    } catch (err) {
        console.error('[signup-notify] Resend CEO alert failed:', err)
    }
}

export async function notifyOfficialAccountOfSignup(
    fullName: string,
    username: string,
    email?: string | null,
    provider: 'email' | 'google' = 'email'
) {
    try {
        const cleanName = (fullName || '').trim() || username || 'Nuevo atleta'
        const cleanUser = (username || '').trim() || 'atleta'
        const recipientIds = await getAdminRecipientUserIds()

        await Promise.all(
            recipientIds.map((userId) =>
                createNotification({
                    userId,
                    type: 'new_signup',
                    title: 'Nuevo atleta en RivalFit',
                    content: `${cleanName} (@${cleanUser}) se acaba de registrar.`,
                    link: '/dashboard/admin',
                })
            )
        )

        await sendCEOAlertEmail({
            subject: `Nuevo atleta en RivalFit: ${cleanName} (@${cleanUser})`,
            eyebrow: 'ALTA DE ATLETA · RIVAL COMMAND',
            headline: `${cleanName} se acaba de registrar en RivalFit`,
            rows: [
                { label: 'Atleta', value: cleanName },
                { label: 'Usuario', value: `@${cleanUser}` },
                { label: 'Email', value: email || '—' },
                { label: 'Canal', value: provider === 'google' ? 'Google OAuth' : 'Registro email' },
                { label: 'Fecha', value: new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid' }) },
            ],
            ctaLabel: 'Ver en Rival Command →',
            ctaUrl: `${APP_URL}/dashboard/admin`,
        })

        // Registrar lead en JGStudio Analytics
        registrarLeadJGStudio().catch((e) => console.error('[registrarLeadJGStudio] error:', e))
    } catch (e) {
        console.error('[notifyOfficialAccountOfSignup] error:', e)
    }
}

export async function notifyCEOOfNewCenter(params: {
    centerName: string
    centerType?: string | null
    ownerName?: string | null
    email?: string | null
    city?: string | null
    country?: string | null
    plan?: string | null
    organizationId?: string | null
    isProfessional?: boolean
}) {
    try {
        const kindLabel = params.isProfessional ? 'Profesional' : 'Centro / Box'
        const location = [params.city, params.country].filter(Boolean).join(', ') || 'Sin ubicación'
        const planLabel = (params.plan || 'free').toUpperCase()
        const recipientIds = await getAdminRecipientUserIds()

        await Promise.all(
            recipientIds.map((userId) =>
                createNotification({
                    userId,
                    type: 'new_center',
                    title: `Nuevo ${kindLabel} en RivalFit`,
                    content: `${params.centerName} (${location} · Plan ${planLabel}) se acaba de dar de alta.`,
                    link: '/dashboard/admin',
                })
            )
        )

        await sendCEOAlertEmail({
            subject: `Nuevo ${kindLabel} en RivalFit: ${params.centerName}`,
            eyebrow: `ALTA B2B (${kindLabel.toUpperCase()}) · RIVAL COMMAND`,
            headline: `${params.centerName} se ha dado de alta en RivalFit`,
            rows: [
                { label: 'Organización', value: params.centerName },
                { label: 'Tipo', value: `${kindLabel}${params.centerType ? ` (${params.centerType})` : ''}` },
                { label: 'Responsable', value: params.ownerName || '—' },
                { label: 'Email', value: params.email || '—' },
                { label: 'Ubicación', value: location },
                { label: 'Plan inicial', value: planLabel },
                { label: 'Fecha', value: new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid' }) },
            ],
            ctaLabel: 'Gestionar en Rival Command →',
            ctaUrl: `${APP_URL}/dashboard/admin`,
        })

        registrarLeadJGStudio().catch((e) => console.error('[registrarLeadJGStudio] error:', e))
    } catch (e) {
        console.error('[notifyCEOOfNewCenter] error:', e)
    }
}

export async function notifyCEOOfCenterPayment(params: {
    centerName: string
    plan: string
    amount: number
    currency?: string | null
    organizationId?: string | null
    kind?: 'upgrade' | 'renewal'
}) {
    try {
        const cur = (params.currency || 'eur').toUpperCase()
        const symbol = cur === 'EUR' ? '€' : cur === 'USD' ? '$' : `${cur} `
        const amountFormatted = `${symbol}${Number(params.amount || 0).toFixed(2)}`
        const planLabel = (params.plan || 'pro').toUpperCase()
        const isRenewal = params.kind === 'renewal'
        const title = isRenewal ? 'Renovación de centro pagada' : 'Nuevo pago de centro recibido'
        const content = `${params.centerName} pagó ${amountFormatted} · Plan ${planLabel}${isRenewal ? ' (renovación)' : ''}.`

        const recipientIds = await getAdminRecipientUserIds()

        await Promise.all(
            recipientIds.map((userId) =>
                createNotification({
                    userId,
                    type: 'center_payment',
                    title,
                    content,
                    link: '/dashboard/admin',
                })
            )
        )

        await sendCEOAlertEmail({
            subject: `${isRenewal ? 'Renovación' : 'Pago recibido'}: ${params.centerName} (${amountFormatted})`,
            eyebrow: 'INGRESO B2B · RIVAL COMMAND',
            headline: `${params.centerName} ha completado un pago de ${amountFormatted}`,
            rows: [
                { label: 'Centro', value: params.centerName },
                { label: 'Plan', value: planLabel },
                { label: 'Importe', value: amountFormatted },
                { label: 'Concepto', value: isRenewal ? 'Renovación de suscripción' : 'Alta / Upgrade de plan' },
                { label: 'Fecha', value: new Date().toLocaleString('es-ES', { timeZone: 'Europe/Madrid' }) },
            ],
            ctaLabel: 'Ver ingresos en Rival Command →',
            ctaUrl: `${APP_URL}/dashboard/admin`,
        })
    } catch (e) {
        console.error('[notifyCEOOfCenterPayment] error:', e)
    }
}
