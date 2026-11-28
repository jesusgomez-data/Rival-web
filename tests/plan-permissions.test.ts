import { describe, expect, it } from 'vitest';
import {
  CENTER_TIER_MATRIX,
  checkCanAddClass,
  checkCanAddMember,
  getCenterPlanConfig,
  hasPlanFeature,
  resolveInitialCenterPlan,
} from '@/lib/plan-permissions';

describe('plan-permissions — matriz y límites de planes de centro', () => {
  it('normaliza planes válidos, valores nulos, desconocidos y el alias histórico enterprise', () => {
    expect(getCenterPlanConfig('free').id).toBe('free');
    expect(getCenterPlanConfig('STARTER').id).toBe('starter');
    expect(getCenterPlanConfig('  Pro ').id).toBe('pro');
    expect(getCenterPlanConfig('elite').id).toBe('elite');
    // Alias legacy documentado en PLANES.md y pricing.ts
    expect(getCenterPlanConfig('enterprise').id).toBe('elite');
    expect(getCenterPlanConfig('ENTERPRISE').maxMembers).toBe(Infinity);
    // Fallback seguro a free
    expect(getCenterPlanConfig(null).id).toBe('free');
    expect(getCenterPlanConfig(undefined).id).toBe('free');
    expect(getCenterPlanConfig('plan_inventado').id).toBe('free');
  });

  it('aplica estrictamente los límites de miembros en cada frontera (20 / 80 / 200 / Infinity)', () => {
    // Free: hasta 20
    expect(checkCanAddMember(19, 'free').allowed).toBe(true);
    const blockedFree = checkCanAddMember(20, 'free');
    expect(blockedFree.allowed).toBe(false);
    expect(blockedFree.limit).toBe(20);
    expect(blockedFree.error).toContain('Starter');

    // Starter: hasta 80
    expect(checkCanAddMember(79, 'starter').allowed).toBe(true);
    const blockedStarter = checkCanAddMember(80, 'starter');
    expect(blockedStarter.allowed).toBe(false);
    expect(blockedStarter.error).toContain('Pro');

    // Pro: hasta 200
    expect(checkCanAddMember(199, 'pro').allowed).toBe(true);
    const blockedPro = checkCanAddMember(200, 'pro');
    expect(blockedPro.allowed).toBe(false);
    expect(blockedPro.error).toContain('Elite');

    // Elite y Enterprise: ilimitados
    expect(checkCanAddMember(10_000, 'elite').allowed).toBe(true);
    expect(checkCanAddMember(10_000, 'enterprise').allowed).toBe(true);
  });

  it('limita clases semanales a 5 en Free y permite ilimitadas desde Starter', () => {
    expect(checkCanAddClass(4, 'free').allowed).toBe(true);
    expect(checkCanAddClass(5, 'free').allowed).toBe(false);
    expect(checkCanAddClass(500, 'starter').allowed).toBe(true);
    expect(checkCanAddClass(500, 'pro').allowed).toBe(true);
    expect(checkCanAddClass(500, 'elite').allowed).toBe(true);
  });

  it('escalona progresivamente las features entre tiers (ningún plan superior pierde features de uno inferior)', () => {
    const tiers = ['free', 'starter', 'pro', 'elite'] as const;
    const keys = Object.keys(CENTER_TIER_MATRIX.free.features) as Array<
      keyof typeof CENTER_TIER_MATRIX.free.features
    >;

    for (let i = 0; i < tiers.length - 1; i++) {
      const current = tiers[i];
      const next = tiers[i + 1];
      for (const key of keys) {
        if (hasPlanFeature(current, key)) {
          expect(hasPlanFeature(next, key)).toBe(true);
        }
      }
    }

    // Features exclusivas clave
    expect(hasPlanFeature('free', 'onlineBillingStripe')).toBe(false);
    expect(hasPlanFeature('starter', 'onlineBillingStripe')).toBe(true);
    expect(hasPlanFeature('starter', 'boxTvArena')).toBe(false);
    expect(hasPlanFeature('pro', 'boxTvArena')).toBe(true);
    expect(hasPlanFeature('pro', 'multiSede')).toBe(false);
    expect(hasPlanFeature('elite', 'multiSede')).toBe(true);
    expect(hasPlanFeature('enterprise', 'whiteLabel')).toBe(true);
  });

  it('asigna acceso completo Pro durante los 2 meses de prueba en nuevas altas', () => {
    // Centros deportivos
    expect(resolveInitialCenterPlan('free', false)).toBe('pro');
    expect(resolveInitialCenterPlan(undefined, false)).toBe('pro');
    expect(resolveInitialCenterPlan('pro', false)).toBe('pro');
    expect(resolveInitialCenterPlan('starter', false)).toBe('starter');
    expect(resolveInitialCenterPlan('elite', false)).toBe('elite');

    // Profesionales independientes (fisios, entrenadores personales)
    expect(resolveInitialCenterPlan('free', true)).toBe('pt_pro');
    expect(resolveInitialCenterPlan('pt_free', true)).toBe('pt_pro');
    expect(resolveInitialCenterPlan('pt_elite', true)).toBe('pt_elite');
  });
});
