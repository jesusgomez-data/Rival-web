"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import Link from "next/link";
import { 
  Calendar, 
  Building2, 
  Trophy, 
  CheckCircle2, 
  Sparkles, 
  Zap, 
  ShieldCheck, 
  ArrowRight,
  TrendingUp,
  Flame,
  Users,
  CreditCard,
  Crown
} from "lucide-react";

export default function CenterFeatures() {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");

  const plans = [
    {
      id: "free",
      name: "FREE",
      badge: "LANZAMIENTO LATAM",
      tagline: "Para empezar sin riesgo financiero",
      monthlyPrice: 0,
      annualEquivalent: 0,
      annualTotal: 0,
      memberLimit: "Hasta 20 miembros",
      icon: Zap,
      accent: "text-zinc-400",
      accentBg: "bg-zinc-800/40",
      borderHover: "hover:border-zinc-500/40",
      features: [
        "Hasta 20 miembros activos",
        "Hasta 5 clases por semana",
        "Check-in digital con QR",
        "App móvil para atletas incluida",
        "Feed social y comunidad básica",
        "Sin tarjeta de crédito requerida"
      ],
      cta: "Empezar Gratis",
      ctaHref: "/center-signup?plan=free",
      highlight: false,
    },
    {
      id: "starter",
      name: "STARTER",
      badge: "CRECIMIENTO",
      tagline: "Para boxes y gyms en fase de despegue",
      monthlyPrice: 29,
      annualEquivalent: 24,
      annualTotal: 290,
      memberLimit: "Hasta 80 miembros",
      icon: Flame,
      accent: "text-amber-400",
      accentBg: "bg-amber-400/10",
      borderHover: "hover:border-amber-400/40",
      features: [
        "Hasta 80 miembros activos",
        "Clases y horarios ilimitados",
        "Cobros automáticos en USD",
        "WOD Generator básico asistido por IA",
        "Tienda básica y stock del box",
        "Sincronización con Google Calendar",
        "Notificaciones push a atletas"
      ],
      cta: "Elegir Starter",
      ctaHref: "/center-signup?plan=starter",
      highlight: false,
    },
    {
      id: "pro",
      name: "PRO",
      badge: "🔥 MÁS POPULAR",
      tagline: "La suite definitiva con IA y retención predictiva",
      monthlyPrice: 59,
      annualEquivalent: 49,
      annualTotal: 590,
      memberLimit: "Hasta 200 miembros",
      icon: Sparkles,
      accent: "text-brand-orange",
      accentBg: "bg-brand-orange/15",
      borderHover: "border-brand-orange/50 shadow-[0_0_50px_rgba(255,107,0,0.18)]",
      features: [
        "Hasta 200 miembros activos",
        "WOD Generator con IA Completa",
        "Churn Prediction (Alerta de bajas)",
        "Leaderboards en vivo & Modo Pantalla TV",
        "Tienda avanzada + Stripe Connect",
        "Benchmarking competitivo de boxes",
        "Soporte prioritario por WhatsApp",
        "Reportes financieros y MRR en vivo"
      ],
      cta: "Prueba Gratuita 14 Días",
      ctaHref: "/center-signup?plan=pro",
      highlight: true,
    },
    {
      id: "elite",
      name: "ELITE",
      badge: "CADENAS & MULTI-SEDE",
      tagline: "Rendimiento corporativo y escala masiva",
      monthlyPrice: 99,
      annualEquivalent: 82,
      annualTotal: 990,
      memberLimit: "Atletas Ilimitados",
      icon: Crown,
      accent: "text-purple-400",
      accentBg: "bg-purple-500/10",
      borderHover: "hover:border-purple-500/40",
      features: [
        "Miembros y sedes ilimitadas",
        "Panel central multi-sede unificado",
        "Todo lo incluido en plan Pro",
        "Opción de Marca Blanca (PWA)",
        "API de integración y exportación total",
        "Onboarding VIP y migración guiada",
        "SLA y soporte directo 24/7"
      ],
      cta: "Elegir Elite",
      ctaHref: "/center-signup?plan=elite",
      highlight: false,
    }
  ];

  return (
    <motion.div
      key="center-content"
      initial={{ opacity: 0, y: 15 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -15 }}
      transition={{ duration: 0.35 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-10 space-y-24"
    >
      {/* ── BENTO SHOWCASE: INFRAESTRUCTURA DE ALTO RENDIMIENTO ── */}
      <section className="space-y-12">
        <div className="text-center space-y-4 max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-brand-orange/10 border border-brand-orange/20 text-brand-orange text-[10px] font-black uppercase tracking-widest">
            <span className="w-2 h-2 rounded-full bg-brand-orange animate-ping" />
            Software de Gestión Atlética
          </div>
          <h2 className="text-4xl sm:text-5xl md:text-6xl font-heading font-black italic uppercase tracking-tighter text-white leading-tight">
            POTENCIA TU BOX. <br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-brand-orange via-orange-400 to-amber-300">
              CERO FRICCIÓN. COBROS EN USD.
            </span>
          </h2>
          <p className="text-zinc-400 text-sm md:text-base leading-relaxed font-medium">
            Diseñado meticulosamente para boxes de CrossFit, entrenamiento funcional y gimnasios que buscan automatizar reservas, retener atletas con IA y facturar sin dolores de cabeza.
          </p>
        </div>

        {/* Asymmetrical Bento Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Card 1: Reservas & Aforo */}
          <div className="relative group overflow-hidden rounded-3xl bg-gradient-to-b from-[#111116] to-[#0a0a0d] border border-white/[0.08] p-8 hover:border-brand-orange/40 transition-all duration-500">
            <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity">
              <Calendar className="w-36 h-36 text-brand-orange" />
            </div>
            <div className="w-12 h-12 rounded-2xl bg-brand-orange/10 border border-brand-orange/20 flex items-center justify-center text-brand-orange mb-6 group-hover:scale-110 transition-transform">
              <Calendar className="w-6 h-6" />
            </div>
            <div className="inline-block px-2.5 py-0.5 rounded-md bg-white/5 text-[9px] font-black uppercase tracking-wider text-zinc-400 mb-2">
              Tiempo Real
            </div>
            <h3 className="text-xl font-heading font-black italic uppercase tracking-tight text-white mb-2">
              Reservas & Check-In en 1 Tap
            </h3>
            <p className="text-zinc-400 text-xs md:text-sm leading-relaxed mb-6">
              Control de aforo instantáneo, listas de espera automáticas y lectura de asistencia sin filas ni papel.
            </p>
            {/* Visual Micro-UI */}
            <div className="bg-black/60 rounded-2xl border border-white/5 p-3 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399]" />
                <span className="text-xs font-bold text-white">Clase 18:00 — WOD Rx</span>
              </div>
              <span className="text-[10px] font-black uppercase text-brand-orange bg-brand-orange/10 px-2 py-0.5 rounded-md">
                19 / 20 Plazas
              </span>
            </div>
          </div>

          {/* Card 2: Cobros & Facturación */}
          <div className="relative group overflow-hidden rounded-3xl bg-gradient-to-b from-[#111116] to-[#0a0a0d] border border-white/[0.08] p-8 hover:border-emerald-500/40 transition-all duration-500">
            <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity">
              <CreditCard className="w-36 h-36 text-emerald-400" />
            </div>
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 mb-6 group-hover:scale-110 transition-transform">
              <CreditCard className="w-6 h-6" />
            </div>
            <div className="inline-block px-2.5 py-0.5 rounded-md bg-white/5 text-[9px] font-black uppercase tracking-wider text-zinc-400 mb-2">
              100% Dolarizado
            </div>
            <h3 className="text-xl font-heading font-black italic uppercase tracking-tight text-white mb-2">
              Suscripciones & Cobros USD
            </h3>
            <p className="text-zinc-400 text-xs md:text-sm leading-relaxed mb-6">
              Pagos automáticos recurrentes vía Stripe Connect o registro de pagos manuales sin perder el control contable.
            </p>
            {/* Visual Micro-UI */}
            <div className="bg-black/60 rounded-2xl border border-white/5 p-3 flex items-center justify-between">
              <span className="text-xs font-bold text-zinc-300">Liquidación Mensual</span>
              <span className="text-sm font-black font-heading text-emerald-400">$3,480.00 USD</span>
            </div>
          </div>

          {/* Card 3: Leaderboards & Retención */}
          <div className="relative group overflow-hidden rounded-3xl bg-gradient-to-b from-[#111116] to-[#0a0a0d] border border-white/[0.08] p-8 hover:border-amber-400/40 transition-all duration-500">
            <div className="absolute top-0 right-0 p-8 opacity-[0.03] group-hover:opacity-[0.08] transition-opacity">
              <Trophy className="w-36 h-36 text-amber-400" />
            </div>
            <div className="w-12 h-12 rounded-2xl bg-amber-400/10 border border-amber-400/20 flex items-center justify-center text-amber-400 mb-6 group-hover:scale-110 transition-transform">
              <Trophy className="w-6 h-6" />
            </div>
            <div className="inline-block px-2.5 py-0.5 rounded-md bg-white/5 text-[9px] font-black uppercase tracking-wider text-zinc-400 mb-2">
              Pizarra Digital TV
            </div>
            <h3 className="text-xl font-heading font-black italic uppercase tracking-tight text-white mb-2">
              Leaderboards & Retención IA
            </h3>
            <p className="text-zinc-400 text-xs md:text-sm leading-relaxed mb-6">
              Ranking diario proyectable en las pantallas de tu box y alertas de deserción antes de que el atleta cancele.
            </p>
            {/* Visual Micro-UI */}
            <div className="bg-black/60 rounded-2xl border border-white/5 p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs">🥇</span>
                <span className="text-xs font-bold text-white truncate max-w-[120px]">Carlos M. (Rx)</span>
              </div>
              <span className="text-xs font-black text-amber-400">8:42 min</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── PRICING SECTION: PRECIOS TRANSPARENTES EN USD ── */}
      <section className="space-y-12">
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <h2 className="text-3xl sm:text-5xl font-heading font-black italic uppercase tracking-tighter text-white">
            PLANES DISEÑADOS PARA <span className="text-brand-orange">GANAR</span>
          </h2>
          <p className="text-zinc-400 text-xs sm:text-sm uppercase font-bold tracking-widest">
            Precios en USD · Sin comisiones ocultas · Cancela en cualquier momento
          </p>

          {/* Toggle Mensual / Anual */}
          <div className="pt-4 flex items-center justify-center">
            <div className="relative flex items-center bg-[#111116] p-1 rounded-full border border-white/10 shadow-inner">
              <button
                type="button"
                onClick={() => setBillingCycle("monthly")}
                className={`relative px-5 py-2 text-xs font-black uppercase tracking-wider rounded-full transition-all duration-300 ${
                  billingCycle === "monthly"
                    ? "text-black bg-white shadow-md"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                Mensual
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle("annual")}
                className={`relative px-5 py-2 text-xs font-black uppercase tracking-wider rounded-full flex items-center gap-1.5 transition-all duration-300 ${
                  billingCycle === "annual"
                    ? "text-white bg-gradient-to-r from-brand-orange to-orange-600 shadow-[0_0_20px_rgba(255,107,0,0.4)]"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                <span>Anual</span>
                <span className={`text-[9px] px-2 py-0.5 rounded-full font-black uppercase tracking-widest ${
                  billingCycle === "annual" ? "bg-black/40 text-amber-300" : "bg-brand-orange/20 text-brand-orange"
                }`}>
                  -17% (2 Meses Gratis)
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Grid de 4 Cards de Precios */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 items-stretch">
          {plans.map((plan) => {
            const Icon = plan.icon;
            const displayPrice = billingCycle === "annual" ? plan.annualEquivalent : plan.monthlyPrice;

            return (
              <div
                key={plan.id}
                className={`relative rounded-[2.2rem] p-7 flex flex-col justify-between transition-all duration-300 ${
                  plan.highlight
                    ? "bg-gradient-to-b from-[#18110b] via-[#0c0906] to-[#080706] border-2 border-brand-orange shadow-[0_0_60px_rgba(255,107,0,0.22)] lg:-translate-y-2"
                    : "bg-gradient-to-b from-[#111116] to-[#0a0a0d] border border-white/[0.08] hover:border-white/20"
                }`}
              >
                {/* Badge Top Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className={`text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full border ${
                    plan.highlight 
                      ? "bg-brand-orange text-white border-transparent shadow-[0_0_15px_rgba(255,107,0,0.5)]" 
                      : "bg-white/5 text-zinc-300 border-white/10"
                  }`}>
                    {plan.badge}
                  </div>
                  <div className={`p-2 rounded-xl ${plan.accentBg} ${plan.accent}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>

                {/* Plan Info */}
                <div className="space-y-4">
                  <div>
                    <h3 className="text-2xl font-heading font-black italic uppercase tracking-tight text-white">
                      {plan.name}
                    </h3>
                    <p className="text-zinc-400 text-xs mt-1 min-h-[32px] leading-relaxed">
                      {plan.tagline}
                    </p>
                  </div>

                  {/* Price Tag */}
                  <div className="py-2 border-y border-white/[0.06]">
                    <div className="flex items-baseline gap-1">
                      <span className="text-5xl font-heading font-black italic text-white tracking-tight">
                        ${displayPrice}
                      </span>
                      <span className="text-xs font-bold uppercase tracking-widest text-zinc-400">
                        USD/mes
                      </span>
                    </div>

                    {billingCycle === "annual" && plan.annualTotal > 0 ? (
                      <p className="text-[10px] font-bold text-amber-400 mt-1 uppercase tracking-wider">
                        Facturado ${plan.annualTotal} USD al año
                      </p>
                    ) : (
                      <p className="text-[10px] font-medium text-zinc-500 mt-1 uppercase tracking-wider">
                        {plan.id === "free" ? "Para siempre gratis" : "Facturación mensual regular"}
                      </p>
                    )}

                    <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/5 text-[10px] font-black uppercase tracking-wider text-zinc-200">
                      <Users className="w-3 h-3 text-brand-orange" />
                      <span>{plan.memberLimit}</span>
                    </div>
                  </div>

                  {/* Features List */}
                  <ul className="space-y-3 pt-2">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs text-zinc-300 font-medium leading-snug">
                        <CheckCircle2 className={`w-4 h-4 shrink-0 mt-0.5 ${
                          plan.highlight ? "text-brand-orange" : "text-zinc-400"
                        }`} />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA Button */}
                <div className="pt-8">
                  <Link
                    href={plan.ctaHref}
                    className={`group w-full py-3.5 px-4 rounded-xl text-xs font-black uppercase tracking-widest text-center flex items-center justify-center gap-2 transition-all duration-300 ${
                      plan.highlight
                        ? "bg-gradient-to-r from-brand-orange to-orange-600 text-white shadow-[0_0_25px_rgba(255,107,0,0.4)] hover:brightness-110 active:scale-[0.98]"
                        : "bg-white/10 hover:bg-white/15 text-white border border-white/10 active:scale-[0.98]"
                    }`}
                  >
                    <span>{plan.cta}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom Trust Ticker */}
        <div className="pt-6 border-t border-white/[0.08] flex flex-wrap items-center justify-center gap-6 sm:gap-12 text-zinc-400 text-xs uppercase tracking-widest font-bold">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400" />
            <span>Sin contratos de permanencia</span>
          </div>
          <div className="flex items-center gap-2">
            <Zap className="w-4 h-4 text-brand-orange" />
            <span>Migración desde tu software anterior en 24h</span>
          </div>
          <div className="flex items-center gap-2">
            <CreditCard className="w-4 h-4 text-amber-400" />
            <span>Cobros directos en USD vía Stripe</span>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
