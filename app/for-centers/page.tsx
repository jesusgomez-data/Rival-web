"use client";

import Image from "next/image";
import Link from "next/link";
import { motion } from "framer-motion";
import CenterDemo from "./CenterDemo";

import {
  ArrowRight, Check, Zap, BarChart3, Users,
  Shield, MessageSquare, Star, Flame, Trophy,
  Sun, Moon
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import { useRegionCurrency } from "@/lib/currency";

const fadeInUp = {
  initial: { opacity: 0, y: 20 },
  whileInView: { opacity: 1, y: 0 },
  transition: { duration: 0.5 },
};

const features = [
  {
    icon: Zap,
    title: 'Gestión Simple',
    description: 'Crea tu perfil en 5 minutos. Gestiona clases, miembros y horarios sin complicaciones.',
  },
  {
    icon: Users,
    title: 'Atrae Leads',
    description: 'Tu perfil visible en la red social. Usuarios descubren tu centro y solicitan clases prueba automáticamente.',
  },
  {
    icon: BarChart3,
    title: 'Analytics Avanzado',
    description: 'Retención, radar anti-bajas (Churn), ocupación de clases e ingresos en tiempo real.',
  },
  {
    icon: MessageSquare,
    title: 'Chat Integrado',
    description: 'Comunícate con tus coaches y miembros en una sola plataforma. Sin apps externas.',
  },
  {
    icon: Shield,
    title: 'Pagos Europa & LATAM',
    description: 'Stripe automático en EUR/USD (incluye Zinli y Wally) y opciones locales (Binance Pay y Pago Móvil) para Venezuela.',
  },
  {
    icon: Check,
    title: 'Tienda Incluida',
    description: 'Vende merchandising, suplementos y bonos de clases. Los ingresos van directamente a tu centro.',
  },
];

function buildPlans(symbol: string) {
  return [
    {
      name: '2 MESES GRATIS',
      price: `${symbol}0`,
      isFree: true,
      description: 'Oferta de Lanzamiento (Acceso Pro)',
      features: [
        '60 días gratis con funciones Pro',
        'Sin tarjeta de crédito requerida',
        'Reservas, check-in QR y WODs diarios',
        'Pantalla Box TV Arena en vivo',
        'Feed de comunidad y captación de leads',
      ],
      cta: 'Empezar Gratis Ahora',
      ctaLink: '/center-signup',
      highlight: true,
      badge: '🎉 2 Meses Gratis',
    },
    {
      name: 'STARTER',
      price: `${symbol}29`,
      period: '/mes',
      annualNote: `o ${symbol}290/año (ahorra ${symbol}58)`,
      description: 'Para boxes y gyms en crecimiento',
      features: [
        'Hasta 80 miembros activos',
        'Clases ilimitadas y lista de espera',
        'Cobros y facturación integrados',
        'Check-in QR y comunicados masivos',
        'Tienda del centro incluida',
        'Notificaciones push automáticas',
      ],
      cta: 'Empezar con Starter',
      ctaLink: '/center-signup?plan=starter',
      highlight: false,
      badge: '🔥 Más Popular',
    },
    {
      name: 'PRO',
      price: `${symbol}59`,
      period: '/mes',
      annualNote: `o ${symbol}590/año (ahorra ${symbol}118)`,
      description: 'Para centros con mayor volumen',
      features: [
        'Hasta 200 miembros activos',
        'Generador de WODs con IA',
        'Pantalla Box TV Arena en sala',
        'Analytics y Radar Anti-Bajas (Churn)',
        'Programación 1:1 de alumnos',
        'Tienda avanzada + Stripe Connect',
        'Soporte prioritario por WhatsApp',
      ],
      cta: 'Empezar con Pro',
      ctaLink: '/center-signup?plan=pro',
      highlight: false,
      badge: null,
    },
    {
      name: 'ELITE',
      price: `${symbol}99`,
      period: '/mes',
      annualNote: `o ${symbol}990/año (ahorra ${symbol}198)`,
      description: 'Para cadenas y centros de alto volumen',
      features: [
        'Miembros ilimitados',
        'Multi-sede centralizado',
        'Todo lo incluido en el plan Pro',
        'Roles ilimitados de coaches y staff',
        'Soporte prioritario 24/7',
        'Onboarding y migración personalizada',
      ],
      cta: 'Contactar Ventas',
      ctaLink: 'mailto:partners@rivalfit.app',
      highlight: false,
      badge: null,
    },
  ];
}

const steps = [
  {
    title: 'Registra tu Centro',
    description: 'Crea tu perfil oficial en menos de 5 minutos y selecciona tu deporte.',
  },
  {
    title: 'Configura tus Clases',
    description: 'Sincroniza tus horarios y establece la capacidad máxima de tu box.',
  },
  {
    title: 'Recibe Atletas',
    description: 'Los usuarios de la red social verán tu centro y podrán reservar clases prueba.',
  },
  {
    title: 'Automatiza tus Pagos',
    description: 'Gestiona suscripciones y pagos recurrentes de forma 100% segura.',
  },
];

export default function ForCenters() {
  const { currency, symbol, isEurope, setCurrency } = useRegionCurrency();
  const plans = buildPlans(symbol);

  return (
    <div className="min-h-screen flex flex-col font-sans selection:bg-brand-red selection:text-white bg-background text-foreground transition-colors duration-300">

      {/* Navbar */}
      <nav className="fixed w-full z-50 bg-background/90 backdrop-blur-md border-b border-border transition-colors">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 group">
            <Image src="/logo.svg" alt="Rival Logo" width={32} height={32} className="w-8 h-8 group-hover:scale-110 transition-transform" />
            <span className="font-heading font-bold text-2xl tracking-tighter text-foreground group-hover:text-brand-red transition-colors">RIVAL</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
            <a href="#features" className="hover:text-foreground transition-colors">Funcionalidades</a>
            <a href="#pricing" className="hover:text-foreground transition-colors">Planes</a>
            <Link href="/" className="text-brand-red hover:text-red-400 transition-colors font-bold">Para Atletas</Link>
          </div>
          <div className="flex items-center gap-4">
            <ThemeToggle />
            <Link href="/login?next=center" className="bg-brand-red hover:bg-brand-accent text-white keep-white px-5 py-2.5 rounded-full font-bold text-sm transition-all transform hover:scale-105 shadow-[0_0_20px_rgba(220,38,38,0.4)]">
              Acceso Centro
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-20 lg:pt-48 lg:pb-32 overflow-hidden flex items-center min-h-[90vh]">
        <div className="absolute inset-0 z-0 hidden dark:block pointer-events-none">
          <div className="absolute inset-0 bg-grid-tech opacity-20" />
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-brand-red/15 rounded-full blur-[140px]" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-brand-orange/10 rounded-full blur-[140px]" />
          <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
        </div>

        <div className="max-w-7xl mx-auto px-6 relative z-10 text-center lg:text-left grid lg:grid-cols-2 gap-12 items-center">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.8 }}>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-500 text-xs font-bold mb-6">
              <Shield className="w-3 h-3 fill-current" />
              PARTNER ECOSYSTEM
            </div>
            <h1 className="font-heading text-6xl lg:text-8xl font-bold leading-[0.9] mb-6 tracking-tight text-foreground">
              DOMINA <br />
              <span className="text-brand-red">TU MERCADO.</span>
            </h1>
            <p className="text-muted-foreground dark:text-gray-300 text-lg lg:text-xl mb-8 leading-relaxed max-w-lg mx-auto lg:mx-0">
              La plataforma de gestión para centros que no se conforman. Atrae leads de la red social <span className="text-foreground font-bold">Rival</span> y automatiza tu éxito.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start">
              <Link href="/center-signup" className="bg-brand-red hover:bg-brand-accent text-white keep-white px-6 py-3 rounded-full font-bold text-sm flex items-center justify-center gap-2 whitespace-nowrap transition-all shadow-[0_0_30px_rgba(220,38,38,0.3)] transform hover:scale-105">
                Empezar 2 Meses Gratis <ArrowRight className="w-4 h-4" />
              </Link>
              <a href="#live-demo" className="px-6 py-3 rounded-full font-bold text-sm border border-border hover:bg-muted text-foreground whitespace-nowrap transition-all transform hover:scale-105 text-center">
                Probar Demo en Vivo
              </a>
            </div>
          </motion.div>

          {/* Hero Stats Card */}
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="grid grid-cols-2 gap-4">
            <div className="bg-card/50 backdrop-blur-md border border-border p-8 rounded-3xl text-center">
              <div className="text-4xl font-heading font-bold text-brand-red mb-1">5,000+</div>
              <div className="text-xs text-muted-foreground uppercase font-bold tracking-widest">Centros en EU</div>
            </div>
            <div className="bg-card/50 backdrop-blur-md border border-border p-8 rounded-3xl text-center">
              <div className="text-4xl font-heading font-bold text-brand-red mb-1">30%</div>
              <div className="text-xs text-muted-foreground uppercase font-bold tracking-widest">Conv. Trials</div>
            </div>
            <div className="col-span-2 bg-gradient-to-r from-brand-red/10 to-transparent backdrop-blur-md border border-border p-8 rounded-3xl flex justify-between items-center bg-card/30">
              <div className="text-left">
                <div className="text-2xl font-bold text-foreground">500K+</div>
                <div className="text-xs text-muted-foreground uppercase font-bold tracking-widest">Miembros Activos</div>
              </div>
              <Flame className="w-10 h-10 text-brand-red" />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Interactive Demo Section */}
      <section id="live-demo" className="py-20 bg-background relative border-t border-border overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-brand-red/5 to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto px-6 relative z-10">
          <div className="text-center mb-12">
            <h2 className="text-3xl lg:text-4xl font-heading font-bold mb-4 text-foreground">
              Así es <span className="text-brand-red">RIVAL CENTERS</span>
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
              Explora una demostración interactiva de cómo tu centro gestionará clases, atletas y leads en tiempo real.
            </p>
          </div>
          <CenterDemo />
        </div>
      </section>

      {/* How it Works Section */}
      <section className="py-32 bg-muted/30">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-20">
            <h2 className="text-4xl lg:text-5xl font-heading font-bold mb-6 text-foreground text-center">
              ¿Cómo <span className="text-brand-red">funciona?</span>
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">
              Simplificamos el proceso para que puedas centrarte en lo que importa: tus atletas.
            </p>
          </div>

          <div className="grid md:grid-cols-4 gap-8 relative">
            {/* Connection Line (Desktop) */}
            <div className="hidden md:block absolute top-12 left-0 right-0 h-0.5 bg-gradient-to-r from-brand-red/0 via-brand-red/20 to-brand-red/0" />

            {steps.map((step, i) => (
              <div key={i} className="relative z-10 flex flex-col items-center text-center group">
                <div className="w-16 h-16 rounded-2xl bg-card border border-border flex items-center justify-center text-xl font-black text-brand-red mb-8 group-hover:scale-110 group-hover:rotate-6 transition-all shadow-lg group-hover:shadow-brand-red/20 group-hover:border-brand-red/50">
                  {i + 1}
                </div>
                <h3 className="text-xl font-bold mb-4 font-heading text-foreground">{step.title}</h3>
                <p className="text-muted-foreground leading-relaxed text-sm">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-32 bg-background border-y border-border">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-20">
            <h2 className="text-4xl lg:text-5xl font-heading font-bold mb-6 text-foreground">Todo lo que <span className="text-brand-red">necesitas</span></h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg">Herramientas diseñadas para centros deportivos que buscan la excelencia operativa.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {features.map((feature, i) => (
              <motion.div
                key={i}
                whileHover={{ translateY: -8 }}
                className="p-8 rounded-2xl bg-card border border-border hover:border-brand-red/50 transition-all group"
              >
                <div className="mb-6 bg-muted p-4 rounded-xl w-fit group-hover:bg-brand-red/10 transition-colors border border-border">
                  <feature.icon className="w-6 h-6 text-brand-red" />
                </div>
                <h3 className="text-xl font-bold mb-3 font-heading text-foreground">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed text-sm">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-32 bg-background">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl lg:text-5xl font-heading font-bold mb-6 text-foreground">Planes de <span className="text-brand-red">Crecimiento</span></h2>
            <p className="text-muted-foreground max-w-2xl mx-auto text-lg mb-5">Sin costes ocultos. Sin complicaciones. Cancela cuando quieras.</p>

            {/* Selector regional de moneda: EUR en Europa, USD en Venezuela/LATAM/Global */}
            <div className="flex flex-col items-center gap-3 mb-6">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-card border border-border">
                <button
                  type="button"
                  onClick={() => setCurrency('EUR')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${currency === 'EUR' ? 'bg-brand-red text-white keep-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    }`}
                >
                  🇪🇺 Europa (EUR €)
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency('USD')}
                  className={`px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-wider transition-all cursor-pointer ${currency === 'USD' ? 'bg-brand-red text-white keep-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    }`}
                >
                  🌎 Venezuela / LATAM (USD $)
                </button>
              </div>
              <p className="text-xs text-muted-foreground">
                {isEurope
                  ? 'Pagos automáticos con Stripe (Tarjeta / SEPA en Euros).'
                  : 'Pagos automáticos con Stripe (Zinli, Wally, tarjeta USD) y opciones locales para Venezuela (Binance Pay USDT y Pago Móvil).'}
              </p>
            </div>

            {/* 2-month free trial banner */}
            <div className="inline-flex items-center gap-3 bg-brand-red/10 border border-brand-red/30 rounded-2xl px-6 py-3">
              <span className="text-2xl">🎉</span>
              <div className="text-left">
                <p className="text-brand-red font-black uppercase tracking-wider text-sm">2 Meses Completamente Gratis</p>
                <p className="text-muted-foreground text-xs">Sin tarjeta de crédito · Oferta exclusiva de lanzamiento</p>
              </div>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {plans.map((plan, i) => (
              <motion.div
                key={i}
                whileHover={{ translateY: -8 }}
                className={`rounded-2xl p-8 transition-all border flex flex-col ${plan.highlight
                  ? "bg-gradient-to-b from-brand-red/20 to-card border-brand-red/50 ring-2 ring-brand-red/20 relative"
                  : "bg-card border-border hover:border-brand-red/30"
                  }`}
              >
                {plan.highlight && (
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                    <span className="bg-brand-red text-white keep-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-wider">{plan.badge || 'Más Popular'}</span>
                  </div>
                )}

                <h3 className="text-2xl font-heading font-bold text-foreground mb-2">{plan.name}</h3>
                <p className="text-muted-foreground text-sm mb-4">{plan.description}</p>

                <div className="mb-6">
                  <span className="text-4xl font-heading font-bold text-foreground">{plan.price}</span>
                  {!plan.isFree && <span className="text-muted-foreground ml-2">/mes</span>}
                  {plan.annualNote && <p className="text-xs text-muted-foreground mt-1">{plan.annualNote}</p>}
                </div>

                <ul className="space-y-3 mb-8 flex-grow">
                  {plan.features.map((feature, idx) => (
                    <li key={idx} className="flex items-center gap-3 text-muted-foreground text-sm">
                      <Check className="w-4 h-4 text-brand-red flex-shrink-0" />
                      {feature}
                    </li>
                  ))}
                </ul>

                <Link
                  href={plan.ctaLink}
                  className={`w-full py-3 rounded-xl font-bold text-center transition-all transform hover:scale-105 ${plan.highlight
                    ? "bg-brand-red text-white hover:bg-brand-accent shadow-[0_0_20px_rgba(220,38,38,0.3)]"
                    : "border border-border text-foreground hover:bg-muted"
                    }`}
                >
                  {plan.cta}
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-32 bg-card/20 border-t border-border">
        <div className="max-w-7xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-heading font-bold text-foreground mb-16">Voces de la <span className="text-brand-red">Industria</span></h2>
          <div className="grid md:grid-cols-3 gap-8 text-left">
            <div className="p-8 rounded-2xl bg-card border border-border italic text-muted-foreground flex flex-col justify-between">
              <p>"Con Rival ganamos 25 miembros nuevos en el primer mes gracias a las solicitudes de prueba desde el feed social."</p>
              <div className="mt-6 flex items-center gap-3 not-italic">
                <div className="w-10 h-10 bg-brand-red rounded-full flex items-center justify-center font-bold text-white">JG</div>
                <div>
                  <p className="text-foreground font-bold text-sm">Juan García</p>
                  <p className="text-muted-foreground text-xs">Head Coach · Box Madrid Elite</p>
                </div>
              </div>
            </div>

            <div className="p-8 rounded-2xl bg-card border border-border italic text-muted-foreground flex flex-col justify-between">
              <p>"La pantalla Box TV Arena cambió el ambiente de las clases de las 19:00. Todos los socios registran sus marcas para verse en el ranking."</p>
              <div className="mt-6 flex items-center gap-3 not-italic">
                <div className="w-10 h-10 bg-brand-red rounded-full flex items-center justify-center font-bold text-white">LM</div>
                <div>
                  <p className="text-foreground font-bold text-sm">Laura Morales</p>
                  <p className="text-muted-foreground text-xs">Propietaria · Distrito HYROX Club</p>
                </div>
              </div>
            </div>

            <div className="p-8 rounded-2xl bg-card border border-border italic text-muted-foreground flex flex-col justify-between">
              <p>"El Churn Radar nos avisa cuando un socio lleva 10 días sin venir. Hemos reducido las bajas mensuales a menos de la mitad."</p>
              <div className="mt-6 flex items-center gap-3 not-italic">
                <div className="w-10 h-10 bg-brand-red rounded-full flex items-center justify-center font-bold text-white">DR</div>
                <div>
                  <p className="text-foreground font-bold text-sm">Daniel Ruiz</p>
                  <p className="text-muted-foreground text-xs">Director · Norte Strength Studio</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-12 bg-card mt-auto">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row justify-between items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-brand-red rounded-sm" />
            <span className="font-heading font-bold text-lg text-foreground">RIVAL CENTERS</span>
          </div>
          <div className="text-muted-foreground text-sm">
            © {new Date().getFullYear()} Rival Inc. Soluciones para Centros Deportivos.
          </div>
        </div>
      </footer>
    </div>
  );
}