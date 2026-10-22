// Envío de notificaciones — SOLO para código de servidor.
//
// SECURITY: este módulo NO lleva 'use server' a propósito. Antes vivía en
// app/dashboard/notifications-actions.ts y, al ser una server action exportada
// e importada desde un componente cliente, cualquiera (incluso sin sesión)
// podía invocarla y enviar notificaciones/push con títulos y enlaces
// arbitrarios a cualquier usuario. Importarlo solo desde server actions,
// route handlers o crons, que hacen su propia autorización.
import { createAdminClient } from "@/utils/supabase/admin";
import { sendPushNotificationImpl } from "@/utils/web-push-service";

// Broadcasts already-inserted notification rows for instant delivery (bypasses postgres_changes replication delay)
export async function broadcastNotifications(rows: { user_id: string }[]) {
    const broadcastClient = createAdminClient();
    await Promise.all(
        rows
            .filter(r => r.user_id)
            .map(r =>
                broadcastClient
                    .channel(`notifications-live-${r.user_id}`)
                    .send({ type: 'broadcast', event: 'new_notification', payload: r })
                    .catch(() => {})
            )
    );
}

export async function createNotification({ userId, type, title, content, link }: {
    userId: string,
    type: string,
    title: string,
    content?: string,
    link?: string
}) {
    const adminSupabase = createAdminClient();
    const { data: insertData, error } = await adminSupabase
        .from('notifications')
        .insert({
            user_id: userId,
            type,
            title,
            content,
            link
        })
        .select();

    if (error) {
        console.error(`[createNotification] Database error:`, error);
        return { error: error.message };
    }

    const inserted = insertData?.[0];

    // Broadcast to user's realtime channel for INSTANT delivery
    if (inserted) {
        adminSupabase
            .channel(`notifications-live-${userId}`)
            .send({
                type: 'broadcast',
                event: 'new_notification',
                payload: inserted,
            })
            .catch(() => {}); // fire-and-forget
    }

    // Send Push Notification (background, no await)
    sendPushNotificationImpl(userId, title, content || '', link || '/', type)
        .catch(err => console.error("Failed to send push:", err));

    return { success: true };
}
