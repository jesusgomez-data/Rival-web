// Suma XP a un perfil — SOLO servidor (sin 'use server': no es invocable desde el cliente).
//
// Antes cada server action llamaba supabase.rpc('increment_xp') con el cliente
// del usuario. En producción esa RPC fallaba siempre (PGRST203: hay dos
// versiones con los mismos parámetros en distinto orden), así que nadie
// recibía XP. Además, al poder llamarla cualquier usuario, cualquiera podía
// darse XP ilimitado. Se usa el cliente admin y, si la RPC falla, una
// actualización directa.
import { createAdminClient } from "@/utils/supabase/admin";

export async function awardXp(profileId: string, amount: number) {
    const value = Math.round(Number(amount) || 0);
    if (!profileId || value === 0) return;
    const admin = createAdminClient();

    const { error } = await admin.rpc('increment_xp', { amount: value, profile_id: profileId });
    if (!error) return;

    const { data: profile } = await admin.from('profiles').select('xp_points').eq('id', profileId).maybeSingle();
    if (!profile) return;
    const { error: updateError } = await admin
        .from('profiles')
        .update({ xp_points: (profile.xp_points || 0) + value })
        .eq('id', profileId);
    if (updateError) console.error('[awardXp] No se pudo sumar XP:', updateError.message);
}
