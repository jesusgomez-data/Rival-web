import { NextResponse } from 'next/server';
import { stripe } from '@/utils/stripe/config';
import { createAdminClient } from '@/utils/supabase/admin';
import { createClient } from '@/utils/supabase/server';
import { isUuid } from '@/lib/query-sanitize';

const APP_URL = (process.env.NEXT_PUBLIC_APP_URL || 'https://rivalfit.app').replace(/\/$/, '');

// Stripe redirects here when the onboarding link has expired.
// We generate a fresh link and redirect the center owner back to it.
//
// SECURITY: un enlace de onboarding permite editar la cuenta Express (incluida
// la cuenta bancaria de cobro). Solo el propietario autenticado del centro
// puede generarlo; antes cualquiera con el orgId podía obtenerlo.
export async function GET(req: Request) {
    const url = new URL(req.url);
    const orgId = url.searchParams.get('orgId');

    if (!isUuid(orgId)) {
        return NextResponse.redirect(`${APP_URL}/dashboard/gyms`);
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
        return NextResponse.redirect(`${APP_URL}/login`);
    }

    try {
        const admin = createAdminClient();
        const { data: org } = await admin
            .from('organizations')
            .select('stripe_account_id, owner_id')
            .eq('id', orgId)
            .single();

        if (!org || org.owner_id !== user.id) {
            return NextResponse.redirect(`${APP_URL}/dashboard/gyms`);
        }

        if (!org.stripe_account_id) {
            return NextResponse.redirect(`${APP_URL}/dashboard/gyms/${orgId}/settings/billing?stripe=error`);
        }

        const accountLink = await stripe.accountLinks.create({
            account: org.stripe_account_id,
            refresh_url: `${APP_URL}/api/stripe/connect/refresh?orgId=${orgId}`,
            return_url: `${APP_URL}/dashboard/gyms/${orgId}/settings/billing?stripe=connected`,
            type: 'account_onboarding',
        });

        return NextResponse.redirect(accountLink.url);
    } catch (err) {
        console.error('[stripe/connect/refresh] Error:', err);
        return NextResponse.redirect(`${APP_URL}/dashboard/gyms/${orgId}/settings/billing?stripe=error`);
    }
}
