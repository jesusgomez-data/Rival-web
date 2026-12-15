'use server'
import { requireCenterStaff } from "@/lib/center-auth";
import { createAdminClient } from "@/utils/supabase/admin";
import { revalidatePath } from "next/cache";

export type Coupon = {
    id: string;
    organization_id: string;
    code: string;
    discount_type: 'percent' | 'fixed';
    discount_value: number;
    max_uses: number | null;
    uses_count: number;
    expires_at: string | null;
    is_active: boolean;
    created_at: string;
};

export async function getCoupons(centerId: string): Promise<Coupon[]> {
    const auth = await requireCenterStaff(centerId);
    if ('error' in auth) return [];
    const admin = createAdminClient();
    const { data } = await admin
        .from('coupons')
        .select('*')
        .eq('organization_id', centerId)
        .order('created_at', { ascending: false });
    return (data as Coupon[]) || [];
}

export async function createCoupon(
    centerId: string,
    input: {
        code: string;
        discount_type: 'percent' | 'fixed';
        discount_value: number;
        max_uses?: number | null;
        expires_at?: string | null;
    }
) {
    const auth = await requireCenterStaff(centerId, 'head_coach');
    if ('error' in auth) return { error: auth.error };

    const code = input.code.trim().toUpperCase();
    if (!code) return { error: 'El código no puede estar vacío.' };
    if (input.discount_type === 'percent' && (input.discount_value <= 0 || input.discount_value > 100)) {
        return { error: 'El descuento porcentual debe ser entre 1 y 100.' };
    }
    if (input.discount_value <= 0) return { error: 'El valor del descuento debe ser mayor que 0.' };

    const admin = createAdminClient();
    const { error } = await admin.from('coupons').insert({
        organization_id: centerId,
        code,
        discount_type: input.discount_type,
        discount_value: input.discount_value,
        max_uses: input.max_uses || null,
        expires_at: input.expires_at || null,
        is_active: true,
    });

    if (error) {
        if (error.code === '23505') return { error: `El código "${code}" ya existe en este centro.` };
        return { error: error.message };
    }

    revalidatePath(`/dashboard/gyms/${centerId}/memberships`);
    return { success: true };
}

export async function toggleCoupon(centerId: string, couponId: string, is_active: boolean) {
    const auth = await requireCenterStaff(centerId, 'head_coach');
    if ('error' in auth) return { error: auth.error };
    const admin = createAdminClient();
    const { error } = await admin
        .from('coupons')
        .update({ is_active })
        .eq('id', couponId)
        .eq('organization_id', centerId);
    if (error) return { error: error.message };
    revalidatePath(`/dashboard/gyms/${centerId}/memberships`);
    return { success: true };
}

export async function deleteCoupon(centerId: string, couponId: string) {
    const auth = await requireCenterStaff(centerId, 'head_coach');
    if ('error' in auth) return { error: auth.error };
    const admin = createAdminClient();
    const { error } = await admin
        .from('coupons')
        .delete()
        .eq('id', couponId)
        .eq('organization_id', centerId);
    if (error) return { error: error.message };
    revalidatePath(`/dashboard/gyms/${centerId}/memberships`);
    return { success: true };
}

export async function validateCoupon(
    centerId: string,
    code: string,
    originalPrice: number
): Promise<{ valid: boolean; discount?: number; finalPrice?: number; error?: string }> {
    const admin = createAdminClient();
    const { data } = await admin
        .from('coupons')
        .select('*')
        .eq('organization_id', centerId)
        .eq('code', code.trim().toUpperCase())
        .eq('is_active', true)
        .single();

    if (!data) return { valid: false, error: 'Código de descuento no válido.' };

    const coupon = data as Coupon;

    if (coupon.expires_at && new Date(coupon.expires_at) < new Date()) {
        return { valid: false, error: 'Este cupón ha expirado.' };
    }

    if (coupon.max_uses !== null && coupon.uses_count >= coupon.max_uses) {
        return { valid: false, error: 'Este cupón ha alcanzado el límite de usos.' };
    }

    const discount = coupon.discount_type === 'percent'
        ? Math.round(originalPrice * (coupon.discount_value / 100) * 100) / 100
        : Math.min(coupon.discount_value, originalPrice);

    const finalPrice = Math.max(0, originalPrice - discount);
    return { valid: true, discount, finalPrice };
}

export async function applyCouponUse(centerId: string, code: string) {
    const admin = createAdminClient();
    const { data } = await admin
        .from('coupons')
        .select('id, uses_count')
        .eq('organization_id', centerId)
        .eq('code', code.trim().toUpperCase())
        .single();
    if (!data) return;
    await admin
        .from('coupons')
        .update({ uses_count: data.uses_count + 1 })
        .eq('id', data.id);
}
