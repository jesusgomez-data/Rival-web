"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Tv,
  Sparkles,
  ScanLine,
  Bell,
  Flame,
  ArrowUpRight,
  ArrowRight,
  CheckCircle2,
  Play,
  Pause,
  RotateCcw,
  AlertTriangle,
  Send,
  Trophy,
  Dumbbell,
  QrCode,
} from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";

type DemoTab = "resumen" | "boxtv" | "wodia" | "radar";

const SAMPLE_WODS: Record<string, { title: string; format: string; cap: string; blocks: string[] }> = {
  crossfit: {
    title: "RIVAL ENGINE // METCON",
    format: "AMRAP 16 MIN",
    cap: "RX: 42.5/30 kg · Scaled: 30/20 kg",
    blocks: [
      "400m Run (o 500m Row)",
      "15 Thrusters con barra",
      "12 Chest-to-Bar Pull-ups",
      "9 Burpees Over the Bar",
    ],
  },
  hyrox: {
    title: "HYROX RACE PREP // ENGINE",
    format: "FOR TIME · CAP 28 MIN",
    cap: "Individual / Doubles",
    blocks: [
      "1.000m SkiErg @ ritmo carrera",
      "1 km Run + 50m Sled Push (152/102 kg)",
      "1 km Run + 80m Burpee Broad Jumps",
      "100 Wall Balls (9/6 kg) unbroken sets",
    ],
  },
  strength: {
    title: "OLYMPIC + SQUAT CYCLE",
    format: "E2MOM x 6 + FOR TIME",
    cap: "Fuerza + Sprint corto",
    blocks: [
      "Parte A: 6 sets de 2 Squat Cleans @ 80-85% 1RM",
      "Parte B (Sprint 7 min): 21-15-9",
      "Calorie Assault Bike",
      "Toes-to-Bar",
    ],
  },
};

export default function CenterDemo() {
  const [activeTab, setActiveTab] = useState<DemoTab>("resumen");
  const [mounted, setMounted] = useState(false);

  // Box TV live timer simulation
  const [timerRunning, setTimerRunning] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(14 * 60 + 28);

  // WOD IA interactive state
  const [wodStyle, setWodStyle] = useState<"crossfit" | "hyrox" | "strength">("crossfit");
  const [generatingWod, setGeneratingWod] = useState(false);

  // Churn Radar interactive state
  const [contactedIds, setContactedIds] = useState<string[]>([]);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!timerRunning || activeTab !== "boxtv") return;
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 16 * 60));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, activeTab]);

  if (!mounted) return null;

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");

  const handleSelectWodStyle = (style: "crossfit" | "hyrox" | "strength") => {
    if (style === wodStyle) return;
    setGeneratingWod(true);
    setWodStyle(style);
    setTimeout(() => setGeneratingWod(false), 350);
  };

  const tabs: { id: DemoTab; label: string; badge?: string; icon: any }[] = [
    { id: "resumen", label: "Resumen & Leads", icon: LayoutDashboard },
    { id: "boxtv", label: "Box TV Arena", badge: "LIVE", icon: Tv },
    { id: "wodia", label: "WOD con IA", badge: "IA", icon: Sparkles },
    { id: "radar", label: "Churn Radar & QR", icon: ScanLine },
  ];

  const currentWod = SAMPLE_WODS[wodStyle];

  return (
    <div className="w-full max-w-6xl mx-auto mt-8 md:mt-10 mb-8 relative z-20">
      {/* Mobile / Quick Tab Pills */}
      <div className="flex flex-wrap items-center justify-center gap-2 mb-4">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-black uppercase tracking-wider transition-all border ${
                active
                  ? "bg-brand-red text-white border-brand-red shadow-[0_0_20px_rgba(220,38,38,0.35)]"
                  : "bg-card text-muted-foreground border-border hover:text-foreground hover:border-brand-red/40"
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              {tab.label}
              {tab.badge && (
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded-full font-mono ${
                    active ? "bg-white/20 text-white" : "bg-brand-red/15 text-brand-red"
                  }`}
                >
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Browser Frame */}
      <div className="rounded-2xl overflow-hidden border border-border shadow-2xl bg-card flex flex-col">
        <div className="h-10 bg-muted/50 border-b border-border flex items-center px-4 gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500/80" />
          <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
          <div className="w-3 h-3 rounded-full bg-green-500/80" />
          <div className="mx-auto text-xs font-mono text-muted-foreground flex-1 text-center">
            rivalfit.app/dashboard/gyms/rival-madrid/{activeTab}
          </div>
          <ThemeToggle className="scale-75" />
        </div>

        <div className="flex min-h-[520px] md:h-[560px] overflow-hidden bg-background">
          {/* Desktop Sidebar */}
          <aside className="w-60 border-r border-border bg-card/40 flex-col hidden md:flex shrink-0">
            <div className="p-5">
              <div className="flex items-center gap-2.5 mb-6">
                <div className="w-8 h-8 bg-brand-red rounded-lg flex items-center justify-center font-black text-white text-xs shadow">
                  R
                </div>
                <div>
                  <div className="font-heading font-black text-sm text-foreground leading-none">
                    RIVAL MADRID
                  </div>
                  <div className="text-[9px] font-bold uppercase tracking-widest text-brand-red mt-0.5">
                    VISTA PROPIETARIO · PRO
                  </div>
                </div>
              </div>

              <nav className="space-y-1.5">
                {tabs.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                      activeTab === item.id
                        ? "bg-brand-red/10 text-brand-red border border-brand-red/20"
                        : "text-muted-foreground hover:bg-muted hover:text-foreground border border-transparent"
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <item.icon className="w-4 h-4 shrink-0" />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.badge && (
                      <span className="text-[9px] font-mono font-black px-1.5 py-0.5 rounded bg-brand-red/15 text-brand-red">
                        {item.badge}
                      </span>
                    )}
                  </button>
                ))}
              </nav>
            </div>

            <div className="mt-auto p-4 border-t border-border bg-muted/20 space-y-2">
              <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider">
                ¿Quieres verlo con tus datos?
              </p>
              <Link
                href="/center-signup"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand-red hover:bg-red-600 text-white py-2.5 px-3 text-[11px] font-black uppercase tracking-wider transition-all shadow"
              >
                Activar 2 Meses Gratis <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </aside>

          {/* Interactive Main Viewport */}
          <main className="flex-1 overflow-y-auto p-5 md:p-7 relative">
            <AnimatePresence mode="wait">
              {activeTab === "resumen" && (
                <motion.div
                  key="resumen"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-6"
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <h3 className="text-xl font-heading font-black italic uppercase text-foreground">
                        Operativa en Tiempo Real
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Clases llenas, ingresos automáticos y nuevos atletas desde la red social Rival.
                      </p>
                    </div>
                    <span className="hidden sm:inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest px-3 py-1 rounded-full bg-green-500/10 text-green-500 border border-green-500/20">
                      ● 24 atletas en sala
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[
                      { label: "Socios Activos", value: "164", up: "+18 este mes", highlight: false },
                      { label: "Facturación Mes", value: "$8,420", up: "+14% automático", highlight: false },
                      { label: "Clases Prueba (Red Rival)", value: "19", up: "32% conversión", highlight: true },
                    ].map((m) => (
                      <div
                        key={m.label}
                        className={`p-4 rounded-2xl border ${
                          m.highlight ? "border-brand-red/30 bg-brand-red/5" : "border-border bg-card"
                        }`}
                      >
                        <div className="text-xs font-bold text-muted-foreground flex justify-between">
                          {m.label}
                          {m.highlight && <Flame className="w-4 h-4 text-brand-red" />}
                        </div>
                        <div className="mt-2 flex items-baseline justify-between gap-2">
                          <span className="text-2xl font-heading font-black text-foreground">{m.value}</span>
                          <span className="text-[11px] font-bold text-green-500 inline-flex items-center">
                            <ArrowUpRight className="w-3 h-3 mr-0.5" /> {m.up}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black uppercase tracking-wider text-foreground">
                          Próximas Clases de Hoy
                        </span>
                        <span className="text-[10px] text-brand-red font-bold">Lista de espera automática</span>
                      </div>
                      {[
                        { time: "18:00", name: "WOD Cross Training", coach: "Coach Mario", spots: "18/20", full: false },
                        { time: "19:00", name: "HYROX Engine", coach: "Coach Laura", spots: "20/20 (+3 espera)", full: true },
                        { time: "20:00", name: "Halterofilia Técnica", coach: "Coach Dani", spots: "13/16", full: false },
                      ].map((c) => (
                        <div
                          key={c.time}
                          className="flex items-center justify-between p-3 rounded-xl bg-background/60 border border-border/60"
                        >
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-black text-sm text-brand-red">{c.time}</span>
                            <div>
                              <p className="text-xs font-bold text-foreground">{c.name}</p>
                              <p className="text-[11px] text-muted-foreground">{c.coach}</p>
                            </div>
                          </div>
                          <span
                            className={`text-xs font-black px-2.5 py-1 rounded-full ${
                              c.full ? "bg-amber-500/10 text-amber-500" : "bg-green-500/10 text-green-500"
                            }`}
                          >
                            {c.spots}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="bg-card border border-border rounded-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-black uppercase tracking-wider text-foreground">
                          Solicitudes de Prueba
                        </span>
                        <Bell className="w-3.5 h-3.5 text-brand-red" />
                      </div>
                      {[
                        { name: "Carlos M.", tag: "Descubierto en el Feed", when: "Hace 8 min" },
                        { name: "Andrea P.", tag: "Busca HYROX Madrid", when: "Hace 42 min" },
                        { name: "Sergio V.", tag: "Invitado por socio", when: "Hace 2 h" },
                      ].map((l) => (
                        <div key={l.name} className="p-2.5 rounded-xl bg-background/60 border border-border/60">
                          <div className="flex justify-between text-xs font-bold text-foreground">
                            <span>{l.name}</span>
                            <span className="text-[10px] text-muted-foreground">{l.when}</span>
                          </div>
                          <p className="text-[11px] text-brand-red font-medium mt-0.5">{l.tag}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === "boxtv" && (
                <motion.div
                  key="boxtv"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="rounded-2xl bg-zinc-950 text-white p-5 md:p-6 border border-white/10 space-y-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                    <div>
                      <span className="text-[10px] font-mono font-black uppercase tracking-widest text-brand-red">
                        ● MODO TELEVISIÓN DE SALA · FULL HD
                      </span>
                      <h3 className="text-xl font-heading font-black italic uppercase">
                        BOX TV ARENA — CLASE 19:00
                      </h3>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setTimerRunning((r) => !r)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-red hover:bg-red-600 text-white text-xs font-black uppercase tracking-wider transition-all"
                      >
                        {timerRunning ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        {timerRunning ? "Pausar Reloj" : "Reanudar"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setSecondsLeft(16 * 60)}
                        className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-all"
                        title="Reiniciar reloj"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    <div className="lg:col-span-5 text-center bg-black/60 rounded-2xl p-6 border border-brand-red/30 shadow-[0_0_35px_rgba(220,38,38,0.15)]">
                      <p className="text-xs font-mono font-black uppercase tracking-widest text-gray-400">
                        AMRAP 16 MINUTOS
                      </p>
                      <div className="text-6xl md:text-7xl font-mono font-black tracking-tight text-brand-red my-3">
                        {mm}:{ss}
                      </div>
                      <p className="text-[11px] text-gray-400">
                        Los atletas envían su resultado desde el móvil y aparecen al instante en la TV.
                      </p>
                    </div>

                    <div className="lg:col-span-7 grid sm:grid-cols-2 gap-4">
                      <div className="bg-white/5 rounded-2xl p-4 border border-white/10 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-brand-red">
                          <Dumbbell className="w-4 h-4" /> WOD del Día
                        </div>
                        <ul className="space-y-1.5 text-xs text-gray-200 font-medium">
                          <li>• 400m Run</li>
                          <li>• 15 Thrusters (42.5 / 30 kg)</li>
                          <li>• 12 Chest-to-Bar Pull-ups</li>
                          <li>• 9 Burpees Over Bar</li>
                        </ul>
                      </div>

                      <div className="bg-white/5 rounded-2xl p-4 border border-white/10 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-amber-400">
                          <Trophy className="w-4 h-4" /> Live Leaderboard
                        </div>
                        {[
                          { rank: "1º", athlete: "Marcos R.", score: "6 rondas + 18", rx: true },
                          { rank: "2º", athlete: "Lucía G.", score: "6 rondas + 11", rx: true },
                          { rank: "3º", athlete: "Dani T.", score: "5 rondas + 32", rx: true },
                          { rank: "4º", athlete: "Elena M.", score: "5 rondas + 24", rx: false },
                        ].map((row) => (
                          <div key={row.athlete} className="flex items-center justify-between text-xs">
                            <span className="font-bold text-white">
                              <span className="text-brand-red mr-1.5">{row.rank}</span>
                              {row.athlete}
                            </span>
                            <span className="font-mono text-[11px] text-gray-300">
                              {row.score}{" "}
                              {row.rx && (
                                <span className="text-[9px] bg-brand-red/20 text-brand-red px-1 py-0.5 rounded font-black">
                                  RX
                                </span>
                              )}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === "wodia" && (
                <motion.div
                  key="wodia"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="space-y-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h3 className="text-xl font-heading font-black italic uppercase text-foreground flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-brand-red" /> Programador WOD con IA
                      </h3>
                      <p className="text-xs text-muted-foreground">
                        Elige el enfoque de hoy para ver cómo el motor IA estructura la sesión y las escalas automáticamente.
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {[
                        { id: "crossfit", label: "Cross Training" },
                        { id: "hyrox", label: "HYROX" },
                        { id: "strength", label: "Fuerza + Metcon" },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectWodStyle(opt.id as any)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all border ${
                            wodStyle === opt.id
                              ? "bg-brand-red text-white border-brand-red"
                              : "bg-card text-muted-foreground border-border hover:text-foreground"
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="bg-card border border-brand-red/25 rounded-2xl p-6 space-y-4 relative overflow-hidden">
                    {generatingWod ? (
                      <div className="py-16 text-center text-xs font-black uppercase tracking-widest text-brand-red animate-pulse">
                        Generando estímulo, pesos y progresiones con IA...
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                          <div>
                            <span className="text-[10px] font-mono font-black uppercase tracking-widest text-brand-red">
                              {currentWod.format}
                            </span>
                            <h4 className="text-lg font-heading font-black italic text-foreground">
                              {currentWod.title}
                            </h4>
                          </div>
                          <span className="text-xs font-bold bg-muted px-3 py-1 rounded-full text-muted-foreground">
                            {currentWod.cap}
                          </span>
                        </div>

                        <div className="grid sm:grid-cols-2 gap-3">
                          {currentWod.blocks.map((b, idx) => (
                            <div
                              key={idx}
                              className="p-3.5 rounded-xl bg-background border border-border flex items-center gap-3"
                            >
                              <span className="w-6 h-6 rounded-lg bg-brand-red/10 text-brand-red font-mono font-black text-xs flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <span className="text-xs font-bold text-foreground">{b}</span>
                            </div>
                          ))}
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                          <span className="text-[11px] text-green-500 font-bold flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4" /> Publica en 1 clic en el Feed de socios y en Box TV Arena
                          </span>
                          <Link
                            href="/center-signup"
                            className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wider text-brand-red hover:underline"
                          >
                            Probar con mi propio box <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </>
                    )}
                  </div>
                </motion.div>
              )}

              {activeTab === "radar" && (
                <motion.div
                  key="radar"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  className="grid grid-cols-1 lg:grid-cols-12 gap-5"
                >
                  <div className="lg:col-span-7 bg-card border border-border rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="text-base font-heading font-black italic uppercase text-foreground flex items-center gap-2">
                          <AlertTriangle className="w-4 h-4 text-amber-500" /> Churn Radar (Anti-Bajas)
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Detecta automáticamente socios cuya asistencia cayó antes de que cancelen su cuota.
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {[
                        { id: "a1", name: " Javier Ortega", lastSeen: "Sin asistir hace 12 días", risk: "Alto riesgo" },
                        { id: "a2", name: " Sofía Méndez", lastSeen: "Sin asistir hace 9 días", risk: "Riesgo medio" },
                        { id: "a3", name: " Pablo Castro", lastSeen: "Bajó de 4 a 1 clase/sem", risk: "Vigilar" },
                      ].map((alumno) => {
                        const sent = contactedIds.includes(alumno.id);
                        return (
                          <div
                            key={alumno.id}
                            className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-background border border-border"
                          >
                            <div>
                              <p className="text-xs font-bold text-foreground">{alumno.name}</p>
                              <p className="text-[11px] text-muted-foreground">
                                {alumno.lastSeen} · <span className="text-amber-500 font-bold">{alumno.risk}</span>
                              </p>
                            </div>
                            <button
                              type="button"
                              disabled={sent}
                              onClick={() => setContactedIds((prev) => [...prev, alumno.id])}
                              className={`px-3 py-1.5 rounded-xl text-[11px] font-black uppercase tracking-wider inline-flex items-center gap-1.5 transition-all ${
                                sent
                                  ? "bg-green-500/10 text-green-500"
                                  : "bg-brand-red text-white hover:bg-red-600"
                              }`}
                            >
                              {sent ? (
                                <>
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Mensaje enviado
                                </>
                              ) : (
                                <>
                                  <Send className="w-3 h-3" /> Reactivar 1-clic
                                </>
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="lg:col-span-5 bg-card border border-border rounded-2xl p-5 flex flex-col justify-between items-center text-center space-y-4">
                    <div className="space-y-1">
                      <span className="text-[10px] font-mono font-black uppercase tracking-widest text-brand-red">
                        SIN TORNOS COSTOSOS
                      </span>
                      <h4 className="text-base font-heading font-black italic uppercase text-foreground">
                        Cartel Check-in QR Digital
                      </h4>
                      <p className="text-xs text-muted-foreground">
                        Imprime tu cartel QR en recepción. El atleta escanea al entrar, valida su cuota activa y suma XP.
                      </p>
                    </div>
                    <div className="p-5 rounded-2xl bg-white text-black shadow-lg border border-border">
                      <QrCode className="w-28 h-28" />
                    </div>
                    <Link
                      href="/center-signup"
                      className="w-full py-3 rounded-xl bg-brand-red hover:bg-red-600 text-white text-xs font-black uppercase tracking-wider transition-all"
                    >
                      Generar el QR de mi Centro Gratis →
                    </Link>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
}
