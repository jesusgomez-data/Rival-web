/**
 * RIVAL FIT — Matriz Estricta de Membresías y Permisos de Centros (2026)
 * Single Source of Truth para límites y funcionalidades por plan.
 */

export type CenterPlanId = 'free' | 'starter' | 'pro' | 'elite';

export interface PlanConfig {
  id: CenterPlanId;
  code: string;
  name: string;
  priceUSD: number;
  maxMembers: number;
  maxClassesPerWeek: number;
  badge: string | null;
  features: {
    checkinQr: boolean;
    athletePwa: boolean;
    communityFeed: boolean;
    onlineBillingStripe: boolean;
    storeAndInventory: boolean;
    pushNotifications: boolean;
    aiWodBasic: boolean;
    aiWodPro: boolean;
    boxTvArena: boolean;
    churnRadar: boolean;
    advancedAnalytics: boolean;
    multiSede: boolean;
    whiteLabel: boolean;
    apiAccess: boolean;
  };
}

export const CENTER_TIER_MATRIX: Record<CenterPlanId, PlanConfig> = {
  free: {
    id: 'free',
    code: 'TIER // 01',
    name: 'Free',
    priceUSD: 0,
    maxMembers: 20,
    maxClassesPerWeek: 5,
    badge: 'LANZAMIENTO',
    features: {
      checkinQr: true,
      athletePwa: true,
      communityFeed: true,
      onlineBillingStripe: false,
      storeAndInventory: false,
      pushNotifications: false,
      aiWodBasic: false,
      aiWodPro: false,
      boxTvArena: false,
      churnRadar: false,
      advancedAnalytics: false,
      multiSede: false,
      whiteLabel: false,
      apiAccess: false,
    },
  },
  starter: {
    id: 'starter',
    code: 'TIER // 02',
    name: 'Starter',
    priceUSD: 29,
    maxMembers: 80,
    maxClassesPerWeek: Infinity,
    badge: 'CRECIMIENTO',
    features: {
      checkinQr: true,
      athletePwa: true,
      communityFeed: true,
      onlineBillingStripe: true,
      storeAndInventory: true,
      pushNotifications: true,
      aiWodBasic: true,
      aiWodPro: false,
      boxTvArena: false,
      churnRadar: false,
      advancedAnalytics: false,
      multiSede: false,
      whiteLabel: false,
      apiAccess: false,
    },
  },
  pro: {
    id: 'pro',
    code: 'TIER // 03 · PRO',
    name: 'Pro',
    priceUSD: 59,
    maxMembers: 200,
    maxClassesPerWeek: Infinity,
    badge: 'MÁS ELEGIDO',
    features: {
      checkinQr: true,
      athletePwa: true,
      communityFeed: true,
      onlineBillingStripe: true,
      storeAndInventory: true,
      pushNotifications: true,
      aiWodBasic: true,
      aiWodPro: true,
      boxTvArena: true,
      churnRadar: true,
      advancedAnalytics: true,
      multiSede: false,
      whiteLabel: false,
      apiAccess: false,
    },
  },
  elite: {
    id: 'elite',
    code: 'TIER // 04 · ELITE',
    name: 'Elite',
    priceUSD: 99,
    maxMembers: Infinity,
    maxClassesPerWeek: Infinity,
    badge: 'MULTI-SEDE',
    features: {
      checkinQr: true,
      athletePwa: true,
      communityFeed: true,
      onlineBillingStripe: true,
      storeAndInventory: true,
      pushNotifications: true,
      aiWodBasic: true,
      aiWodPro: true,
      boxTvArena: true,
      churnRadar: true,
      advancedAnalytics: true,
      multiSede: true,
      whiteLabel: true,
      apiAccess: true,
    },
  },
};

/**
 * Normaliza y obtiene la configuración del plan de un centro.
 * Mantiene compatibilidad histórica con el alias `enterprise` -> `elite`.
 */
export function getCenterPlanConfig(planId?: string | null): PlanConfig {
  const raw = planId?.trim().toLowerCase() || 'free';
  const normalized = (raw === 'enterprise' ? 'elite' : raw) as CenterPlanId;
  return CENTER_TIER_MATRIX[normalized] || CENTER_TIER_MATRIX.free;
}

/**
 * Determina el plan inicial asignado a una nueva organización durante sus
 * 2 meses de prueba gratuita (`subscription_status = 'trial'`).
 * - Si el usuario entra por la oferta de lanzamiento ("2 meses gratis / acceso completo",
 *   que envía `free` o vacío), se le asigna `pro` (`pt_pro` para profesionales) durante
 *   la prueba para que pueda experimentar todas las funciones clave antes de decidir.
 * - Si seleccionó explícitamente un tier concreto (`starter`, `pro`, `elite`), se respeta.
 */
export function resolveInitialCenterPlan(
  requestedPlan?: string | null,
  isProfessionalCenter = false
): string {
  const raw = requestedPlan?.trim().toLowerCase() || '';
  if (isProfessionalCenter) {
    if (raw === 'pt_elite' || raw === 'elite') return 'pt_elite';
    return 'pt_pro';
  }
  if (raw === 'elite' || raw === 'enterprise') return 'elite';
  if (raw === 'starter') return 'starter';
  return 'pro';
}

/**
 * Valida si un centro puede agregar más miembros según su plan
 */
export function checkCanAddMember(currentMemberCount: number, planId?: string | null): { allowed: boolean; limit: number; error?: string } {
  const plan = getCenterPlanConfig(planId);
  if (currentMemberCount >= plan.maxMembers) {
    const nextPlan = plan.id === 'free' ? 'Starter (hasta 80)' : plan.id === 'starter' ? 'Pro (hasta 200)' : 'Elite (ilimitado)';
    return {
      allowed: false,
      limit: plan.maxMembers,
      error: `Has alcanzado el límite de ${plan.maxMembers} atletas de tu plan ${plan.name}. Actualiza a ${nextPlan} para continuar agregando miembros.`
    };
  }
  return { allowed: true, limit: plan.maxMembers };
}

/**
 * Valida si un centro puede agregar más clases esta semana según su plan
 */
export function checkCanAddClass(currentWeeklyClassesCount: number, planId?: string | null): { allowed: boolean; limit: number; error?: string } {
  const plan = getCenterPlanConfig(planId);
  if (currentWeeklyClassesCount >= plan.maxClassesPerWeek) {
    return {
      allowed: false,
      limit: plan.maxClassesPerWeek,
      error: `El plan ${plan.name} está limitado a ${plan.maxClassesPerWeek} clases por semana en agenda. Actualiza a Starter o superior para clases ilimitadas.`
    };
  }
  return { allowed: true, limit: plan.maxClassesPerWeek };
}

/**
 * Valida si una feature específica está habilitada en el plan
 */
export function hasPlanFeature(planId: string | null | undefined, featureKey: keyof PlanConfig['features']): boolean {
  const plan = getCenterPlanConfig(planId);
  return !!plan.features[featureKey];
}
