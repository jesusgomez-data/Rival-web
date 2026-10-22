// Autorización de staff de un centro para server actions.
// SECURITY: las server actions son endpoints POST públicos. Toda acción que use
// el cliente admin (sin RLS) sobre datos de un centro debe pasar por aquí.
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { isUuid } from "@/lib/query-sanitize";

export type CenterLevel = 'owner' | 'admin' | 'head_coach' | 'coach';

const RANK: Record<CenterLevel, number> = { owner: 4, admin: 3, head_coach: 2, coach: 1 };

// Acepta el id de una organización o el de una sede (tabla centers) y devuelve
// el id de la organización propietaria.
export async function resolveOrganizationId(id: string): Promise<string | null> {
    if (!isUuid(id)) return null;
    const admin = createAdminClient();
    const { data: org } = await admin.from('organizations').select('id').eq('id', id).maybeSingle();
    if (org) return org.id;
    const { data: sede } = await admin.from('centers').select('organization_id').eq('id', id).maybeSingle();
    return sede?.organization_id ?? null;
}

export async function getCenterLevel(idOrSedeId: string, userId: string): Promise<CenterLevel | null> {
    const centerId = await resolveOrganizationId(idOrSedeId);
    if (!centerId) return null;
    const admin = createAdminClient();
    const [{ data: org }, { data: roleRow }] = await Promise.all([
        admin.from('organizations').select('owner_id, head_coach_id').eq('id', centerId).maybeSingle(),
        admin.from('center_roles').select('role').eq('organization_id', centerId).eq('user_id', userId).maybeSingle(),
    ]);
    if (!org) return null;
    if (org.owner_id === userId) return 'owner';
    const role = roleRow?.role as string | undefined;
    if (role === 'owner' || role === 'admin') return role as CenterLevel;
    if (org.head_coach_id === userId || role === 'head_coach') return 'head_coach';
    if (role === 'coach') return 'coach';
    return null;
}

/**
 * Devuelve el usuario si tiene al menos `minLevel` en el centro.
 * Uso: const auth = await requireCenterStaff(centerId); if ('error' in auth) return auth;
 */
export async function requireCenterStaff(centerId: string, minLevel: CenterLevel = 'coach') {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: 'No autenticado' } as const;
    const level = await getCenterLevel(centerId, user.id);
    if (!level || RANK[level] < RANK[minLevel]) return { error: 'No tienes permisos en este centro' } as const;
    return { user, level } as const;
}
