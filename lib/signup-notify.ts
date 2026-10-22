// SECURITY: fuera de 'use server' a propósito — como server action exportada,
// cualquiera podía llamarla sin sesión para inundar de notificaciones la cuenta
// oficial y registrar leads falsos en JGStudio Analytics.
import { createAdminClient } from '@/utils/supabase/admin'
import { createNotification } from '@/lib/notifications-server'
import { registrarLeadJGStudio } from '@/lib/analytics/jgstudio'

export async function notifyOfficialAccountOfSignup(fullName: string, username: string) {
    try {
        const admin = createAdminClient()
        const { data: official } = await admin
            .from('profiles')
            .select('id')
            .eq('username', 'rivalfit')
            .maybeSingle()
        if (!official) return

        await createNotification({
            userId: official.id,
            type: 'new_signup',
            title: '🎉 Nuevo usuario registrado',
            content: `${fullName} (@${username}) se acaba de unir a RIVAL FIT.`,
            link: `/dashboard/profile/${username}`,
        })

        // Registrar lead en JGStudio Analytics
        registrarLeadJGStudio().catch((e) => console.error('[registrarLeadJGStudio] error:', e))
    } catch (e) {
        console.error('[notifyOfficialAccountOfSignup] error:', e)
    }
}
