import Stripe from 'stripe';
import { STRIPE_PRICES } from '@/lib/stripe-plans';

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2024-12-18.acacia' as any,
    typescript: true,
});

export { STRIPE_PRICES };
