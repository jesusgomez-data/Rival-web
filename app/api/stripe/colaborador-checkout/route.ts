import { NextResponse } from 'next/server'
import Stripe from 'stripe'
import { stripe } from '@/utils/stripe/config'
import { createClient } from '@/utils/supabase/server'
import { currencyFromCountry } from '@/lib/currency'

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://rivalfit.app').replace(/\/$/, '')

export async function POST(req: Request) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
        return NextResponse.json({ error: 'No autenticado' }, { status: 401 })
    }

    // Detect region from Vercel's IP country header (set automatically on Vercel)
    const ipCountry = req.headers.get('x-vercel-ip-country') || req.headers.get('cf-ipcountry') || '';
    const currency = currencyFromCountry(ipCountry);

    try {
        // Fetch existing Stripe customer to link the subscription
        const { data: profile } = await supabase
            .from('profiles')
            .select('stripe_customer_id')
            .eq('id', user.id)
            .single()

        const sessionParams: Stripe.Checkout.SessionCreateParams = {
            payment_method_types: ['card'],
            mode: 'subscription',
            line_items: [{
                quantity: 1,
                price_data: {
                    currency,
                    recurring: { interval: 'month' },
                    unit_amount: 499, // $4.99/month
                    product_data: {
                        name: 'Rival Fit Colaborador',
                        description: 'Apoya el proyecto, elimina la publicidad y obtén tu insignia.',
                    },
                },
            }],
            metadata: {
                type: 'colaborador_subscription',
                userId: user.id,
            },
            success_url: `${APP_URL}/dashboard/settings/billing?payment=success`,
            cancel_url: `${APP_URL}/dashboard/settings/billing?payment=cancelled`,
        }

        // Link to existing customer so the subscription appears in the billing portal
        if (profile?.stripe_customer_id) {
            sessionParams.customer = profile.stripe_customer_id
        } else {
            sessionParams.customer_email = user.email ?? undefined
        }

        const session = await stripe.checkout.sessions.create(sessionParams);

        return NextResponse.json({ url: session.url })
    } catch (err: any) {
        console.error('Stripe error:', err)
        return NextResponse.json({ error: err.message }, { status: 500 })
    }
}
