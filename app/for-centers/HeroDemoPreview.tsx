"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  LayoutDashboard,
  Tv,
  ScanLine,
  Flame,
  ArrowUpRight,
  Bell,
  CheckCircle2,
  Trophy,
  Dumbbell,
  AlertTriangle,
  QrCode,
  Sparkles,
} from "lucide-react";

type Screen = "dashboard" | "boxtv" | "radar";

const SCREENS: { id: Screen; label: string; icon: any }[] = [
  { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { id: "boxtv", label: "Box TV", icon: Tv },
  { id: "radar", label: "Churn Radar", icon: ScanLine },
];

function DashboardScreen() {
  const [leads, setLeads] = useState([
    { id: 1, name: "Carlos M.", tag: "Feed Rival", when: "hace 8 min", show: true },
    { id: 2, name: "Andrea P.", tag: "HYROX Madrid", when: "hace 42 min", show: true },
  ]);
  const [notification, setNotification] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => {
      setNotification(true);
      setLeads((prev) => [
        { id: 3, name: "Sergio V.", tag: "Invitado por socio", when: "ahora mismo", show: true },
        ...prev,
      ]);
    }, 1800);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="p-4 space-y-3 h-full">
      <div className="flex items-center justify-between">
        <span className="text-[10px] font-black uppercase tracking-widest text-foreground">
          Operativa en Tiempo Real
        </span>
        <AnimatePresence>
          {notification && (
            <motion.span
              initial={{ opacity: 0, scale: 0.7 }}
              animate={{ opacity: 1, scale: 1 }}
              className="inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-brand-red/10 text-brand-red border border-brand-red/20"
            >
              <Bell className="w-2.5 h-2.5" /> Nuevo lead
            </motion.span>
          )}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { label: "Socios Activos", value: "164", up: "+18 este mes" },
          { label: "Facturación", value: "$8,420", up: "+14%" },
          { label: "Trials (Rival)", value: "19", up: "32% conv.", hot: true },
        ].map((m) => (
          <div
            key={m.label}
            className={`p-2.5 rounded-xl border text-center ${
              m.hot ? "border-brand-red/30 bg-brand-red/5" : "border-border bg-card/60"
            }`}
          >
            {m.hot && <Flame className="w-3 h-3 text-brand-red mx-auto mb-0.5" />}
            <div className="text-base font-heading font-black text-foreground leading-none">{m.value}</div>
            <div className="text-[9px] text-green-500 font-bold flex items-center justify-center gap-0.5 mt-0.5">
              <ArrowUpRight className="w-2.5 h-2.5" /> {m.up}
            </div>
            <div className="text-[8px] text-muted-foreground mt-0.5 leading-tight">{m.label}</div>
          </div>
        ))}
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[9px] font-black uppercase tracking-wider text-foreground">
            Solicitudes de Prueba
          </span>
          <Bell className="w-3 h-3 text-brand-red" />
        </div>
        <AnimatePresence>
          {leads.map((l, i) => (
            <motion.div
              key={l.id}
              initial={{ opacity: 0, x: 20, height: 0 }}
              animate={{ opacity: 1, x: 0, height: "auto" }}
              transition={{ delay: l.id === 3 ? 0 : i * 0.08 }}
              className="p-2 rounded-lg bg-background/70 border border-border/60"
            >
              <div className="flex justify-between text-[10px] font-bold text-foreground">
                <span>{l.name}</span>
                <span className="text-[9px] text-muted-foreground">{l.when}</span>
              </div>
              <p className="text-[9px] text-brand-red font-medium mt-0.5">{l.tag}</p>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

function BoxTVScreen() {
  const [seconds, setSeconds] = useState(14 * 60 + 28);
  const [leaderboard, setLeaderboard] = useState([
    { rank: "1º", name: "Marcos R.", score: "6 rds + 18", rx: true },
    { rank: "2º", name: "Lucía G.", score: "6 rds + 11", rx: true },
    { rank: "3º", name: "Dani T.", score: "5 rds + 32", rx: true },
  ]);

  useEffect(() => {
    const timer = setInterval(() => setSeconds((s) => (s > 0 ? s - 1 : 16 * 60)), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      setLeaderboard((prev) => [
        ...prev,
        { rank: "4º", name: "Elena M.", score: "5 rds + 24", rx: false },
      ]);
    }, 2200);
    return () => clearTimeout(t);
  }, []);

  const mm = String(Math.floor(seconds / 60)).padStart(2, "0");
  const ss = String(seconds % 60).padStart(2, "0");

  return (
    <div className="p-4 space-y-3 bg-zinc-950 text-white h-full rounded-b-xl">
      <div>
        <span className="text-[9px] font-mono font-black uppercase tracking-widest text-brand-red">
          ● MODO TELEVISIÓN · AMRAP 16 MIN
        </span>
        <div className="text-5xl font-mono font-black tracking-tight text-brand-red mt-1 leading-none text-center">
          {mm}:{ss}
        </div>
        <p className="text-[9px] text-zinc-400 text-center mt-1">
          Los atletas envían su resultado y aparecen al instante
        </p>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="bg-white/5 rounded-xl p-3 border border-white/10 space-y-1.5">
          <div className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-brand-red">
            <Dumbbell className="w-3 h-3" /> WOD del Día
          </div>
          {["400m Run", "15 Thrusters 42.5kg", "12 C2B Pull-ups", "9 Burpees OTB"].map((m) => (
            <p key={m} className="text-[9px] text-zinc-300">• {m}</p>
          ))}
        </div>

        <div className="bg-white/5 rounded-xl p-3 border border-white/10 space-y-1.5">
          <div className="flex items-center gap-1 text-[9px] font-black uppercase tracking-wider text-amber-400">
            <Trophy className="w-3 h-3" /> Live Leaderboard
          </div>
          <AnimatePresence>
            {leaderboard.map((r, i) => (
              <motion.div
                key={r.name}
                initial={{ opacity: 0, x: 10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i === 3 ? 0 : i * 0.1 }}
                className="flex justify-between text-[9px]"
              >
                <span className="text-white font-bold">
                  <span className="text-brand-red mr-1">{r.rank}</span>
                  {r.name}
                </span>
                <span className="font-mono text-zinc-300">
                  {r.score}{" "}
                  {r.rx && (
                    <span className="text-[8px] bg-brand-red/20 text-brand-red px-1 rounded font-black">RX</span>
                  )}
                </span>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function RadarScreen() {
  const [contacted, setContacted] = useState<string[]>([]);
  const [checkin, setCheckin] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setCheckin(true), 2000);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className="p-4 space-y-3 h-full relative">
      <div className="space-y-1">
        <div className="flex items-center gap-1.5 text-[9px] font-black uppercase tracking-wider text-amber-500">
          <AlertTriangle className="w-3 h-3" /> Churn Radar — Anti-Bajas
        </div>
        {[
          { id: "a1", name: "Javier O.", last: "Sin venir 12 días", risk: "Alto riesgo" },
          { id: "a2", name: "Sofía M.", last: "Sin venir 9 días", risk: "Riesgo medio" },
          { id: "a3", name: "Pablo C.", last: "4→1 clase/sem", risk: "Vigilar" },
        ].map((a) => {
          const sent = contacted.includes(a.id);
          return (
            <div
              key={a.id}
              className="flex items-center justify-between gap-2 p-2 rounded-lg bg-background/70 border border-border/60"
            >
              <div>
                <p className="text-[10px] font-bold text-foreground">{a.name}</p>
                <p className="text-[9px] text-muted-foreground">
                  {a.last} · <span className="text-amber-500 font-bold">{a.risk}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setContacted((p) => [...p, a.id])}
                disabled={sent}
                className={`px-2 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all shrink-0 ${
                  sent
                    ? "bg-green-500/10 text-green-500"
                    : "bg-brand-red text-white hover:bg-red-600"
                }`}
              >
                {sent ? (
                  <span className="flex items-center gap-1">
                    <CheckCircle2 className="w-2.5 h-2.5" /> Enviado
                  </span>
                ) : (
                  "1-clic"
                )}
              </button>
            </div>
          );
        })}
      </div>

      <div className="flex items-center justify-between p-2.5 rounded-xl bg-card border border-border">
        <div className="flex items-center gap-2">
          <QrCode className="w-7 h-7 text-foreground" />
          <div>
            <p className="text-[9px] font-black text-foreground uppercase tracking-wider">Check-in QR Digital</p>
            <p className="text-[8px] text-muted-foreground">Sin tornos costosos</p>
          </div>
        </div>
        <AnimatePresence>
          {checkin && (
            <motion.div
              initial={{ opacity: 0, scale: 0.5, x: 10 }}
              animate={{ opacity: 1, scale: 1, x: 0 }}
              className="flex items-center gap-1 text-[9px] font-black text-green-500 bg-green-500/10 px-2 py-1 rounded-lg border border-green-500/20"
            >
              <CheckCircle2 className="w-3 h-3" /> +15 XP
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default function HeroDemoPreview() {
  const [active, setActive] = useState<Screen>("dashboard");
  const [mounted, setMounted] = useState(false);
  const cycleRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    const order: Screen[] = ["dashboard", "boxtv", "radar"];
    const cycle = () => {
      setActive((cur) => {
        const idx = order.indexOf(cur);
        return order[(idx + 1) % order.length];
      });
    };
    cycleRef.current = setTimeout(() => {
      cycle();
      const interval = setInterval(cycle, 4500);
      return () => clearInterval(interval);
    }, 4000);
    return () => {
      if (cycleRef.current) clearTimeout(cycleRef.current);
    };
  }, []);

  if (!mounted) return null;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 20 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.3 }}
      className="relative"
    >
      {/* Glow behind the browser */}
      <div className="absolute -inset-4 bg-brand-red/10 blur-3xl rounded-3xl pointer-events-none hidden dark:block" />

      <div className="rounded-2xl overflow-hidden border border-border shadow-2xl bg-card relative z-10">
        {/* Browser chrome */}
        <div className="h-9 bg-muted/50 border-b border-border flex items-center px-3 gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
          <div className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
          <div className="mx-auto text-[10px] font-mono text-muted-foreground">
            rivalfit.app/dashboard/gyms/rival-madrid
          </div>
        </div>

        {/* Tab pills */}
        <div className="flex items-center gap-1 px-3 py-2 bg-muted/30 border-b border-border">
          {SCREENS.map((s) => {
            const isActive = active === s.id;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setActive(s.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all border ${
                  isActive
                    ? "bg-brand-red text-white border-brand-red"
                    : "bg-transparent text-muted-foreground border-transparent hover:border-border hover:text-foreground"
                }`}
              >
                <s.icon className="w-3 h-3" />
                {s.label}
              </button>
            );
          })}
          <div className="ml-auto flex items-center gap-1 text-[9px] font-black text-brand-red">
            <Sparkles className="w-3 h-3" />
            <span className="hidden sm:inline">IA activa</span>
          </div>
        </div>

        {/* Animated content */}
        <div className="h-[300px] overflow-hidden bg-background">
          <AnimatePresence mode="wait">
            {active === "dashboard" && (
              <motion.div
                key="dashboard"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.3 }}
                className="h-full"
              >
                <DashboardScreen />
              </motion.div>
            )}
            {active === "boxtv" && (
              <motion.div
                key="boxtv"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.3 }}
                className="h-full"
              >
                <BoxTVScreen />
              </motion.div>
            )}
            {active === "radar" && (
              <motion.div
                key="radar"
                initial={{ opacity: 0, x: 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -24 }}
                transition={{ duration: 0.3 }}
                className="h-full"
              >
                <RadarScreen />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Progress dots */}
        <div className="flex items-center justify-center gap-1.5 py-2 border-t border-border bg-muted/20">
          {SCREENS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActive(s.id)}
              className={`transition-all rounded-full ${
                active === s.id ? "w-5 h-1.5 bg-brand-red" : "w-1.5 h-1.5 bg-border hover:bg-muted-foreground"
              }`}
            />
          ))}
        </div>
      </div>

      {/* Below-card social proof strip */}
      <div className="grid grid-cols-3 gap-2 mt-3">
        {[
          { value: "5,000+", label: "Centros activos" },
          { value: "32%", label: "Conv. trial→socio" },
          { value: "500K+", label: "Miembros en red" },
        ].map((s) => (
          <div key={s.label} className="text-center py-2">
            <div className="text-lg font-heading font-black text-brand-red leading-none">{s.value}</div>
            <div className="text-[9px] text-muted-foreground uppercase font-bold tracking-wider mt-0.5">{s.label}</div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
