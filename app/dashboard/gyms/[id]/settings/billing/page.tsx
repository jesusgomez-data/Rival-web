"use client";

import { useState, useEffect, Suspense, use } from "react";
import {
    Check, Shield, Building2, User,
    BanknoteIcon, CheckCircle2, AlertCircle, ExternalLink,
    Loader2, RefreshCw, Euro, ChevronDown, ChevronUp, Globe
} from "lucide-react";
import { motion } from "framer-motion";
import clsx from "clsx";
import { useSearchParams } from "next/navigation";
import { createClient } from "@/utils/supabase/client";
import { createOrganizationCheckoutSession, createCenterPortalSession } from "@/app/dashboard/settings/billing/stripe-actions";
import {
    initiateStripeConnect,
    getConnectStatus,
    getConnectDashboardLink,
} from "@/app/dashboard/gyms/connect-actions";
import { PLATFORM_FEE_PERCENT } from "@/lib/stripe-config";
import { isProfessional } from "@/lib/professional-types";
import { getCenterCheckoutPriceIds } from "@/lib/stripe-plans";

// ─── Platform Plans ────────────────────────────────────────────────────────────

const plans = [
    {
        id: 'free',
        name: 'FREE',
        price: '$0',
        description: 'Ideal para empezar sin riesgo',
        features: ['Perfil público', 'Hasta 5 clases/semana', 'Check-in digital', 'Hasta 20 miembros', 'Chat básico'],
        cta: 'Cambiar a Gratis',
        color: 'gray'
    },
    {
        id: 'starter',
        name: 'STARTER',
        price: '$29',
        period: '/mes',
        description: 'Para boxes y gimnasios en crecimiento',
        features: ['Hasta 80 miembros', 'Clases ilimitadas', 'Pagos y facturación', 'WOD básico con IA', 'Tienda básica', 'Google Calendar sync'],
        cta: 'Mejorar a Starter',
        highlight: true,
        color: 'brand-red'
    },
    {
        id: 'pro',
        name: 'PRO',
        price: '$59',
        period: '/mes',
        description: 'Gestión completa con IA predictiva',
        features: ['Hasta 200 miembros', 'WOD Generator con IA Completa', 'Churn Prediction (Retención)', 'Benchmarking Competitivo', 'Tienda avanzada + Stripe Connect', 'Soporte por WhatsApp'],
        cta: 'Obtener Pro',
        color: 'yellow'
    },
    {
        id: 'elite',
        name: 'ELITE',
        price: '$99',
        period: '/mes',
        description: 'Para cadenas y centros de alto volumen',
        features: ['Miembros ilimitados', 'Multi-sede centralizado', 'Todo en Pro', 'API de integración', 'Marca Blanca disponible', 'Soporte prioritario 24/7'],
        cta: 'Obtener Elite',
        color: 'purple'
    }
];

const PT_PLANS = [
    {
        id: 'pt_free',
        name: 'PROFESIONAL BASIC',
        price: '$0',
        description: 'Gestiona tus primeros alumnos gratis.',
        features: ['Perfil público', 'Hasta 3 alumnos', 'Programación Manual', 'Agenda Básica', 'Pagos Manuales'],
        cta: 'Cambiar a Gratis',
        color: 'gray'
    },
    {
        id: 'pt_pro',
        name: 'PROFESIONAL PRO',
        price: '$19.99',
        period: '/mes',
        description: 'Para profesionales en crecimiento.',
        features: ['Alumnos ilimitados', 'Programación con IA', 'Pagos integrados (Stripe)', 'Agenda Avanzada', 'Chat directo'],
        cta: 'Mejorar a Pro',
        highlight: true,
        color: 'brand-red'
    },
    {
        id: 'pt_elite',
        name: 'PROFESIONAL ELITE',
        price: '$39.99',
        period: '/mes',
        description: 'Automatiza tu negocio al 100%.',
        features: ['Todo en Pro', 'App personalizada (PWA)', 'Análisis de retención', 'Soporte prioritario 24/7', 'Web Personalizada'],
        cta: 'Obtener Elite',
        color: 'purple'
    }
];

// ─── Connect Section ───────────────────────────────────────────────────────────

function ConnectSection({ organizationId }: { organizationId: string }) {
    const [status, setStatus] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [actionLoading, setActionLoading] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);
    const searchParams = useSearchParams();
    const stripeParam = searchParams.get('stripe');

    useEffect(() => {
        getConnectStatus(organizationId).then((s) => {
            setStatus(s);
            setLoading(false);
            if (s?.connected && s?.onboarding_complete) {
                setIsExpanded(false);
            } else {
                setIsExpanded(true);
            }
        });
    }, [organizationId, stripeParam]);

    const handleConnect = async () => {
        setActionLoading(true);
        try {
            const result = await initiateStripeConnect(organizationId);
            if (result?.error) {
                alert('Error: ' + result.error);
            } else if (result?.url) {
                window.location.href = result.url;
                return; // keep spinner while redirect happens
            }
        } catch (err: any) {
            alert('Error inesperado: ' + (err?.message || err));
        } finally {
            setActionLoading(false);
        }
    };

    const handleDashboard = async () => {
        setActionLoading(true);
        try {
            const result = await getConnectDashboardLink(organizationId);
            if (result?.error) {
                alert('Error: ' + result.error);
            } else if (result?.url) {
                window.open(result.url, '_blank');
            }
        } catch (err: any) {
            alert('Error inesperado: ' + (err?.message || err));
        } finally {
            setActionLoading(false);
        }
    };

    const isConnected = status?.connected && status?.onboarding_complete;
    const isPending = status?.connected && !status?.onboarding_complete;

    // Ejemplo de reparto de una cuota: la comisión de Stripe es aproximada (2,9% + $0.30)
    const examplePrice = 50;
    const rivalFee = examplePrice * PLATFORM_FEE_PERCENT / 100;
    const stripeFee = examplePrice * 0.029 + 0.30;
    const netAmount = examplePrice - rivalFee - stripeFee;
    const split = [
        { label: 'Tu centro', amount: netAmount, dot: 'bg-emerald-500' },
        { label: `Rival ${PLATFORM_FEE_PERCENT}%`, amount: rivalFee, dot: 'bg-brand-red' },
        { label: 'Stripe aprox.', amount: stripeFee, dot: 'bg-muted-foreground/40' },
    ];
    const accent = isConnected ? 'bg-emerald-500' : isPending ? 'bg-yellow-500' : 'bg-brand-red';

    return (
        <div className="relative overflow-hidden rounded-3xl border border-border bg-card">
            <span className={clsx("absolute inset-y-0 left-0 w-1", accent)} />

            {/* Header */}
            <div className="p-5 pl-6 sm:p-7 sm:pl-8 space-y-6">
                <div className="flex items-center justify-between gap-3 min-h-7">
                    <p className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-muted-foreground">
                        {!loading && (
                            <>
                                <span className={clsx("w-2 h-2 rounded-full", accent)} />
                                <span className="text-foreground">{isConnected ? 'Activo' : isPending ? 'Pendiente' : 'No activado'}</span>
                                <span>·</span>
                            </>
                        )}
                        Stripe Connect
                    </p>
                    {!loading && (
                        <button
                            type="button"
                            onClick={() => setIsExpanded(!isExpanded)}
                            aria-expanded={isExpanded}
                            aria-label={isExpanded ? 'Ocultar detalles de cobros' : 'Ver detalles de cobros'}
                            className="p-1 hover:bg-muted/40 rounded-lg transition-colors"
                        >
                            {isExpanded ? <ChevronUp className="w-5 h-5 text-muted-foreground" /> : <ChevronDown className="w-5 h-5 text-muted-foreground" />}
                        </button>
                    )}
                </div>

                <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4">
                    <div className="max-w-md">
                        <h3 className="font-heading font-bold italic uppercase tracking-tight text-2xl sm:text-3xl leading-none text-foreground">
                            Del alumno <span className="text-brand-red">a tu banco</span>
                        </h3>
                        <p className="text-muted-foreground text-xs mt-2 leading-relaxed">
                            Cobra membresías desde la app. El dinero va a tu cuenta bancaria automáticamente.
                        </p>
                    </div>
                    <div className="sm:text-right">
                        <p className="font-mono font-bold text-4xl leading-none tabular-nums text-foreground">${netAmount.toFixed(2)}</p>
                        <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground mt-1.5">
                            recibes de una cuota de ${examplePrice}
                        </p>
                    </div>
                </div>

                <div className="space-y-3">
                    <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
                        {split.map(({ label, amount, dot }) => (
                            <span key={label} className={dot} style={{ width: `${(amount / examplePrice) * 100}%` }} />
                        ))}
                    </div>
                    <ul className="flex flex-wrap gap-x-6 gap-y-1.5">
                        {split.map(({ label, amount, dot }) => (
                            <li key={label} className="flex items-center gap-2 text-[11px] text-muted-foreground">
                                <span className={clsx("w-2 h-2 rounded-sm", dot)} />
                                {label}
                                <span className="font-mono font-bold text-foreground">${amount.toFixed(2)}</span>
                            </li>
                        ))}
                    </ul>
                </div>
            </div>

            {isExpanded && (
                <div className="animate-in fade-in slide-in-from-top-4 duration-300 border-t border-border p-5 pl-6 sm:p-7 sm:pl-8 space-y-4">
            {loading ? (
                <div className="flex items-center gap-2 text-muted-foreground text-xs">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Verificando estado...
                </div>
            ) : (
                <>
                    {/* State: Not connected */}
                    {!status?.connected && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                {[
                                    { icon: Euro, label: 'Sin comisiones fijas', desc: 'Solo el 5% por cobro procesado' },
                                    { icon: BanknoteIcon, label: 'Pago automático', desc: 'Stripe transfiere a tu banco semanalmente' },
                                    { icon: Shield, label: 'Verificación Stripe', desc: 'KYC seguro gestionado por Stripe' },
                                ].map(({ icon: Icon, label, desc }) => (
                                    <div key={label} className="bg-muted/30 border border-border rounded-2xl p-4 space-y-1">
                                        <Icon className="w-5 h-5 text-brand-red mb-2" />
                                        <p className="text-foreground text-xs font-bold">{label}</p>
                                        <p className="text-muted-foreground text-[10px]">{desc}</p>
                                    </div>
                                ))}
                            </div>
                            <button
                                onClick={handleConnect}
                                disabled={actionLoading}
                                className="flex items-center gap-2 bg-brand-red text-white px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-red-600 transition-all shadow-[0_4px_15px_rgba(220,38,38,0.3)] disabled:opacity-50"
                            >
                                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <BanknoteIcon className="w-4 h-4" />}
                                Activar cobros — Conectar Stripe
                            </button>
                            <p className="text-[10px] text-muted-foreground">
                                Serás redirigido a Stripe para introducir los datos de tu empresa y cuenta bancaria. Proceso guiado, ~5 minutos.
                            </p>
                        </div>
                    )}

                    {/* State: Onboarding started but not complete */}
                    {isPending && (
                        <div className="space-y-4">
                            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-2xl p-4 flex items-start gap-3">
                                <AlertCircle className="w-5 h-5 text-yellow-400 shrink-0 mt-0.5" />
                                <div>
                                    <p className="text-yellow-400 text-xs font-bold">Registro incompleto</p>
                                    <p className="text-muted-foreground text-[10px] mt-0.5">
                                        Debes completar el registro en Stripe para empezar a recibir pagos. Puede que falten datos de empresa o bancarios.
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={handleConnect}
                                disabled={actionLoading}
                                className="flex items-center gap-2 bg-yellow-500 text-black px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-yellow-400 transition-all disabled:opacity-50"
                            >
                                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                                Continuar registro en Stripe
                            </button>
                        </div>
                    )}

                    {/* State: Fully connected */}
                    {isConnected && (
                        <div className="space-y-4">
                            <div className="bg-green-500/10 border border-green-500/20 rounded-2xl p-4 flex items-start gap-3">
                                <CheckCircle2 className="w-5 h-5 text-green-400 shrink-0 mt-0.5" />
                                <div className="space-y-0.5">
                                    <p className="text-green-400 text-xs font-bold">Cobros activos</p>
                                    <p className="text-muted-foreground text-[10px]">
                                        Cuando envíes una solicitud de pago a un alumno, el dinero irá directamente a tu cuenta bancaria tras deducir el {PLATFORM_FEE_PERCENT}% de comisión.
                                    </p>
                                </div>
                            </div>

                            <button
                                onClick={handleDashboard}
                                disabled={actionLoading}
                                className="flex items-center gap-2 bg-card border border-border text-foreground px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-muted/40 transition-all disabled:opacity-50"
                            >
                                {actionLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <ExternalLink className="w-4 h-4" />}
                                Ver Dashboard Stripe Express
                            </button>
                        </div>
                    )}

                    {/* stripe=connected param feedback */}
                    {stripeParam === 'connected' && !loading && (
                        <p className="text-green-400 text-xs font-bold animate-in fade-in">
                            ✅ Registro completado. Si los cobros no están activos aún, Stripe puede tardar unos minutos en verificar los datos.
                        </p>
                    )}
                    {stripeParam === 'error' && (
                        <p className="text-brand-red text-xs font-bold animate-in fade-in">
                            ⚠️ Error al generar el enlace de registro. Inténtalo de nuevo.
                        </p>
                    )}
                </>
            )}
            </div>
            )}
        </div>
    );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────

export default function GymBillingPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    return (
        <Suspense fallback={<div className="p-8 text-center text-muted-foreground font-black uppercase tracking-widest animate-pulse">Cargando Protocolos...</div>}>
            <BillingContent organizationId={id} />
        </Suspense>
    );
}

function BillingContent({ organizationId }: { organizationId: string }) {
    const searchParams = useSearchParams();
    const status = searchParams.get('status');
    const [org, setOrg] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [updating, setUpdating] = useState<string | null>(null);
    const [openingPortal, setOpeningPortal] = useState(false);

    useEffect(() => {
        async function load() {
            const supabase = createClient();
            const { data } = await supabase.from('organizations').select('name, plan, center_type').eq('id', organizationId).single();
            setOrg(data);
            setLoading(false);
        }
        load();
    }, [organizationId, status]);

    // Solo Starter/Pro (centros) tienen un Price de Stripe real configurado
    // hoy. Los tiers de Profesional (pt_pro/pt_elite) no tenían su propio
    // priceId — el ternario de antes hacía que CUALQUIER plan que no fuera
    // 'starter' cayera en el precio Pro de centros (€99.99), cobrando de más
    // o de menos a un profesional según el plan que pulsara. Mejor bloquear
    // el checkout con un aviso claro que cobrar mal.
    const PRICE_IDS: Record<string, string> = getCenterCheckoutPriceIds();

    const handlePortal = async () => {
        setOpeningPortal(true);
        try {
            const result = await createCenterPortalSession(organizationId);
            if ('url' in result) {
                window.location.href = result.url;
                return; // se mantiene el spinner mientras navega
            }
            alert(result.error);
        } catch {
            alert('No se pudo abrir el portal de facturación. Inténtalo de nuevo.');
        }
        setOpeningPortal(false);
    };

    // Un profesional sin plan de pago puede tener guardado 'free' en vez de 'pt_free'
    const storedPlan = org?.plan || 'free';
    const currentPlanId = isProfessional(org?.center_type) && storedPlan === 'free' ? 'pt_free' : storedPlan;

    const handleUpgrade = async (plan: any) => {
        if (plan.id === org?.plan) return;
        if (plan.id === 'free' || plan.id === 'pt_free') {
            alert("Para cancelar tu suscripción, contacta con soporte o usa el Portal de Facturación.");
            return;
        }
        const priceId = PRICE_IDS[plan.id];
        if (!priceId) {
            alert('Este plan todavía no tiene pago automático configurado. Escríbenos a sales@rivalfit.app para activarlo.');
            return;
        }
        setUpdating(plan.id);
        try {
            await createOrganizationCheckoutSession(priceId, organizationId);
        } catch (error: any) {
            // createOrganizationCheckoutSession usa redirect() de Next, que
            // lanza un error especial para navegar — no es un fallo real.
            if (error?.digest?.startsWith('NEXT_REDIRECT')) throw error;
            alert("Error: " + error.message);
        } finally {
            setUpdating(null);
        }
    };

    if (loading) return <div className="p-8 text-center text-muted-foreground font-black uppercase tracking-widest animate-pulse">Cargando Datos del Centro...</div>;

    return (
        <div className="max-w-6xl mx-auto space-y-12">
            {status === 'success' && (
                <div className="bg-emerald-500/10 border border-emerald-500/30 p-4 rounded-xl text-emerald-700 dark:text-emerald-400 text-center font-bold text-sm flex items-center justify-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Plan del centro actualizado con éxito.</span>
                </div>
            )}
            {status === 'canceled' && (
                <div className="bg-brand-red/10 border border-brand-red/30 p-4 rounded-xl text-brand-red text-center font-bold text-sm flex items-center justify-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>Operación cancelada.</span>
                </div>
            )}

            <header className="text-center space-y-3">
                <div className="inline-flex items-center gap-2 bg-muted border border-border px-3.5 py-1.5 rounded-lg">
                    {isProfessional(org?.center_type)
                        ? <User className="w-3.5 h-3.5 text-brand-red" />
                        : <Building2 className="w-3.5 h-3.5 text-brand-red" />}
                    <span className="text-[10px] font-mono uppercase tracking-widest font-bold text-muted-foreground">
                        {isProfessional(org?.center_type) ? 'Planes para Profesionales' : 'Planes para Centros'}
                    </span>
                </div>
                <h1 className="text-3xl lg:text-4xl font-heading font-black italic uppercase tracking-tight text-foreground">
                    {isProfessional(org?.center_type)
                        ? <>Eleva tu <span className="text-brand-red">Carrera</span></>
                        : <>Potencia tu <span className="text-brand-red">Centro</span></>}
                </h1>
                <p className="text-muted-foreground max-w-xl mx-auto text-sm leading-relaxed">
                    Herramientas profesionales para gestionar, medir y escalar tu{' '}
                    {isProfessional(org?.center_type) ? 'negocio de coaching' : 'comunidad fitness'}.
                </p>
                {org?.plan && org.plan !== 'free' && org.plan !== 'pt_free' && (
                    <div className="pt-1">
                        <button
                            type="button"
                            onClick={handlePortal}
                            disabled={openingPortal}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-card border border-border hover:border-brand-red/40 text-xs font-bold text-foreground transition-colors disabled:opacity-60"
                        >
                            {openingPortal ? <Loader2 className="w-3.5 h-3.5 text-brand-red animate-spin" /> : <ExternalLink className="w-3.5 h-3.5 text-brand-red" />}
                            <span>Abrir Portal de Facturación Stripe</span>
                        </button>
                    </div>
                )}
            </header>

            {/* ── Cobros a Alumnos (Stripe Connect) ── */}
            <section>
                <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-muted-foreground mb-4 flex items-center gap-2">
                    <span className="w-1 h-3 bg-brand-red rounded-full" />
                    Cobros a Alumnos
                </h2>
                <ConnectSection organizationId={organizationId} />
            </section>

            {/* ── Plan de Plataforma ── */}
            <section id="plan-plataforma" className="scroll-mt-6">
                <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-muted-foreground mb-6 flex items-center gap-2">
                    <span className="w-1 h-3 bg-brand-red rounded-full" />
                    Plan de Plataforma
                </h2>
                <div className={clsx("grid gap-5", isProfessional(org?.center_type) ? "md:grid-cols-3" : "md:grid-cols-2 xl:grid-cols-4")}>
                    {(isProfessional(org?.center_type) ? PT_PLANS : plans).map((plan) => {
                        const isCurrent = currentPlanId === plan.id;
                        return (
                            <motion.div
                                key={plan.id}
                                whileHover={{ y: -5 }}
                                className={clsx(
                                    "relative flex flex-col p-8 rounded-[2.5rem] border bg-card backdrop-blur-xl transition-all",
                                    plan.highlight
                                        ? "border-brand-red/50 shadow-[0_0_40px_rgba(220,38,38,0.1)] ring-1 ring-brand-red/20"
                                        : "border-border hover:border-foreground/10"
                                )}
                            >
                                {plan.highlight && (
                                    <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-brand-red text-white text-[10px] font-black uppercase tracking-widest px-4 py-1.5 rounded-full shadow-lg">
                                        Más Popular
                                    </div>
                                )}

                                <div className="mb-8">
                                    <h3 className="text-2xl font-bold text-foreground italic uppercase tracking-tight mb-2">{plan.name}</h3>
                                    <p className="text-xs text-muted-foreground">{plan.description}</p>
                                </div>

                                <div className="mb-8 flex items-baseline gap-1">
                                    <span className="text-5xl font-heading font-black text-foreground">{plan.price}</span>
                                    {'period' in plan && <span className="text-muted-foreground font-bold text-xs uppercase">{(plan as any).period}</span>}
                                </div>

                                <ul className="space-y-4 mb-10 flex-1">
                                    {plan.features.map((feature: string, i: number) => (
                                        <li key={i} className="flex items-start gap-3">
                                            <div className={clsx(
                                                "mt-1 shrink-0 p-0.5 rounded-full",
                                                plan.id === 'pro' ? "bg-yellow-500/20 text-yellow-500" : "bg-brand-red/20 text-brand-red"
                                            )}>
                                                <Check className="w-3 h-3" />
                                            </div>
                                            <span className="text-xs text-foreground/80 font-medium">{feature}</span>
                                        </li>
                                    ))}
                                </ul>

                                <button
                                    onClick={() => handleUpgrade(plan)}
                                    disabled={updating !== null || isCurrent}
                                    className={clsx(
                                        "w-full py-4 rounded-2xl font-black text-[10px] uppercase tracking-[0.2em] transition-all transform active:scale-95",
                                        isCurrent
                                            ? "bg-muted/50 border border-border text-muted-foreground cursor-default"
                                            : plan.highlight
                                                ? "bg-brand-red text-white shadow-[0_10px_20px_rgba(220,38,38,0.3)] hover:bg-red-600"
                                                : "bg-foreground text-background hover:bg-foreground/90"
                                    )}
                                >
                                    {updating === plan.id ? "Procesando..." : isCurrent ? "Plan Actual" : plan.cta}
                                </button>
                            </motion.div>
                        );
                    })}
                </div>
            </section>

            {/* Pagos alternativos para Venezuela / LATAM */}
            <section className="bg-card border border-border p-8 rounded-[2.5rem] space-y-4">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="space-y-2 max-w-2xl">
                        <span className="inline-flex items-center gap-1.5 bg-brand-red text-white text-[10px] font-mono font-black uppercase tracking-widest px-3 py-1.5 rounded-sm shadow-sm shadow-brand-red/40">
                            <Globe className="w-3 h-3 flex-shrink-0" />
                            Venezuela &amp; LATAM
                        </span>
                        <h4 className="text-xl font-bold text-foreground italic uppercase">
                            ¿Prefieres pagar con Binance Pay (USDT) o Pago Móvil?
                        </h4>
                        <p className="text-xs text-muted-foreground leading-relaxed">
                            Puedes pagar automáticamente con tarjeta internacional (<strong>Zinli, Wally, Facebank o tarjeta USD/EUR</strong>) usando los botones de arriba con Stripe.
                            Si prefieres activar o renovar tu plan mediante <strong>Binance Pay (USDT)</strong> o <strong>Pago Móvil</strong>, escríbenos y activamos tu centro de inmediato.
                        </p>
                    </div>
                    <a
                        href={`mailto:facturacion@rivalfit.app?subject=${encodeURIComponent(`Activar plan RivalFit — ${org?.name || 'Mi Centro'}`)}&body=${encodeURIComponent(`Hola equipo de RivalFit,\n\nQuiero activar/renovar el plan para mi centro "${org?.name || ''}" (ID: ${organizationId}) mediante Binance Pay (USDT) o Pago Móvil.\n\nPlan deseado: Starter / Pro / Elite\nPaís: Venezuela\n\nGracias.`)}`}
                        className="shrink-0 inline-flex items-center justify-center gap-2 bg-brand-red hover:bg-red-600 text-white keep-white px-6 py-3.5 rounded-2xl font-black text-xs uppercase tracking-widest transition-all shadow-lg"
                    >
                        Solicitar Pago · facturacion@rivalfit.app
                    </a>
                </div>
            </section>

            <section className="bg-card border border-border p-10 rounded-[3rem]">
                <div className="flex flex-col md:flex-row gap-10 items-center">
                    <div className="h-20 w-20 rounded-3xl bg-brand-red/10 flex items-center justify-center shrink-0">
                        <Shield className="w-10 h-10 text-brand-red" />
                    </div>
                    <div className="flex-1 space-y-4">
                        <h4 className="text-xl font-bold text-foreground italic uppercase">Facturación Segura</h4>
                        <p className="text-xs text-muted-foreground leading-relaxed max-w-2xl">
                            Tus pagos están protegidos por Stripe (Europa en EUR y tarjetas internacionales como Zinli/Wally en USD).
                            Puedes solicitar facturas detalladas para deducir impuestos escribiendo a facturacion@rivalfit.app.
                        </p>
                    </div>
                </div>
            </section>
        </div>
    );
}
