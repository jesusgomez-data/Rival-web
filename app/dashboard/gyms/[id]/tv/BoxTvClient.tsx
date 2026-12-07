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
  const [timerFinished, setTimerFinished] = useState(false);

  // Configurable parameters per mode
  const [forTimeCapMinutes, setForTimeCapMinutes] = useState(15); // 0 = sin time cap
  const [amrapTargetMinutes, setAmrapTargetMinutes] = useState(12);
  const [emomIntervalSeconds, setEmomIntervalSeconds] = useState(60); // 60, 90, 120, 180
  const [emomTotalRounds, setEmomTotalRounds] = useState(10);

  // 10s prep countdown ("3, 2, 1, GO!") + Audio beeps
  const [prepEnabled, setPrepEnabled] = useState(true);
  const [prepSeconds, setPrepSeconds] = useState(0);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const playBeep = (freq = 880, durationMs = 140) => {
    if (!soundEnabled || typeof window === "undefined") return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.value = 0.25;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      setTimeout(() => {
        osc.stop();
        ctx.close().catch(() => {});
      }, durationMs);
    } catch {}
  };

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

  // Prep Countdown Tick (10..1 -> GO!)
  useEffect(() => {
    if (prepSeconds <= 0) return;
    const t = setTimeout(() => {
      const next = prepSeconds - 1;
      if (next > 0 && next <= 3) playBeep(880, 140);
      if (next === 0) {
        playBeep(1320, 420);
        setTimerRunning(true);
      }
      setPrepSeconds(next);
    }, 1000);
    return () => clearTimeout(t);
  }, [prepSeconds]);

  // Main Timer Tick
  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      setTimerSeconds((prev) => {
        const next = prev + 1;

        if (activeTimerMode === "FOR_TIME") {
          const capSec = forTimeCapMinutes * 60;
          if (capSec > 0) {
            const rem = capSec - next;
            if (rem > 0 && rem <= 3) playBeep(880, 140);
            if (next >= capSec) {
              playBeep(1320, 600);
              setTimerRunning(false);
              setTimerFinished(true);
              return capSec;
            }
          }
          return next;
        }

        if (activeTimerMode === "AMRAP") {
          const targetSec = amrapTargetMinutes * 60;
          const rem = targetSec - next;
          if (rem > 0 && rem <= 3) playBeep(880, 140);
          if (next >= targetSec) {
            playBeep(1320, 600);
            setTimerRunning(false);
            setTimerFinished(true);
            return targetSec;
          }
          return next;
        }

        if (activeTimerMode === "EMOM") {
          const totalEmomSec = emomIntervalSeconds * emomTotalRounds;
          if (next >= totalEmomSec) {
            playBeep(1320, 600);
            setTimerRunning(false);
            setTimerFinished(true);
            return totalEmomSec;
          }
          const secInInterval = next % emomIntervalSeconds;
          const remInInterval = emomIntervalSeconds - secInInterval;
          if (secInInterval === 0) {
            playBeep(1320, 320); // Nueva ronda!
          } else if (remInInterval > 0 && remInInterval <= 3) {
            playBeep(880, 120); // 3, 2, 1 cambio de ronda
          }
          return next;
        }

        return next;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [timerRunning, activeTimerMode, forTimeCapMinutes, amrapTargetMinutes, emomIntervalSeconds, emomTotalRounds, soundEnabled]);

  const resetTimer = () => {
    setTimerRunning(false);
    setPrepSeconds(0);
    setTimerSeconds(0);
    setTimerFinished(false);
  };

  const handleStartPause = () => {
    if (prepSeconds > 0) {
      setPrepSeconds(0);
      return;
    }
    if (timerRunning) {
      setTimerRunning(false);
      return;
    }
    if (timerFinished) {
      setTimerSeconds(0);
      setTimerFinished(false);
    }
    if (timerSeconds === 0 && prepEnabled) {
      playBeep(660, 120);
      setPrepSeconds(10);
    } else {
      playBeep(1320, 260);
      setTimerRunning(true);
    }
  };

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
        } catch { }
      }
      setIsFullscreen(false);
    }
  };

  const currentEmomRound = Math.min(
    emomTotalRounds,
    Math.floor(timerSeconds / emomIntervalSeconds) + 1
  );

  const formatTimerDisplay = (totalSec: number) => {
    if (prepSeconds > 0) {
      return `00:${String(prepSeconds).padStart(2, "0")}`;
    }
    if (activeTimerMode === "AMRAP") {
      const remaining = Math.max(0, amrapTargetMinutes * 60 - totalSec);
      const m = Math.floor(remaining / 60);
      const s = remaining % 60;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    if (activeTimerMode === "EMOM") {
      const totalEmomSec = emomIntervalSeconds * emomTotalRounds;
      if (totalSec >= totalEmomSec) return "00:00";
      const elapsedInRound = totalSec % emomIntervalSeconds;
      const remainingInRound = emomIntervalSeconds - elapsedInRound;
      const m = Math.floor(remainingInRound / 60);
      const s = remainingInRound % 60;
      return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
    }
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const primaryWod = todayWods.length > 0 ? todayWods[0] : null;
  const wodData = primaryWod ? (() => {
    try { return JSON.parse(primaryWod.content); } catch { return { workout: primaryWod.content }; }
  })() : null;

  const timerProgress =
    activeTimerMode === "AMRAP" && amrapTargetMinutes > 0
      ? Math.min(100, (timerSeconds / (amrapTargetMinutes * 60)) * 100)
      : activeTimerMode === "FOR_TIME" && forTimeCapMinutes > 0
        ? Math.min(100, (timerSeconds / (forTimeCapMinutes * 60)) * 100)
        : activeTimerMode === "EMOM" && emomIntervalSeconds > 0
          ? ((timerSeconds % emomIntervalSeconds) / emomIntervalSeconds) * 100
          : 0;

  return (
    <div
      ref={tvContainerRef}
      className={`dark-section relative bg-[#040406] text-white flex flex-col font-sans select-none overflow-hidden ${isFullscreen ? "fixed inset-0 z-[9999] w-screen h-screen" : "min-h-[85vh] rounded-3xl border border-brand-red/20 shadow-[0_25px_80px_-20px_rgba(0,0,0,0.9)]"
        }`}
    >
      {/* ── ATMOSPHERIC ARENA BACKDROP ── */}
      <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
        <div className="absolute inset-0 bg-grid-tech opacity-25" />
        <div className="absolute -top-32 -left-24 w-[480px] h-[480px] rounded-full bg-brand-red/15 blur-[140px]" />
        <div className="absolute -bottom-32 -right-24 w-[460px] h-[460px] rounded-full bg-brand-orange/12 blur-[140px]" />
        <div className="absolute top-0 inset-x-0 h-[3px] bg-gradient-to-r from-brand-red via-brand-orange to-brand-red" />
      </div>

      {/* ── TOP BROADCAST HEADER ── */}
      <header className="relative z-10 h-20 sm:h-24 bg-[#08090d]/90 backdrop-blur-xl border-b border-white/10 px-5 sm:px-8 flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-4 min-w-0">
          {org.logo_url ? (
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl overflow-hidden border-2 border-brand-red/50 bg-black shadow-[0_0_20px_rgba(239,68,68,0.25)] shrink-0">
              <Image src={org.logo_url} alt={org.name} width={56} height={56} className="object-cover w-full h-full" />
            </div>
          ) : (
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-gradient-to-br from-brand-red to-brand-orange flex items-center justify-center text-white font-heading font-black italic text-2xl sm:text-3xl shadow-[0_0_24px_rgba(239,68,68,0.4)] shrink-0">
              {org.name?.[0]?.toUpperCase() || "R"}
            </div>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl sm:text-4xl font-heading font-black italic uppercase tracking-wide text-white leading-none truncate">
                {org.name}
              </h1>
              <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-black text-white bg-brand-red px-2.5 py-1 rounded-md shadow-[0_0_16px_rgba(239,68,68,0.5)] uppercase tracking-widest shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" />
                ARENA EN VIVO
              </span>
            </div>
            <div className="flex items-center gap-2 mt-1">
              <Image src="/logo.svg" alt="RivalFit" width={14} height={14} className="w-3.5 h-3.5 opacity-80" />
              <p className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-[0.25em] truncate">
                RIVAL<span className="text-brand-red">FIT</span> // BOX TV BROADCAST
              </p>
            </div>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
          <div className="hidden md:flex items-center bg-black/70 p-1 rounded-xl border border-white/10 text-[11px] font-mono font-black">
            {(["CLOCK", "FOR_TIME", "AMRAP", "EMOM"] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => {
                  setActiveTimerMode(mode);
                  resetTimer();
                }}
                className={`px-3.5 py-2 rounded-lg uppercase tracking-wider transition-all cursor-pointer ${activeTimerMode === mode
                  ? "bg-brand-red text-white shadow-[0_0_16px_rgba(239,68,68,0.5)]"
                  : "text-zinc-400 hover:text-white hover:bg-white/5"
                  }`}
              >
                {mode === "CLOCK" ? "RELOJ" : mode === "FOR_TIME" ? "FOR TIME" : mode}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setSoundEnabled((s) => !s)}
            className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
              soundEnabled
                ? "bg-white/5 hover:bg-white/10 border-white/10 text-white"
                : "bg-red-500/10 border-red-500/30 text-red-400"
            }`}
            title={soundEnabled ? "Silenciar pitidos" : "Activar pitidos"}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>

          <button
            onClick={toggleFullscreen}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-brand-red border border-white/10 hover:border-brand-red text-white text-[11px] font-mono font-black uppercase tracking-wider transition-all active:scale-95 cursor-pointer"
            title={isFullscreen ? "Salir de Pantalla Completa" : "Pantalla Completa"}
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{isFullscreen ? "Salir" : "Pantalla Completa"}</span>
          </button>
        </div>
      </header>

      {/* ── MAIN ARENA STAGE ── */}
      <main className="relative z-10 flex-1 grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 p-5 sm:p-7 min-h-0 overflow-y-auto">

        {/* LEFT COLUMN: WOD DEL DÍA — PIZARRA DE COMBATE (7 COLS) */}
        <div className="lg:col-span-7 flex flex-col min-h-0">
          <div className="relative bg-[#090a0f]/90 backdrop-blur-md border border-white/10 rounded-3xl p-6 sm:p-8 flex-1 flex flex-col justify-between shadow-2xl overflow-hidden">
            {/* Corner HUD Brackets (Firma Visual RivalFit) */}
            <span className="pointer-events-none absolute top-3 left-3 w-4 h-4 border-t-2 border-l-2 border-brand-red/70 rounded-tl-sm" />
            <span className="pointer-events-none absolute top-3 right-3 w-4 h-4 border-t-2 border-r-2 border-brand-red/70 rounded-tr-sm" />
            <span className="pointer-events-none absolute bottom-3 left-3 w-4 h-4 border-b-2 border-l-2 border-brand-red/70 rounded-bl-sm" />
            <span className="pointer-events-none absolute bottom-3 right-3 w-4 h-4 border-b-2 border-r-2 border-brand-red/70 rounded-br-sm" />

            {/* Subtle Watermark */}
            <div className="pointer-events-none absolute -bottom-10 -right-6 font-heading font-black italic text-[11rem] leading-none text-white/[0.025] uppercase tracking-tighter">
              RIVAL
            </div>

            <div className="space-y-6 relative z-10 flex-1 flex flex-col">
              {/* WOD Header */}
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-white/10">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-brand-red/15 border border-brand-red/40 flex items-center justify-center text-brand-red shadow-[0_0_20px_rgba(239,68,68,0.2)] shrink-0">
                    <Flame className="w-7 h-7" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="w-6 h-0.5 bg-brand-red rounded-full" />
                      <span className="text-[10px] font-mono font-black text-brand-red uppercase tracking-[0.25em]">
                        ENTRENAMIENTO DEL DÍA
                      </span>
                    </div>
                    <h2 className="text-3xl sm:text-5xl font-heading font-black italic uppercase tracking-wide text-white leading-none">
                      {wodData?.title || "WOD DIARIO"}
                    </h2>
                  </div>
                </div>

                {wodData?.summary?.scoreType && (
                  <span className="shrink-0 text-[10px] sm:text-xs font-mono font-black text-brand-orange bg-brand-orange/10 px-3.5 py-1.5 rounded-lg border border-brand-orange/30 uppercase tracking-widest">
                    {wodData.summary.scoreType === 'TIME' ? 'FOR TIME' :
                     wodData.summary.scoreType === 'REPS' ? 'MAX REPS' :
                     wodData.summary.scoreType === 'ROUNDS' ? 'MAX ROUNDS' :
                     wodData.summary.scoreType === 'WEIGHT' ? 'MAX WEIGHT' :
                     wodData.summary.scoreType === 'CALORIES' ? 'MAX CALS' :
                     wodData.summary.scoreType}
                  </span>
                )}
              </div>

              {/* WOD Content Display */}
              <div className="flex-1 flex flex-col justify-center">
                {primaryWod ? (
                  <div className="space-y-3 overflow-y-auto">
                    {/* Warmup */}
                    {wodData?.warmup && (
                      <div className="bg-white/[0.04] border border-white/10 rounded-xl px-5 py-3.5 flex items-start gap-3">
                        <span className="text-[9px] font-mono font-black text-zinc-400 uppercase tracking-widest mt-0.5 shrink-0 w-16">WARM UP</span>
                        <p className="text-zinc-300 text-sm leading-relaxed whitespace-pre-wrap">{wodData.warmup}</p>
                      </div>
                    )}

                    {/* Blocks */}
                    {wodData?.blocks?.map((block: any, idx: number) => {
                      const formatLabel = block.format === 'EMOM'
                        ? `E${(block.config?.frequency || '1 MIN').replace(' MIN', '')}MOM ${block.config?.minutes || '?'}′`
                        : block.format === 'AMRAP' ? `AMRAP ${block.config?.timecap || ''}`
                        : block.format === 'FOR TIME' ? `FOR TIME${block.config?.timecap ? ` · CAP ${block.config.timecap}` : ''}`
                        : block.format === 'ROUNDS FOR TIME' ? `${block.config?.rounds || '?'} RDS FOR TIME`
                        : block.format === 'TABATA' ? `TABATA ${block.config?.rounds || 8} RDS`
                        : block.format === 'INTERVALS' ? `${block.config?.rounds || '?'} INTERVALS`
                        : block.format === 'STRENGTH' ? `${block.config?.sets || '?'}×${block.config?.reps || '?'}`
                        : block.format && block.format !== 'FREE' ? block.format : null;

                      const typeColor = block.type === 'weightlifting' ? 'text-blue-400 bg-blue-500/10 border-blue-500/25'
                        : block.type === 'gymnastics' ? 'text-purple-400 bg-purple-500/10 border-purple-500/25'
                        : block.type === 'endurance' ? 'text-orange-400 bg-orange-500/10 border-orange-500/25'
                        : block.type === 'mobility' ? 'text-green-400 bg-green-500/10 border-green-500/25'
                        : 'text-brand-red bg-brand-red/10 border-brand-red/25';

                      const exercises = block.exercises?.length > 0 ? block.exercises : null;
                      const contentLines = block.content?.trim() ? block.content.split('\n').filter((l: string) => l.trim()) : [];

                      return (
                        <div key={idx} className="bg-black/40 border border-white/8 rounded-xl overflow-hidden">
                          {/* Block header */}
                          <div className="px-5 py-2.5 border-b border-white/8 flex items-center gap-2.5">
                            <span className={`text-[9px] font-mono font-black uppercase tracking-widest px-2 py-0.5 rounded border ${typeColor}`}>
                              {formatLabel || (block.type === 'weightlifting' ? 'FUERZA' : block.type === 'gymnastics' ? 'GYM' : block.type === 'endurance' ? 'CARDIO' : block.type === 'mobility' ? 'MOV' : 'WOD')}
                            </span>
                            {formatLabel && (
                              <span className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest">
                                {block.type === 'weightlifting' ? 'FUERZA' : block.type === 'gymnastics' ? 'GYM' : block.type === 'endurance' ? 'CARDIO' : block.type === 'mobility' ? 'MOVILIDAD' : 'METCON'}
                              </span>
                            )}
                          </div>
                          {/* Block content */}
                          <div className="px-5 py-3.5">
                            {exercises ? (
                              <div className="space-y-1.5">
                                {exercises.map((ex: any, ei: number) => {
                                  const prefix = [ex.sets && ex.reps ? `${ex.sets}×${ex.reps}` : ex.reps ? ex.reps : null].filter(Boolean).join('');
                                  const weight = ex.value ? ` @ ${ex.value}${ex.weightUnit || 'kg'}` : '';
                                  const repUnit = ex.repUnit && ex.repUnit !== 'reps' ? ` ${ex.repUnit}` : '';
                                  return (
                                    <div key={ei} className="flex items-baseline gap-3 text-zinc-100">
                                      <span className="text-zinc-500 font-mono text-sm w-5 shrink-0 text-right">{ei + 1}.</span>
                                      <span className="text-base sm:text-lg font-bold leading-snug">
                                        {prefix && <span className="text-brand-red font-black mr-1.5">{prefix}{repUnit}</span>}
                                        {ex.name}
                                        {weight && <span className="text-zinc-400 font-normal text-sm ml-1">{weight}</span>}
                                      </span>
                                      {ex.note && <span className="text-zinc-500 text-xs italic ml-auto shrink-0">{ex.note}</span>}
                                    </div>
                                  );
                                })}
                              </div>
                            ) : contentLines.length > 0 ? (
                              <div className="space-y-1.5">
                                {contentLines.map((line: string, li: number) => (
                                  <div key={li} className="flex items-baseline gap-3 text-zinc-100">
                                    <span className="w-1.5 h-1.5 rounded-full bg-brand-red shrink-0 mt-2"></span>
                                    <span className="text-base sm:text-lg font-semibold leading-snug">{line}</span>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <p className="text-zinc-500 text-sm italic">Sin detalles</p>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {/* Fallback for old text-only WODs */}
                    {!wodData?.blocks?.length && wodData?.workout && (
                      <div className="bg-black/40 border border-white/8 rounded-xl px-5 py-4 text-zinc-100 text-lg sm:text-xl leading-relaxed font-semibold whitespace-pre-line">
                        {wodData.workout}
                      </div>
                    )}

                    {/* Score goal */}
                    {wodData?.summary?.scoreLabel && (
                      <div className="flex items-center gap-3 px-5 py-3 bg-brand-orange/5 border border-brand-orange/15 rounded-xl">
                        <Trophy className="w-4 h-4 text-brand-orange shrink-0" />
                        <span className="text-brand-orange text-sm font-mono font-black uppercase tracking-wide">{wodData.summary.scoreLabel}</span>
                        {wodData.summary.totalTime && <span className="text-zinc-500 text-xs font-mono ml-auto">{wodData.summary.totalTime}</span>}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="space-y-6">
                    <div className="bg-gradient-to-br from-brand-red/10 via-black/60 to-black/80 p-8 rounded-2xl border border-brand-red/20 text-center space-y-3">
                      <div className="w-14 h-14 rounded-2xl bg-brand-red/15 border border-brand-red/30 flex items-center justify-center mx-auto">
                        <Dumbbell className="w-7 h-7 text-brand-red" />
                      </div>
                      <p className="font-heading font-black italic text-3xl sm:text-4xl uppercase tracking-wide text-white">
                        PRÓXIMO COMBATE EN BREVE
                      </p>
                      <p className="text-zinc-400 text-sm max-w-md mx-auto">
                        Publica el WOD del día desde <strong className="text-white">Entrenamientos</strong> para proyectarlo aquí en pantalla gigante.
                      </p>
                    </div>

                    {/* Si hay clases hoy, mostrar la cartelera de sesiones en la TV */}
                    {todayClasses.length > 0 && (
                      <div className="space-y-2.5">
                        <p className="text-[10px] font-mono font-black text-zinc-400 uppercase tracking-[0.25em]">
                          CARTELERA DE CLASES DE HOY
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {todayClasses.slice(0, 4).map((cls: any) => (
                            <div
                              key={cls.id}
                              className="bg-black/50 border border-white/10 rounded-xl px-4 py-3 flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="font-heading font-black italic uppercase text-lg text-white truncate">
                                  {cls.name}
                                </p>
                                <p className="text-[11px] font-mono text-zinc-400 truncate">
                                  {cls.coach?.full_name || "Coach del Box"}
                                </p>
                              </div>
                              <span suppressHydrationWarning className="shrink-0 font-mono font-black text-sm text-brand-orange bg-brand-orange/10 border border-brand-orange/25 px-2.5 py-1 rounded-lg">
                                {new Date(cls.scheduled_time).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Bottom Telemetry Bar inside WOD Card */}
            <div className="relative z-10 pt-5 mt-6 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs font-mono text-zinc-400">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-brand-red" />
                <span>Marcas registradas hoy: <strong className="text-white">{classResults.length}</strong></span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="w-4 h-4 text-brand-orange" />
                <span>Sesiones hoy: <strong className="text-white">{todayClasses.length}</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: ARENA TIMER & LIVE LEADERBOARD (5 COLS) */}
        <div className="lg:col-span-5 flex flex-col gap-5 sm:gap-6 min-h-0">

          {/* ── GIANT STADIUM TIMER ── */}
          <div className="relative bg-[#090a0f]/95 backdrop-blur-md border border-white/10 rounded-3xl p-6 sm:p-7 flex flex-col items-center justify-center text-center shadow-2xl overflow-hidden">
            <div
              className={`absolute top-0 inset-x-0 h-1 transition-all duration-500 ${timerRunning
                ? "bg-gradient-to-r from-brand-red via-brand-orange to-brand-red"
                : "bg-white/10"
                }`}
            />

            <div className="flex items-center gap-2 mb-1">
              <span className={`w-2 h-2 rounded-full ${prepSeconds > 0 ? "bg-amber-400 animate-ping" : timerRunning ? "bg-brand-red animate-ping" : "bg-brand-orange"}`} />
              <span className={`text-[11px] font-mono font-black uppercase tracking-[0.3em] ${prepSeconds > 0 ? "text-amber-400" : timerFinished ? "text-emerald-400" : "text-brand-orange"}`}>
                {prepSeconds > 0
                  ? "¡PREPÁRATE! INICIO EN..."
                  : timerFinished
                    ? activeTimerMode === "FOR_TIME" ? "¡TIME CAP ALCANZADO!" : "¡TIEMPO COMPLETADO!"
                    : activeTimerMode === "CLOCK"
                      ? "HORA OFICIAL DEL BOX"
                      : activeTimerMode === "FOR_TIME"
                        ? `FOR TIME ${forTimeCapMinutes > 0 ? `// CAP ${forTimeCapMinutes} MIN` : "// SIN CAP"}`
                        : activeTimerMode === "AMRAP"
                          ? `AMRAP // ${amrapTargetMinutes} MIN`
                          : `EMOM // ${emomTotalRounds} RONDAS × ${emomIntervalSeconds === 60 ? "1:00" : emomIntervalSeconds === 90 ? "1:30" : emomIntervalSeconds === 120 ? "2:00" : "3:00"}`}
              </span>
            </div>

            {/* Giant Stadium Digits */}
            <div
              className={`text-7xl sm:text-8xl xl:text-[6.2rem] font-heading italic font-black tracking-wider leading-none py-2 tabular-nums transition-all ${
                prepSeconds > 0
                  ? "text-amber-400 drop-shadow-[0_0_28px_rgba(245,158,11,0.5)]"
                  : timerFinished
                    ? "text-emerald-400 drop-shadow-[0_0_28px_rgba(52,211,153,0.4)]"
                    : timerRunning
                      ? "text-white drop-shadow-[0_0_28px_rgba(239,68,68,0.45)]"
                      : "text-white"
              }`}
            >
              {activeTimerMode === "CLOCK" ? currentTime || "00:00:00" : formatTimerDisplay(timerSeconds)}
            </div>

            {/* EMOM live round badge */}
            {activeTimerMode === "EMOM" && (
              <div className="text-xs font-mono font-black text-amber-400 bg-amber-400/10 px-3.5 py-1 rounded-lg border border-amber-400/30 mb-2 tracking-widest uppercase">
                RONDA {currentEmomRound} / {emomTotalRounds}
              </div>
            )}

            {/* ── COACH CONFIGURATION CONTROLS (Visible when stopped & at 0) ── */}
            {activeTimerMode !== "CLOCK" && !timerRunning && prepSeconds === 0 && timerSeconds === 0 && (
              <div className="w-full mt-2 mb-1 p-3 rounded-2xl bg-black/50 border border-white/10 space-y-2.5">
                {activeTimerMode === "FOR_TIME" && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wider">Time Cap</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setForTimeCapMinutes((m) => Math.max(0, m - 1))}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-mono font-black text-white cursor-pointer"
                        >
                          -1
                        </button>
                        <span className="min-w-[68px] text-xs font-mono font-black text-brand-orange">
                          {forTimeCapMinutes === 0 ? "SIN CAP" : `${forTimeCapMinutes} MIN`}
                        </span>
                        <button
                          type="button"
                          onClick={() => setForTimeCapMinutes((m) => Math.min(90, m + 1))}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-mono font-black text-white cursor-pointer"
                        >
                          +1
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {[0, 10, 12, 15, 20, 30].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setForTimeCapMinutes(m)}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-black uppercase cursor-pointer transition-all ${
                            forTimeCapMinutes === m
                              ? "bg-brand-red text-white"
                              : "bg-white/5 text-zinc-400 hover:text-white"
                          }`}
                        >
                          {m === 0 ? "Sin Cap" : `${m}'`}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {activeTimerMode === "AMRAP" && (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wider">Duración</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setAmrapTargetMinutes((m) => Math.max(1, m - 1))}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-mono font-black text-white cursor-pointer"
                        >
                          -1
                        </button>
                        <span className="min-w-[64px] text-xs font-mono font-black text-brand-orange">
                          {amrapTargetMinutes} MIN
                        </span>
                        <button
                          type="button"
                          onClick={() => setAmrapTargetMinutes((m) => Math.min(60, m + 1))}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-mono font-black text-white cursor-pointer"
                        >
                          +1
                        </button>
                      </div>
                    </div>
                    <div className="flex flex-wrap justify-center gap-1.5">
                      {[8, 10, 12, 15, 16, 20].map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setAmrapTargetMinutes(m)}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-mono font-black uppercase cursor-pointer transition-all ${
                            amrapTargetMinutes === m
                              ? "bg-brand-red text-white"
                              : "bg-white/5 text-zinc-400 hover:text-white"
                          }`}
                        >
                          {m}&apos;
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {activeTimerMode === "EMOM" && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wider">Cada</span>
                      <div className="flex items-center gap-1">
                        {[
                          { s: 60, label: "1:00" },
                          { s: 90, label: "1:30" },
                          { s: 120, label: "2:00" },
                          { s: 180, label: "3:00" },
                        ].map((opt) => (
                          <button
                            key={opt.s}
                            type="button"
                            onClick={() => setEmomIntervalSeconds(opt.s)}
                            className={`px-2 py-1 rounded-md text-[10px] font-mono font-black cursor-pointer transition-all ${
                              emomIntervalSeconds === opt.s
                                ? "bg-brand-red text-white"
                                : "bg-white/5 text-zinc-400 hover:text-white"
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-mono font-bold text-zinc-400 uppercase tracking-wider">Rondas</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setEmomTotalRounds((r) => Math.max(1, r - 1))}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-mono font-black text-white cursor-pointer"
                        >
                          -1
                        </button>
                        <span className="min-w-[82px] text-xs font-mono font-black text-brand-orange">
                          {emomTotalRounds} ({Math.round((emomTotalRounds * emomIntervalSeconds) / 60)}&apos;)
                        </span>
                        <button
                          type="button"
                          onClick={() => setEmomTotalRounds((r) => Math.min(60, r + 1))}
                          className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-mono font-black text-white cursor-pointer"
                        >
                          +1
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="pt-1.5 border-t border-white/5 flex items-center justify-between text-[10px] font-mono">
                  <span className="text-zinc-400 uppercase">Cuenta atrás 10s (3-2-1)</span>
                  <button
                    type="button"
                    onClick={() => setPrepEnabled((p) => !p)}
                    className={`px-2.5 py-0.5 rounded-full font-black uppercase cursor-pointer transition-all ${
                      prepEnabled ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40" : "bg-white/5 text-zinc-500 border border-white/10"
                    }`}
                  >
                    {prepEnabled ? "ON" : "OFF"}
                  </button>
                </div>
              </div>
            )}

            {/* Progress bar */}
            {activeTimerMode !== "CLOCK" && (activeTimerMode !== "FOR_TIME" || forTimeCapMinutes > 0) && (
              <div className="w-full h-1.5 bg-white/10 rounded-full overflow-hidden mt-2 mb-1">
                <div
                  className="h-full bg-gradient-to-r from-brand-red to-brand-orange transition-all duration-500"
                  style={{ width: `${timerProgress}%` }}
                />
              </div>
            )}

            {/* Timer Buttons */}
            {activeTimerMode !== "CLOCK" && (
              <div className="flex items-center gap-3 mt-4 w-full justify-center">
                <button
                  onClick={handleStartPause}
                  className={`px-7 py-3 rounded-xl font-heading italic font-black text-lg uppercase tracking-wider flex items-center gap-2 shadow-xl transition-all active:scale-95 cursor-pointer ${
                    prepSeconds > 0
                      ? "bg-amber-500 text-black hover:bg-amber-400"
                      : timerRunning
                        ? "bg-amber-500 text-black hover:bg-amber-400"
                        : "bg-brand-red text-white hover:bg-red-600 shadow-[0_0_24px_rgba(239,68,68,0.4)]"
                  }`}
                >
                  {prepSeconds > 0 ? <Pause className="w-5 h-5" /> : timerRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 fill-current" />}
                  <span>{prepSeconds > 0 ? "Cancelar" : timerRunning ? "Pausar" : timerSeconds > 0 && !timerFinished ? "Reanudar" : "Iniciar"}</span>
                </button>

                <button
                  onClick={resetTimer}
                  className="p-3.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-zinc-300 hover:text-white transition-all cursor-pointer"
                  title="Reiniciar Cronómetro"
                >
                  <RotateCcw className="w-5 h-5" />
                </button>
              </div>
            )}
          </div>

          {/* ── LIVE ARENA LEADERBOARD ── */}
          <div className="relative bg-[#090a0f]/95 backdrop-blur-md border border-white/10 rounded-3xl p-6 sm:p-7 flex-1 flex flex-col justify-between shadow-2xl overflow-hidden min-h-[260px]">
            <div className="flex-1 flex flex-col min-h-0">
              <div className="flex items-center justify-between pb-3.5 border-b border-white/10 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                    <Trophy className="w-4 h-4 text-amber-400" />
                  </div>
                  <h3 className="text-2xl font-heading font-black italic uppercase tracking-wide text-white leading-none">
                    RANKING EN VIVO
                  </h3>
                </div>
                <span className="flex items-center gap-1.5 text-[10px] font-mono font-black text-brand-red bg-brand-red/10 border border-brand-red/25 px-2.5 py-1 rounded uppercase tracking-widest">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-red animate-pulse" />
                  EN VIVO
                </span>
              </div>

              {/* Leaderboard List */}
              <div className="space-y-2.5 overflow-y-auto pr-1 flex-1">
                {classResults.length > 0 ? (
                  classResults.slice(0, 8).map((res, index) => (
                    <div
                      key={res.id || index}
                      className={`relative flex items-center justify-between px-4 py-3 rounded-xl border transition-all overflow-hidden ${index === 0
                        ? "bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-transparent border-amber-400/40"
                        : index === 1
                          ? "bg-gradient-to-r from-slate-300/15 via-slate-300/5 to-transparent border-slate-300/30"
                          : index === 2
                            ? "bg-gradient-to-r from-orange-600/20 via-orange-600/5 to-transparent border-orange-500/35"
                            : "bg-black/40 border-white/5"
                        }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`font-heading italic font-black text-xl w-7 text-center shrink-0 ${index === 0
                            ? "text-amber-400"
                            : index === 1
                              ? "text-slate-200"
                              : index === 2
                                ? "text-orange-400"
                                : "text-zinc-500"
                            }`}
                        >
                          #{index + 1}
                        </span>
                        <span className="font-bold text-sm uppercase text-white truncate">
                          {res.user?.full_name || res.user?.username || "Atleta"}
                        </span>
                        {res.is_rx && (
                          <span className="shrink-0 text-[9px] font-mono font-black bg-brand-red text-white px-1.5 py-0.5 rounded uppercase">
                            RX
                          </span>
                        )}
                      </div>

                      <span className="font-heading italic font-black text-xl text-brand-orange tracking-wide shrink-0 ml-3">
                        {res.score || res.time || "DONE"}
                      </span>
                    </div>
                  ))
                ) : (
                  <div className="h-full flex flex-col items-center justify-center py-8 text-center space-y-2.5">
                    <div className="w-11 h-11 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center">
                      <Activity className="w-5 h-5 text-brand-red animate-pulse" />
                    </div>
                    <p className="font-heading italic font-black text-xl uppercase tracking-wide text-zinc-300">
                      ESPERANDO MARCAS EN SALA
                    </p>
                    <p className="text-zinc-500 text-xs max-w-xs">
                      Cuando tus atletas suban su resultado en RivalFit aparecerán automáticamente en este podio.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ── BOTTOM BROADCAST TICKER ── */}
      <footer className="relative z-10 h-11 bg-[#08090d]/95 border-t border-white/10 px-6 flex items-center justify-between text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400 shrink-0">
        <div className="flex items-center gap-2.5">
          <span className="w-2 h-2 rounded-full bg-brand-red animate-pulse" />
          <span className="font-black text-white">RIVAL<span className="text-brand-red">FIT</span> ARENA</span>
        </div>
        <div className="hidden md:flex items-center gap-4 text-zinc-400 truncate max-w-xl">
          {todayClasses.length > 0 ? (
            todayClasses.slice(0, 3).map((cls: any) => (
              <span key={cls.id} className="truncate">
                <strong suppressHydrationWarning className="text-brand-orange">
                  {new Date(cls.scheduled_time).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}
                </strong>{" "}
                {cls.name}
              </span>
            ))
          ) : (
            <span>REGISTRA TU MARCA EN LA APP PARA SALIR EN LA TV DEL BOX</span>
          )}
        </div>
        <span className="font-black text-zinc-300">RIVALFIT.APP</span>
      </footer>
    </div>
  );
}
