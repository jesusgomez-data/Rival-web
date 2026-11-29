"use client";

import { useState, useEffect, useRef } from "react";
import { 
  Tv, 
  Trophy, 
  Flame, 
  Play, 
  Pause, 
  RotateCcw, 
  Maximize2, 
  Minimize2, 
  Users, 
  Clock, 
  Activity, 
  Sparkles,
  Volume2,
  VolumeX,
  Radio,
  ChevronRight,
  Medal,
  Dumbbell
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";

interface BoxTvClientProps {
  org: any;
  todayWods: any[];
  todayClasses: any[];
  classResults: any[];
}

export default function BoxTvClient({
  org,
  todayWods,
  todayClasses,
  classResults,
}: BoxTvClientProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [activeTimerMode, setActiveTimerMode] = useState<"CLOCK" | "FOR_TIME" | "AMRAP" | "EMOM">("CLOCK");
  
  // Timer State
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [amrapTargetMinutes, setAmrapTargetMinutes] = useState(12);
  const [emomRound, setEmomRound] = useState(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  
  // Live Clock
  const [currentTime, setCurrentTime] = useState<string>("");

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  // Timer Tick
  useEffect(() => {
    let interval: any = null;
    if (timerRunning) {
      interval = setInterval(() => {
        setTimerSeconds((prev) => {
          if (activeTimerMode === "AMRAP") {
            const targetSec = amrapTargetMinutes * 60;
            if (prev >= targetSec) {
              setTimerRunning(false);
              return targetSec;
            }
            return prev + 1;
          }
          if (activeTimerMode === "EMOM") {
            const next = prev + 1;
            if (next > 0 && next % 60 === 0) {
              setEmomRound((r) => r + 1);
            }
            return next;
          }
          return prev + 1;
        });
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [timerRunning, activeTimerMode, amrapTargetMinutes]);

  const tvContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !document.fullscreenElement) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreenChange);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const toggleFullscreen = async () => {
    const target = tvContainerRef.current;
    if (!isFullscreen) {
      if (target && typeof target.requestFullscreen === "function") {
        try {
          await target.requestFullscreen();
          setIsFullscreen(true);
          return;
        } catch {
          // Fallback a pantalla completa CSS (ej. Safari/iOS)
        }
      }
      setIsFullscreen(true);
    } else {
      if (document.fullscreenElement) {
        try {
          await document.exitFullscreen();
        } catch {}
      }
      setIsFullscreen(false);
    }
  };

  const formatTimerDisplay = (totalSec: number) => {
    if (activeTimerMode === "AMRAP") {
      const remaining = Math.max(0, amrapTargetMinutes * 60 - totalSec);
      const m = Math.floor(remaining / 60);
      const s = remaining % 60;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const primaryWod = todayWods.length > 0 ? todayWods[0] : null;

  return (
    <div
      ref={tvContainerRef}
      className={`dark-section bg-[#06080b] text-white flex flex-col font-sans select-none overflow-y-auto ${
        isFullscreen ? "fixed inset-0 z-[9999] w-screen h-screen" : "min-h-screen rounded-2xl"
      }`}
    >
      
      {/* ── TOP HUD HEADER (TV BROADCAST STYLE) ── */}
      <header className="h-20 bg-[#0c1017] border-b border-white/10 px-6 sm:px-10 flex items-center justify-between shrink-0 shadow-2xl">
        <div className="flex items-center gap-4">
          {org.logo_url ? (
            <div className="w-12 h-12 rounded-xl overflow-hidden border border-white/20 bg-black">
              <Image src={org.logo_url} alt="" width={48} height={48} className="object-cover w-full h-full" />
            </div>
          ) : (
            <div className="w-12 h-12 rounded-xl bg-brand-orange/20 border border-brand-orange/40 flex items-center justify-center text-brand-orange font-black text-xl">
              {org.name?.[0]?.toUpperCase() || "R"}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-outfit font-black uppercase tracking-wider text-white">
                {org.name}
              </h1>
              <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
                <Radio className="w-2.5 h-2.5 animate-pulse text-emerald-400" /> LIVE ARENA
              </span>
            </div>
            <p className="text-[10px] font-mono text-zinc-400 uppercase tracking-widest">
              RIVAL FIT BOX TV // SISTEMA DE PANTALLA
            </p>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center bg-black/60 p-1 rounded-xl border border-white/10 text-xs font-mono font-bold">
            {(["CLOCK", "FOR_TIME", "AMRAP", "EMOM"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => {
                  setActiveTimerMode(mode);
                  setTimerSeconds(0);
                  setTimerRunning(false);
                  setEmomRound(1);
                }}
                className={`px-3 py-1.5 rounded-lg uppercase transition-all ${
                  activeTimerMode === mode
                    ? "bg-brand-orange text-white shadow-[0_0_12px_rgba(255,107,0,0.5)]"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {mode === "FOR_TIME" ? "FOR TIME" : mode}
              </button>
            ))}
          </div>

          <button
            onClick={toggleFullscreen}
            className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white transition-all active:scale-95"
            title="Pantalla Completa"
          >
            {isFullscreen ? <Minimize2 className="w-5 h-5" /> : <Maximize2 className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* ── MAIN STAGE: SPLIT WOD & TIMER & LEADERBOARD ── */}
      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-6 p-6 sm:p-8 min-h-0 overflow-y-auto">
        
        {/* LEFT COLUMN: WOD OF THE DAY (7 COLS) */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          
          {/* Main WOD Card */}
          <div className="bg-[#0b0e14] border border-white/10 rounded-[2rem] p-7 sm:p-9 flex-1 flex flex-col justify-between shadow-2xl relative overflow-hidden">
            <div className="absolute top-0 right-0 w-80 h-80 bg-brand-orange/10 rounded-full blur-[100px] pointer-events-none" />

            <div className="space-y-6 relative z-10">
              <div className="flex items-center justify-between pb-4 border-b border-white/10">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center text-brand-orange">
                    <Flame className="w-6 h-6" />
                  </div>
                  <div>
                    <span className="text-[10px] font-mono font-bold text-brand-orange uppercase tracking-widest block">
                      ENTRENAMIENTO DEL DÍA
                    </span>
                    <h2 className="text-2xl sm:text-3xl font-outfit font-black uppercase tracking-tight text-white">
                      {primaryWod?.title || "WOD DIARIO"}
                    </h2>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs font-mono font-black text-amber-400 bg-amber-400/10 px-3 py-1 rounded-full border border-amber-400/20 uppercase">
                    FORMATO RX / SCALED
                  </span>
                </div>
              </div>

              {/* WOD Content Display */}
              <div className="space-y-4">
                {primaryWod ? (
                  <div className="prose prose-invert max-w-none text-zinc-200 text-base sm:text-lg leading-relaxed font-medium whitespace-pre-line bg-black/40 p-6 rounded-2xl border border-white/5 font-mono">
                    {primaryWod.content}
                  </div>
                ) : (
                  <div className="bg-black/40 p-8 rounded-2xl border border-white/5 text-center space-y-3 font-mono">
                    <Dumbbell className="w-8 h-8 text-zinc-600 mx-auto" />
                    <p className="text-zinc-400 text-sm font-bold uppercase">No hay WOD publicado hoy aún</p>
                    <p className="text-zinc-500 text-xs">Publica un WOD desde la sección Entrenamientos para proyectarlo aquí en vivo.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Telemetry Info */}
            <div className="pt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-zinc-400">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-brand-orange" />
                <span>Atletas en sala: <strong>{classResults.length} participantes</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-emerald-400" />
                <span>Clases programadas hoy: <strong>{todayClasses.length} sesiones</strong></span>
              </div>
            </div>
          </div>

        </div>

        {/* RIGHT COLUMN: TACTICAL TIMER & LEADERBOARD (5 COLS) */}
        <div className="lg:col-span-5 flex flex-col gap-6">
          
          {/* ── GIANT TACTICAL TIMER ── */}
          <div className="bg-[#0b0e14] border border-white/10 rounded-[2rem] p-7 flex flex-col items-center justify-center text-center shadow-2xl relative overflow-hidden">
            <span className="text-[10px] font-mono font-black uppercase tracking-[0.3em] text-brand-orange mb-1">
              {activeTimerMode === "CLOCK" ? "RELOJ PRINCIPAL BOX" : `MODO // ${activeTimerMode}`}
            </span>

            {/* Timer Digits */}
            <div className="text-6xl sm:text-8xl font-mono font-black tracking-tight text-white py-2 tabular-nums">
              {activeTimerMode === "CLOCK" ? currentTime || "00:00:00" : formatTimerDisplay(timerSeconds)}
            </div>

            {activeTimerMode === "EMOM" && (
              <div className="text-xs font-mono font-bold text-amber-400 bg-amber-400/10 px-3 py-1 rounded-full border border-amber-400/20 mb-3">
                MINUTO / RONDA {emomRound}
              </div>
            )}

            {/* Timer Buttons */}
            {activeTimerMode !== "CLOCK" && (
              <div className="flex items-center gap-3 mt-4">
                <button
                  onClick={() => setTimerRunning(!timerRunning)}
                  className={`px-6 py-3 rounded-xl font-outfit font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-xl transition-all active:scale-95 ${
                    timerRunning
                      ? "bg-amber-500 text-black hover:bg-amber-400"
                      : "bg-emerald-500 text-black hover:bg-emerald-400"
                  }`}
                >
                  {timerRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                  <span>{timerRunning ? "Pausar" : "Iniciar"}</span>
                </button>

                <button
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSeconds(0);
                    setEmomRound(1);
                  }}
                  className="p-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-300 hover:text-white transition-all"
                  title="Reiniciar Cronómetro"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* ── LIVE ATHLETE LEADERBOARD PODIUM ── */}
          <div className="bg-[#0b0e14] border border-white/10 rounded-[2rem] p-7 flex-1 flex flex-col justify-between shadow-2xl overflow-hidden">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-white/10 mb-4">
                <div className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-400" />
                  <h3 className="text-lg font-outfit font-black uppercase tracking-wide text-white">
                    Ranking de la Clase
                  </h3>
                </div>
                <span className="text-[9px] font-mono font-black text-zinc-400 uppercase">
                  TOP ATLETAS HOY
                </span>
              </div>

              {/* Leaderboard List */}
              <div className="space-y-2.5 max-h-[300px] overflow-y-auto font-mono">
                {classResults.length > 0 ? (
                  classResults.slice(0, 6).map((res, index) => (
                    <div
                      key={res.id || index}
                      className={`flex items-center justify-between p-3 rounded-xl border ${
                        index === 0
                          ? "bg-amber-500/10 border-amber-500/30 text-amber-300"
                          : index === 1
                          ? "bg-zinc-500/10 border-zinc-500/30 text-zinc-300"
                          : index === 2
                          ? "bg-orange-700/10 border-orange-700/30 text-orange-400"
                          : "bg-black/30 border-white/5 text-zinc-400"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-black text-sm w-5 text-center">
                          {index === 0 ? "🥇" : index === 1 ? "🥈" : index === 2 ? "🥉" : `${index + 1}º`}
                        </span>
                        <span className="font-bold text-xs uppercase text-white truncate max-w-[140px]">
                          {res.user?.full_name || res.user?.username || "Atleta"}
                        </span>
                        {res.is_rx && (
                          <span className="text-[8px] font-bold bg-brand-orange/20 text-brand-orange px-1.5 py-0.5 rounded">
                            RX
                          </span>
                        )}
                      </div>

                      <span className="font-black text-xs">
                        {res.score || res.time || "COMPLETADO"}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8 space-y-2">
                    <Activity className="w-6 h-6 text-zinc-600 mx-auto" />
                    <p className="text-zinc-500 text-xs uppercase font-bold">Esperando registros de marcas...</p>
                    <p className="text-zinc-600 text-[10px]">Los resultados enviados por los atletas aparecerán aquí en tiempo real.</p>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-white/5 flex items-center justify-between text-[9px] font-mono text-zinc-500">
              <span>Sincronización en tiempo real</span>
              <span className="text-brand-orange font-bold">RIVAL FIT PRO</span>
            </div>
          </div>

        </div>

      </main>

    </div>
  );
}
