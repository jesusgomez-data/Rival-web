import { createClient } from '@/utils/supabase/server';

export type AIFeature = 'coach' | 'coach_workout' | 'wod_generator';

export const COACH_DAILY_LIMITS = {
    MAX_QUESTIONS_PER_DAY: 5,
    MAX_WORKOUTS_PER_DAY: 1,
} as const;

/**
 * Checks if the authenticated user has already used an AI feature today.
 * If not, records the usage and returns allowed: true.
 * If yes, returns allowed: false without recording again.
 */
export async function checkAndRecordDailyUsage(feature: AIFeature, limit: number = 1): Promise<{
    allowed: boolean;
    userId: string | null;
}> {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { allowed: false, userId: null };

    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD

    // Check if already used today
    const { data: existing } = await supabase
        .from('ai_daily_usage')
        .select('id, usage_count')
        .eq('user_id', user.id)
        .eq('feature', feature)
        .eq('usage_date', today)
        .maybeSingle();

    if (existing) {
        const count = existing.usage_count || 1;
        if (count >= limit) {
            return { allowed: false, userId: user.id };
        }
        
        // update count
        await supabase.from('ai_daily_usage')
            .update({ usage_count: count + 1 })
            .eq('id', existing.id);
        
        return { allowed: true, userId: user.id };
    }

    // Record usage 
    await supabase.from('ai_daily_usage').insert({
        user_id: user.id,
        feature,
        usage_date: today,
        usage_count: 1
    });

    return { allowed: true, userId: user.id };
}

/**
 * Returns whether the user has already used the feature today (read-only check).
 */
export async function hasUsedToday(feature: AIFeature): Promise<boolean> {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return false;

    const today = new Date().toISOString().split('T')[0];
    const { data } = await supabase
        .from('ai_daily_usage')
        .select('id')
        .eq('user_id', user.id)
        .eq('feature', feature)
        .eq('usage_date', today)
        .maybeSingle();

    return !!data;
}

/**
 * Comprueba si el usuario tiene cuota disponible hoy SIN consumirla todavía.
 */
export async function canUseDailyFeature(feature: AIFeature, limit: number = 1): Promise<{
    allowed: boolean;
    used: number;
    remaining: number;
    userId: string | null;
}> {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { allowed: false, used: 0, remaining: 0, userId: null };

    const today = new Date().toISOString().split('T')[0];
    const { data: existing } = await supabase
        .from('ai_daily_usage')
        .select('usage_count')
        .eq('user_id', user.id)
        .eq('feature', feature)
        .eq('usage_date', today)
        .maybeSingle();

    const used = existing?.usage_count || 0;
    const remaining = Math.max(0, limit - used);
    return { allowed: used < limit, used, remaining, userId: user.id };
}

/**
 * Registra 1 uso exitoso de una feature de IA para hoy.
 */
export async function recordDailyUsage(feature: AIFeature): Promise<void> {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const today = new Date().toISOString().split('T')[0];
    const { data: existing } = await supabase
        .from('ai_daily_usage')
        .select('id, usage_count')
        .eq('user_id', user.id)
        .eq('feature', feature)
        .eq('usage_date', today)
        .maybeSingle();

    if (existing) {
        await supabase
            .from('ai_daily_usage')
            .update({ usage_count: (existing.usage_count || 1) + 1 })
            .eq('id', existing.id);
    } else {
        await supabase.from('ai_daily_usage').insert({
            user_id: user.id,
            feature,
            usage_date: today,
            usage_count: 1,
        });
    }
}
