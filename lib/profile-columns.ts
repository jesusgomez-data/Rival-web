// Columnas de `profiles` que cualquier usuario puede leer.
// email, phone, birth_date y stripe_customer_id son privadas: la migración
// 20261022000200_profiles_private_columns.sql retira su SELECT al rol
// `authenticated`. El propio usuario las obtiene con fetchMyPrivateProfile().
// Si añades una columna nueva y pública a profiles, añádela aquí Y al GRANT
// de esa migración.
import type { SupabaseClient } from '@supabase/supabase-js';

export const PROFILE_PUBLIC_COLUMNS = 'id, username, full_name, avatar_url, bio, main_sport, level, gym_home, xp_points, created_at, updated_at, privacy_setting, cover_url, cover_position, subscription_tier, status, featured_rms, is_official, birth_date_public, power_stat, endurance_stat, agility_stat, consistency_stat, gender, location, website, is_admin, is_colaborador, account_type, sports_modalities, athlete_level, primary_discipline' as const;

export type MyPrivateProfile = { email: string | null; phone: string | null; birth_date: string | null };

/**
 * Datos privados del usuario con sesión. Usa la RPC get_my_private_profile
 * (tras la migración) y, si aún no existe, la lectura directa de antes.
 */
export async function fetchMyPrivateProfile(supabase: SupabaseClient, userId: string): Promise<MyPrivateProfile | null> {
    const { data, error } = await supabase.rpc('get_my_private_profile');
    if (!error && data) {
        const row = Array.isArray(data) ? data[0] : data;
        return row ? { email: row.email ?? null, phone: row.phone ?? null, birth_date: row.birth_date ?? null } : null;
    }
    const { data: direct } = await supabase.from('profiles').select('email, phone, birth_date').eq('id', userId).maybeSingle();
    return (direct as MyPrivateProfile) ?? null;
}
