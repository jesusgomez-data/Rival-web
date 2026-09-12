"use client";

import { motion, AnimatePresence } from "framer-motion";
import { useState, useEffect } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Flame, Building2, X, ArrowRight, Activity, Trophy, LogIn, User, Loader2, Star, Play, CheckCircle2 } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import { useRouter } from "next/navigation";
import { useTheme } from "./ThemeContext";
import ThemeToggle from "@/components/ThemeToggle";
import { getSavedAccounts, switchToAccount, type SavedAccount } from "@/utils/supabase/multi-account";
import WelcomeBackPanel from "@/components/landing/WelcomeBackPanel";



import HeroPhonesMockup from "@/components/landing/HeroPhonesMockup";
import RequestDemoModal from "@/components/RequestDemoModal";

// Lazy load feature sheets to keep bundle light
const AthleteFeatures = dynamic(() => import("@/components/landing/AthleteFeatures"), { ssr: false });
const CenterFeatures = dynamic(() => import("@/components/landing/CenterFeatures"), { ssr: false });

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
        }, 1600);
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
    const [showSplash, setShowSplash] = useState(true);
    const supabase = createClient();
    const router = useRouter();

    // "Continuar como..." — solo para quien YA tiene sesión guardada en este
    // navegador (multi-cuenta: login/page.tsx guarda cada sesión en
    // localStorage al iniciar sesión). Quien no tiene cuenta ve la landing
    // exactamente igual que antes; esto no reemplaza nada para ellos.
    const [savedAccounts, setSavedAccounts] = useState<SavedAccount[]>([]);
    const [accountCenters, setAccountCenters] = useState<Record<string, { id: string; name: string }>>({});
    const [switchingAccountId, setSwitchingAccountId] = useState<string | null>(null);

    useEffect(() => {
        const accounts = getSavedAccounts();
        if (accounts.length === 0) return;
        setSavedAccounts(accounts);

        // Por cada cuenta guardada, ver si esa persona es dueña de algún
        // centro/box — para poder ofrecer "Entrar a {Nombre del Centro}"
        // además de "Entrar como @usuario".
        (async () => {
            const { data: orgs } = await supabase
                .from('organizations')
                .select('id, name, owner_id')
                .in('owner_id', accounts.map(a => a.userId));
            if (!orgs) return;
            const map: Record<string, { id: string; name: string }> = {};
            for (const org of orgs) {
                map[org.owner_id] = { id: org.id, name: org.name };
            }
            setAccountCenters(map);
        })();
    }, []);

    const handleContinueAs = async (userId: string, destination: 'dashboard' | string) => {
        setSwitchingAccountId(userId);
        try {
            const ok = await switchToAccount(userId);
            if (ok) {
                router.push(destination === 'dashboard' ? '/dashboard' : `/dashboard/gyms/${destination}`);
            } else {
                setSwitchingAccountId(null);
                router.push('/login');
            }
        } catch {
            setSwitchingAccountId(null);
            router.push('/login');
        }
    };

    // Splash solo la primera vez por sesión (volver a la landing = entrada directa)
    useEffect(() => {
        try {
            if (sessionStorage.getItem('rival-splash-seen')) {
                setShowSplash(false);
            } else {
                sessionStorage.setItem('rival-splash-seen', '1');
            }
        } catch { /* modo privado sin storage: splash normal */ }
    }, []);

    // Live Ticker State
    const [tickerIndex, setTickerIndex] = useState(0);
    useEffect(() => {
        const interval = setInterval(() => {
            setTickerIndex((prev) => (prev + 1) % LIVE_EVENTS.length);
        }, 3500);
        return () => clearInterval(interval);
    }, []);

    // Live Database Stats
    const [stats, setStats] = useState<{ athletes: number; centers: number; wods: number } | null>(null);
    useEffect(() => {
        async function fetchStats() {
            try {
                const [{ count: pCount }, { count: oCount }, { count: wCount }] = await Promise.all([
                    supabase.from('profiles').select('id', { count: 'exact', head: true }),
                    supabase.from('organizations').select('id', { count: 'exact', head: true }),
                    supabase.from('wod_completions').select('id', { count: 'exact', head: true })
                ]);
                setStats({
                    athletes: pCount || 0,
                    centers: oCount || 0,
                    wods: wCount || 0
                });
            } catch (err) {
                console.error("Error fetching landing stats:", err);
            }
        }
        fetchStats();
    }, []);

    // Interactive mouse positioning for global spotlight
    const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
    const handleGlobalMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setMousePos({
            x: e.clientX - rect.left,
            y: e.clientY - rect.top,
        });
    };

    // Card 3D tilt
    const [cardTilt, setCardTilt] = useState({ rx: 0, ry: 0 });
    const handleCardMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        setCardTilt({
            rx: -(y / (rect.height / 2)) * 6, // Max 6 degrees rotation
            ry: (x / (rect.width / 2)) * 6,
        });
    };
    const handleCardMouseLeave = () => {
        setCardTilt({ rx: 0, ry: 0 });
    };

    // Mockup 3D tilt
    const [mockupTilt, setMockupTilt] = useState({ rx: 0, ry: 0 });
    const handleMockupMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        setMockupTilt({
            rx: -(y / (rect.height / 2)) * 8, // Max 8 degrees rotation
            ry: (x / (rect.width / 2)) * 8,
        });
    };
    const handleMockupMouseLeave = () => {
        setMockupTilt({ rx: 0, ry: 0 });
    };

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
            <AnimatePresence mode="wait">
                {showSplash && (
                    <SplashScreen key="splash" onComplete={() => setShowSplash(false)} />
                )}
            </AnimatePresence>

            <main 
                onMouseMove={handleGlobalMouseMove}
                className="min-h-[100svh] lg:h-[100svh] w-screen bg-white dark:bg-[#030303] text-slate-900 dark:text-white selection:bg-brand-red selection:text-white font-sans overflow-x-hidden overflow-y-auto lg:overflow-hidden relative flex flex-col justify-between p-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] xs:p-5 xs:pt-[max(1rem,env(safe-area-inset-top))] sm:p-8 md:p-12"
            >
                {/* Global Tech Background */}
                <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
                    <div className="absolute inset-0 bg-noise opacity-[0.03]" />
                    <div className="absolute inset-0 bg-grid-tech opacity-[0.08]" />
                    {/* Dynamic Mouse Spotlight Glow */}
                    <div 
                        className="absolute inset-0 z-0 transition-opacity duration-500 opacity-80"
                        style={{
                            background: `radial-gradient(600px circle at ${mousePos.x}px ${mousePos.y}px, rgba(239, 68, 68, 0.08), transparent 80%)`
                        }}
                    />
                    
                    {/* Floating Particles — pseudo-random determinista por índice para
                        que servidor y cliente rendericen idéntico (evita hydration mismatch) */}
                    {Array.from({ length: 15 }).map((_, i) => {
                        const rand = (n: number) => {
                            const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453;
                            return x - Math.floor(x);
                        };
                        return (
                            <motion.div
                                key={i}
                                className="absolute w-1 h-1 rounded-full bg-brand-red/25"
                                style={{
                                    top: `${rand(1) * 100}%`,
                                    left: `${rand(2) * 100}%`,
                                }}
                                animate={{
                                    y: [0, -60, 0],
                                    x: [0, rand(3) * 40 - 20, 0],
                                    opacity: [0.1, 0.7, 0.1],
                                    scale: [1, 1.8, 1],
                                }}
                                transition={{
                                    duration: 8 + rand(4) * 10,
                                    repeat: Infinity,
                                    ease: "easeInOut",
                                    delay: rand(5) * 5,
                                }}
                            />
                        );
                    })}

                    {/* Aurora Glows */}
                    <motion.div
                        animate={{ scale: [1, 1.15, 1], x: [0, 20, 0], y: [0, -10, 0] }}
                        transition={{ duration: 15, repeat: Infinity, ease: "easeInOut" }}
                        className="absolute top-[10%] right-[10%] w-[350px] h-[350px] rounded-full blur-[120px] bg-brand-red/15"
                    />
                    <motion.div
                        animate={{ scale: [1, 1.1, 1], x: [0, -20, 0], y: [0, 15, 0] }}
                        transition={{ duration: 20, repeat: Infinity, ease: "easeInOut", delay: 2 }}
                        className="absolute bottom-[10%] left-[10%] w-[300px] h-[300px] rounded-full blur-[100px] bg-brand-orange/10"
                    />
                </div>

                {/* Header: Clean, Logo left, Iniciar Sesion (discreet outline/text) right */}
                <header className="relative z-20 w-full flex justify-between items-center py-4 px-2 sm:px-4 max-w-7xl mx-auto">
                    <Link href="/" className="flex items-center gap-3 group text-slate-900 dark:text-white shrink-0">
                        <AnimatedLogo className="w-9 h-9" />
                        <span className="font-heading font-black text-2xl italic tracking-tighter uppercase whitespace-nowrap">
                            RIVAL <span className="text-brand-red">FIT</span>
                        </span>
                    </Link>
                    
                    <div className="flex items-center gap-3 sm:gap-4">
                        <ThemeToggle />
                        <Link
                            href="/login"
                            className="text-xs sm:text-sm font-semibold text-zinc-400 hover:text-white border border-white/10 hover:border-white/30 px-4 py-2 rounded-xl transition-all"
                        >
                            Iniciar Sesión
                        </Link>
                    </div>
                </header>

                {/* 2-Column Classic High-Conversion Layout: Left (60%), Right (40%) */}
                <div className="relative z-10 flex-1 flex items-center justify-center w-full max-w-7xl mx-auto my-auto px-2 sm:px-4">
                    <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                        
                        {/* LADO IZQUIERDO (Texto y Acción) - 60% del ancho en Desktop (lg:col-span-7) */}
                        <div className="lg:col-span-7 flex flex-col justify-center space-y-6 text-left relative">
                            
                            {/* Atmospheric Ambient Glow behind hero text */}
                            <div className="absolute -top-24 -left-12 w-96 h-96 bg-brand-red/15 rounded-full blur-[130px] pointer-events-none -z-10" />

                            {/* Etiqueta superior (Badge): Diseño luxury tech glassmorphism */}
                            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/[0.04] border border-white/10 backdrop-blur-xl shadow-[0_0_25px_rgba(239,68,68,0.15)] w-fit">
                                <span className="flex h-2 w-2 relative">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-red opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-brand-red"></span>
                                </span>
                                <span className="text-xs font-bold uppercase tracking-wider text-zinc-200 font-sans">
                                    Software B2B para Centros de Entrenamiento
                                </span>
                                <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full bg-brand-red/20 text-brand-red border border-brand-red/30">
                                    PRO
                                </span>
                            </div>

                            {/* Título Principal (H1): Tipografía Outfit de alto impacto, kerning ajustado y acentos dinámicos */}
                            <h1 className="font-outfit text-4xl sm:text-5xl lg:text-[3.65rem] font-black tracking-[-0.035em] text-white leading-[1.04]">
                                Multiplica la retención de tu box y gestiona tus clases{" "}
                                <span className="relative inline-block mt-1 sm:mt-0">
                                    <span className="relative z-10 text-transparent bg-clip-text bg-gradient-to-r from-brand-red via-orange-500 to-amber-400 drop-shadow-[0_0_35px_rgba(239,68,68,0.4)]">
                                        sin estrés.
                                    </span>
                                    <span className="absolute left-0 bottom-1 w-full h-[3.5px] bg-gradient-to-r from-brand-red via-orange-500 to-amber-400 rounded-full opacity-70 pointer-events-none" />
                                </span>
                            </h1>

                            {/* Subtítulo: Tipografía equilibrada con jerarquía visual cuidada */}
                            <p className="text-base sm:text-lg lg:text-xl text-zinc-300 font-normal leading-relaxed max-w-2xl font-sans">
                                Centraliza reservas, pagos automáticos y el progreso de tus atletas en una sola plataforma.{" "}
                                <span className="text-zinc-400">
                                    Deja atrás el caos de WhatsApp y las hojas de cálculo.
                                </span>
                            </p>

                            {/* CTAs: Botones con micro-interacciones de alto nivel */}
                            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-2">
                                {/* Botón Principal */}
                                <button
                                    onClick={() => setIsDemoModalOpen(true)}
                                    className="relative group overflow-hidden bg-gradient-to-r from-brand-red via-[#e02424] to-brand-accent hover:from-red-500 hover:to-red-600 text-white font-black px-8 py-4.5 rounded-2xl text-base shadow-[0_0_35px_rgba(239,68,68,0.45)] hover:shadow-[0_0_55px_rgba(239,68,68,0.7)] flex items-center justify-center gap-3 cursor-pointer transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] border border-red-400/30"
                                >
                                    <span className="absolute top-0 left-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-out pointer-events-none" />
                                    <span className="tracking-wide">Solicitar Demo de 15 Minutos</span>
                                    <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
                                </button>

                                {/* Botón Secundario (Glassmorphism Pro) */}
                                <a
                                    href="/demo.html"
                                    className="group bg-white/[0.03] hover:bg-white/[0.08] backdrop-blur-xl border border-white/10 hover:border-white/25 text-white font-bold px-7 py-4.5 rounded-2xl text-base flex items-center justify-center gap-2.5 transition-all duration-300 hover:scale-[1.02] active:scale-[0.98] shadow-lg"
                                >
                                    <Play className="w-4 h-4 text-brand-red fill-brand-red group-hover:scale-110 transition-transform" />
                                    <span>Ver cómo funciona</span>
                                </a>
                            </div>

                            {/* Prueba de Confianza Inmediata (Social Proof & Trust Badge) */}
                            <div className="flex items-center gap-4 pt-1 flex-wrap">
                                <div className="flex items-center gap-1 text-amber-400">
                                    {[...Array(5)].map((_, i) => (
                                        <Star key={i} className="w-4 h-4 fill-amber-400 text-amber-400 drop-shadow-[0_0_6px_rgba(251,191,36,0.6)]" />
                                    ))}
                                </div>
                                <div className="h-4 w-px bg-white/15 hidden sm:block" />
                                <div className="flex items-center gap-2 text-xs text-zinc-300 font-semibold">
                                    <span className="flex items-center gap-1 text-emerald-400 font-bold">
                                        <CheckCircle2 className="w-3.5 h-3.5" /> Migración en 24h
                                    </span>
                                    <span className="text-zinc-500">·</span>
                                    <span className="text-zinc-400">Sin interrumpir tus clases ni perder cobros</span>
                                </div>
                            </div>

                            {/* Acceso directo opcional a las fichas de atletas / centros */}
                            <div className="pt-2 flex items-center gap-4 text-xs font-semibold text-zinc-400">
                                <span>¿Prefieres explorar?</span>
                                <button
                                    onClick={() => setActiveSheet('center')}
                                    className="text-brand-orange hover:underline cursor-pointer font-bold flex items-center gap-1"
                                >
                                    Ver planes y funciones →
                                </button>
                                <button
                                    onClick={() => setActiveSheet('athlete')}
                                    className="text-zinc-400 hover:text-white transition-colors cursor-pointer"
                                >
                                    Portal Atleta
                                </button>
                            </div>
                        </div>

                        {/* LADO DERECHO (Visual: El Mockup de los 2 teléfonos solapados) - 40% del ancho en Desktop (lg:col-span-5) */}
                        <div className="lg:col-span-5 flex items-center justify-center relative w-full mt-6 lg:mt-0">
                            <HeroPhonesMockup />
                        </div>

                    </div>
                </div>

                {/* Footer */}
                <footer className="relative z-10 w-full text-center py-3 mt-auto border-t border-slate-100 dark:border-white/5">
                    <span className="text-[8px] font-black uppercase tracking-widest text-slate-400 dark:text-white/10">RIVAL FIT © 2026</span>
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
