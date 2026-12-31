"use client";

import {
    Clock,
    Timer,
    Repeat,
    Zap,
    Target,
    Trophy,
    ChevronDown,
    ChevronUp,
    Edit2,
    Activity,
    MapPin,
    Calendar,
    Check,
    CheckCircle2,
    Loader2,
    Dumbbell,
    Flame,
    Mountain
} from "lucide-react";
import { fetchWodCompletion } from "@/lib/wod-completion-cache";
import { scheduleWorkout } from "@/app/dashboard/training/actions";
import { useState, useEffect, useCallback, memo } from "react";
import { WodBlock, WodFormat, WodSummary, ExerciseEntry, WorkoutCategory } from "../training/WodCreator";
import { cn } from "@/lib/utils";
import WODLeaderboardModal from "@/components/WODLeaderboardModal";
import WODTrackerModal from "@/components/WODTrackerModal";
import RouteMap from "@/components/training/RouteMap";

interface WodData {
    title: string;
    blocks: WodBlock[];
    summary: WodSummary;
    media_url?: string | null;
    category?: WorkoutCategory;
    warmup?: string | null;
    // Session metrics as fallback for endurance cards (distance in meters, pace as string)
    metrics?: { distance?: number; pace?: string; elevation?: number; time?: string; duration?: number; splits?: { km: number; paceSecondsPerKm: number }[] } | null;
}

interface WodCardProps {
    data: WodData;
    userName: string;
    publishDate?: string;
    postId?: string;
    completionsCount?: number;
    hasCompleted?: boolean;
    isOfficial?: boolean;
    authorAvatar?: string;
    // Box/gimnasio donde se hizo el entrenamiento (ej. resultado de una clase
    // oficial). No todos los WODs tienen uno — un WOD subido sin centro
    // asociado simplemente no muestra esta insignia.
    centerName?: string;
}

const FORMAT_CONFIG: Partial<Record<WodFormat, { label: string, color: string, icon: any }>> = {
    'EMOM': { label: 'EMOM', color: 'text-brand-red', icon: Timer },
    'AMRAP': { label: 'AMRAP', color: 'text-brand-orange', icon: Repeat },
    'FOR TIME': { label: 'POR TIEMPO', color: 'text-blue-500', icon: Clock },
    'ROUNDS FOR TIME': { label: 'POR TIEMPO', color: 'text-blue-500', icon: Clock },
    '21-15-9': { label: 'POR TIEMPO', color: 'text-blue-500', icon: Clock },
    'INTERVALS': { label: 'INTERVALOS', color: 'text-brand-red', icon: Zap },
    'TABATA': { label: 'TABATA', color: 'text-brand-orange', icon: Zap },
    'DEATH BY': { label: 'DEATH BY', color: 'text-red-600', icon: Trophy },
    // Endurance
    'CARRERA LIBRE': { label: 'CARRERA LIBRE', color: 'text-cyan-400', icon: Activity },
    'INTERVALOS': { label: 'INTERVALOS', color: 'text-brand-red', icon: Repeat },
    'FARTLEK': { label: 'FARTLEK', color: 'text-yellow-400', icon: Zap },
    'TEMPO': { label: 'TEMPO', color: 'text-blue-400', icon: Timer },
    'SERIES': { label: 'SERIES', color: 'text-brand-red', icon: Target },
    'TRAIL': { label: 'TRAIL', color: 'text-green-400', icon: Activity },
};

const ENDURANCE_CATEGORIES: WorkoutCategory[] = ['RUNNING', 'CYCLING', 'SWIMMING'];

const DEFAULT_CONFIG = { label: 'WOD', color: 'text-green-500', icon: Target };

// data.category viene de un escaneo/creación de WOD por IA, que a veces
// produce un valor fuera del enum fijo de CATEGORY_CONFIG (ej. un escaneo
// imperfecto). CATEGORY_CONFIG[valorInesperado] da undefined, y acceder a
// .color/.icon/.gradient sobre undefined tiraba toda la tarjeta — y con
// ella, la página entera al no haber Error Boundary. Fallback siempre a
// CROSS_TRAINING si la categoría no es una clave reconocida.
function getCategoryConfig(category?: WorkoutCategory | string | null) {
    return CATEGORY_CONFIG[category as WorkoutCategory] || CATEGORY_CONFIG['CROSS_TRAINING'];
}

const CATEGORY_CONFIG: Record<WorkoutCategory, { label: string, color: string, icon: string, gradient: string }> = {
    'CROSS_TRAINING': { label: 'CROSS TRAINING', color: 'bg-brand-red', icon: '🏋️', gradient: 'from-brand-red to-brand-orange' },
    'RUNNING': { label: 'RUNNING', color: 'bg-blue-600', icon: '🏃', gradient: 'from-blue-600 to-cyan-500' },
    'GYM': { label: 'GYM / MUSCLE', color: 'bg-purple-600', icon: '💪', gradient: 'from-purple-600 to-indigo-500' },
    'OCR': { label: 'OCR / OBSTACLES', color: 'bg-orange-600', icon: '🧗', gradient: 'from-orange-600 to-yellow-500' },
    'HYROX': { label: 'HYROX', color: 'bg-red-700', icon: '🔥', gradient: 'from-red-700 to-orange-600' },
    'CYCLING': { label: 'CYCLING', color: 'bg-green-600', icon: '🚴', gradient: 'from-green-600 to-emerald-500' },
    'SWIMMING': { label: 'SWIMMING', color: 'bg-blue-500', icon: '🏊', gradient: 'from-blue-500 to-blue-300' },
    'YOGA': { label: 'YOGA / MOBILITY', color: 'bg-teal-500', icon: '🧘', gradient: 'from-teal-500 to-emerald-400' },
    'BOXING': { label: 'BOXING', color: 'bg-red-800', icon: '🥊', gradient: 'from-red-800 to-red-600' }
};

// Marca de agua de la cabecera; el resto de categorías usa la mancuerna.
const CATEGORY_MARK: Partial<Record<WorkoutCategory, typeof Dumbbell>> = {
    'HYROX': Flame,
    'OCR': Mountain,
    'YOGA': Activity,
};

// "12", "12 min" o "12'" -> "12'"; un tiempo con formato "20:00" se deja tal cual.
function getBlockDuration(block: WodBlock): string | null {
    const raw = block.config?.minutes || block.config?.timecap;
    if (!raw) return null;
    const value = String(raw).replace(/min|'/gi, '').trim();
    return value.includes(':') ? value : `${value}'`;
}

function WodCard({ data, userName, publishDate, postId, completionsCount = 0, hasCompleted: initialHasCompleted = false, isOfficial = false, authorAvatar, centerName }: WodCardProps) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [showWODLeaderboard, setShowWODLeaderboard] = useState(false);
    const [showWODTracker, setShowWODTracker] = useState(false);
    const [hasCompleted, setHasCompleted] = useState(initialHasCompleted);
    const [, setIsLoadingStatus] = useState(false);
    const [userCompletion, setUserCompletion] = useState<any>(null);
    const [showScheduleBar, setShowScheduleBar] = useState(false);
    const [scheduleDate, setScheduleDate] = useState(() => new Date().toISOString().split('T')[0]);
    const [isScheduling, setIsScheduling] = useState(false);
    const [scheduledOk, setScheduledOk] = useState(false);

    const handleSaveToAgenda = async (targetDate: string) => {
        if (!targetDate || isScheduling) return;
        setIsScheduling(true);
        try {
            const flatExercises = (data.blocks || []).flatMap((b) =>
                (b.exercises || [])
                    .filter((ex: any) => ex?.name && !/^(into|then|despu[eé]s|buy-?in|cash-?out|---):?$/i.test(String(ex.name).trim()))
                    .map((ex: any) => ({
                        name: String(ex.name).trim(),
                        sets: String(ex.detail || ex.value || '1'),
                        reps: String(ex.reps || ''),
                    }))
            );
            const res = await scheduleWorkout({
                title: data.title || 'Entrenamiento del Feed',
                date: targetDate,
                exercises: flatExercises,
            });
            if (res && 'success' in res && res.success) {
                setScheduledOk(true);
                setShowScheduleBar(false);
            }
        } finally {
            setIsScheduling(false);
        }
    };

    const originalWodPostId = (data as any).original_wod_post_id;

    const checkCompletionStatus = useCallback(async () => {
        const targetWodId = originalWodPostId || postId;
        if (!targetWodId) return;
        setIsLoadingStatus(true);
        try {
            // Caché de sesión compartida: una sola llamada por WOD,
            // aunque la tarjeta se monte 20 veces (fix del N+1 de Sentry)
            const { completion } = await fetchWodCompletion(targetWodId);
            if (completion) {
                setHasCompleted(true);
                setUserCompletion(completion);
            }
        } catch {
            /* silencioso: sin red no hay estado de completado */
        } finally {
            setIsLoadingStatus(false);
        }
    }, [postId, originalWodPostId]);

    useEffect(() => {
        if (!postId && !originalWodPostId) return;
        checkCompletionStatus();
    }, [checkCompletionStatus]);

    if (!data.blocks || data.blocks.length === 0) return null;

    const isEndurance = ENDURANCE_CATEGORIES.includes(data.category || 'CROSS_TRAINING');

    // --- RENDERIZADO ENDURANCE (RUNNING, CYCLING, SWIMMING) ---
    if (isEndurance) {
        const firstBlock = data.blocks[0];
        const config = firstBlock?.config || {};
        
        // Fallback distance/pace from session metrics (for live-session running posts)
        const sessionDistM = data.metrics?.distance || 0;
        const sessionDistKm = sessionDistM > 0 ? (sessionDistM / 1000).toFixed(2) : null;
        const sessionPace = data.metrics?.pace || null;
        const sessionTime = data.metrics?.time || (data.metrics?.duration
            ? `${Math.floor(data.metrics.duration / 60)}:${String(data.metrics.duration % 60).padStart(2, '0')}`
            : null);

        // Mapeo de métricas por deporte
        const metricsMap = {
            'RUNNING': {
                distUnit: 'KM',
                paceLabel: 'RITMO',
                paceUnit: '/KM',
                paceValue: config.pace || sessionPace || '--:--',
                distValue: config.distance?.split(' ')[0] || sessionDistKm || (data.summary?.scoreType === 'DISTANCE' ? data.summary.scoreLabel : '--')
            },
            'CYCLING': {
                distUnit: 'KM',
                paceLabel: 'VELOCIDAD',
                paceUnit: 'KM/H',
                paceValue: config.pace || sessionPace || '--',
                distValue: config.distance?.split(' ')[0] || sessionDistKm || (data.summary?.scoreType === 'DISTANCE' ? data.summary.scoreLabel : '--')
            },
            'SWIMMING': {
                distUnit: 'M',
                paceLabel: 'RITMO',
                paceUnit: '/100M',
                paceValue: config.pace || sessionPace || '--:--',
                distValue: config.distance?.split(' ')[0] || sessionDistKm || (data.summary?.scoreType === 'DISTANCE' ? data.summary.scoreLabel : '--')
            }
        };

        const sportMetrics = metricsMap[data.category as keyof typeof metricsMap] || metricsMap['RUNNING'];

        return (
            <div className={cn(
                "w-full bg-[#0a0a0a] border border-white/5 rounded-[32px] overflow-hidden group hover:border-brand-red/30 transition-all shadow-2xl relative font-sans",
                isExpanded ? "ring-2 ring-brand-red/20" : ""
            )}>
                {/* Grid Background */}
                <div className="absolute inset-0 opacity-[0.03] pointer-events-none" 
                     style={{ backgroundImage: 'linear-gradient(#fff 1px, transparent 1px), linear-gradient(90deg, #fff 1px, transparent 1px)', backgroundSize: '40px 40px' }} />
                
                {/* Strava Header */}
                <div className="relative p-6 z-10">
                    <div className="flex items-center justify-between mb-6">
                        <div className="flex items-center gap-2">
                            <span className={cn("text-white text-[8px] font-black uppercase tracking-[0.2em] px-2 py-0.5 rounded shadow-glow-sm", getCategoryConfig(data.category).color)}>
                                {getCategoryConfig(data.category).label}
                            </span>
                            <div className="w-1 h-1 rounded-full bg-brand-red animate-pulse" />
                            <span className="text-[9px] font-black text-white/40 uppercase tracking-widest italic">{userName} SESSION</span>
                        </div>
                        <div className="bg-white/5 px-2 py-1 rounded-full border border-white/5 flex items-center gap-2">
                            <Activity className="w-2.5 h-2.5 text-brand-red/50" />
                            <span className="text-[8px] font-black text-white/30 uppercase tracking-tighter italic">GPS_SESSION_ID: {Math.random().toString(36).substring(7).toUpperCase()}</span>
                        </div>
                    </div>

                    <div className="mb-4 flex items-end justify-between">
                        <div className="min-w-0">
                            <h3 className="text-3xl md:text-5xl font-black text-white italic tracking-tighter uppercase leading-none group-hover:text-brand-red transition-colors">
                                {data.title || 'ENDURANCE SESSION'}
                            </h3>
                            <p className="text-gray-500 text-[10px] font-bold uppercase tracking-[0.2em] mt-2">{publishDate || 'PREMIUM ACTIVITY PERFORMANCE'}</p>
                        </div>
                    </div>

                    {/* Main Stats Grid - Strava Inspired (Persistent in both states) */}
                    <div className={cn(
                        "grid grid-cols-3 gap-4 border-y border-white/5 py-8 relative transition-all duration-500",
                        isExpanded ? "bg-white/[0.02] -mx-6 px-6 mb-8" : "mb-6"
                    )}>
                        <div className="space-y-1">
                            <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">Distancia</span>
                            <div className="flex items-baseline gap-1 font-mono">
                                <span className="text-3xl md:text-5xl font-black text-white leading-none tracking-tighter">
                                    {sportMetrics.distValue}
                                </span>
                                <span className="text-sm font-black text-brand-red italic uppercase">{sportMetrics.distUnit}</span>
                            </div>
                        </div>
                        
                        <div className="space-y-1 border-x border-white/5 px-4">
                            <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">{sportMetrics.paceLabel}</span>
                            <div className="flex items-baseline gap-1 font-mono">
                                <span className="text-3xl md:text-5xl font-black text-white leading-none tracking-tighter">
                                    {sportMetrics.paceValue}
                                </span>
                                <span className="text-[10px] md:text-xs font-black text-brand-red italic uppercase">{sportMetrics.paceUnit}</span>
                            </div>
                        </div>

                        <div className="space-y-1 pl-4">
                            <span className="text-[9px] font-bold text-gray-500 uppercase tracking-widest">Tiempo</span>
                            <div className="flex items-baseline gap-1 font-mono">
                                <span className="text-3xl md:text-5xl font-black text-white leading-none tracking-tighter">
                                    {data.summary?.totalTime || sessionTime || '--:--'}
                                </span>
                                <span className="text-sm font-black text-brand-red italic uppercase">MIN</span>
                            </div>
                        </div>
                    </div>

                    {/* EXPANDED CONTENT: Analysis, Splits, Charts */}
                    {isExpanded && (
                        <div className="animate-in fade-in slide-in-from-top-4 duration-500 space-y-10 pb-6">
                            {/* Route map — el recorrido GPS real de la carrera, el elemento
                                mas "Strava" que faltaba: el dato ya se guardaba en cada
                                sesion pero nunca se pintaba en el feed. */}
                            {(() => {
                                const path = (data.metrics as any)?.path as { lat: number; lon: number }[] | undefined;
                                if (!path || path.length < 2) return null;
                                return (
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <h4 className="text-[10px] font-black text-white uppercase tracking-[0.3em] flex items-center gap-2">
                                                <Target className="w-3.5 h-3.5 text-brand-red" />
                                                RECORRIDO
                                            </h4>
                                            <span className="text-[8px] font-bold text-gray-500 uppercase">GPS REAL</span>
                                        </div>
                                        <div className="w-full aspect-square rounded-2xl border border-white/5 bg-white/[0.02] overflow-hidden relative">
                                            <RouteMap path={path} color="#ef4444" strokeWidth={7} showGrid className="w-full h-full" />
                                        </div>
                                    </div>
                                );
                            })()}

                            {/* Splits per km chart - real GPS data */}
                            <div className="space-y-4">
                                {(() => {
                                    const splits = (data.metrics as any)?.splits as { km: number; paceSecondsPerKm: number }[] | undefined;
                                    const hasRealSplits = splits && splits.length >= 2;
                                    let barHeights: number[] = [];
                                    let paceLabels: string[] = [];
                                    if (hasRealSplits) {
                                        const paces = splits.map(s => s.paceSecondsPerKm);
                                        const minP = Math.min(...paces);
                                        const maxP = Math.max(...paces);
                                        const range = maxP - minP || 1;
                                        barHeights = paces.map(p => Math.round(20 + ((maxP - p) / range) * 75));
                                        paceLabels = paces.map(p => {
                                            const m = Math.floor(p / 60);
                                            const s = Math.round(p % 60);
                                            return `${m}:${s < 10 ? '0' + s : s}`;
                                        });
                                    }
                                    return (
                                        <>
                                            <div className="flex items-center justify-between">
                                                <h4 className="text-[10px] font-black text-white uppercase tracking-[0.3em] flex items-center gap-2">
                                                    <Activity className="w-3.5 h-3.5 text-brand-red" />
                                                    SPLITS POR KILÓMETRO
                                                </h4>
                                                <span className="text-[8px] font-bold text-gray-500 uppercase">
                                                    {hasRealSplits ? `${splits.length} KM · GPS REAL` : 'SIN DATOS DE SPLITS'}
                                                </span>
                                            </div>
                                            <div className="h-24 w-full bg-white/[0.02] rounded-2xl border border-white/5 relative overflow-hidden group/chart">
                                                {hasRealSplits ? (
                                                    <div className="absolute inset-0 flex items-end justify-between px-2 pb-1 gap-1">
                                                        {barHeights.map((h, i) => (
                                                            <div
                                                                key={i}
                                                                className="w-full bg-brand-red/30 rounded-t-sm group-hover/chart:bg-brand-red/50 transition-all hover:!bg-brand-red relative group/bar"
                                                                style={{ height: `${h}%` }}
                                                            >
                                                                <span className="absolute -top-4 left-1/2 -translate-x-1/2 text-[6px] font-black text-white/60 opacity-0 group-hover/bar:opacity-100 whitespace-nowrap transition-opacity">
                                                                    {paceLabels[i]}/km
                                                                </span>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ) : (
                                                    <div className="absolute inset-0 flex items-center justify-center">
                                                        <span className="text-[9px] font-bold text-gray-600 uppercase tracking-widest">Los próximos runs mostrarán splits reales</span>
                                                    </div>
                                                )}
                                                <div className="absolute top-1/2 left-0 right-0 h-px bg-white/5 border-dashed border-t border-white/10" />
                                            </div>
                                        </>
                                    );
                                })()}
                            </div>

                            {/* Splits / Blocks */}
                            <div className="space-y-6">
                                <h4 className="text-[10px] font-black text-white uppercase tracking-[0.3em] flex items-center gap-2 mb-4">
                                    <Target className="w-3.5 h-3.5 text-brand-red" />
                                    DETALLE DE BLOQUES Y SPLITS
                                </h4>
                                <div className="grid gap-4">
                                    {data.blocks.map((block, bIdx) => (
                                        <div key={bIdx} className="bg-white/[0.03] border border-white/5 rounded-2xl p-6 hover:bg-white/[0.05] transition-all relative overflow-hidden">
                                            <div className="absolute top-0 right-0 p-3 opacity-5">
                                                <span className="text-4xl font-black italic">{bIdx + 1}</span>
                                            </div>
                                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 relative z-10">
                                                <div>
                                                    <span className="text-[9px] font-black text-brand-red uppercase tracking-widest bg-brand-red/10 px-2 py-0.5 rounded border border-brand-red/10">{block.format}</span>
                                                    <h5 className="text-lg font-black text-white italic uppercase tracking-tight mt-1">{block.title}</h5>
                                                </div>
                                                <div className="flex gap-6">
                                                    {block.config?.work && (
                                                        <div className="flex flex-col">
                                                            <span className="text-[8px] font-bold text-gray-500 uppercase">TRABAJO</span>
                                                            <span className="text-xs font-black text-white">{block.config.work}</span>
                                                        </div>
                                                    )}
                                                    {block.config?.rest && (
                                                        <div className="flex flex-col">
                                                            <span className="text-[8px] font-bold text-gray-500 uppercase">REST</span>
                                                            <span className="text-xs font-black text-gray-400">{block.config.rest}</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            
                                            {block.exercises && block.exercises.length > 0 && (
                                                <div className="mt-4 pt-4 border-t border-white/5 space-y-2">
                                                    {block.exercises.map((ex, eIdx) => (
                                                        <div key={eIdx} className="flex items-center justify-between text-[11px] font-bold text-gray-400 group/ex">
                                                            <span className="group-hover/ex:text-white transition-colors uppercase italic">• {ex.name}</span>
                                                            {ex.reps && <span className="text-white">{ex.reps} {ex.detail}</span>}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>

                            <div className="border-t border-white/5 pt-8 mt-10 flex flex-col sm:flex-row gap-4">
                                <button
                                    onClick={() => {
                                        window.dispatchEvent(new CustomEvent('repost-wod', {
                                            detail: { ...data, post_type: 'wod', postId: (data as any).original_wod_post_id || postId }
                                        }));
                                    }}
                                    className="flex-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl py-4 flex items-center justify-center gap-3 transition-all active:scale-95 group/rep"
                                >
                                    <Repeat className="w-4 h-4 text-brand-red group-hover/rep:rotate-180 transition-transform duration-500" />
                                    <span className="text-[10px] font-black text-white uppercase tracking-widest">Repostear Actividad</span>
                                </button>
                                {postId && (
                                    <button
                                        onClick={() => setShowWODLeaderboard(true)}
                                        className="flex-1 bg-brand-red/10 hover:bg-brand-red/20 border border-brand-red/20 rounded-2xl py-4 flex items-center justify-center gap-3 transition-all active:scale-95"
                                    >
                                        <Trophy className="w-4 h-4 text-brand-red animate-pulse" />
                                        <span className="text-[10px] font-black text-white uppercase tracking-widest">Ver Ranking del Tramo</span>
                                    </button>
                                )}
                            </div>

                            <button 
                                onClick={() => setIsExpanded(false)}
                                className="w-full py-4 text-[9px] font-black text-gray-600 uppercase tracking-widest hover:text-white transition-colors border-t border-white/5 mt-6"
                            >
                                <ChevronUp className="w-4 h-4 inline-block mr-2" /> CERRAR DETALLES
                            </button>
                        </div>
                    )}
                    {/* COLLAPSED CONTENT: Action Hint */}
                    {!isExpanded && (
                        <button 
                            onClick={() => setIsExpanded(true)}
                            className="w-full flex items-center justify-center gap-2 text-[9px] font-black text-gray-600 uppercase tracking-widest hover:text-white transition-colors py-3 bg-white/[0.02] rounded-xl border border-dashed border-white/5 hover:border-brand-red/30"
                        >
                            <Activity className="w-3.5 h-3.5 text-brand-red" />
                            Click para ver analítica de ritmo y bloques
                        </button>
                    )}

                    {/* Modals for Tracking and Leaderboard (Endurance View) */}
                    {postId && (
                        <>
                            <WODTrackerModal
                                wodPostId={(data as any).original_wod_post_id || postId || ""}
                                wodTitle={data.title || "WOD"}
                                scoreType={data.summary?.scoreType}
                                hasTimecap={Array.isArray(data.blocks) && data.blocks.some((b: any) => !!b?.config?.timecap)}
                                defaultPartner={(data as any).partner || null}
                                isOpen={showWODTracker}
                                onClose={() => setShowWODTracker(false)}
                                onSuccess={() => window.location.reload()}
                            />
                            <WODLeaderboardModal
                                wodPostId={(data as any).original_wod_post_id || postId || ""}
                                wodTitle={data.title || "WOD"}
                                isOpen={showWODLeaderboard}
                                onClose={() => setShowWODLeaderboard(false)}
                            />
                        </>
                    )}
                </div>
            </div>
        );
    }

    // ── Official "WOD del día" premium card ──────────────────────────────────
    if (isOfficial) {
        const catCfg = getCategoryConfig(data.category);
        const firstBlock = data.blocks?.[0];
        const formatLabel = firstBlock ? (FORMAT_CONFIG[firstBlock.format]?.label || firstBlock.format) : 'WOD';
        const formatColor = firstBlock ? (FORMAT_CONFIG[firstBlock.format]?.color || 'text-brand-red') : 'text-brand-red';
        const exercisePreview = firstBlock?.exercises?.slice(0, 4) ?? [];

        return (
            <div className="w-full bg-[#0d0d0d] border border-white/8 rounded-3xl overflow-hidden shadow-2xl">
                <div className="p-4 flex gap-4 items-stretch">
                    {/* Left: cover / avatar */}
                    <div className="relative w-24 h-24 rounded-2xl overflow-hidden flex-shrink-0 bg-gradient-to-br from-brand-red/30 to-black border border-white/10 dark-section">
                        {data.media_url ? (
                            <img src={data.media_url} alt="WOD" className="w-full h-full object-cover" />
                        ) : authorAvatar ? (
                            <img src={authorAvatar} alt={userName} className="w-full h-full object-cover grayscale" />
                        ) : (
                            <div className="w-full h-full flex items-center justify-center text-3xl">{catCfg.icon}</div>
                        )}
                        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
                        <span className={cn("absolute bottom-1.5 left-1/2 -translate-x-1/2 text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded", catCfg.color)} style={{ color: '#fff' }}>
                            {catCfg.icon}
                        </span>
                    </div>

                    {/* Right: content */}
                    <div className="flex-1 min-w-0 flex flex-col justify-between gap-2">
                        <div>
                            <p className="text-[9px] font-black uppercase tracking-[0.25em] text-gray-500 mb-0.5">Próximo entrenamiento</p>
                            <h3 className="text-base font-black text-white leading-tight truncate">{data.title || 'WOD del día'}</h3>
                            <p className={cn("text-xs font-bold mt-0.5", formatColor)}>{formatLabel}</p>
                        </div>
                        <div className="space-y-0.5">
                            {exercisePreview.map((ex, i) => (
                                <p key={i} className="text-xs text-gray-400 truncate">
                                    {ex.reps ? <span className="text-white font-bold mr-1">{ex.reps}</span> : null}{ex.name}
                                </p>
                            ))}
                            {(firstBlock?.exercises?.length ?? 0) > 4 && (
                                <p className="text-[10px] text-gray-600">+{(firstBlock?.exercises?.length ?? 0) - 4} más...</p>
                            )}
                        </div>
                    </div>
                </div>

                {/* CTA button */}
                <button
                    onClick={() => setIsExpanded(!isExpanded)}
                    className="w-full bg-brand-red hover:bg-red-600 active:scale-[0.98] transition-all text-white py-3.5 px-4 flex items-center justify-center gap-2 font-black text-xs uppercase tracking-widest"
                >
                    {isExpanded ? 'Ocultar entrenamiento' : 'Ver entrenamiento'} <span className="text-base leading-none">→</span>
                </button>

                {/* Expandable details */}
                {isExpanded && (
                    <div className="border-t border-white/5">
                        <div className="p-4 space-y-3">
                            {data.blocks.map((block) => {
                                const cfg = FORMAT_CONFIG[block.format] || DEFAULT_CONFIG;
                                const Icon = cfg.icon;
                                return (
                                    <div key={block.id} className="bg-white/[0.03] border border-white/5 rounded-2xl p-3">
                                        <div className="flex items-center gap-2 mb-3">
                                            <Icon className={cn("w-3.5 h-3.5", cfg.color)} />
                                            <span className={cn("text-[10px] font-black uppercase tracking-widest", cfg.color)}>{block.format}</span>
                                            {block.config?.timecap && <span className="text-[9px] text-gray-500 font-bold">· {block.config.timecap} TIME CAP</span>}
                                            {block.config?.rounds && <span className="text-[9px] text-gray-500 font-bold">· {block.config.rounds} RONDAS</span>}
                                        </div>
                                        <div className="space-y-2">
                                            {block.exercises && block.exercises.map((ex: any) => {
                                                // Dos herramientas de creación de WOD guardan el peso/objetivo con
                                                // nombres de campo distintos (detail/unit vs value/weightUnit) —
                                                // se aceptan los dos para que no se pierda el dato según cuál se
                                                // haya usado para publicar este WOD.
                                                const weightText = ex.detail || ex.value;
                                                const weightUnit = ex.unit || ex.weightUnit || '';
                                                return (
                                                    <div key={ex.id} className="space-y-0.5">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-xs text-gray-300 font-medium">{ex.name}</span>
                                                            <div className="flex items-center gap-1">
                                                                {ex.reps && <span className="text-xs font-black text-white">{ex.reps}</span>}
                                                                {weightText && <span className="text-xs font-black text-brand-red">{weightText}{weightUnit}</span>}
                                                            </div>
                                                        </div>
                                                        {ex.note && <p className="text-[10px] text-gray-500 italic">{ex.note}</p>}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Leaderboard / Track */}
                        {postId && (
                            <div className="px-4 pb-4 flex gap-2">
                                <button
                                    onClick={() => setShowWODTracker(true)}
                                    className="flex-1 py-2.5 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black uppercase tracking-widest text-white hover:bg-white/10 transition-all"
                                >
                                    Registrar resultado
                                </button>
                                <button
                                    onClick={() => setShowWODLeaderboard(true)}
                                    className="flex-1 py-2.5 bg-brand-red/10 border border-brand-red/20 rounded-xl text-[10px] font-black uppercase tracking-widest text-brand-red hover:bg-brand-red/20 transition-all"
                                >
                                    Ver ranking
                                </button>
                            </div>
                        )}

                        {postId && (
                            <>
                                <WODTrackerModal
                                    wodPostId={(data as any).original_wod_post_id || postId}
                                    wodTitle={data.title || "WOD"}
                                    scoreType={data.summary?.scoreType}
                                    hasTimecap={Array.isArray(data.blocks) && data.blocks.some((b: any) => !!b?.config?.timecap)}
                                    defaultPartner={(data as any).partner || null}
                                    isOpen={showWODTracker}
                                    onClose={() => setShowWODTracker(false)}
                                    onSuccess={() => window.location.reload()}
                                />
                                <WODLeaderboardModal
                                    wodPostId={(data as any).original_wod_post_id || postId}
                                    wodTitle={data.title || "WOD"}
                                    isOpen={showWODLeaderboard}
                                    onClose={() => setShowWODLeaderboard(false)}
                                />
                            </>
                        )}
                    </div>
                )}
            </div>
        );
    }

    const category = getCategoryConfig(data.category);
    const CategoryMark = (data.category && CATEGORY_MARK[data.category]) || Dumbbell;

    return (
        <div className="w-full bg-[#111111] border border-white/5 rounded-[32px] overflow-hidden group hover:border-brand-red/30 transition-all shadow-2xl relative">
            {/* Header / Backdrop Image */}
            <div className="relative min-h-[184px] overflow-hidden bg-[#0b0b0d] dark-section flex flex-col justify-between gap-5 p-5 md:p-6">
                <div className={cn("absolute inset-0 bg-gradient-to-br opacity-80 pointer-events-none [mask-image:linear-gradient(125deg,black,transparent_72%)]", category.gradient)} />
                {data.media_url && (
                    <img src={data.media_url} alt="WOD" className="absolute inset-0 w-full h-full object-cover opacity-60 mix-blend-overlay pointer-events-none" />
                )}
                <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: 'repeating-linear-gradient(115deg, rgba(255,255,255,0.05) 0 1px, transparent 1px 14px)' }} />
                {!data.media_url && (
                    <CategoryMark strokeWidth={1} className="absolute -right-6 top-1/2 -translate-y-1/2 w-44 h-44 -rotate-[18deg] pointer-events-none" style={{ color: 'rgba(255,255,255,0.09)' }} />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent pointer-events-none" />

                <div className="relative z-10 flex items-center justify-between gap-2 flex-wrap">
                    <div className="backdrop-blur-md rounded-full px-3 py-1 flex items-center gap-2" style={{ backgroundColor: 'rgba(0,0,0,0.45)', border: '1px solid rgba(255,255,255,0.12)' }}>
                        <Activity className="w-3 h-3 text-brand-red shrink-0" />
                        <span className="text-[9px] font-black uppercase tracking-widest" style={{ color: '#fff' }}>{completionsCount} ATLETAS</span>
                    </div>
                    {centerName && (
                        <div className="bg-brand-red/20 backdrop-blur-md border border-brand-red/30 rounded-full px-3 py-1 flex items-center gap-1.5 shrink-0">
                            <MapPin className="w-3 h-3 text-brand-red shrink-0" />
                            <span className="text-[9px] font-black uppercase tracking-widest truncate max-w-[160px]" style={{ color: '#fff' }}>{centerName}</span>
                        </div>
                    )}
                </div>

                <div className="relative z-10 flex items-end justify-between gap-4">
                    <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                            <span className={cn("text-[9px] font-black uppercase tracking-[0.2em] px-2 py-0.5 rounded", category.color)} style={{ color: '#fff' }}>
                                {category.label}
                            </span>
                            <span className="text-[8px] font-bold uppercase tracking-widest" style={{ color: 'rgba(255,255,255,0.65)' }}>
                                {data.blocks.length} {data.blocks.length === 1 ? 'BLOQUE' : 'BLOQUES'}
                            </span>
                        </div>
                        <h3 className="text-2xl md:text-3xl font-heading font-bold italic uppercase tracking-tight drop-shadow-lg leading-[1.05] break-words" style={{ color: '#fff' }}>
                            {data.title || 'WORKOUT OF THE DAY'}
                        </h3>
                        {publishDate && (
                            <p className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-[0.2em] mt-2" style={{ color: 'rgba(255,255,255,0.7)' }}>
                                <span className="w-5 h-0.5 bg-brand-red shrink-0" />
                                {publishDate}
                            </p>
                        )}
                    </div>

                    <button
                        type="button"
                        onClick={() => setIsExpanded(!isExpanded)}
                        className="w-9 h-9 md:w-10 md:h-10 rounded-full backdrop-blur-md flex items-center justify-center hover:bg-brand-red hover:border-brand-red transition-all shrink-0 cursor-pointer"
                        style={{ backgroundColor: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.22)', color: '#fff' }}
                        aria-label={isExpanded ? 'Contraer entrenamiento' : 'Expandir entrenamiento'}
                    >
                        {isExpanded ? <ChevronUp className="w-5 h-5" /> : <ChevronDown className="w-5 h-5" />}
                    </button>
                </div>

                {/* Secuencia de la sesión de un vistazo */}
                <ol className="relative z-10 flex flex-wrap gap-1.5">
                    {data.blocks.map((block, idx) => (
                        <li key={block.id ?? idx} className="flex items-center gap-1.5 rounded-md px-2 py-1 text-[10px] font-mono font-bold uppercase tracking-wider" style={{ backgroundColor: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.14)', color: '#fff' }}>
                            <span className="text-brand-red">{idx + 1}</span>
                            {block.format} {getBlockDuration(block)}
                        </li>
                    ))}
                </ol>
            </div>

            {/* WOD Content */}
            <div className={cn(
                "p-4 md:p-6 transition-all duration-500 overflow-hidden",
                isExpanded ? "max-h-[3000px] opacity-100 py-4 md:py-6" : "max-h-0 opacity-0 py-0"
            )}>
                {data.warmup && (
                    <div className="mb-4 rounded-2xl border border-white/5 bg-white/[0.03] overflow-hidden">
                        <div className="px-4 py-3 flex items-center gap-2 border-b border-white/5">
                            <Zap className="w-3.5 h-3.5 text-orange-500" />
                            <span className="text-[10px] font-black uppercase tracking-widest text-white">Calentamiento</span>
                        </div>
                        <div className="p-4 whitespace-pre-wrap text-sm text-gray-300 font-medium leading-relaxed">
                            {data.warmup}
                        </div>
                    </div>
                )}
                <div className={cn("grid grid-cols-1 gap-4", data.blocks.length > 1 && "md:grid-cols-2")}>
                    {data.blocks.map((block: WodBlock, blockIdx: number) => {
                        const config = FORMAT_CONFIG[block.format] || DEFAULT_CONFIG;
                        const Icon = config.icon;

                        return (
                            <div key={block.id} className="relative w-full overflow-hidden bg-white/[0.03] border border-white/10 rounded-2xl p-4 pl-5 sm:p-5 sm:pl-6 hover:bg-white/[0.05] transition-colors flex flex-col justify-between group/block">
                                <span className={cn("absolute inset-y-0 left-0 w-1 bg-current", config.color)} />
                                <div>
                                    <div className="flex items-start justify-between gap-3 mb-4">
                                        <div className="min-w-0">
                                            <p className="flex items-center gap-1.5 text-[9px] font-mono font-bold text-gray-500 uppercase tracking-[0.2em] mb-1">
                                                <span>Bloque {String(blockIdx + 1).padStart(2, '0')}</span>
                                                {block.title && !block.title.startsWith('BLOCK') && (
                                                    <span className="truncate">· {block.title}</span>
                                                )}
                                            </p>
                                            <h4 className={cn("flex items-center gap-2 text-lg font-heading font-bold italic uppercase tracking-tight leading-tight", config.color)}>
                                                <Icon className="w-4 h-4 shrink-0" />
                                                {block.format}
                                            </h4>
                                        </div>
                                        {getBlockDuration(block) && (
                                            <div className="flex flex-col items-end gap-1 shrink-0">
                                                <span className="text-2xl font-mono font-bold text-white tabular-nums leading-none">
                                                    {getBlockDuration(block)}
                                                </span>
                                                {!block.config?.minutes && (
                                                    <span className="text-[8px] font-bold text-gray-500 uppercase tracking-widest">Time cap</span>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    {/* Format Summary (Config) */}
                                    {(block.config?.rounds || block.config?.timecap || block.format === 'EMOM' || block.format === 'DEATH BY' || block.format === 'INTERVALS' || block.format === 'TABATA') && (
                                        <div className="mb-3 flex flex-wrap items-stretch gap-1.5">
                                            {block.config?.rounds && (
                                                <WodMetric icon={<Repeat className="w-full h-full" />} label="RONDAS" value={block.config.rounds.toString()} />
                                            )}
                                            {/* Sin minutos, el time cap ya es la cifra grande de arriba */}
                                            {block.config?.timecap && block.config?.minutes && (
                                                <WodMetric icon={<Clock className="w-full h-full" />} label="TIME CAP" value={block.config.timecap} />
                                            )}
                                            {(block.format === 'EMOM' || block.format === 'DEATH BY') && (
                                                <>
                                                    <WodMetric icon={<Timer className="w-full h-full" />} label="FREQ" value={block.config?.frequency || '1 MIN'} />
                                                    <WodMetric icon={<Clock className="w-full h-full" />} label="TOTAL" value={`${block.config?.minutes || 15} MIN`} />
                                                </>
                                            )}
                                            {(block.format === 'INTERVALS' || block.format === 'TABATA') && (
                                                <>
                                                    <WodMetric icon={<Zap className="w-full h-full" />} label="WORK" value={block.config?.work || '20S'} />
                                                    <WodMetric icon={<Clock className="w-full h-full" />} label="REST" value={block.config?.rest || '10S'} />
                                                </>
                                            )}
                                        </div>
                                    )}

                                    {/* Exercises */}
                                    {block.exercises && block.exercises.length > 0 && (
                                        <div className="divide-y divide-white/5 border-t border-white/5 pt-2">
                                            {block.exercises.map((ex: any) => {
                                                // Dos herramientas de creación de WOD guardan el peso/objetivo con
                                                // nombres de campo distintos (detail/unit vs value/weightUnit) —
                                                // se aceptan los dos para que no se pierda el dato según cuál se
                                                // haya usado para publicar este WOD.
                                                const weightText = ex.detail || ex.value;
                                                const weightUnit = ex.unit || ex.weightUnit || '';
                                                const cleanName = String(ex.name || '').trim();
                                                const isSectionDivider = !ex.reps && !weightText && /^(into|then|despu[eé]s|luego|buy-?in|cash-?out|rest|descanso|---):?$/i.test(cleanName);

                                                if (isSectionDivider) {
                                                    return (
                                                        <div key={ex.id} className="py-2 flex items-center gap-2.5">
                                                            <span className="text-[9px] font-mono font-bold uppercase tracking-[0.22em] text-brand-red/85 shrink-0">
                                                                {cleanName.replace(/:$/, '')}
                                                            </span>
                                                            <div className="h-px flex-1 bg-white/10" />
                                                        </div>
                                                    );
                                                }

                                                return (
                                                <div key={ex.id} className="py-2.5 first:pt-2 last:pb-0 space-y-1">
                                                    <div className="flex flex-col gap-1">
                                                        <div className="flex items-start gap-2.5 min-w-0">
                                                            <span className="w-1.5 h-1.5 rotate-45 bg-brand-red shrink-0 mt-1.5" />
                                                            <span className="text-xs sm:text-[13px] font-bold text-gray-200 uppercase tracking-tight leading-snug break-words">
                                                                {ex.name}
                                                            </span>
                                                        </div>
                                                        {(ex.reps || weightText) && (
                                                            <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 pl-4">
                                                                {weightText && (
                                                                    <span className="text-[10px] sm:text-[11px] font-mono font-bold text-brand-red uppercase tracking-wider">
                                                                        {weightText}{weightUnit}
                                                                    </span>
                                                                )}
                                                                {weightText && ex.reps && (
                                                                    <span className="text-[10px] font-mono text-gray-500">·</span>
                                                                )}
                                                                {ex.reps && (
                                                                    <span className="text-[10px] sm:text-[11px] font-mono font-semibold text-gray-300 uppercase tracking-wider">
                                                                        {ex.reps}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        )}
                                                    </div>
                                                    {ex.note && <p className="text-[11px] text-gray-500 italic pl-4">{ex.note}</p>}

                                                    {ex.roundDetails && ex.roundDetails.length > 0 && (
                                                        <div className="ml-4 grid grid-cols-4 sm:grid-cols-6 gap-1.5 p-2 bg-black/20 rounded-xl border border-white/5">
                                                            {ex.roundDetails.map((detail: string, rIdx: number) => detail ? (
                                                                <div key={rIdx} className="flex flex-col gap-0.5">
                                                                    <span className="text-[6px] font-bold text-gray-600 uppercase text-center">R{rIdx + 1}</span>
                                                                    <span className="text-[8px] font-black text-white text-center bg-white/5 rounded py-0.5">{detail}{ex.unit || 'KG'}</span>
                                                                </div>
                                                            ) : null)}
                                                        </div>
                                                    )}
                                                </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Workout Summary Section */}
                {data.summary && (() => {
                    const isFreeSession = data.summary.scoreType === 'NONE';
                    const showRankingBtn = !isFreeSession || completionsCount > 0;
                    const todayIso = new Date().toISOString().split('T')[0];
                    const tomorrowIso = new Date(Date.now() + 86400000).toISOString().split('T')[0];

                    const formattedScore = (() => {
                        if (userCompletion) {
                            const type = userCompletion.completion_type;
                            if (type === 'time' && userCompletion.completion_time_seconds) {
                                const mins = Math.floor(userCompletion.completion_time_seconds / 60);
                                const secs = userCompletion.completion_time_seconds % 60;
                                return `${mins}:${String(secs).padStart(2, '0')}`;
                            } else if (type === 'rounds' && userCompletion.rounds_completed !== null && userCompletion.rounds_completed !== undefined) {
                                return `${userCompletion.rounds_completed} Rds`;
                            } else if (type === 'reps' && userCompletion.total_reps !== null && userCompletion.total_reps !== undefined) {
                                return `${userCompletion.total_reps} Reps`;
                            } else if (type === 'weight' && userCompletion.weight_kg !== null && userCompletion.weight_kg !== undefined) {
                                return `${userCompletion.weight_kg} kg`;
                            } else if (userCompletion.score !== null && userCompletion.score !== undefined) {
                                return `${userCompletion.score}`;
                            }
                            return 'COMPLETADO';
                        }
                        if (isFreeSession) return hasCompleted ? 'COMPLETADO' : 'SESIÓN LIBRE';
                        const label = data.summary?.scoreLabel;
                        return (label && label !== "Tiempo total o Rondas/Reps completadas") ? label : 'SIN MARCA';
                    })();

                    return (
                        <div className="mt-5 pt-4 border-t border-white/10 space-y-3.5">
                            {/* Row 1: Editorial Status + Compact Metadata */}
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <div className={cn(
                                        "p-2 rounded-xl border shrink-0",
                                        hasCompleted
                                            ? "bg-emerald-500/10 border-emerald-500/25 text-emerald-500"
                                            : "bg-brand-red/10 border-brand-red/20 text-brand-red"
                                    )}>
                                        {hasCompleted ? (
                                            <CheckCircle2 className="w-4 h-4" />
                                        ) : isFreeSession ? (
                                            <Activity className="w-4 h-4" />
                                        ) : (
                                            <Trophy className="w-4 h-4" />
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-[9px] font-mono font-bold text-gray-500 uppercase tracking-[0.18em]">
                                            {hasCompleted ? 'TU REGISTRO' : isFreeSession ? 'MODO DE SESIÓN' : 'PUNTUACIÓN'}
                                        </p>
                                        <h4 className="text-sm sm:text-base font-heading font-black italic uppercase tracking-tight text-white leading-tight truncate">
                                            {formattedScore}
                                        </h4>
                                    </div>
                                </div>

                                <div className="bg-white/[0.03] border border-white/10 rounded-xl px-3 py-1.5 flex items-center gap-3.5 shrink-0">
                                    {!isFreeSession && (
                                        <>
                                            <div className="flex flex-col">
                                                <span className="text-[8px] font-mono font-bold text-gray-500 uppercase tracking-widest">TIPO</span>
                                                <span className="text-[11px] font-mono font-bold text-brand-red uppercase tracking-wider">
                                                    {data.summary.scoreType}
                                                </span>
                                            </div>
                                            {data.summary.totalTime && <div className="w-px h-5 bg-white/10" />}
                                        </>
                                    )}
                                    {data.summary.totalTime && (
                                        <div className="flex flex-col">
                                            <span className="text-[8px] font-mono font-bold text-gray-500 uppercase tracking-widest">DURACIÓN</span>
                                            <span className="text-[11px] font-mono font-bold text-white tabular-nums">{data.summary.totalTime}</span>
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* Row 2: Logical, zero-redundancy action bar */}
                            <div className={cn(
                                "grid gap-2",
                                postId && showRankingBtn
                                    ? "grid-cols-2 sm:grid-cols-3"
                                    : postId
                                        ? "grid-cols-2"
                                        : "grid-cols-1"
                            )}>
                                {postId && (
                                    <button
                                        type="button"
                                        onClick={() => setShowWODTracker(true)}
                                        style={!hasCompleted ? { color: '#ffffff' } : undefined}
                                        className={cn(
                                            showRankingBtn && "col-span-2 sm:col-span-1",
                                            "border rounded-xl px-3.5 py-2.5 flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer",
                                            hasCompleted
                                                ? "bg-emerald-500/10 border-emerald-500/35 hover:bg-emerald-500/15"
                                                : "dark-section bg-brand-red hover:bg-red-600 border-brand-red text-white keep-white"
                                        )}
                                    >
                                        <Edit2 className={cn("w-3.5 h-3.5 shrink-0", hasCompleted ? "text-emerald-500" : "text-white")} />
                                        <span className={cn("text-[10px] font-mono font-bold uppercase tracking-wider truncate", hasCompleted ? "text-emerald-400" : "text-white")}>
                                            {hasCompleted ? 'Editar marca' : 'Registrar marca'}
                                        </span>
                                    </button>
                                )}

                                <button
                                    type="button"
                                    disabled={isScheduling}
                                    onClick={() => !scheduledOk && setShowScheduleBar((prev) => !prev)}
                                    className={cn(
                                        "border rounded-xl px-3.5 py-2.5 flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer",
                                        scheduledOk
                                            ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400"
                                            : showScheduleBar
                                                ? "bg-white/10 border-brand-red/50 text-white"
                                                : "bg-white/[0.04] hover:bg-white/10 border-white/10 text-gray-200"
                                    )}
                                    title="Guardar este entrenamiento en tu Agenda"
                                >
                                    {scheduledOk ? (
                                        <Check className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                                    ) : (
                                        <Calendar className="w-3.5 h-3.5 shrink-0 text-brand-red" />
                                    )}
                                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider truncate">
                                        {scheduledOk ? 'Agendado' : 'Agendar'}
                                    </span>
                                </button>

                                {showRankingBtn && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (postId) setShowWODLeaderboard(true);
                                        }}
                                        className="bg-white/[0.04] hover:bg-white/10 border border-white/10 rounded-xl px-3.5 py-2.5 flex items-center justify-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                                    >
                                        <Trophy className="w-3.5 h-3.5 text-brand-red shrink-0" />
                                        <span className="text-[10px] font-mono font-bold text-gray-200 uppercase tracking-wider truncate">
                                            {completionsCount > 0 ? `Ranking · ${completionsCount}` : 'Ranking'}
                                        </span>
                                    </button>
                                )}
                            </div>

                            {/* Inline quick date picker when Agendar is clicked */}
                            {showScheduleBar && !scheduledOk && (
                                <div className="rounded-xl bg-white/[0.03] border border-white/10 p-3 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                        <button
                                            type="button"
                                            disabled={isScheduling}
                                            onClick={() => handleSaveToAgenda(todayIso)}
                                            className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono font-bold uppercase tracking-wider text-gray-200 cursor-pointer transition-colors"
                                        >
                                            Hoy
                                        </button>
                                        <button
                                            type="button"
                                            disabled={isScheduling}
                                            onClick={() => handleSaveToAgenda(tomorrowIso)}
                                            className="px-2.5 py-1.5 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-mono font-bold uppercase tracking-wider text-gray-200 cursor-pointer transition-colors"
                                        >
                                            Mañana
                                        </button>
                                        <input
                                            type="date"
                                            min={todayIso}
                                            value={scheduleDate}
                                            onChange={(e) => setScheduleDate(e.target.value)}
                                            className="bg-black/40 border border-white/15 rounded-lg px-2 py-1 text-[11px] font-mono text-white focus:outline-none focus:border-brand-red dark:[color-scheme:dark]"
                                        />
                                    </div>
                                    <button
                                        type="button"
                                        disabled={isScheduling || !scheduleDate}
                                        onClick={() => handleSaveToAgenda(scheduleDate)}
                                        style={{ color: '#ffffff' }}
                                        className="dark-section inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-red hover:bg-red-600 disabled:opacity-50 text-white text-[10px] font-mono font-bold uppercase tracking-wider cursor-pointer transition-colors"
                                    >
                                        {isScheduling ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                                        Guardar
                                    </button>
                                </div>
                            )}
                        </div>
                    );
                })()}
            </div>

            {/* Expand Hint */}
            {!isExpanded && (
                <button
                    onClick={() => setIsExpanded(true)}
                    className="w-full py-4 flex items-center justify-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 border-t border-white/5 hover:text-brand-red transition-all hover:bg-white/5"
                >
                    Ver entrenamiento completo
                    <ChevronDown className="w-3.5 h-3.5" />
                </button>
            )}

            {/* Modals for Tracking and Leaderboard */}
            {postId && (
                <>
                    <WODTrackerModal
                        wodPostId={(data as any).original_wod_post_id || postId || ""}
                        wodTitle={data.title || "WOD"}
                        scoreType={data.summary?.scoreType}
                        hasTimecap={Array.isArray(data.blocks) && data.blocks.some((b: any) => !!b?.config?.timecap)}
                        defaultPartner={(data as any).partner || null}
                        isOpen={showWODTracker}
                        onClose={() => setShowWODTracker(false)}
                        onSuccess={() => window.location.reload()}
                    />
                    <WODLeaderboardModal
                        wodPostId={(data as any).original_wod_post_id || postId || ""}
                        wodTitle={data.title || "WOD"}
                        isOpen={showWODLeaderboard}
                        onClose={() => setShowWODLeaderboard(false)}
                    />
                </>
            )}
        </div>
    );
}

function WodMetric({ icon, label, value }: { icon: any, label: string, value: string }) {
    return (
        <div className="flex-1 min-w-[72px] flex flex-col gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-2">
            <span className="flex items-center gap-1 text-[8px] font-bold text-gray-500 uppercase tracking-widest leading-none">
                <span className="w-2.5 h-2.5 inline-block">{icon}</span>
                {label}
            </span>
            <span className="text-sm font-mono font-bold text-white uppercase leading-none tabular-nums">{value}</span>
        </div>
    );
}

export default memo(WodCard);
