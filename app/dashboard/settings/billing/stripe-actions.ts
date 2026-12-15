'use server'
import { createAdminClient } from "@/utils/supabase/admin";
import { stripe } from "@/utils/stripe/config";
import { resolveAthleteTierFromPriceId, resolveCenterPlanFromPriceId } from "@/lib/stripe-plans";
import { requireCenterStaff } from "@/lib/center-auth";
import { createClient } from "@/utils/supabase/server";
import { redirect } from "next/navigation";

export async function createCheckoutSession(priceId: string) {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) {
            return { error: "No estás autenticado. Por favor, inicia sesión." };
        }

        if (!resolveAthleteTierFromPriceId(priceId)) {
            return { error: "Plan de suscripción no válido." };
        }

        const admin = createAdminClient();

        // 1. Get user profile
        const { data: profile } = await admin
            .from('profiles')
            .select('id, full_name, email, stripe_customer_id')
            .eq('id', user.id)
            .single();

        // 2. Customer válido para el modo actual (auto-repara test/live).
        // Se persiste con admin client porque el trigger protect_profile_privileged_columns
        // bloquea escrituras directas sobre stripe_customer_id con rol authenticated.
        const { ensureStripeCustomer } = await import("@/utils/stripe/customer");
        const customerId = await ensureStripeCustomer(
            stripe,
            profile?.stripe_customer_id,
            {
                email: user.email || undefined,
                name: profile?.full_name || user.email || 'Atleta Rival',
                metadata: { userId: user.id }
            },
            async (id) => {
                await admin
                    .from('profiles')
                    .update({ stripe_customer_id: id })
                    .eq('id', user.id);
            }
        );

        const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://rivalfit.app').replace(/\/$/, '');

        // 3. Create Session
        const session = await stripe.checkout.sessions.create({
            customer: customerId,
            line_items: [
                {
                    price: priceId,
                    quantity: 1,
                },
            ],
            mode: 'subscription',
            allow_promotion_codes: true,
            subscription_data: {
                metadata: {
                    userId: user.id,
                    type: 'athlete_subscription',
                },
            },
            success_url: `${appUrl}/dashboard/settings/billing?status=success`,
            cancel_url: `${appUrl}/dashboard/settings/billing?status=canceled`,
            metadata: {
                userId: user.id
            },
        });

        if (!session.url) {
            return { error: "No se pudo generar el enlace de pago. Inténtalo de nuevo." };
        }

        return { url: session.url };
    } catch (error: any) {
        console.error("STRIPE_CHECKOUT_ERROR:", error);
        return {
            error: error.message || "Error interno al procesar el pago. Contacta con soporte@rivalfit.app"
        };
    }
}

export async function createPortalSession() {
    try {
        const supabase = await createClient();
        const { data: { user } } = await supabase.auth.getUser();

        if (!user) return { error: "Acceso denegado" };

        const admin = createAdminClient();

        // 1. Get user profile
        const { data: profile } = await admin
            .from('profiles')
            .select('stripe_customer_id')
            .eq('id', user.id)
            .single();

        let customerId = profile?.stripe_customer_id;

        // 2. Fallback: Find by email if not in DB
        if (!customerId && user.email) {
            const customers = await stripe.customers.list({ email: user.email, limit: 1 });
            customerId = customers.data[0]?.id;
        }

        // 3. Last Resort: Create new customer
        if (!customerId) {
            const customer = await stripe.customers.create({
                email: user.email || undefined,
                metadata: { userId: user.id }
            });
            customerId = customer.id;
            await admin.from('profiles').update({ stripe_customer_id: customerId }).eq('id', user.id);
        }

        const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://rivalfit.app').replace(/\/$/, '');

        const session = await stripe.billingPortal.sessions.create({
            customer: customerId,
            return_url: `${appUrl}/dashboard/settings/billing`,
        });

        return { url: session.url };
    } catch (error: any) {
        console.error("STRIPE_PORTAL_ERROR:", error);
        return { error: "Error al abrir el portal de suscripción." };
    }
}

export async function createOrganizationCheckoutSession(priceId: string, organizationId: string) {
    // SECURITY: Solo el propietario del centro puede contratar o cambiar el plan SaaS.
    const auth = await requireCenterStaff(organizationId, 'owner');
    if ('error' in auth) {
        throw new Error(auth.error);
    }

    if (!resolveCenterPlanFromPriceId(priceId)) {
        throw new Error("El plan seleccionado no es válido.");
    }

    const appUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://rivalfit.app').replace(/\/$/, '');

    const session = await stripe.checkout.sessions.create({
        customer_email: auth.user.email,
        line_items: [{ price: priceId, quantity: 1 }],
        mode: 'subscription',
        allow_promotion_codes: true,
        subscription_data: {
            proration_behavior: 'create_prorations',
            // CRÍTICO: persistir organizationId en la suscripción permite que los
            // webhooks customer.subscription.updated / deleted actualicen el centro.
            metadata: {
                userId: auth.user.id,
                organizationId,
                type: 'center_subscription',
            },
        },
        success_url: `${appUrl}/dashboard/gyms/${organizationId}/settings/billing?status=success`,
        cancel_url: `${appUrl}/dashboard/gyms/${organizationId}/settings/billing?status=canceled`,
        metadata: {
            userId: auth.user.id,
            organizationId,
        },
    });

    if (session.url) redirect(session.url);
}

export async function verifyStripeSubscription() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) throw new Error("Acceso denegado");

    const admin = createAdminClient();
    const { data: profile } = await admin
        .from('profiles')
        .select('stripe_customer_id')
        .eq('id', user.id)
        .single();

    if (!profile?.stripe_customer_id) return { success: false, message: "No customer ID" };

    try {
        const subscriptions = await stripe.subscriptions.list({
            customer: profile.stripe_customer_id,
            status: 'active',
            limit: 5,
            expand: ['data.items.data.price']
        });

        let tier: 'free' | 'premium' | 'elite' = 'free';
        for (const sub of subscriptions.data) {
            const priceId = sub.items.data[0]?.price?.id;
            const resolved = resolveAthleteTierFromPriceId(priceId);
            if (resolved) {
                tier = resolved;
                break;
            }
        }

        const { error } = await admin
            .from('profiles')
            .update({ subscription_tier: tier })
            .eq('id', user.id);

        if (error) console.error("Update error:", error);

        return { success: true, tier };
    } catch (e: any) {
        console.error("Stripe sync error:", e);
        return { success: false, message: e.message };
    }
}
