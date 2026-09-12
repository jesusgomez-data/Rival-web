/**
 * RIVALFIT — Sistema de Precios
 * Estrategia: USD como moneda base, ajuste PPP opcional para expansión futura.
 * Mercado principal: Venezuela (dolarizado) → LATAM → Europa
 *
 * Precios aprobados — Septiembre 2026
 * ─────────────────────────────────────────
 *  Centros:
 *    Free      → $0/mes    (hasta 20 miembros)
 *    Starter   → $29/mes   (hasta 80 miembros)
 *    Pro       → $59/mes   (hasta 200 miembros)
 *    Elite     → $99/mes   (ilimitado, multi-sede)
 *
 *  Atletas individuales:
 *    Free      → $0/mes
 *    Premium   → $4.99/mes
 *    Elite     → $9.99/mes
 *
 *  Descuento anual: 17% (~2 meses gratis)
 * ─────────────────────────────────────────
 */

export type Currency = 'USD' | 'EUR' | 'GBP' | 'BRL' | 'MXN' | 'COP' | 'CLP';
export type Plan = 'free' | 'starter' | 'pro' | 'elite';
export type AthletePlan = 'free' | 'premium' | 'elite';

// ============================================
// PRECIOS BASE — Centros/Gimnasios (USD/mes)
// ============================================

export const CENTER_PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    monthlyUSD: 0,
    annualUSD: 0,            // $0/año
    annualMonthlyUSD: 0,     // equivalente mensual si paga anual
    memberLimit: 20,
    description: 'Para empezar sin riesgo',
    badge: null as string | null,
    features: [
      'Hasta 20 miembros',
      'Hasta 5 clases/semana',
      'Check-in digital',
      'Feed de comunidad básico',
      'App para atletas incluida',
      'Sin tarjeta de crédito',
    ],
    cta: 'Empezar Gratis',
    ctaLink: '/center-signup',
    highlight: false,
    stripePriceId: null as string | null,
  },
  starter: {
    id: 'starter',
    name: 'Starter',
    monthlyUSD: 29,
    annualUSD: 290,          // ~$24.17/mes × 12 = ahorro de $58
    annualMonthlyUSD: 24,    // display: "desde $24/mes"
    memberLimit: 80,
    description: 'Para boxes y gyms en crecimiento',
    badge: '🔥 Más Popular' as string | null,
    features: [
      'Hasta 80 miembros',
      'Clases ilimitadas',
      'Pagos y facturación',
      'WOD básico con IA',
      'Tienda básica',
      'Notificaciones push',
      'Google Calendar sync',
    ],
    cta: 'Empezar con Starter',
    ctaLink: '/center-signup?plan=starter',
    highlight: true,
    stripePriceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER || 'price_1UErlFCuIXDNtJ7AGfpbP5WC',
    stripeAnnualPriceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_STARTER_ANNUAL || 'price_1UErlFCuIXDNtJ7AEqnkAQNg',
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    monthlyUSD: 59,
    annualUSD: 590,          // ~$49.17/mes × 12 = ahorro de $118
    annualMonthlyUSD: 49,    // display: "desde $49/mes"
    memberLimit: 200,
    description: 'Para centros establecidos con más volumen',
    badge: null as string | null,
    features: [
      'Hasta 200 miembros',
      'WOD Generator completo con IA',
      'Analytics y reportes avanzados',
      'Churn Prediction',
      'Benchmarking competitivo',
      'Tienda avanzada + Stripe Connect',
      'Soporte por WhatsApp',
    ],
    cta: 'Empezar con Pro',
    ctaLink: '/center-signup?plan=pro',
    highlight: false,
    stripePriceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO || 'price_1UErlGCuIXDNtJ7AG0zzYZvE',
    stripeAnnualPriceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO_ANNUAL || 'price_1UErlGCuIXDNtJ7AFADY3yTR',
  },
  elite: {
    id: 'elite',
    name: 'Elite',
    monthlyUSD: 99,
    annualUSD: 990,          // ~$82.5/mes × 12 = ahorro de $198
    annualMonthlyUSD: 82,    // display: "desde $82/mes"
    memberLimit: Infinity,
    description: 'Para cadenas y centros de alto volumen',
    badge: null as string | null,
    features: [
      'Miembros ilimitados',
      'Multi-sede centralizado',
      'Todo lo de Pro',
      'API de integración',
      'Marca Blanca disponible',
      'Soporte prioritario 24/7',
      'Onboarding personalizado',
    ],
    cta: 'Contactar Ventas',
    ctaLink: 'mailto:sales@rivalfit.app',
    highlight: false,
    stripePriceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_CENTER_ELITE || 'price_1UErlHCuIXDNtJ7AfRw3TpcK',
    stripeAnnualPriceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_CENTER_ELITE_ANNUAL || 'price_1UErlHCuIXDNtJ7ApWqN8QxS',
  },
} as const;

// ============================================
// PRECIOS — Atletas Individuales (USD/mes)
// ============================================

export const ATHLETE_PLANS = {
  free: {
    id: 'free',
    name: 'Free',
    monthlyUSD: 0,
    annualUSD: 0,
    features: [
      'Feed social y explorar',
      'Tracking básico de entrenos',
      'Perfil de atleta',
      'Comunidad y retos',
    ],
    stripePriceId: null as string | null,
  },
  premium: {
    id: 'premium',
    name: 'Premium',
    monthlyUSD: 4.99,
    annualUSD: 49.99,        // ~$4.17/mes × 12
    features: [
      'Todo lo de Free',
      'WODs personalizados con IA',
      'Análisis avanzado de progreso',
      'Sin anuncios',
      'Estadísticas detalladas',
    ],
    stripePriceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PREMIUM || 'price_1UErlHCuIXDNtJ7AymX5EG17',
  },
  elite: {
    id: 'elite',
    name: 'Elite',
    monthlyUSD: 9.99,
    annualUSD: 99.99,        // ~$8.33/mes × 12
    features: [
      'Todo lo de Premium',
      'Acceso a competiciones oficiales',
      'Badge Elite verificado',
      'Acceso a todos los centros conectados',
      'Coaching IA avanzado',
    ],
    stripePriceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_ELITE || 'price_1UErlICuIXDNtJ7AtyzpmgZa',
  },
} as const;

// ============================================
// HELPERS PARA CÁLCULO DE MRR (admin panel)
// ============================================

/** MRR por plan de centro (USD) */
export const CENTER_PLAN_MRR: Record<string, number> = {
  free: 0,
  starter: CENTER_PLANS.starter.monthlyUSD,   // 29
  pro: CENTER_PLANS.pro.monthlyUSD,           // 59
  elite: CENTER_PLANS.elite.monthlyUSD,       // 99
  // legacy aliases
  enterprise: CENTER_PLANS.elite.monthlyUSD,  // fallback para datos viejos
};

/** Calcula MRR total dado un array de organizaciones */
export function calculateMRR(orgs: { plan: string }[]): number {
  return orgs.reduce((acc, org) => acc + (CENTER_PLAN_MRR[org.plan] || 0), 0);
}

// ============================================
// FORMATO DE MONEDA
// ============================================

export type Currency2 = 'USD' | 'EUR';

export function formatUSD(amount: number): string {
  if (amount === 0) return 'Gratis';
  return `$${amount.toFixed(amount % 1 === 0 ? 0 : 2)}`;
}

export function formatPlanPrice(plan: typeof CENTER_PLANS[keyof typeof CENTER_PLANS], billing: 'monthly' | 'annual' = 'monthly'): string {
  if (plan.monthlyUSD === 0) return 'Gratis';
  if (billing === 'annual') {
    return `$${(plan as any).annualMonthlyUSD}/mes`;
  }
  return `$${plan.monthlyUSD}/mes`;
}

// ============================================
// LÍMITES DE PLAN (para enforcement en código)
// ============================================

export function getMemberLimit(plan: string): number {
  switch (plan) {
    case 'starter': return CENTER_PLANS.starter.memberLimit;
    case 'pro':     return CENTER_PLANS.pro.memberLimit;
    case 'elite':
    case 'enterprise': return Infinity;
    default:        return CENTER_PLANS.free.memberLimit;
  }
}

export function getClassLimit(plan: string): number {
  switch (plan) {
    case 'starter':
    case 'pro':
    case 'elite':
    case 'enterprise': return Infinity;
    default: return 5; // free: 5 clases/semana
  }
}
