import { describe, expect, it } from 'vitest';
import { CENTER_TIER_MATRIX } from '@/lib/plan-permissions';
import {
  ATHLETE_PLANS,
  CENTER_PLANS,
  calculateMRR,
  formatPlanPrice,
  formatUSD,
  getClassLimit,
  getMemberLimit,
} from '@/lib/pricing';
import {
  getCenterCheckoutPriceIds,
  getStripePrices,
  resolveAthleteTierFromPriceId,
  resolveCenterPlanFromPriceId,
} from '@/lib/stripe-plans';

describe('pricing & stripe-plans — coherencia comercial y pasarela de pago', () => {
  it('mantiene sincronizados precios y límites entre CENTER_PLANS y CENTER_TIER_MATRIX', () => {
    for (const planId of ['free', 'starter', 'pro', 'elite'] as const) {
      expect(CENTER_PLANS[planId].monthlyUSD).toBe(CENTER_TIER_MATRIX[planId].priceUSD);
      expect(CENTER_PLANS[planId].memberLimit).toBe(CENTER_TIER_MATRIX[planId].maxMembers);
      expect(getMemberLimit(planId)).toBe(CENTER_TIER_MATRIX[planId].maxMembers);
      expect(getClassLimit(planId)).toBe(CENTER_TIER_MATRIX[planId].maxClassesPerWeek);
    }
  });

  it('sincroniza los Stripe Price IDs entre catálogo comercial, selectores de upgrade y webhook', () => {
    const stripePrices = getStripePrices();
    const checkoutIds = getCenterCheckoutPriceIds();

    expect(checkoutIds.starter).toBe(CENTER_PLANS.starter.stripePriceId);
    expect(checkoutIds.pro).toBe(CENTER_PLANS.pro.stripePriceId);
    expect(checkoutIds.elite).toBe(CENTER_PLANS.elite.stripePriceId);

    // Mensuales y anuales resuelven al mismo plan de centro
    expect(resolveCenterPlanFromPriceId(stripePrices.center.starter)).toBe('starter');
    expect(resolveCenterPlanFromPriceId(stripePrices.center.starterAnnual)).toBe('starter');
    expect(resolveCenterPlanFromPriceId(stripePrices.center.pro)).toBe('pro');
    expect(resolveCenterPlanFromPriceId(stripePrices.center.proAnnual)).toBe('pro');
    expect(resolveCenterPlanFromPriceId(stripePrices.center.elite)).toBe('elite');
    expect(resolveCenterPlanFromPriceId(stripePrices.center.eliteAnnual)).toBe('elite');

    // Planes de atleta resuelven a su tier exacto
    expect(resolveAthleteTierFromPriceId(stripePrices.athlete.premium)).toBe('premium');
    expect(resolveAthleteTierFromPriceId(stripePrices.athlete.elite)).toBe('elite');
    expect(ATHLETE_PLANS.premium.stripePriceId).toBe(stripePrices.athlete.premium);
    expect(ATHLETE_PLANS.elite.stripePriceId).toBe(stripePrices.athlete.elite);
  });

  it('no cruza Price IDs de centro con planes de atleta ni viceversa', () => {
    const { center, athlete } = getStripePrices();

    expect(resolveAthleteTierFromPriceId(center.starter)).toBeNull();
    expect(resolveAthleteTierFromPriceId(center.pro)).toBeNull();
    expect(resolveAthleteTierFromPriceId(center.elite)).toBeNull();
    expect(resolveAthleteTierFromPriceId('price_desconocido')).toBeNull();

    expect(resolveCenterPlanFromPriceId(athlete.premium)).toBeNull();
    expect(resolveCenterPlanFromPriceId(athlete.elite)).toBeNull();
    expect(resolveCenterPlanFromPriceId(null)).toBeNull();
  });

  it('calcula correctamente el MRR mensual incluyendo legacy enterprise y planes gratuitos', () => {
    const mrr = calculateMRR([
      { plan: 'free' },
      { plan: 'starter' },
      { plan: 'pro' },
      { plan: 'elite' },
      { plan: 'enterprise' },
      { plan: 'desconocido' },
    ]);
    expect(mrr).toBe(0 + 29 + 59 + 99 + 99 + 0);
  });

  it('formatea precios USD y modalidades mensual/anual sin errores', () => {
    expect(formatUSD(0)).toBe('Gratis');
    expect(formatUSD(29)).toBe('$29');
    expect(formatUSD(4.99)).toBe('$4.99');

    expect(formatPlanPrice(CENTER_PLANS.free, 'monthly')).toBe('Gratis');
    expect(formatPlanPrice(CENTER_PLANS.starter, 'monthly')).toBe('$29/mes');
    expect(formatPlanPrice(CENTER_PLANS.starter, 'annual')).toBe('$24/mes');
  });
});
