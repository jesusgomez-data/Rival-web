import Stripe from 'stripe';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2024-12-18.acacia' as any,
    typescript: true,
});

// Centralized Stripe Price IDs — single source of truth (USD Venezuelan Launch & Global)
export const STRIPE_PRICES = {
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