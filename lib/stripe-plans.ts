import type { CenterPlanId } from './plan-permissions';
import type { AthletePlan } from './pricing';

/**
 * Single Source of Truth de Stripe Price IDs (seguro para importar en cliente,
 * servidor y tests sin instanciar el SDK privado de Stripe).
 */
export function getStripePrices() {
  return {
    athlete: {
      premium: process.env.NEXT_PUBLIC_STRIPE_PRICE_PREMIUM || 'price_1UErlHCuIXDNtJ7AymX5EG17',
      elite: process.env.NEXT_PUBLIC_STRIPE_PRICE_ELITE || 'price_1UErlICuIXDNtJ7AtyzpmgZa',
    },
    center: {
      starter: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER || 'price_1UErlFCuIXDNtJ7AGfpbP5WC',
      starterAnnual: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER_ANNUAL || 'price_1UErlFCuIXDNtJ7AEqnkAQNg',
      pro: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO || 'price_1UErlGCuIXDNtJ7AG0zzYZvE',
      proAnnual: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_ANNUAL || 'price_1UErlGCuIXDNtJ7AFADY3yTR',
      elite: process.env.NEXT_PUBLIC_STRIPE_PRICE_CENTER_ELITE || 'price_1UErlHCuIXDNtJ7AfRw3TpcK',
      eliteAnnual: process.env.NEXT_PUBLIC_STRIPE_PRICE_CENTER_ELITE_ANNUAL || 'price_1UErlHCuIXDNtJ7ApWqN8QxS',
    },
  } as const;
}

export const STRIPE_PRICES = getStripePrices();

/** Mapa directo de plan de centro -> Price ID mensual para selectores de upgrade */
export function getCenterCheckoutPriceIds(): Record<Exclude<CenterPlanId, 'free'>, string> {
  const { center } = getStripePrices();
  return {
    starter: center.starter,
    pro: center.pro,
    elite: center.elite,
  };
}

/**
 * Resuelve el plan de centro asociado a un Stripe Price ID (mensual o anual).
 * Devuelve `null` si el Price ID no corresponde a ningún plan de centro.
 */
export function resolveCenterPlanFromPriceId(priceId?: string | null): Exclude<CenterPlanId, 'free'> | null {
  if (!priceId) return null;
  const { center } = getStripePrices();
  if (priceId === center.starter || priceId === center.starterAnnual) return 'starter';
  if (priceId === center.pro || priceId === center.proAnnual) return 'pro';
  if (priceId === center.elite || priceId === center.eliteAnnual) return 'elite';
  return null;
}

/**
 * Resuelve el tier de atleta asociado a un Stripe Price ID.
 * Devuelve `null` si el Price ID no corresponde a ningún plan de atleta.
 */
export function resolveAthleteTierFromPriceId(priceId?: string | null): Exclude<AthletePlan, 'free'> | null {
  if (!priceId) return null;
  const { athlete } = getStripePrices();
  if (priceId === athlete.premium) return 'premium';
  if (priceId === athlete.elite) return 'elite';
  return null;
}
