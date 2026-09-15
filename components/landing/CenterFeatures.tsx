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
  Crown,
  QrCode,
  Activity,
  Tv,
  Check,
  Timer,
  Cpu,
  Layers,
  CircleDot,
  Radio,
  Sliders,
  DollarSign,
  Smartphone,
  Shield,
  Clock,
  ChevronRight,
  Gauge,
  Workflow
} from "lucide-react";

export default function CenterFeatures() {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annual">("monthly");
  
  // Interactive Box ROI Calculator State
  const [athleteCount, setAthleteCount] = useState<number>(120);
  const [monthlyFee, setMonthlyFee] = useState<number>(55);
  const [activeTabPreview, setActiveTabPreview] = useState<"tv" | "terminal" | "radar">("terminal");

  // Calculated Metrics
  const estimatedRevenue = athleteCount * monthlyFee;
  const hoursSaved = Math.round(athleteCount * 0.35);
  const recoveredAthletesValue = Math.round((athleteCount * 0.08) * monthlyFee * 12);

  const plans = [
    {
      id: "free",
      code: "TIER // 01",
      name: "FREE",
      badge: "LANZAMIENTO LATAM",
      tagline: "Para digitalizar tu box desde cero sin riesgo.",
      monthlyPrice: 0,
      annualEquivalent: 0,
      annualTotal: 0,
      memberLimit: "Hasta 20 miembros",
      icon: Zap,
      accent: "text-zinc-400",
      accentBg: "bg-zinc-800/60",
      borderHover: "hover:border-zinc-500/40",
      features: [
        "Hasta 20 atletas activos en base de datos",
        "Control de aforo & agenda semanal (5 clases)",
        "Check-in con lector QR en 1 tap",
        "PWA instalable para atletas y perfil de centro",
        "Muro social de comunidad y WOD diario",
        "Cero tarjetas de crédito para iniciar"
      ],
      cta: "Empezar Gratis",
      ctaHref: "/center-signup?plan=free",
      highlight: false,
    },
    {
      id: "starter",
      code: "TIER // 02",
      name: "STARTER",
      badge: "CRECIMIENTO",
      tagline: "Para boxes independientes en aceleración.",
      monthlyPrice: 29,
      annualEquivalent: 24,
      annualTotal: 290,
      memberLimit: "Hasta 80 miembros",
      icon: Flame,
      accent: "text-amber-400",
      accentBg: "bg-amber-400/10",
      borderHover: "hover:border-amber-400/40",
      features: [
        "Hasta 80 miembros activos ilimitados",
        "Clases, coaches y horarios sin restricciones",
        "Cobros automáticos y suscripciones recurrentes USD",
        "WOD Generator asistido por IA básica",
        "Tienda interna del box & control de inventario",
        "Notificaciones push automáticas a la PWA de atletas"
      ],
      cta: "Elegir Starter",
      ctaHref: "/center-signup?plan=starter",
      highlight: false,
    },
    {
      id: "pro",
      code: "TIER // 03 · PRO",
      name: "PRO",
      badge: "🔥 EL ESTÁNDAR RX",
      tagline: "La suite táctica completa con TV en vivo y Radar IA.",
      monthlyPrice: 59,
      annualEquivalent: 49,
      annualTotal: 590,
      memberLimit: "Hasta 200 miembros",
      icon: Sparkles,
      accent: "text-brand-orange",
      accentBg: "bg-brand-orange/15",
      borderHover: "border-brand-orange/60 shadow-[0_0_50px_rgba(255,107,0,0.25)]",
      features: [
        "Hasta 200 miembros activos en comunidad",
        "WOD Generator IA Pro con escalados automáticos",
        "Radar Anti-Churn predictivo (Detección de bajas)",
        "Modo Pantalla Box TV (Pizarra digital en tiempo real)",
        "Stripe Connect para liquidación directa en USD",
        "Benchmarking y métricas de rendimiento por coach",
        "Soporte prioritario VIP 24/7"
      ],
      cta: "Prueba Gratuita 14 Días",
      ctaHref: "/center-signup?plan=pro",
      highlight: true,
    },
    {
      id: "elite",
      code: "TIER // 04 · ELITE",
      name: "ELITE",
      badge: "MULTI-SEDE & CADENAS",
      tagline: "Escala corporativa y personalización total.",
      monthlyPrice: 99,
      annualEquivalent: 82,
      annualTotal: 990,
      memberLimit: "Atletas Ilimitados",
      icon: Crown,
      accent: "text-purple-400",
      accentBg: "bg-purple-500/10",
      borderHover: "hover:border-purple-500/40",
      features: [
        "Miembros y sedes ilimitadas interconectadas",
        "Panel central multi-sede con métricas consolidadas",
        "Marca blanca opcional para tu franquicia",
        "API abierta de integración y exportación",
        "Onboarding guiado con migración de base de datos en 24h",
        "SLA corporativo y Account Manager asignado"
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
      {/* ── 1. HERO BESPOKE TACTICAL COMMAND ── */}
      <section className="space-y-12">
        
        {/* Superior Telemetry Strip */}
        <div className="flex flex-col items-center text-center space-y-4">
          <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#0a0d13] border border-orange-500/30 text-orange-400 text-[10px] font-mono font-black uppercase tracking-[0.25em] shadow-[0_0_20px_rgba(255,107,0,0.15)]">
            <Radio className="w-3 h-3 animate-pulse text-brand-orange" />
            <span>RIVAL FIT // BOX OPERATING SYSTEM 2.0</span>
          </div>

          <h2 className="text-3xl sm:text-5xl md:text-6xl font-outfit font-black uppercase tracking-tight text-white max-w-4xl leading-[1.08]">
            MENOS PLANILLAS. MÁS CONTROL. <br />
            <span className="bg-clip-text text-transparent bg-gradient-to-r from-brand-orange via-orange-400 to-amber-300">
              EL SISTEMA DE GESTIÓN PARA BOXES DE ÉLITE.
            </span>
          </h2>

          <p className="text-zinc-400 text-sm md:text-base leading-relaxed max-w-2xl mx-auto font-medium">
            Olvídate del software genérico y aburrido. Rival Fit transforma la operativa de tu box con terminales tácticos de acceso, cobros automatizados en dólares y pizarras digitales en vivo para tus atletas.
          </p>
        </div>

        {/* ── 2. ASYMMETRIC COMMAND CONSOLE (BENTO ORIGINAL) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          
          {/* Main Stage: Interactive Live Console (7 Cols) */}
          <div className="lg:col-span-7 bg-[#0b0e14] border border-white/10 rounded-[2.5rem] p-6 sm:p-8 flex flex-col justify-between relative overflow-hidden shadow-[0_30px_90px_rgba(0,0,0,0.8)] group">
            {/* Ambient Backlight */}
            <div className="absolute top-0 right-0 w-96 h-96 bg-brand-orange/10 rounded-full blur-[100px] pointer-events-none" />
            
            {/* Top Command Bar */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full bg-emerald-500 animate-ping" />
                  <span className="text-xs font-mono font-bold text-white uppercase tracking-wider">
                    CONSOLE // LIVE RUNTIME
                  </span>
                </div>
                
                {/* Switcher Tabs */}
                <div className="flex items-center bg-black/50 p-1 rounded-xl border border-white/5 text-[10px] font-mono font-bold uppercase tracking-wider">
                  <button 
                    onClick={() => setActiveTabPreview("terminal")}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      activeTabPreview === "terminal" 
                        ? "bg-brand-orange text-white shadow-[0_0_15px_rgba(255,107,0,0.4)]" 
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Check-In Terminal
                  </button>
                  <button 
                    onClick={() => setActiveTabPreview("tv")}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      activeTabPreview === "tv" 
                        ? "bg-brand-orange text-white shadow-[0_0_15px_rgba(255,107,0,0.4)]" 
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Box TV Arena
                  </button>
                  <button 
                    onClick={() => setActiveTabPreview("radar")}
                    className={`px-3 py-1.5 rounded-lg transition-all ${
                      activeTabPreview === "radar" 
                        ? "bg-brand-orange text-white shadow-[0_0_15px_rgba(255,107,0,0.4)]" 
                        : "text-zinc-400 hover:text-white"
                    }`}
                  >
                    Radar Anti-Bajas
                  </button>
                </div>
              </div>

              {/* Dynamic Screen Area */}
              <div className="mt-6 bg-[#06080b] border border-white/10 rounded-2xl p-5 relative overflow-hidden font-mono">
                {/* Tech scanline effect */}
                <div className="absolute inset-0 bg-[linear-gradient(rgba(18,24,27,0)_50%,rgba(0,0,0,0.4)_50%)] bg-[length:100%_4px] pointer-events-none opacity-40" />

                {activeTabPreview === "terminal" && (
                  <div className="space-y-4 relative z-10">
                    <div className="flex items-center justify-between text-xs pb-3 border-b border-white/5">
                      <div className="flex items-center gap-2">
                        <QrCode className="w-4 h-4 text-brand-orange" />
                        <span className="text-zinc-300 font-bold uppercase">Aforo Clase 19:00 · WOD RX</span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                        18 / 20 OCUPADO (90%)
                      </span>
                    </div>

                    {/* Live Access Feed */}
                    <div className="space-y-2 text-[11px]">
                      <div className="flex items-center justify-between bg-white/[0.03] p-2.5 rounded-lg border border-white/5">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <div>
                            <p className="text-white font-bold">Mateo Valenzuela</p>
                            <p className="text-[9px] text-zinc-400">Plan Pro Anual · Cuota al día</p>
                          </div>
                        </div>
                        <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded text-[9px] font-bold">
                          [18:58:21] QR OK
                        </span>
                      </div>

                      <div className="flex items-center justify-between bg-white/[0.03] p-2.5 rounded-lg border border-white/5">
                        <div className="flex items-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                          <div>
                            <p className="text-white font-bold">Sofia Arismendi</p>
                            <p className="text-[9px] text-zinc-400">Plan Mensual · Cuota al día</p>
                          </div>
                        </div>
                        <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded text-[9px] font-bold">
                          [18:59:04] QR OK
                        </span>
                      </div>
                    </div>

                    <div className="pt-2 flex items-center justify-between text-[10px] text-zinc-400">
                      <span className="flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-orange-400" /> Próxima clase: Hyrox Conditioning (20:00)
                      </span>
                      <span className="text-amber-400 font-bold">Lista de espera: 2 atletas</span>
                    </div>
                  </div>
                )}

                {activeTabPreview === "tv" && (
                  <div className="space-y-4 relative z-10">
                    <div className="flex items-center justify-between text-xs pb-3 border-b border-white/5">
                      <div className="flex items-center gap-2">
                        <Tv className="w-4 h-4 text-amber-400" />
                        <span className="text-white font-bold uppercase">BOX ARENA TV // LEADERBOARD HOY</span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-amber-400/10 text-amber-400 border border-amber-400/20 text-[10px] font-bold">
                        WOD: "FRAN" RX
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      <div className="flex items-center justify-between bg-gradient-to-r from-amber-500/20 to-transparent p-2 rounded-lg border-l-2 border-amber-400">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-amber-400 text-sm">1º</span>
                          <span className="text-white font-bold">Esteban Gomez (Rx)</span>
                        </div>
                        <span className="font-black text-amber-300">02:34 MIN</span>
                      </div>

                      <div className="flex items-center justify-between bg-white/[0.02] p-2 rounded-lg border-l-2 border-zinc-500">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-zinc-400 text-sm">2º</span>
                          <span className="text-zinc-200 font-bold">Lucía Mendez (Rx)</span>
                        </div>
                        <span className="font-black text-zinc-300">02:51 MIN</span>
                      </div>

                      <div className="flex items-center justify-between bg-white/[0.02] p-2 rounded-lg border-l-2 border-orange-700">
                        <div className="flex items-center gap-2">
                          <span className="font-black text-orange-400 text-sm">3º</span>
                          <span className="text-zinc-200 font-bold">Javier Prado (Scaled)</span>
                        </div>
                        <span className="font-black text-zinc-300">03:10 MIN</span>
                      </div>
                    </div>
                  </div>
                )}

                {activeTabPreview === "radar" && (
                  <div className="space-y-4 relative z-10">
                    <div className="flex items-center justify-between text-xs pb-3 border-b border-white/5">
                      <div className="flex items-center gap-2">
                        <Activity className="w-4 h-4 text-brand-orange" />
                        <span className="text-white font-bold uppercase">RADAR ANTI-CHURN PREDICTIVO</span>
                      </div>
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                        98.4% RETENCIÓN
                      </span>
                    </div>

                    <div className="bg-orange-500/10 border border-orange-500/20 rounded-xl p-3 text-[11px] space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-orange-300 font-bold flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-brand-orange" /> Alerta de Inactividad Temprana
                        </span>
                        <span className="text-[9px] bg-orange-500/20 text-orange-400 px-1.5 py-0.5 rounded">Riesgo Alto</span>
                      </div>
                      <p className="text-zinc-300 text-[10px]">
                        Atleta <strong className="text-white">Martín R.</strong> no asiste hace 8 días. Rival Fit envió WhatsApp motivacional automático con reserva directa.
                      </p>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-zinc-400 pt-1">
                      <span>Bajas evitadas este mes: <strong className="text-emerald-400">+14 Atletas</strong></span>
                      <span>Ingreso protegido: <strong className="text-white">$770 USD/mes</strong></span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Insight */}
            <div className="mt-6 pt-5 border-t border-white/10 flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-0.5">
                <span className="text-xs font-outfit font-black text-white uppercase tracking-wide">
                  TODO EN UN SOLO SISTEMA UNIFICADO
                </span>
                <p className="text-zinc-400 text-xs">
                  Reemplaza 4 suscripciones separadas (agenda, pagos, pizarras y marketing).
                </p>
              </div>
              <Link 
                href="/center-signup?plan=pro" 
                className="px-5 py-2.5 rounded-xl bg-white text-black font-outfit font-black text-xs uppercase tracking-wider hover:bg-zinc-200 transition-all flex items-center gap-1.5 shadow-lg active:scale-95"
              >
                <span>Probar Gratis</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Right Column: 2 Tactical Micro-Cards (5 Cols) */}
          <div className="lg:col-span-5 flex flex-col gap-6">
            
            {/* Card 1: Cobros & Bóveda USD */}
            <div className="bg-[#0b0e14] border border-white/10 rounded-[2.5rem] p-7 flex flex-col justify-between relative overflow-hidden group hover:border-emerald-500/50 transition-all shadow-xl flex-1">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
                    <DollarSign className="w-5 h-5" />
                  </div>
                  <span className="text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                    STRIPE CONNECT USD
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-outfit font-black uppercase text-white tracking-wide">
                    Suscripciones Recurrentes & POS
                  </h3>
                  <p className="text-zinc-400 text-xs mt-1 leading-relaxed">
                    Cobra mensualidades en dólares con débito automático o registra pagos locales sin fricción. Liquidación directa a tu cuenta bancaria.
                  </p>
                </div>
              </div>

              <div className="mt-5 p-3.5 rounded-xl bg-black/60 border border-white/5 flex items-center justify-between text-xs font-mono">
                <div>
                  <span className="text-[9px] text-zinc-500 block uppercase">Tasa de Morosidad</span>
                  <span className="text-emerald-400 font-black text-sm">0.2% (CERO FUGAS)</span>
                </div>
                <div className="text-right">
                  <span className="text-[9px] text-zinc-500 block uppercase">Facturación Automática</span>
                  <span className="text-white font-bold">100% Sin Papel</span>
                </div>
              </div>
            </div>

            {/* Card 2: App de Atletas & Comunidad */}
            <div className="bg-[#0b0e14] border border-white/10 rounded-[2.5rem] p-7 flex flex-col justify-between relative overflow-hidden group hover:border-brand-orange/50 transition-all shadow-xl flex-1">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-orange-400">
                    <Smartphone className="w-5 h-5" />
                  </div>
                  <span className="text-[9px] font-mono font-bold text-orange-400 bg-orange-500/10 px-2 py-0.5 rounded border border-orange-500/20">
                    APP ATLETAS INCLUIDA
                  </span>
                </div>

                <div>
                  <h3 className="text-xl font-outfit font-black uppercase text-white tracking-wide">
                    Muro Social, PRs & Pasaporte
                  </h3>
                  <p className="text-zinc-400 text-xs mt-1 leading-relaxed">
                    Tus socios reservan, registran sus marcas personales y comparten sus entrenamientos en el muro de tu box. Fidelización al máximo nivel.
                  </p>
                </div>
              </div>

              <div className="mt-5 p-3.5 rounded-xl bg-black/60 border border-white/5 flex items-center justify-between text-xs font-mono">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-brand-orange animate-pulse" />
                  <span className="text-white font-bold text-[11px]">PWA Instalable · 1 Tap</span>
                </div>
                <span className="text-zinc-400 text-[10px]">Sin tiendas ni descargas pesadas</span>
              </div>
            </div>

          </div>

        </div>

      </section>

      {/* ── 3. INTERACTIVE BOX ROI SIMULATOR (DISEÑO ÚNICO E IMPACTANTE) ── */}
      <section className="bg-gradient-to-b from-[#0e1219] via-[#090c12] to-[#06070a] border border-orange-500/20 rounded-[3rem] p-8 sm:p-12 relative overflow-hidden shadow-2xl">
        {/* Glow ambient */}
        <div className="absolute -bottom-20 -left-20 w-80 h-80 bg-brand-orange/15 rounded-full blur-[120px] pointer-events-none" />

        <div className="max-w-4xl mx-auto space-y-10">
          
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-orange-400 text-[9px] font-mono font-bold uppercase tracking-widest">
              <Gauge className="w-3.5 h-3.5" />
              SIMULADOR DE IMPACTO FINANCIERO
            </div>
            <h3 className="text-2xl sm:text-4xl font-outfit font-black uppercase text-white tracking-tight">
              ¿CUÁNTO GANAS Y AHORRAS CON <span className="text-brand-orange">RIVAL FIT</span>?
            </h3>
            <p className="text-zinc-400 text-xs sm:text-sm font-medium max-w-xl mx-auto">
              Ajusta los parámetros de tu centro y descubre la proyección de facturación, horas de gestión ahorradas y atletas retenidos.
            </p>
          </div>

          {/* Sliders Control Deck */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 bg-black/40 p-6 sm:p-8 rounded-3xl border border-white/5">
            
            {/* Slider 1: Atletas Activos */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-zinc-300 uppercase">Atletas Activos en tu Box</span>
                <span className="text-lg font-outfit font-black text-brand-orange">{athleteCount} Atletas</span>
              </div>
              <input 
                type="range" 
                min="20" 
                max="400" 
                step="5"
                value={athleteCount}
                onChange={(e) => setAthleteCount(Number(e.target.value))}
                className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-orange-500"
              />
              <div className="flex justify-between text-[10px] font-mono text-zinc-500">
                <span>20 (Box pequeño)</span>
                <span>200 (Mediano)</span>
                <span>400+ (Macrobox)</span>
              </div>
            </div>

            {/* Slider 2: Cuota Promedio */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-bold text-zinc-300 uppercase">Cuota Mensual Promedio</span>
                <span className="text-lg font-outfit font-black text-emerald-400">${monthlyFee} USD / mes</span>
              </div>
              <input 
                type="range" 
                min="20" 
                max="150" 
                step="5"
                value={monthlyFee}
                onChange={(e) => setMonthlyFee(Number(e.target.value))}
                className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-emerald-500"
              />
              <div className="flex justify-between text-[10px] font-mono text-zinc-500">
                <span>$20 USD</span>
                <span>$75 USD</span>
                <span>$150 USD</span>
              </div>
            </div>

          </div>

          {/* Real-Time Telemetry Outputs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            
            <div className="bg-[#0b0e14] border border-white/10 rounded-2xl p-5 text-center space-y-1">
              <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest block">
                Facturación Mensual Estimada
              </span>
              <p className="text-2xl sm:text-3xl font-outfit font-black text-white">
                ${estimatedRevenue.toLocaleString()} <span className="text-xs text-zinc-500">USD</span>
              </p>
              <span className="text-[9px] font-mono text-emerald-400 font-bold block">100% Cobro Automatizado</span>
            </div>

            <div className="bg-[#0b0e14] border border-white/10 rounded-2xl p-5 text-center space-y-1">
              <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest block">
                Tiempo Ahorrado en Gestión
              </span>
              <p className="text-2xl sm:text-3xl font-outfit font-black text-brand-orange">
                ~{hoursSaved} <span className="text-xs text-zinc-500">Horas/mes</span>
              </p>
              <span className="text-[9px] font-mono text-zinc-400 block">Menos WhatsApp & planillas</span>
            </div>

            <div className="bg-[#0b0e14] border border-white/10 rounded-2xl p-5 text-center space-y-1">
              <span className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest block">
                Ingresos Salvados (Anti-Churn)
              </span>
              <p className="text-2xl sm:text-3xl font-outfit font-black text-amber-400">
                +${recoveredAthletesValue.toLocaleString()} <span className="text-xs text-zinc-500">USD/año</span>
              </p>
              <span className="text-[9px] font-mono text-amber-300 font-bold block">Retención por IA activa</span>
            </div>

          </div>

        </div>
      </section>

      {/* ── 4. PRICING ARCHITECTURE (CARBON STEEL TIERS) ── */}
      <section className="space-y-12">
        <div className="text-center space-y-4 max-w-2xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-zinc-300 text-[9px] font-mono font-bold uppercase tracking-widest">
            <Layers className="w-3 h-3 text-orange-400" />
            MODELO DE SUSCRIPCIÓN TRANSPARENTE
          </div>

          <h2 className="text-3xl sm:text-5xl font-outfit font-black uppercase tracking-tight text-white">
            PLANES DISEÑADOS PARA <span className="text-brand-orange">GANAR</span>
          </h2>
          <p className="text-zinc-400 text-xs sm:text-sm uppercase font-bold tracking-widest">
            Precios claros en USD · Sin comisiones ocultas · Cancela en cualquier momento
          </p>

          {/* Toggle Mensual / Anual */}
          <div className="pt-4 flex items-center justify-center">
            <div className="relative flex items-center bg-[#0d1017] p-1.5 rounded-full border border-white/10 shadow-2xl">
              <button
                type="button"
                onClick={() => setBillingCycle("monthly")}
                className={`relative px-6 py-2 text-xs font-black uppercase tracking-wider rounded-full transition-all duration-300 ${
                  billingCycle === "monthly"
                    ? "text-black bg-white shadow-lg font-outfit"
                    : "text-zinc-400 hover:text-white font-outfit"
                }`}
              >
                Mensual
              </button>
              <button
                type="button"
                onClick={() => setBillingCycle("annual")}
                className={`relative px-6 py-2 text-xs font-black uppercase tracking-wider rounded-full flex items-center gap-1.5 transition-all duration-300 ${
                  billingCycle === "annual"
                    ? "text-white bg-gradient-to-r from-brand-orange to-orange-600 shadow-[0_0_20px_rgba(255,107,0,0.5)] font-outfit"
                    : "text-zinc-400 hover:text-white font-outfit"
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
                className={`relative rounded-[2.5rem] p-7 flex flex-col justify-between transition-all duration-300 ${
                  plan.highlight
                    ? "bg-gradient-to-b from-[#18110b] via-[#0d0a08] to-[#070605] border-2 border-brand-orange shadow-[0_0_60px_rgba(255,107,0,0.25)] lg:-translate-y-2"
                    : "bg-gradient-to-b from-[#0e1117] via-[#090b0f] to-[#06070a] border border-white/[0.09] hover:border-white/20"
                }`}
              >
                {/* Tactical Top Tag */}
                <div className="flex items-center justify-between mb-4">
                  <span className="text-[8.5px] font-mono font-black text-zinc-500 uppercase tracking-widest">
                    {plan.code}
                  </span>
                  <div className={`p-2 rounded-xl ${plan.accentBg} ${plan.accent}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                </div>

                {/* Plan Details */}
                <div className="space-y-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-2xl font-outfit font-black uppercase tracking-wide text-white">
                        {plan.name}
                      </h3>
                      {plan.badge && (
                        <span className={`text-[8px] font-mono font-black uppercase tracking-wider px-2 py-0.5 rounded border ${
                          plan.highlight 
                            ? "bg-orange-500/20 text-orange-400 border-orange-500/40" 
                            : "bg-white/5 text-zinc-400 border-white/10"
                        }`}>
                          {plan.badge}
                        </span>
                      )}
                    </div>
                    <p className="text-zinc-400 text-xs mt-1.5 min-h-[34px] leading-relaxed">
                      {plan.tagline}
                    </p>
                  </div>

                  {/* Price Plate */}
                  <div className="py-3 border-y border-white/[0.06]">
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-4xl sm:text-5xl font-outfit font-black text-white tracking-tight">
                        ${displayPrice}
                      </span>
                      <span className="text-xs font-bold uppercase tracking-widest text-zinc-500">
                        USD / mes
                      </span>
                    </div>

                    {billingCycle === "annual" && plan.annualTotal > 0 ? (
                      <p className="text-[10px] font-mono font-bold text-amber-400 mt-1 uppercase tracking-wider">
                        Facturado ${plan.annualTotal} USD anuales
                      </p>
                    ) : (
                      <p className="text-[10px] font-medium text-zinc-500 mt-1 uppercase tracking-wider">
                        {plan.id === "free" ? "Gratis de por vida" : "Facturación mensual"}
                      </p>
                    )}

                    <div className="mt-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/5 border border-white/5 text-[10px] font-mono font-bold uppercase tracking-wider text-zinc-300">
                      <Users className="w-3 h-3 text-brand-orange" />
                      <span>{plan.memberLimit}</span>
                    </div>
                  </div>

                  {/* Features List */}
                  <ul className="space-y-3 pt-2">
                    {plan.features.map((feat, idx) => (
                      <li key={idx} className="flex items-start gap-2.5 text-xs text-zinc-300 font-medium leading-snug">
                        <Check className={`w-3.5 h-3.5 shrink-0 mt-0.5 ${
                          plan.highlight ? "text-brand-orange" : "text-emerald-400"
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
                    className={`group w-full py-3.5 px-4 rounded-xl text-xs font-black uppercase tracking-widest text-center flex items-center justify-center gap-2 transition-all duration-300 font-outfit ${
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

        {/* Bottom Tactical Trust Ticker */}
        <div className="pt-6 border-t border-white/[0.08] flex flex-wrap items-center justify-center gap-6 sm:gap-12 text-zinc-400 text-xs font-mono uppercase tracking-widest font-bold">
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
