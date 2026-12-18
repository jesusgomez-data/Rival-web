"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowRight, ChevronLeft, X, QrCode, Calendar, Activity, Sparkles } from "lucide-react";

interface WelcomeBackShowcaseProps {
    userId?: string | null;
    firstName?: string | null;
    userCreatedAt?: string | null;
}

const STORAGE_PREFIX = "rivalfit_relaunch_showcase_v1_";
// Solo usuarios registrados antes del relanzamiento (evita mostrar "Bienvenido de nuevo" a cuentas nuevas)
const RELAUNCH_CUTOFF_MS = new Date("2026-12-14T00:00:00Z").getTime();

const SLIDES = [
    {
        index: "01",
        eyebrow: "NUEVA ETAPA · RIVALFIT 2026",
        title: "Bienvenido de nuevo",
        subtitle:
            "Hemos reconstruido RivalFit de arriba a abajo. Descubre en unos segundos las nuevas herramientas que ya tienes activas en tu cuenta.",
    },
    {
        index: "02",
        eyebrow: "01 · COACH ONLINE IA",
        title: "Tu entrenador con tus marcas reales",
        subtitle:
            "Dile cuánto tiempo y material tienes. Diseña sesiones, corrige técnica y ajusta cargas usando tu historial real.",
    },
    {
        index: "03",
        eyebrow: "02 · MIS MARCAS 1RM",
        title: "Tus porcentajes al instante",
        subtitle:
            "Registra tu 1RM una sola vez y consulta al momento tus cargas exactas del 50% al 95% antes de tocar la barra.",
    },
    {
        index: "04",
        eyebrow: "03 · COMPETICIONES & QR PASS",
        title: "14 disciplinas y nuevo perfil",
        subtitle:
            "Filtra próximas competiciones (CrossFit, HYROX, Running, Triatlón, Pádel y más) y comparte tu perfil público al instante con tu QR Pass.",
    },
] as const;

export default function WelcomeBackShowcase({
    userId,
    firstName,
    userCreatedAt,
}: WelcomeBackShowcaseProps) {
    const searchParams = useSearchParams();
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [step, setStep] = useState(0);

    const welcomeParam = searchParams.get("welcome");

    useEffect(() => {
        if (!userId || typeof window === "undefined") return;

        // Modo vista previa manual para el CEO (?welcome=preview)
        if (welcomeParam === "preview") {
            setStep(0);
            setOpen(true);
            return;
        }

        const storageKey = `${STORAGE_PREFIX}${userId}`;
        try {
            if (localStorage.getItem(storageKey) === "seen") {
                return;
            }
        } catch {
            return;
        }

        const cameFromRelaunchEmail = welcomeParam === "2026";
        const createdMs = userCreatedAt ? new Date(userCreatedAt).getTime() : 0;
        const isExistingUser = createdMs > 0 && createdMs < RELAUNCH_CUTOFF_MS;

        if (cameFromRelaunchEmail || isExistingUser) {
            // Evita apilar el tour clásico debajo del showcase para usuarios que regresan
            try {
                localStorage.setItem("rival_dashboard_tour_seen", "true");
            } catch {
                // ignore storage errors
            }
            window.dispatchEvent(new CustomEvent("rivalfit-welcome-showcase-open"));
            const timer = setTimeout(() => {
                setOpen(true);
            }, 650);
            return () => clearTimeout(timer);
        }
    }, [userId, userCreatedAt, welcomeParam]);

    const handleClose = useCallback(() => {
        setOpen(false);
        if (userId && typeof window !== "undefined" && welcomeParam !== "preview") {
            try {
                localStorage.setItem(`${STORAGE_PREFIX}${userId}`, "seen");
            } catch {
                // ignore storage errors
            }
        }
        if (welcomeParam === "2026" || welcomeParam === "preview") {
            router.replace("/dashboard", { scroll: false });
        }
    }, [userId, welcomeParam, router]);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === "Escape") handleClose();
            if (e.key === "ArrowRight") {
                setStep((s) => (s < SLIDES.length - 1 ? s + 1 : s));
            }
            if (e.key === "ArrowLeft") {
                setStep((s) => (s > 0 ? s - 1 : s));
            }
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [open, handleClose]);

    const slide = SLIDES[step];
    const isLast = step === SLIDES.length - 1;
    const displayName = (firstName || "").trim().split(" ")[0];

    return (
        <AnimatePresence>
            {open && (
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className="fixed inset-0 z-[10000] bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
                    onClick={handleClose}
                >
                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: 14 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: 14 }}
                        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-lg bg-[#09090B] text-white border border-white/12 rounded-2xl overflow-hidden shadow-[0_30px_90px_rgba(0,0,0,0.85)]"
                    >
                        {/* Top Progress Bar */}
                        <div className="h-[3px] w-full bg-zinc-900">
                            <motion.div
                                className="h-full bg-[#DC2626]"
                                initial={false}
                                animate={{ width: `${((step + 1) / SLIDES.length) * 100}%` }}
                                transition={{ duration: 0.35, ease: "easeOut" }}
                            />
                        </div>

                        {/* Header Bar */}
                        <div className="px-6 pt-5 pb-3 flex items-center justify-between border-b border-white/[0.07]">
                            <div className="flex items-center gap-2.5">
                                <span className="w-4 h-[2px] bg-[#DC2626]" />
                                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-zinc-400">
                                    {slide.eyebrow}
                                </span>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="font-mono text-[10px] font-bold text-zinc-500 tabular-nums">
                                    {slide.index} / 0{SLIDES.length}
                                </span>
                                <button
                                    type="button"
                                    onClick={handleClose}
                                    className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors cursor-pointer"
                                    aria-label="Cerrar"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* Animated Feature Visual Stage */}
                        <div className="px-6 pt-5">
                            <div className="h-56 sm:h-60 rounded-xl bg-[#111114] border border-white/[0.08] relative overflow-hidden flex items-center justify-center p-5">
                                {/* Subtle Swiss Grid Background */}
                                <div
                                    className="absolute inset-0 opacity-[0.06] pointer-events-none"
                                    style={{
                                        backgroundImage:
                                            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
                                        backgroundSize: "36px 36px",
                                    }}
                                />

                                <AnimatePresence mode="wait">
                                    {step === 0 && (
                                        <motion.div
                                            key="scene-0"
                                            initial={{ opacity: 0, y: 12 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -12 }}
                                            transition={{ duration: 0.3 }}
                                            className="relative z-10 w-full flex flex-col items-center justify-center gap-5"
                                        >
                                            {/* Pure Vector RivalFit R Mark with subtle entrance */}
                                            <motion.div
                                                initial={{ scale: 0.85, opacity: 0 }}
                                                animate={{ scale: 1, opacity: 1 }}
                                                transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                                                className="w-20 h-20 rounded-2xl bg-[#09090B] border border-white/15 flex items-center justify-center shadow-2xl relative"
                                            >
                                                <svg width="46" height="46" viewBox="0 0 512 512" fill="none">
                                                    <g transform="translate(256, 256) scale(1.05) translate(-260, -256)">
                                                        <path
                                                            d="M160 100H280C360 100 390 160 390 210C390 280 340 310 290 310H220L280 412H360L290 310H300C340 310 420 280 420 190C420 110 360 70 260 70H130L100 442H180L160 100Z"
                                                            fill="#EF4444"
                                                        />
                                                        <path d="M160 100L145 310H220L235 100H160Z" fill="#991B1B" />
                                                    </g>
                                                </svg>
                                            </motion.div>

                                            {/* Animated Telemetry Pulse Line */}
                                            <div className="w-full max-w-xs">
                                                <svg viewBox="0 0 320 36" className="w-full h-9 overflow-visible" fill="none">
                                                    <line x1="0" y1="18" x2="320" y2="18" stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
                                                    <motion.path
                                                        d="M0 18 L92 18 L108 6 L122 30 L138 10 L152 24 L164 18 L320 18"
                                                        stroke="#EF4444"
                                                        strokeWidth="2.2"
                                                        strokeLinecap="round"
                                                        strokeLinejoin="round"
                                                        initial={{ pathLength: 0, opacity: 0.4 }}
                                                        animate={{ pathLength: 1, opacity: 1 }}
                                                        transition={{ duration: 1.2, ease: "easeInOut" }}
                                                    />
                                                </svg>
                                            </div>

                                            <div className="flex items-center gap-4 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-zinc-400">
                                                <span>COACH IA</span>
                                                <span className="text-[#DC2626]">·</span>
                                                <span>MIS MARCAS</span>
                                                <span className="text-[#DC2626]">·</span>
                                                <span>14 DISCIPLINAS</span>
                                            </div>
                                        </motion.div>
                                    )}

                                    {step === 1 && (
                                        <motion.div
                                            key="scene-1"
                                            initial={{ opacity: 0, y: 12 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -12 }}
                                            transition={{ duration: 0.3 }}
                                            className="relative z-10 w-full space-y-3"
                                        >
                                            <motion.div
                                                initial={{ opacity: 0, x: -12 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: 0.1, duration: 0.35 }}
                                                className="bg-[#18181D] border-l-2 border-zinc-500 px-3.5 py-2.5 rounded-r-lg"
                                            >
                                                <div className="font-mono text-[9px] uppercase tracking-widest text-zinc-500">
                                                    TÚ · HOY
                                                </div>
                                                <p className="text-xs text-zinc-200 mt-1">
                                                    &ldquo;Tengo 30 min, barra y remo. Quiero fuerza + metabólico.&rdquo;
                                                </p>
                                            </motion.div>

                                            <motion.div
                                                initial={{ opacity: 0, x: 12 }}
                                                animate={{ opacity: 1, x: 0 }}
                                                transition={{ delay: 0.45, duration: 0.4 }}
                                                className="bg-[#161012] border border-[#DC2626]/40 border-l-[3px] border-l-[#EF4444] px-3.5 py-3 rounded-r-lg"
                                            >
                                                <div className="flex items-center justify-between font-mono text-[9px] uppercase tracking-widest text-[#EF4444]">
                                                    <span className="flex items-center gap-1.5">
                                                        <Sparkles className="w-3 h-3" /> COACH IA · CON TU 1RM
                                                    </span>
                                                    <span>LISTO</span>
                                                </div>
                                                <div className="font-heading font-black italic text-sm sm:text-base uppercase text-white mt-1.5">
                                                    EMOM 12&apos; (75% · 105 KG) + AMRAP 12&apos;
                                                </div>
                                                <div className="font-mono text-[10px] text-zinc-400 mt-1">
                                                    3 FRONT SQUAT · 15 CAL REMO · 10 BURPEES
                                                </div>
                                            </motion.div>
                                        </motion.div>
                                    )}

                                    {step === 2 && (
                                        <motion.div
                                            key="scene-2"
                                            initial={{ opacity: 0, y: 12 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -12 }}
                                            transition={{ duration: 0.3 }}
                                            className="relative z-10 w-full space-y-4"
                                        >
                                            <div className="flex items-baseline justify-between">
                                                <div>
                                                    <div className="font-mono text-[9px] uppercase tracking-widest text-zinc-500">
                                                        BACK SQUAT · 1RM REAL
                                                    </div>
                                                    <div className="font-heading font-black italic text-2xl text-white">
                                                        140 KG
                                                    </div>
                                                </div>
                                                <div className="font-mono text-[10px] font-bold uppercase tracking-widest text-[#EF4444] flex items-center gap-1">
                                                    <Activity className="w-3.5 h-3.5" /> ZONA 85%
                                                </div>
                                            </div>

                                            {/* Animated Precision Bar */}
                                            <div className="h-2 w-full bg-zinc-900 rounded-sm overflow-hidden">
                                                <motion.div
                                                    initial={{ width: "0%" }}
                                                    animate={{ width: "85%" }}
                                                    transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1] }}
                                                    className="h-full bg-[#EF4444]"
                                                />
                                            </div>

                                            {/* Cascading Percentage Tiles */}
                                            <div className="grid grid-cols-4 gap-2">
                                                {[
                                                    { pct: "70%", kg: "98 KG", hot: false },
                                                    { pct: "80%", kg: "112 KG", hot: false },
                                                    { pct: "85%", kg: "119 KG", hot: true },
                                                    { pct: "90%", kg: "126 KG", hot: false },
                                                ].map((item, idx) => (
                                                    <motion.div
                                                        key={item.pct}
                                                        initial={{ opacity: 0, y: 8 }}
                                                        animate={{ opacity: 1, y: 0 }}
                                                        transition={{ delay: 0.15 + idx * 0.08, duration: 0.25 }}
                                                        className={`p-2.5 rounded-lg border text-center ${
                                                            item.hot
                                                                ? "bg-[#191012] border-[#EF4444]"
                                                                : "bg-[#09090B] border-white/10"
                                                        }`}
                                                    >
                                                        <div
                                                            className={`font-mono text-[9px] font-bold ${
                                                                item.hot ? "text-[#EF4444]" : "text-zinc-500"
                                                            }`}
                                                        >
                                                            {item.pct}
                                                        </div>
                                                        <div className="font-heading font-black italic text-sm text-white mt-0.5 tabular-nums">
                                                            {item.kg}
                                                        </div>
                                                    </motion.div>
                                                ))}
                                            </div>
                                        </motion.div>
                                    )}

                                    {step === 3 && (
                                        <motion.div
                                            key="scene-3"
                                            initial={{ opacity: 0, y: 12 }}
                                            animate={{ opacity: 1, y: 0 }}
                                            exit={{ opacity: 0, y: -12 }}
                                            transition={{ duration: 0.3 }}
                                            className="relative z-10 w-full grid grid-cols-5 gap-3 items-center"
                                        >
                                            <div className="col-span-3 space-y-2">
                                                {[
                                                    { tag: "HYROX", label: "Calendario Oficial" },
                                                    { tag: "CROSSFIT", label: "Open & Throwdowns" },
                                                    { tag: "RUNNING", label: "10K · Media · Maratón" },
                                                ].map((ev, idx) => (
                                                    <motion.div
                                                        key={ev.tag}
                                                        initial={{ opacity: 0, x: -10 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        transition={{ delay: 0.1 + idx * 0.1, duration: 0.28 }}
                                                        className="bg-[#09090B] border border-white/10 border-l-2 border-l-[#DC2626] px-3 py-2 rounded-r-lg flex items-center justify-between"
                                                    >
                                                        <div>
                                                            <div className="font-mono text-[9px] font-bold text-[#EF4444] tracking-widest">
                                                                {ev.tag}
                                                            </div>
                                                            <div className="text-xs font-semibold text-zinc-200">
                                                                {ev.label}
                                                            </div>
                                                        </div>
                                                        <Calendar className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                                                    </motion.div>
                                                ))}
                                            </div>

                                            <motion.div
                                                initial={{ opacity: 0, scale: 0.9 }}
                                                animate={{ opacity: 1, scale: 1 }}
                                                transition={{ delay: 0.25, duration: 0.35 }}
                                                className="col-span-2 bg-[#09090B] border border-white/12 rounded-xl p-3.5 flex flex-col items-center justify-center text-center gap-2"
                                            >
                                                <div className="w-12 h-12 rounded-lg bg-white text-[#09090B] flex items-center justify-center">
                                                    <QrCode className="w-8 h-8" />
                                                </div>
                                                <div className="font-mono text-[9px] font-bold uppercase tracking-widest text-white">
                                                    QR PASS
                                                </div>
                                                <div className="text-[10px] text-zinc-400 leading-tight">
                                                    Comparte tu perfil en 1 escaneo
                                                </div>
                                            </motion.div>
                                        </motion.div>
                                    )}
                                </AnimatePresence>
                            </div>
                        </div>

                        {/* Text Copy */}
                        <div className="px-6 pt-5 pb-4 min-h-[116px]">
                            <AnimatePresence mode="wait">
                                <motion.div
                                    key={`copy-${step}`}
                                    initial={{ opacity: 0, y: 6 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    exit={{ opacity: 0, y: -6 }}
                                    transition={{ duration: 0.2 }}
                                >
                                    <h2 className="font-heading font-black italic uppercase text-2xl sm:text-[26px] leading-tight tracking-tight text-white">
                                        {step === 0 && displayName
                                            ? `Bienvenido de nuevo, ${displayName}`
                                            : slide.title}
                                    </h2>
                                    <p className="text-sm text-zinc-400 leading-relaxed mt-2">
                                        {slide.subtitle}
                                    </p>
                                </motion.div>
                            </AnimatePresence>
                        </div>

                        {/* Footer Controls */}
                        <div className="px-6 py-4 border-t border-white/[0.08] bg-[#0C0C0F] flex items-center justify-between gap-3">
                            <div className="flex items-center gap-1.5">
                                {SLIDES.map((s, idx) => (
                                    <button
                                        key={s.index}
                                        type="button"
                                        onClick={() => setStep(idx)}
                                        aria-label={`Paso ${idx + 1}`}
                                        className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                            idx === step
                                                ? "w-6 bg-[#DC2626]"
                                                : "w-1.5 bg-zinc-700 hover:bg-zinc-500"
                                        }`}
                                    />
                                ))}
                            </div>

                            <div className="flex items-center gap-2">
                                {step > 0 ? (
                                    <button
                                        type="button"
                                        onClick={() => setStep((s) => s - 1)}
                                        className="px-3 py-2 rounded-lg border border-white/12 text-zinc-300 hover:text-white hover:bg-white/[0.06] text-xs font-mono font-bold uppercase tracking-wider inline-flex items-center gap-1 transition-colors cursor-pointer"
                                    >
                                        <ChevronLeft className="w-3.5 h-3.5" /> Atrás
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={handleClose}
                                        className="px-3 py-2 rounded-lg text-zinc-500 hover:text-zinc-300 text-xs font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer"
                                    >
                                        Saltar
                                    </button>
                                )}

                                {isLast ? (
                                    <button
                                        type="button"
                                        onClick={handleClose}
                                        className="px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-red-700 text-white text-xs font-mono font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                        <span>Empezar</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setStep((s) => s + 1)}
                                        className="px-4 py-2 rounded-lg bg-[#DC2626] hover:bg-red-700 text-white text-xs font-mono font-bold uppercase tracking-wider inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                        <span>Siguiente</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </motion.div>
                </motion.div>
            )}
        </AnimatePresence>
    );
}
