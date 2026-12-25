"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import Link, { useLinkStatus } from "next/link";
import dynamic from "next/dynamic";
import { Flame, Building2, X, ArrowRight, Activity, Trophy, LogIn, User, Loader2, Star, Play, CheckCircle2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import { useTheme } from "./ThemeContext";
import ThemeToggle from "@/components/ThemeToggle";
import { getSavedAccounts, switchToAccount, type SavedAccount } from "@/utils/supabase/multi-account";
import WelcomeBackPanel from "@/components/landing/WelcomeBackPanel";



const HeroPhonesMockup = dynamic(() => import("@/components/landing/HeroPhonesMockup"), { ssr: false });
import RequestDemoModal from "@/components/RequestDemoModal";

// En móvil los enlaces del hero se ven segundos antes de que React los active:
// este script guarda el toque para ejecutarlo al hidratar (RF-070).
const EARLY_TAP_SCRIPT = `window.__earlyTapListener=function(e){var b=e.target.closest&&e.target.closest('[data-early-tap]');if(b)window.__earlyTap=b.getAttribute('data-early-tap')};document.addEventListener('click',window.__earlyTapListener)`;

function SheetLoading() {
    return <Loader2 className="w-8 h-8 mx-auto animate-spin text-brand-red" />;
}

function LinkPending() {
    const { pending } = useLinkStatus();
    return pending ? <Loader2 className="inline w-3 h-3 ml-1.5 animate-spin" /> : null;
}

// Lazy load feature sheets to keep bundle light
const AthleteFeatures = dynamic(() => import("@/components/landing/AthleteFeatures"), { ssr: false, loading: SheetLoading });
const CenterFeatures = dynamic(() => import("@/components/landing/CenterFeatures"), { ssr: false, loading: SheetLoading });

const LIVE_EVENTS = [
    "⚡ Rival Madrid: 24 check-ins en la última hora",
    "🔥 Carlos D. rompió su PR de Clean & Jerk: 140 kg",
    "🏆 Desafío Semanal: 152 WODs completados hoy",
    "💪 María R. subió su Back Squat a 105 kg",
    "👑 Rival Barcelona: Clase de las 19:00 completa",
    "✨ 142 atletas entrenando en vivo ahora mismo"
];

// High-fidelity animated SVG logo component with outline draw on load, sheen laser sweeps, 3D parallax layers, HUD rings, and sparks
function AnimatedLogo({ className = "w-10 h-10", forceHover = false }: { className?: string; forceHover?: boolean }) {
    const { theme } = useTheme();
    const isLight = theme === 'light';

    return (
        <motion.div
            initial="idle"
            whileHover="hover"
            animate={forceHover ? "hover" : "animate"}
            className={`relative group cursor-pointer flex items-center justify-center overflow-visible ${className}`}
        >
            {/* Pulsing Backglow Layers */}
            <div className={`absolute inset-0 bg-brand-red/15 blur-md rounded-lg transition-all duration-500 ${forceHover ? 'bg-brand-red/35 blur-lg' : 'group-hover:bg-brand-red/35 group-hover:blur-lg'}`} />
            <div className={`absolute inset-1 bg-brand-orange/5 blur-sm rounded-lg transition-all duration-500 ${forceHover ? 'bg-brand-orange/20' : 'group-hover:bg-brand-orange/20'}`} />

            {/* Rotating Ring 1 (Inner, Clockwise, Dashed HUD) */}
            <motion.div
                className={`absolute -inset-2 rounded-full border-2 border-dashed border-brand-red/20 transition-opacity duration-500 pointer-events-none ${forceHover ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                animate={{ rotate: 360 }}
                transition={{ duration: 6, repeat: Infinity, ease: "linear" }}
            />
            {/* Rotating Ring 2 (Outer, Counter-Clockwise, Solid Neon) */}
            <motion.div
                className={`absolute -inset-3.5 rounded-full border border-brand-orange/25 transition-opacity duration-500 pointer-events-none ${forceHover ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}
                animate={{ rotate: -360, scale: [1, 1.04, 1] }}
                transition={{
                    rotate: { duration: 9, repeat: Infinity, ease: "linear" },
                    scale: { duration: 2.2, repeat: Infinity, ease: "easeInOut" }
                }}
            />

            {/* Spark Emitter on Hover */}
            <div className="absolute inset-0 pointer-events-none overflow-visible">
                {[...Array(5)].map((_, i) => (
                    <motion.div
                        key={i}
                        className="absolute w-1.5 h-1.5 rounded-full bg-brand-red shadow-[0_0_8px_#EF4444]"
                        initial={{ opacity: 0, x: 0, y: 0, scale: 0.8 }}
                        variants={{
                            hover: {
                                opacity: [0, 1, 1, 0],
                                x: [
                                    0,
                                    (i - 2) * 14 + (Math.random() - 0.5) * 8,
                                    (i - 2) * 20 + (Math.random() - 0.5) * 12
                                ],
                                y: [0, -20 - Math.random() * 15, -45 - Math.random() * 25],
                                scale: [0.5, 1.3, 0.4],
                                transition: {
                                    duration: 1.3 + Math.random() * 0.7,
                                    repeat: Infinity,
                                    delay: i * 0.12,
                                    ease: "easeOut"
                                }
                            },
                            idle: { opacity: 0, x: 0, y: 0 }
                        }}
                    />
                ))}
            </div>

            <motion.svg
                width="100%"
                height="100%"
                viewBox="0 0 512 512"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="relative z-10 overflow-visible"
                whileHover={{ scale: 1.15, rotate: [0, -4, 4, 0] }}
                transition={{ type: "spring", stiffness: 350, damping: 12 }}
            >
                <defs>
                    {/* Main Brand Red Gradient */}
                    <linearGradient id="logo-grad-main" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#EF4444" />
                        <stop offset="50%" stopColor="#DC2626" />
                        <stop offset="100%" stopColor="#B91C1C" />
                    </linearGradient>
                    {/* Shadow Dark Red Gradient */}
                    <linearGradient id="logo-grad-shade" x1="0%" y1="0%" x2="100%" y2="100%">
                        <stop offset="0%" stopColor="#991B1B" />
                        <stop offset="100%" stopColor="#7F1D1D" />
                    </linearGradient>
                    {/* Glowing Neon Outline Gradient */}
                    <linearGradient id="logo-grad-glow" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#EF4444" />
                        <stop offset="50%" stopColor="#F59E0B" />
                        <stop offset="100%" stopColor="#EF4444" />
                    </linearGradient>
                    {/* Laser Sweep Shine Gradient */}
                    <motion.linearGradient
                        id="laser-sweep"
                        gradientUnits="userSpaceOnUse"
                        x1="-100%" y1="-100%"
                        x2="0%" y2="0%"
                        initial={{ x1: "-100%", y1: "-100%", x2: "0%", y2: "0%" }}
                        variants={{
                            animate: {
                                x1: ["-100%", "200%"],
                                x2: ["0%", "300%"],
                                transition: {
                                    duration: 3.5,
                                    repeat: Infinity,
                                    repeatDelay: 4.5,
                                    ease: "easeInOut"
                                }
                            },
                            hover: {
                                x1: ["-100%", "200%"],
                                x2: ["0%", "300%"],
                                transition: {
                                    duration: 0.9,
                                    repeat: 0,
                                    ease: "easeInOut"
                                }
                            }
                        }}
                    />
                    {/* Neon Blur Filter for Text */}
                    <filter id="neon-glow-filter" x="-20%" y="-20%" width="140%" height="140%">
                        <feGaussianBlur stdDeviation="7" result="blur" />
                        <feMerge>
                            <feMergeNode in="blur" />
                            <feMergeNode in="SourceGraphic" />
                        </feMerge>
                    </filter>
                </defs>

                {/* Main Red Body Group (Parallax: slides up-right on hover) */}
                <motion.g
                    transform="translate(38.4, -40) scale(0.85)"
                    variants={{
                        idle: { x: 0, y: 0, scale: 1 },
                        hover: { x: 6, y: -6, scale: 1.02 }
                    }}
                    transition={{ type: "spring", stiffness: 250, damping: 15 }}
                >
                    {/* Outline Draw path on mount */}
                    <motion.path
                        d="M160 100H280C360 100 390 160 390 210C390 280 340 310 290 310H220L280 412H360L290 310H300C340 310 420 280 420 190C420 110 360 70 260 70H130L100 442H180L160 100Z"
                        stroke="url(#logo-grad-glow)"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        fill="none"
                        initial={{ pathLength: 0, opacity: 1 }}
                        animate={{ pathLength: 1, opacity: [1, 1, 0] }}
                        transition={{ duration: 1.4, ease: "easeInOut" }}
                    />
                    {/* Main filled path */}
                    <motion.path
                        d="M160 100H280C360 100 390 160 390 210C390 280 340 310 290 310H220L280 412H360L290 310H300C340 310 420 280 420 190C420 110 360 70 260 70H130L100 442H180L160 100Z"
                        fill="url(#logo-grad-main)"
                        initial={{ fillOpacity: 0 }}
                        animate={{ fillOpacity: 1 }}
                        transition={{ duration: 0.8, delay: 0.8, ease: "easeOut" }}
                    />
                    {/* Laser Sweep Shine Overlay */}
                    <motion.path
                        d="M160 100H280C360 100 390 160 390 210C390 280 340 310 290 310H220L280 412H360L290 310H300C340 310 420 280 420 190C420 110 360 70 260 70H130L100 442H180L160 100Z"
                        fill="url(#laser-sweep)"
                        style={{ mixBlendMode: "overlay" }}
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 1.2 }}
                    />
                </motion.g>

                {/* Shadow shading Group (Parallax: slides down-left on hover) */}
                <motion.g
                    transform="translate(38.4, -40) scale(0.85)"
                    variants={{
                        idle: { x: 0, y: 0, scale: 1 },
                        hover: { x: -4, y: 4, scale: 0.97 }
                    }}
                    transition={{ type: "spring", stiffness: 250, damping: 15 }}
                >
                    <motion.path
                        d="M160 100L145 310H220L235 100H160Z"
                        fill="url(#logo-grad-shade)"
                        initial={{ fillOpacity: 0 }}
                        animate={{ fillOpacity: 1 }}
                        transition={{ duration: 0.8, delay: 0.9, ease: "easeOut" }}
                    />
                </motion.g>

                {/* FIT text with neon flicker on load and dynamic behavior */}
                <motion.text
                    x="256"
                    y="460"
                    fill={isLight ? "#0F172A" : "#FFFFFF"}
                    fontFamily="'Arial Black', 'Arial Bold', sans-serif"
                    fontWeight="900"
                    fontSize="110"
                    letterSpacing="4"
                    textAnchor="middle"
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: [0, 0.4, 0.2, 1, 0.8, 1], scale: 1 }}
                    variants={{
                        idle: { fill: isLight ? "#0F172A" : "#FFFFFF", filter: "none", scale: 1, y: 0 },
                        hover: {
                            fill: "#EF4444",
                            filter: "url(#neon-glow-filter)",
                            scale: 1.04,
                            y: 2,
                            opacity: [1, 0.6, 1, 0.8, 1] // Neon flicker glitch on hover
                        }
                    }}
                    transition={{ duration: 0.8, delay: 0.8 }}
                >
                    FIT
                </motion.text>
            </motion.svg>
        </motion.div>
    );
}

function SplashScreen({ onComplete }: { onComplete: () => void }) {
    useEffect(() => {
        // 1.6s: la animación completa del logo + texto (termina ~0.8s) con un
        // instante de presencia, sin volver a los 2.2s que castigaban la carga
        const timer = setTimeout(() => {
            onComplete();
        }, 800);
        return () => clearTimeout(timer);
    }, [onComplete]);

    return (
        <motion.div
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
            className="fixed inset-0 z-[9999] bg-[#030303] flex flex-col items-center justify-center select-none"
        >
            {/* Ambient background glows */}
            <div className="absolute w-[280px] h-[280px] rounded-full blur-[110px] bg-brand-red/25 opacity-70" />
            <div className="absolute w-[200px] h-[200px] rounded-full blur-[90px] bg-brand-orange/15 opacity-50" />

            <div className="relative flex flex-col items-center gap-6">
                {/* Large animated logo with auto hover glow/rings active */}
                <AnimatedLogo className="w-24 h-24 sm:w-28 sm:h-28" forceHover={true} />

                {/* Logo Text under */}
                <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.25, duration: 0.5 }}
                    className="flex flex-col items-center mt-3"
                >
                    <span className="font-heading font-black text-xl sm:text-2xl italic tracking-[0.25em] uppercase text-white">
                        RIVAL <span className="text-brand-red">FIT</span>
                    </span>
                    {/* Sporty glowing loader bar */}
                    <div className="w-20 h-[2px] bg-white/10 rounded-full mt-5 overflow-hidden relative">
                        <motion.div
                            initial={{ left: "-100%" }}
                            animate={{ left: "100%" }}
                            transition={{
                                repeat: Infinity,
                                duration: 1.4,
                                ease: "easeInOut"
                            }}
                            className="absolute top-0 bottom-0 w-1/2 bg-brand-red shadow-[0_0_8px_#EF4444]"
                        />
                    </div>
                </motion.div>
            </div>
        </motion.div>
    );
}

export default function UnifiedLanding() {
    const [activeSheet, setActiveSheet] = useState<'athlete' | 'center' | null>(null);
    const [isDemoModalOpen, setIsDemoModalOpen] = useState(false);
    const supabase = createClient();
    const router = useRouter();

    // Repetir el toque hecho antes de hidratar
    useEffect(() => {
        const w = window as Window & { __earlyTap?: string; __earlyTapListener?: EventListener };
        // Ya hidratado: dejar de escuchar para no reabrir nada al volver atrás
        if (w.__earlyTapListener) document.removeEventListener('click', w.__earlyTapListener);
        if (w.__earlyTap === 'demo') setIsDemoModalOpen(true);
        if (w.__earlyTap === 'athlete') setActiveSheet('athlete');
        delete w.__earlyTap;
    }, []);

    // Check active session for redirect
    useEffect(() => {
        async function checkSession() {
            const { data } = await supabase.auth.getSession();
            if (data.session) router.replace('/dashboard');
        }
        checkSession();
    }, []);

    return (
        <>
            <main
                className="min-h-screen w-full bg-white dark:bg-[#030303] text-slate-900 dark:text-white selection:bg-brand-red selection:text-white font-sans overflow-x-hidden overflow-y-auto relative flex flex-col justify-between p-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] xs:p-5 xs:pt-[max(1rem,env(safe-area-inset-top))] sm:p-8 md:p-10 lg:p-12"
            >
                {/* Global Tech Background */}
                <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
                    <div className="absolute inset-0 bg-noise opacity-[0.03]" />
                    <div className="absolute inset-0 bg-grid-tech opacity-[0.08]" />

                    {/* Aurora Glows */}
                    <div className="absolute top-[10%] right-[10%] w-[350px] h-[350px] rounded-full blur-[120px] bg-brand-red/12" />
                    <div className="absolute bottom-[10%] left-[10%] w-[300px] h-[300px] rounded-full blur-[100px] bg-brand-orange/10" />
                </div>

                {/* Header Híbrido: Atletas + Centros */}
                <header className="relative z-20 w-full flex justify-between items-center py-4 px-2 sm:px-4 max-w-7xl mx-auto">
                    <Link href="/" className="flex items-center gap-3 group text-slate-900 dark:text-white shrink-0">
                        <AnimatedLogo className="w-9 h-9" />
                        <span className="font-heading font-black text-2xl italic tracking-tighter uppercase whitespace-nowrap">
                            RIVAL <span className="text-brand-red">FIT</span>
                        </span>
                    </Link>

                    <div className="flex items-center gap-2 sm:gap-4">
                        <Link
                            href="/for-centers"
                            className="hidden sm:inline-flex text-xs sm:text-sm font-semibold text-slate-600 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white px-3 py-2 rounded-xl transition-colors"
                        >
                            Para Centros
                        </Link>
                        <ThemeToggle />
                        <Link
                            href="/login"
                            className="text-xs sm:text-sm font-semibold text-slate-700 dark:text-zinc-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-white/15 hover:border-slate-400 dark:hover:border-white/30 px-3.5 sm:px-4 py-2 rounded-xl transition-all"
                        >
                            Iniciar Sesión
                        </Link>
                    </div>
                </header>

                {/* 2-Column Hybrid High-Conversion Layout: Centros + Atletas */}
                <div className="relative z-10 flex-1 flex items-center justify-center w-full max-w-7xl mx-auto my-auto px-2 sm:px-4 py-6">
                    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">

                        {/* LADO IZQUIERDO */}
                        <div className="lg:col-span-7 flex flex-col justify-center space-y-5 text-left relative">
                            <div className="absolute -top-20 -left-12 w-80 h-80 bg-brand-red/10 rounded-full blur-[100px] pointer-events-none -z-10" />

                            {/* Badge superior */}
                            <div className="inline-flex items-center gap-2 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-lg bg-slate-100 dark:bg-zinc-900/90 border border-slate-200 dark:border-white/10 w-fit max-w-full whitespace-nowrap shadow-sm">
                                <span className="text-brand-red font-bold text-[10px] sm:text-xs font-mono tracking-wider shrink-0">
                                    RIVAL FIT
                                </span>
                                <span className="text-slate-300 dark:text-zinc-600 text-xs shrink-0">|</span>
                                <span className="text-[10px] sm:text-[11px] font-medium uppercase tracking-wider text-slate-700 dark:text-zinc-300 font-mono truncate">
                                    Atletas & Software para Boxes
                                </span>
                            </div>

                            {/* H1 Híbrido con animación única de entrada estilo broadcast deportivo */}
                            <h1 className="text-3xl sm:text-5xl lg:text-[3.5rem] font-heading font-bold uppercase tracking-wide text-slate-900 dark:text-white leading-[1.03]">
                                <span className="block overflow-hidden">
                                    <motion.span
                                        className="block"
                                        initial={{ y: "105%", opacity: 0 }}
                                        animate={{ y: "0%", opacity: 1 }}
                                        transition={{ duration: 0.55, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
                                    >
                                        Entrena, compite
                                    </motion.span>
                                </span>
                                <span className="block overflow-hidden">
                                    <motion.span
                                        className="block"
                                        initial={{ y: "105%", opacity: 0 }}
                                        animate={{ y: "0%", opacity: 1 }}
                                        transition={{ duration: 0.55, delay: 0.16, ease: [0.16, 1, 0.3, 1] }}
                                    >
                                        y gestiona tu box
                                    </motion.span>
                                </span>
                                <span className="block overflow-hidden">
                                    <motion.span
                                        className="relative inline-block text-brand-red font-black"
                                        initial={{ y: "110%", opacity: 0, filter: "blur(6px)" }}
                                        animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
                                        transition={{ duration: 0.6, delay: 0.28, ease: [0.16, 1, 0.3, 1] }}
                                    >
                                        en un solo lugar.
                                        <motion.span
                                            aria-hidden="true"
                                            className="pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/45 to-transparent -skew-x-12"
                                            initial={{ x: "-120%" }}
                                            animate={{ x: "140%" }}
                                            transition={{ duration: 0.75, delay: 0.7, ease: "easeOut" }}
                                        />
                                    </motion.span>
                                </span>
                            </h1>

                            {/* Subtítulo */}
                            <p className="text-sm sm:text-base lg:text-lg text-slate-600 dark:text-zinc-300 font-normal leading-relaxed max-w-xl font-sans">
                                La red social donde los atletas registran sus WODs y marcas, y donde boxes y entrenadores automatizan clases, check-in QR, Box TV y cobros sin caos.
                            </p>

                            {/* Doble entrada clara: Centros + Atletas */}
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                                <Link
                                    href="/center-signup"
                                    className="bg-brand-red hover:bg-red-600 active:bg-red-700 text-white keep-white font-heading font-bold italic uppercase tracking-wider text-xs sm:text-sm px-5 py-3 rounded-xl shadow-[0_4px_20px_rgba(239,68,68,0.35)] flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer transition-all active:scale-[0.98]"
                                >
                                    <span>Soy Centro · 2 Meses Gratis</span>
                                    <ArrowRight className="w-4 h-4 shrink-0" />
                                </Link>

                                <Link
                                    href="/signup"
                                    className="bg-slate-900 hover:bg-slate-800 dark:bg-white/[0.06] dark:hover:bg-white/[0.12] border border-slate-900 dark:border-white/15 text-white keep-white font-heading font-bold italic uppercase tracking-wider text-xs sm:text-sm px-5 py-3 rounded-xl flex items-center justify-center gap-2 whitespace-nowrap transition-all active:scale-[0.98]"
                                >
                                    <span>Soy Atleta · Empezar Gratis</span>
                                </Link>
                            </div>

                            {/* Prueba de Confianza */}
                            <div className="pt-2 flex items-center gap-3 sm:gap-4 text-[11px] font-mono uppercase tracking-wider text-slate-500 dark:text-zinc-400 flex-wrap">
                                <div className="flex items-center gap-1.5 text-slate-700 dark:text-zinc-300">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    <span className="font-bold text-slate-900 dark:text-white">2 MESES</span> Prueba Pro gratis
                                </div>
                                <span className="text-slate-300 dark:text-zinc-700 hidden sm:inline">/</span>
                                <div className="flex items-center gap-1.5 text-slate-700 dark:text-zinc-300">
                                    <span className="w-1.5 h-1.5 rounded-full bg-brand-red" />
                                    <span className="font-bold text-slate-900 dark:text-white">0%</span> Permanencia
                                </div>
                                <span className="text-slate-300 dark:text-zinc-700 hidden sm:inline">/</span>
                                <div className="flex items-center gap-1.5 text-slate-700 dark:text-zinc-300">
                                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                                    <span className="font-bold text-slate-900 dark:text-white">EUR & USD</span> España y LATAM
                                </div>
                            </div>

                            {/* Enlaces de exploración directa */}
                            <div className="pt-2 flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                                <script
                                    // Solo se ejecuta en el HTML del servidor; evita el aviso de React al renderizar en cliente
                                    type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
                                    suppressHydrationWarning
                                    dangerouslySetInnerHTML={{ __html: EARLY_TAP_SCRIPT }}
                                />
                                <button
                                    data-early-tap="demo"
                                    onClick={() => setIsDemoModalOpen(true)}
                                    className="text-brand-orange hover:underline cursor-pointer font-bold flex items-center gap-1"
                                >
                                    Solicitar Demo 15 min →
                                </button>
                                <Link
                                    href="/for-centers"
                                    className="text-slate-700 dark:text-zinc-300 hover:text-brand-red transition-colors font-semibold"
                                >
                                    Ver Demo Interactiva y Planes
                                    <LinkPending />
                                </Link>
                                <button
                                    data-early-tap="athlete"
                                    onClick={() => setActiveSheet('athlete')}
                                    className="text-slate-600 dark:text-zinc-400 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                                >
                                    Funciones Atleta
                                </button>
                            </div>
                        </div>

                        {/* LADO DERECHO (Mockup de los 2 teléfonos) */}
                        <div className="lg:col-span-5 flex items-center justify-center relative w-full mt-6 lg:mt-0">
                            <HeroPhonesMockup />
                        </div>

                    </div>
                </div>

                {/* Footer completo con enlaces legales */}
                <footer className="relative z-10 w-full py-4 mt-auto border-t border-slate-200 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-3 max-w-7xl mx-auto px-2 sm:px-4">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 dark:text-white/40">
                        RIVAL FIT © 2026
                    </span>
                    <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] font-semibold text-slate-500 dark:text-zinc-400">
                        <Link href="/for-centers" className="hover:text-brand-red transition-colors">Para Centros</Link>
                        <Link href="/legal/terms" className="hover:text-brand-red transition-colors">Términos</Link>
                        <Link href="/legal/privacy" className="hover:text-brand-red transition-colors">Privacidad</Link>
                        <Link href="/legal/notice" className="hover:text-brand-red transition-colors">Aviso Legal</Link>
                        <Link href="/legal/support" className="hover:text-brand-red transition-colors">Soporte</Link>
                    </div>
                </footer>

                {/* Request Demo Modal (15 Minutos) */}
                <RequestDemoModal
                    isOpen={isDemoModalOpen}
                    onClose={() => setIsDemoModalOpen(false)}
                />

                {/* Slide-up Sheets (Modals) */}
                <AnimatePresence>
                    {activeSheet && (
                        <>
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={() => setActiveSheet(null)}
                                className="fixed inset-0 bg-black/80 backdrop-blur-md z-45 cursor-pointer"
                            />
                            <motion.div
                                initial={{ y: "100%" }}
                                animate={{ y: 0 }}
                                exit={{ y: "100%" }}
                                transition={{ type: "spring", damping: 28, stiffness: 220 }}
                                className="fixed inset-x-0 bottom-0 h-[92vh] bg-white dark:bg-[#050505] border-t border-slate-200 dark:border-white/10 rounded-t-[2.5rem] z-50 overflow-hidden flex flex-col text-slate-900 dark:text-white"
                            >
                                <div className="sticky top-0 z-50 flex items-center justify-between p-6 border-b border-slate-100 dark:border-white/5 bg-white/90 dark:bg-[#050505]/90 backdrop-blur-md">
                                    <div className="flex items-center gap-3">
                                        {activeSheet === 'athlete' ? (
                                            <>
                                                <Flame className="w-5 h-5 text-brand-red animate-pulse" />
                                                <span className="font-heading font-black italic text-lg uppercase tracking-tight">INFORMACIÓN PARA ATLETAS</span>
                                            </>
                                        ) : (
                                            <>
                                                <Building2 className="w-5 h-5 text-brand-orange animate-pulse" />
                                                <span className="font-heading font-black italic text-lg uppercase tracking-tight">SOLUCIONES PARA CENTROS</span>
                                            </>
                                        )}
                                    </div>
                                    <button
                                        onClick={() => setActiveSheet(null)}
                                        className="p-2 bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 rounded-full text-slate-600 dark:text-white/60 hover:text-slate-900 dark:hover:text-white transition-all cursor-pointer"
                                    >
                                        <X className="w-5 h-5" />
                                    </button>
                                </div>
                                <div className="flex-1 overflow-y-auto py-12 no-scrollbar">
                                    {activeSheet === 'athlete' ? (
                                        <AthleteFeatures />
                                    ) : (
                                        <CenterFeatures />
                                    )}
                                </div>
                            </motion.div>
                        </>
                    )}
                </AnimatePresence>
            </main>
        </>
    );
}
