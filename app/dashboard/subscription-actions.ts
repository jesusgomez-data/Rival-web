'use server';

import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';

export async function savePushSubscription(subscription: any) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user || !subscription?.endpoint) return { error: 'Unauthorized' };

    try {
        const admin = createAdminClient();

        // 1. Purge any previous accounts linked to this exact device endpoint
        // to prevent cross-account push notification leaks on shared/multi-login devices
        await admin
            .from('push_subscriptions')
            .delete()
            .eq('endpoint', subscription.endpoint)
            .neq('user_id', user.id);

        // 2. Upsert the push subscription exclusively for the active user
        const { error } = await admin
            .from('push_subscriptions')
            .upsert({
                user_id: user.id,
                endpoint: subscription.endpoint,
                p256dh: subscription.keys?.p256dh,
                auth: subscription.keys?.auth,
                updated_at: new Date().toISOString()
            }, { onConflict: 'user_id, endpoint' });

        if (error) {
            console.error('Error saving push subscription:', error);
            return { error: error.message };
        }

        return { success: true };
    } catch (err: any) {
        console.error('Push subscription save exception:', err);
        return { error: err.message };
    }
}

export async function removePushSubscription(endpoint?: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: 'Unauthorized' };

    try {
        const admin = createAdminClient();

        if (endpoint) {
            // Delete this specific device endpoint from the push subscriptions table
            await admin
                .from('push_subscriptions')
                .delete()
                .eq('endpoint', endpoint);
        } else {
            // Delete all push subscriptions for this user
            await admin
                .from('push_subscriptions')
                .delete()
                .eq('user_id', user.id);
        }

        return { success: true };
    } catch (err: any) {
        console.error('Push subscription remove exception:', err);
        return { error: err.message };
    }
}
