"use client";

import { useState, useRef, useEffect } from "react";
import { showToast } from "@/components/GlobalToast";
import { Send, User as UserIcon, Loader2, Dumbbell, PlayCircle, BarChart2, Calendar, Activity, TrendingUp, Award, Zap, X, Check, Clock, Trophy, RefreshCw, Users, Mail } from "lucide-react";
import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { getRecentPRs, getUserProfile, getPerformanceStats, scheduleWorkout } from "../training/actions";
import { generateCoachResponse, getCoachRagSummary } from "./ai-actions";
import { publishCoachWorkoutToFeed } from "./coach-actions";
import { RIVAL_CONTACT } from "@/lib/contact";
import CoachMessageRenderer from "@/components/coach/CoachMessageRenderer";
import AthleteCard from "@/components/AthleteCard";

interface WorkoutExercise {
    name: string;
    sets: string;
    reps: string;
    weight_scaled?: string;
    weight_intermediate?: string;
    weight_rx?: string;
}

interface Workout {
    title: string;
    duration: string;
    intensity: string;
    sportType?: string;
    description?: string; // Full formatted WOD description
    exercises: WorkoutExercise[];
}

interface Message {
    id: string;
    role: 'user' | 'assistant';
    content: string;
    workout?: Workout | null;
    escalation?: {
        showProfessionals: boolean;
        showCeoContact: boolean;
    };
    sentAt?: Date;
}

interface RagSummaryState {
    fullName: string;
    level: string;
    mainSport: string;
    fatiguePct: number;
    sourcesCount: {
        prs: number;
        workouts: number;
        posts: number;
        checkins: number;
    };
    remainingToday: number;
    dailyLimit: number;
    workoutRemainingToday: number;
    workoutDailyLimit: number;
}

export default function CoachPage() {
    const router = useRouter();
    const [messages, setMessages] = useState<Message[]>([
        {
            id: '1',
            role: 'assistant',
            content: "¡Hola, Atleta! Soy tu Rival Coach. ¿Qué vamos a entrenar hoy?",
            sentAt: new Date(),
        }
    ]);
    const [input, setInput] = useState("");
    const [isTyping, setIsTyping] = useState(false);
    const [profile, setProfile] = useState<any>(null);
    const [prs, setPrs] = useState<any[]>([]);
    const [stats, setStats] = useState<any>({ daily: [], fatigue: 0 });
    const [ragSummary, setRagSummary] = useState<RagSummaryState | null>(null);
    const [activeTab, setActiveTab] = useState<'chat' | 'insights'>('chat');
    const [isScheduling, setIsScheduling] = useState(false);
    const [isPublishing, setIsPublishing] = useState(false);
    const [scheduleSuccess, setScheduleSuccess] = useState<string | null>(null);
    const [dailyLimitReached, setDailyLimitReached] = useState(false);
    const [datePickerFor, setDatePickerFor] = useState<string | null>(null);
    const [selectedDate, setSelectedDate] = useState<string>(new Date().toISOString().split('T')[0]);
    const [selectedLevel, setSelectedLevel] = useState<'scaled' | 'intermediate' | 'rx'>('intermediate');
    const messagesEndRef = useRef<HTMLDivElement>(null);

    const formatTime = (date?: Date) => {
        if (!date) return '';
        const now = new Date();
        const diff = Math.floor((now.getTime() - date.getTime()) / 1000);
        if (diff < 60) return 'ahora';
        if (diff < 3600) return `${Math.floor(diff / 60)}m`;
        return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    };

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            if (params.get('tab') === 'insights') {
                setActiveTab('insights');
            }
        }
        async function loadData() {
            const [p, r, s, rag] = await Promise.all([
                getUserProfile(),
                getRecentPRs(),
                getPerformanceStats(),
                getCoachRagSummary(),
            ]);
            setProfile(p);
            setPrs(r);
            setStats(s);
            if (rag) {
                setRagSummary(rag);
                const lvl = (rag.level || '').toLowerCase();
                if (/principiante|beginner|escalado|novato|iniciado/.test(lvl)) setSelectedLevel('scaled');
                else if (/avanzado|rx|elite|pro|comp/.test(lvl)) setSelectedLevel('rx');
                else setSelectedLevel('intermediate');
                if (rag.remainingToday <= 0) {
                    setDailyLimitReached(true);
                }
            }
        }
        loadData();
    }, []);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const [loadingStep, setLoadingStep] = useState("Analizando métricas...");

    const handleSend = async (customInput?: string) => {
        const messageText = customInput || input;
        if (!messageText.trim()) return;

        const userMsg: Message = {
            id: Date.now().toString(),
            role: 'user',
            content: messageText,
            sentAt: new Date(),
        };

        setMessages(prev => [...prev, userMsg]);
        setInput("");
        setIsTyping(true);
        setLoadingStep("Consultando tu perfil, marcas y entrenos...");

        const t1 = setTimeout(() => setLoadingStep("Recuperando metodología de entrenamiento..."), 1800);
        const t2 = setTimeout(() => setLoadingStep("Personalizando tu respuesta de Coach..."), 4500);

        try {
            const history = messages.slice(-8).map(m => ({
                role: m.role,
                content: m.content
            }));

            // El contexto del atleta se recupera exclusivamente en el servidor (RAG aislado)
            const aiResponse = await generateCoachResponse(messageText, undefined, history);

            if (aiResponse.dailyLimitReached) {
                setDailyLimitReached(true);
            }

            if (typeof aiResponse.remainingToday === 'number' || typeof aiResponse.workoutRemainingToday === 'number') {
                setRagSummary(prev => prev ? {
                    ...prev,
                    remainingToday: typeof aiResponse.remainingToday === 'number' ? aiResponse.remainingToday : prev.remainingToday,
                    workoutRemainingToday: typeof aiResponse.workoutRemainingToday === 'number' ? aiResponse.workoutRemainingToday : prev.workoutRemainingToday,
                } : prev);
            }

            const botMsg: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: aiResponse.replyText,
                workout: aiResponse.workout,
                escalation: aiResponse.escalation,
                sentAt: new Date(),
            };

            setMessages(prev => [...prev, botMsg]);
        } catch (error) {
            console.error(error);
            const errorMsg: Message = {
                id: (Date.now() + 1).toString(),
                role: 'assistant',
                content: `Tuvimos un problema de conexión puntual. Inténtalo de nuevo en unos segundos o, si necesitas atención personalizada, conecta con un entrenador en Profesionales o escribe al CEO & Coach en ${RIVAL_CONTACT.ceoCoachEmail}.`,
                escalation: { showProfessionals: true, showCeoContact: true },
                sentAt: new Date(),
            };
            setMessages(prev => [...prev, errorMsg]);
        } finally {
            clearTimeout(t1);
            clearTimeout(t2);
            setIsTyping(false);
        }
    };

    const startTraining = (workout: Workout) => {
        const workoutData = encodeURIComponent(JSON.stringify(workout));
        router.push(`/dashboard/training/session?mode=ai-coach&workout=${workoutData}`);
    };

    const handleSchedule = async (workout: Workout) => {
        setIsScheduling(true);
        const res = await scheduleWorkout({
            title: workout.title,
            date: selectedDate,
            exercises: workout.exercises
        });
        setIsScheduling(false);
        setDatePickerFor(null);
        if (res.success) {
            const dateFormatted = new Date(selectedDate + 'T12:00:00').toLocaleDateString('es-ES', {
                weekday: 'long', day: 'numeric', month: 'long'
            });
            setScheduleSuccess(`Entreno guardado · ${dateFormatted}`);
            setTimeout(() => setScheduleSuccess(null), 4000);
        } else {
            showToast((res as any).error || 'No se pudo agendar el entrenamiento', 'error');
        }
    };

    const handlePublish = async (workout: Workout) => {
        setIsPublishing(true);
        const res = await publishCoachWorkoutToFeed(workout);
        setIsPublishing(false);
        if (!res.error) {
            setScheduleSuccess('WOD publicado en tu feed');
            setTimeout(() => setScheduleSuccess(null), 3000);
        } else {
            showToast(res.error || 'No se pudo publicar el WOD', 'error');
        }
    };

    return (
        <div className="w-full max-w-full min-w-0 h-[calc(100dvh-140px)] flex flex-col bg-card border border-border rounded-2xl overflow-hidden shadow-2xl">
            {/* Chat Header */}
            <div className="p-4 border-b border-border bg-card/90 backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-brand-red flex items-center justify-center shadow-[0_0_15px_rgba(220,38,38,0.45)] shrink-0">
                        <Zap className="w-5 h-5 text-white fill-current" />
                    </div>
                    <div>
                        <div className="flex items-center gap-2.5">
                            <h2 className="font-heading font-bold text-foreground text-lg leading-none tracking-tight uppercase italic">Coach Online</h2>
                            <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 bg-brand-red/10 border-l-2 border-brand-red text-[9px] font-mono font-bold uppercase tracking-[0.18em] text-foreground/80">
                                <span className="w-1.5 h-1.5 bg-brand-red rounded-full animate-pulse" />
                                HEAD COACH
                            </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground font-mono uppercase tracking-widest mt-1">
                            {ragSummary ? `${ragSummary.mainSport} · ${ragSummary.level}` : 'Rival Performance Lab'}
                        </p>
                    </div>
                </div>

                <div className="flex bg-muted/60 rounded-lg p-1 border border-border gap-1">
                    <button
                        onClick={() => {
                            setMessages([{
                                id: '1',
                                role: 'assistant',
                                content: "Sesión reiniciada. ¿Qué vamos a entrenar ahora?",
                                sentAt: new Date(),
                            }]);
                        }}
                        className="px-2.5 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
                        title="Reiniciar Chat"
                        aria-label="Reiniciar Chat"
                    >
                        <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    <div className="w-px h-4 bg-border self-center mx-0.5" />
                    <button
                        onClick={() => setActiveTab('chat')}
                        className={clsx("px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all", activeTab === 'chat' ? "bg-brand-red text-white" : "text-muted-foreground hover:text-foreground")}
                    >
                        Chat
                    </button>
                    <button
                        onClick={() => setActiveTab('insights')}
                        className={clsx("px-3 py-1.5 rounded-md text-[10px] font-black uppercase tracking-widest transition-all", activeTab === 'insights' ? "bg-brand-red text-white" : "text-muted-foreground hover:text-foreground")}
                    >
                        Análisis
                    </button>
                </div>
            </div>

            {/* RAG Context Strip */}
            {ragSummary && activeTab === 'chat' && (
                <div className="px-4 py-2 border-b border-border bg-muted/30 flex flex-wrap items-center justify-between gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span className="inline-flex items-center gap-1.5 text-foreground">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            Tu contexto activo:
                        </span>
                        <span>{ragSummary.sourcesCount.workouts} sesiones (30d)</span>
                        <span>·</span>
                        <span>{ragSummary.sourcesCount.prs} PRs</span>
                        <span>·</span>
                        <span>{ragSummary.sourcesCount.posts} posts</span>
                        <span>·</span>
                        <span>Fatiga {ragSummary.fatiguePct}%</span>
                    </div>
                    <div className="flex items-center gap-2.5 text-brand-red font-black">
                        <span>{ragSummary.workoutRemainingToday}/{ragSummary.workoutDailyLimit} entreno hoy</span>
                        <span className="text-border">·</span>
                        <span>{ragSummary.remainingToday}/{ragSummary.dailyLimit} preguntas hoy</span>
                    </div>
                </div>
            )}

            {activeTab === 'chat' ? (
                <>
                    {/* Messages Area */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-thin scrollbar-thumb-brand-red/20 scrollbar-track-transparent">
                        {messages.map((msg) => (
                            <div
                                key={msg.id}
                                className={clsx(
                                    "flex gap-3 max-w-[85%]",
                                    msg.role === 'user' ? "ml-auto flex-row-reverse" : ""
                                )}
                            >
                                <div className={clsx(
                                    "w-8 h-8 flex items-center justify-center shrink-0 mt-1 shadow-lg overflow-hidden relative",
                                    msg.role === 'user'
                                        ? "rounded-full bg-gray-700 border border-border"
                                        : "rounded-xl bg-brand-red shadow-[0_0_12px_rgba(220,38,38,0.35)]"
                                )}>
                                    {msg.role === 'user' ? (
                                        profile?.avatar_url ? (
                                            <img
                                                src={profile.avatar_url}
                                                alt={profile?.full_name || 'Tu perfil'}
                                                className="w-full h-full object-cover"
                                            />
                                        ) : (
                                            <UserIcon className="w-4 h-4 text-white" />
                                        )
                                    ) : (
                                        <Zap className="w-4 h-4 text-white fill-current" />
                                    )}
                                </div>

                                <div className="space-y-2 min-w-0">
                                    <div className={clsx(
                                        "rounded-2xl text-sm leading-relaxed shadow-sm break-words",
                                        msg.role === 'user'
                                            ? "px-4 py-3 bg-brand-red text-white font-medium rounded-tr-none whitespace-pre-wrap"
                                            : "px-5 py-4 bg-muted/60 border border-border text-foreground rounded-tl-none"
                                    )}>
                                        {msg.role === 'assistant' ? (
                                            <CoachMessageRenderer content={msg.content} />
                                        ) : (
                                            msg.content
                                        )}
                                    </div>
                                    {msg.sentAt && (
                                        <p className={clsx("text-[10px] text-muted-foreground px-1", msg.role === 'user' ? "text-right" : "")}>
                                            {formatTime(msg.sentAt)}
                                        </p>
                                    )}

                                    {(msg.escalation?.showProfessionals || msg.escalation?.showCeoContact) && (
                                        <div className="rounded-xl border border-brand-red/25 bg-brand-red/5 p-3.5 space-y-2.5 max-w-md">
                                            <p className="text-[10px] font-black uppercase tracking-widest text-brand-red">
                                                Atención Humana Recomendada
                                            </p>
                                            <div className="flex flex-wrap gap-2">
                                                {msg.escalation.showProfessionals && (
                                                    <Link
                                                        href="/dashboard/gyms?type=personal_trainer"
                                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-brand-red text-white text-[11px] font-black uppercase tracking-wider hover:bg-red-600 transition-colors"
                                                    >
                                                        <Users className="w-3.5 h-3.5" /> Ver Profesionales
                                                    </Link>
                                                )}
                                                {msg.escalation.showCeoContact && (
                                                    <a
                                                        href={`mailto:${RIVAL_CONTACT.ceoCoachEmail}?subject=${encodeURIComponent('Consulta al CEO & Coach — RivalFit')}`}
                                                        className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-card border border-border text-foreground text-[11px] font-black uppercase tracking-wider hover:border-brand-red/50 transition-colors"
                                                    >
                                                        <Mail className="w-3.5 h-3.5 text-brand-red" /> Escribir al CEO & Coach
                                                    </a>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {msg.workout && (
                                        <div className="dark-section bg-[#0b0d10] border border-brand-red/30 rounded-xl overflow-hidden shadow-[0_4px_20px_rgba(220,38,38,0.12)] max-w-xl text-white">
                                            <div className="bg-brand-red/12 p-4 border-b border-brand-red/20 flex justify-between items-center gap-3">
                                                <div className="flex items-center gap-2 min-w-0">
                                                    <Dumbbell className="w-4 h-4 text-brand-red shrink-0" />
                                                    <div className="min-w-0">
                                                        <span style={{ color: '#ffffff' }} className="font-bold text-white text-sm block truncate">{msg.workout.title}</span>
                                                        {msg.workout.sportType && (
                                                            <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-400">
                                                                {msg.workout.sportType} · Nivel {msg.workout.intensity}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                                <span style={{ color: '#ffffff' }} className="text-xs bg-brand-red text-white px-2.5 py-1 rounded font-mono font-bold uppercase shrink-0">{msg.workout.duration}</span>
                                            </div>

                                            {/* Detailed 60+ min Workout Breakdown */}
                                            {(msg.workout as any).description && (
                                                <div className="p-4 bg-black/35 border-b border-white/10">
                                                    <pre className="text-xs text-zinc-200 font-sans leading-relaxed whitespace-pre-wrap">
                                                        {(msg.workout as any).description}
                                                    </pre>
                                                </div>
                                            )}

                                            {/* Interactive Multi-Level Scaling Switcher + Exercise Table */}
                                            {msg.workout.exercises && msg.workout.exercises.length > 0 && (
                                                <div className="p-4 space-y-3 bg-black/20">
                                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-zinc-400">
                                                            Cargas por nivel:
                                                        </span>
                                                        <div className="inline-flex bg-black/60 p-0.5 rounded-lg border border-white/10">
                                                            {([
                                                                { id: 'scaled', label: 'Principiante' },
                                                                { id: 'intermediate', label: 'Intermedio' },
                                                                { id: 'rx', label: 'Avanzado' },
                                                            ] as const).map((lvl) => (
                                                                <button
                                                                    key={lvl.id}
                                                                    type="button"
                                                                    onClick={() => setSelectedLevel(lvl.id)}
                                                                    style={{ color: selectedLevel === lvl.id ? '#ffffff' : undefined }}
                                                                    className={clsx(
                                                                        "px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer",
                                                                        selectedLevel === lvl.id
                                                                            ? "bg-brand-red text-white"
                                                                            : "text-zinc-400 hover:text-white"
                                                                    )}
                                                                >
                                                                    {lvl.label}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    </div>

                                                    <div className="space-y-2.5">
                                                        {msg.workout.exercises.map((ex: any, idx: number) => {
                                                            const levelWeight =
                                                                selectedLevel === 'scaled'
                                                                    ? ex.weight_scaled
                                                                    : selectedLevel === 'rx'
                                                                        ? ex.weight_rx
                                                                        : ex.weight_intermediate;
                                                            return (
                                                                <div key={idx} className="text-xs border-b border-white/10 pb-2.5 last:border-0 last:pb-0 space-y-1">
                                                                    <div className="flex justify-between items-start gap-3">
                                                                        <span style={{ color: '#f4f4f5' }} className="text-zinc-100 font-bold flex-1">{ex.name}</span>
                                                                        <span className="text-brand-red font-mono font-black shrink-0 text-right">
                                                                            {ex.sets && ex.sets !== "---" && ex.sets !== "1"
                                                                                ? `${ex.sets} · ${ex.reps}`
                                                                                : ex.reps}
                                                                        </span>
                                                                    </div>
                                                                    {levelWeight && (
                                                                        <p className="text-[11px] font-mono text-zinc-400">
                                                                            Carga sugerida: <span style={{ color: '#ffffff' }} className="text-white font-semibold">{levelWeight}</span>
                                                                        </p>
                                                                    )}
                                                                </div>
                                                            );
                                                        })}
                                                    </div>
                                                </div>
                                            )}

                                            {/* Date picker (inline, shown when calendar button is clicked) */}
                                            {datePickerFor === msg.id ? (
                                                <div className="p-3 bg-black/50 border-t border-white/5 space-y-2">
                                                    <p className="text-[10px] text-gray-400 font-black uppercase tracking-widest flex items-center gap-1.5">
                                                        <Calendar className="w-3 h-3 text-brand-red" /> ¿Para qué día?
                                                    </p>
                                                    <div className="flex gap-2">
                                                        <input
                                                            type="date"
                                                            value={selectedDate}
                                                            min={new Date().toISOString().split('T')[0]}
                                                            onChange={e => setSelectedDate(e.target.value)}
                                                            className="flex-1 bg-card border border-border text-foreground text-xs rounded-lg px-3 py-2 focus:outline-none focus:border-brand-red/50 dark:[color-scheme:dark]"
                                                        />
                                                        <button
                                                            onClick={() => msg.workout && handleSchedule(msg.workout)}
                                                            disabled={isScheduling}
                                                            className="bg-brand-red text-white px-4 py-2 rounded-lg text-[10px] font-black uppercase hover:bg-red-600 disabled:opacity-50 flex items-center gap-1"
                                                        >
                                                            {isScheduling ? <Loader2 className="w-3 h-3 animate-spin" /> : <Check className="w-3 h-3" />}
                                                        </button>
                                                        <button
                                                            onClick={() => setDatePickerFor(null)}
                                                            className="bg-white/5 text-gray-400 px-3 py-2 rounded-lg hover:bg-white/10"
                                                        >
                                                            <X className="w-3 h-3" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : (
                                                <div className="p-3 bg-black/30 border-t border-white/5 flex flex-col gap-2">
                                                    {/* Primary: start session */}
                                                    <button
                                                        onClick={() => msg.workout && startTraining(msg.workout)}
                                                        className="w-full flex items-center justify-center gap-2 bg-white text-black py-3 rounded-xl text-xs font-black uppercase tracking-wide transition-colors hover:bg-brand-red hover:text-white active:scale-[0.98]"
                                                    >
                                                        <PlayCircle className="w-4 h-4" /> Comenzar ahora
                                                    </button>
                                                    {/* Secondary row: schedule + publish */}
                                                    <div className="grid grid-cols-2 gap-2">
                                                        <button
                                                            onClick={() => {
                                                                setDatePickerFor(msg.id);
                                                                setSelectedDate(new Date().toISOString().split('T')[0]);
                                                            }}
                                                            className="flex items-center justify-center gap-1.5 bg-brand-red/15 border border-brand-red/30 text-white py-2.5 rounded-xl text-[11px] font-black uppercase transition-colors hover:bg-brand-red active:scale-[0.98]"
                                                        >
                                                            <Calendar className="w-3.5 h-3.5" /> Agendar
                                                        </button>
                                                        <button
                                                            onClick={() => msg.workout && handlePublish(msg.workout)}
                                                            disabled={isPublishing}
                                                            title="Publicar este WOD en tu feed"
                                                            className="flex items-center justify-center gap-1.5 bg-white/8 border border-white/10 text-white/80 py-2.5 rounded-xl text-[11px] font-black uppercase transition-colors hover:bg-white/15 hover:text-white active:scale-[0.98] disabled:opacity-40"
                                                        >
                                                            {isPublishing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                                                            Publicar
                                                        </button>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}

                        {isTyping && (
                            <div className="flex gap-3 max-w-[85%]">
                                <div className="w-8 h-8 rounded-xl bg-brand-red shadow-[0_0_12px_rgba(220,38,38,0.35)] flex items-center justify-center shrink-0 mt-1">
                                    <Zap className="w-4 h-4 text-white fill-current" />
                                </div>
                                <div className="bg-gray-100 dark:bg-black/60 border border-gray-200 dark:border-white/10 rounded-2xl rounded-tl-none px-5 py-4 flex flex-col gap-1">
                                    {/* 3 bouncing dots — WhatsApp/iMessage style */}
                                    <div className="flex items-center gap-1.5">
                                        <span className="w-2 h-2 rounded-full bg-brand-red animate-bounce [animation-delay:0ms]" />
                                        <span className="w-2 h-2 rounded-full bg-brand-red animate-bounce [animation-delay:150ms]" />
                                        <span className="w-2 h-2 rounded-full bg-brand-red animate-bounce [animation-delay:300ms]" />
                                    </div>
                                    <span className="text-[10px] text-gray-500">{loadingStep}</span>
                                </div>
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Toast de éxito al agendar */}
                    {scheduleSuccess && (
                        <div className="mx-4 mb-2 flex items-center gap-3 bg-card border-l-2 border-brand-red text-[11px] font-mono font-bold uppercase tracking-widest text-foreground px-4 py-3 rounded-r-lg shadow-lg">
                            <Check className="w-3.5 h-3.5 text-brand-red shrink-0" />
                            <span>{scheduleSuccess}</span>
                        </div>
                    )}

                    {/* Quick Actions - hidden when limit reached */}
                    {!dailyLimitReached && (
                        <div className="w-full max-w-full min-w-0 px-4 py-2.5 flex gap-2 overflow-x-auto no-scrollbar bg-muted/25 border-t border-border">
                            <QuickAction label="Analiza mi progreso" onClick={() => handleSend("Analiza mi progreso real según mis entrenos, PRs y fatiga de los últimos días.")} />
                            <QuickAction label="Mi disciplina (60 min)" onClick={() => handleSend("Diseña mi entrenamiento completo de hoy de mínimo 60 minutos según mi disciplina y perfil, explicado paso a paso con escalado para Principiante, Intermedio y Avanzado.")} />
                            <QuickAction label="Gym Máquinas (60 min)" onClick={() => handleSend("Diseña un entrenamiento completo de mínimo 60 minutos para gimnasio convencional con máquinas, poleas y mancuernas, explicado al detalle y adaptado a Principiante, Intermedio y Avanzado.")} />
                            <QuickAction label="Cross Training" onClick={() => handleSend("Dame un entrenamiento completo de Cross Training de mínimo 60 minutos con calentamiento, fuerza, WOD y vuelta a la calma, escalado a Principiante, Intermedio y Avanzado.")} />
                            <QuickAction label="HYROX / Hybrid" onClick={() => handleSend("Dame una sesión completa de mínimo 60 minutos estilo HYROX / Hybrid detallada y adaptada a Principiante, Intermedio y Avanzado.")} />
                            <QuickAction label="Running" onClick={() => handleSend("Dame un plan completo de Running de 60 minutos para hoy según mi fatiga y nivel.")} />
                            <QuickAction label="Calistenia" onClick={() => handleSend("Entrenamiento completo de Calistenia de mínimo 60 minutos solo con peso corporal, adaptado a todos los niveles.")} />
                            <div className="w-px h-6 bg-border mx-1 shrink-0 self-center" />
                            <QuickAction label="Pierna en Máquinas" onClick={() => handleSend("Entrenamiento completo de 60 minutos de piernas en gimnasio convencional con máquinas y poleas, adaptado a mi nivel y con opciones Principiante, Intermedio y Avanzado.")} />
                            <QuickAction label="Empuje (Push)" onClick={() => handleSend("Crea un entrenamiento completo de 60 minutos de pecho, hombros y tríceps en gimnasio con máquinas y mancuernas.")} />
                            <QuickAction label="Tracción (Pull)" onClick={() => handleSend("Entrenamiento completo de 60 minutos de espalda y bíceps en gimnasio con máquinas y poleas.")} />
                        </div>
                    )}

                    {/* Input Area */}
                    <div className="p-4 bg-card border-t border-border">
                        {dailyLimitReached ? (
                            <div className="flex flex-wrap items-center gap-3 bg-muted/50 border border-border rounded-xl px-4 py-3">
                                <Clock className="w-4 h-4 text-brand-red shrink-0" />
                                <p className="text-[11px] font-bold text-muted-foreground uppercase tracking-widest flex-1">
                                    Consultas de hoy completadas · Vuelve mañana o conecta con un coach humano
                                </p>
                                <Link
                                    href="/dashboard/gyms?type=personal_trainer"
                                    className="text-[10px] font-black text-brand-red uppercase tracking-widest hover:underline"
                                >
                                    Ver Profesionales →
                                </Link>
                            </div>
                        ) : (
                            <div className="relative flex items-center gap-2">
                                <input
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === 'Enter' && !e.shiftKey && !isTyping) {
                                            e.preventDefault();
                                            handleSend();
                                        }
                                    }}
                                    placeholder="Pregúntale al Coach sobre tu entreno, tus PRs o tu recuperación..."
                                    disabled={isTyping}
                                    className="w-full bg-background border border-border text-foreground placeholder:text-muted-foreground text-sm rounded-xl py-3 pl-4 pr-14 focus:outline-none focus:border-brand-red/50 focus:ring-1 focus:ring-brand-red/30 transition-all disabled:opacity-50"
                                />
                                <button
                                    onClick={() => handleSend()}
                                    aria-label="Enviar consulta al Coach"
                                    className={clsx(
                                        "absolute right-2 p-2.5 rounded-xl text-white transition-all duration-200",
                                        input.trim() && !isTyping
                                            ? "bg-brand-red hover:bg-red-600 hover:scale-105 active:scale-95 shadow-[0_0_12px_rgba(220,38,38,0.4)]"
                                            : "bg-muted text-muted-foreground cursor-not-allowed opacity-50"
                                    )}
                                    disabled={!input.trim() || isTyping}
                                >
                                    <Send className="w-4 h-4" />
                                </button>
                            </div>
                        )}
                    </div>
                </>
            ) : (
                <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-8 bg-background/50 relative">
                    <div className="grid lg:grid-cols-12 gap-6 sm:gap-8 items-start">
                        <div className="lg:col-span-7 space-y-6">
                            <div className="bg-card border border-border p-6 rounded-3xl relative overflow-hidden group">
                                <div className="absolute top-0 right-0 p-4 text-brand-red/5 group-hover:text-brand-red/10 transition-colors">
                                    <BarChart2 className="w-20 h-20" />
                                </div>
                                <h3 className="text-xs font-black text-muted-foreground uppercase tracking-widest mb-6 flex items-center gap-2">
                                    <Activity className="w-3.5 h-3.5 text-brand-red" /> Progresión de Volumen
                                </h3>

                                <div className="flex items-end gap-2 h-44 mt-4">
                                    {stats.daily && stats.daily.length > 0 ? stats.daily.map((s: any, i: number) => (
                                        <div key={i} className="flex-1 flex flex-col items-center gap-2 group/bar">
                                            <div
                                                className="w-full bg-brand-red/20 border border-brand-red/30 rounded-t-lg transition-all group-hover/bar:bg-brand-red group-hover/bar:shadow-[0_0_15px_rgba(220,38,38,0.5)]"
                                                style={{ height: `${Math.max(Math.min((s.total_volume_kg / 5000) * 100, 100), 10)}%` }}
                                            />
                                            <span className="text-[8px] text-muted-foreground font-bold uppercase">{new Date(s.created_at).toLocaleDateString('es-ES', { weekday: 'short' })}</span>
                                        </div>
                                    )) : (
                                        <div className="w-full h-full flex items-center justify-center text-muted-foreground text-[10px] uppercase font-bold">Sin sesiones con volumen registradas aún</div>
                                    )}
                                </div>
                            </div>

                            <div className="grid sm:grid-cols-2 gap-4">
                                <div className="bg-card border border-border p-5 rounded-3xl">
                                    <h3 className="text-xs font-black text-muted-foreground uppercase tracking-widest mb-4">Resumen de Progreso</h3>
                                    <div className="space-y-4">
                                        <div className="flex items-start gap-3">
                                            <div className="p-2 bg-green-500/10 rounded-lg shrink-0">
                                                <TrendingUp className="w-4 h-4 text-green-500" />
                                            </div>
                                            <div>
                                                <p className="text-xs text-foreground font-bold italic uppercase tracking-tight">Consistencia (30d)</p>
                                                <p className="text-[11px] text-muted-foreground">
                                                    {ragSummary ? `${ragSummary.sourcesCount.workouts} sesiones registradas.` : 'Monitorizando tu actividad.'}
                                                </p>
                                            </div>
                                        </div>
                                        <div className="flex items-start gap-3">
                                            <div className="p-2 bg-yellow-500/10 rounded-lg shrink-0">
                                                <Award className="w-4 h-4 text-yellow-500" />
                                            </div>
                                            <div>
                                                <p className="text-xs text-foreground font-bold italic uppercase tracking-tight">{ragSummary?.sourcesCount.prs ?? prs.length} Récords Activos</p>
                                                <p className="text-[11px] text-muted-foreground">Conectados al Coach y a Mis Marcas.</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <div className="bg-card border border-border p-5 rounded-3xl flex flex-col justify-between">
                                    <h3 className="text-xs font-black text-muted-foreground uppercase tracking-widest mb-4">Protocolo de Fatiga</h3>
                                    <div className="space-y-3">
                                        <div className="flex justify-between items-end">
                                            <span className={clsx("text-xs font-black uppercase italic", (ragSummary?.fatiguePct ?? stats.fatigue) > 80 ? "text-brand-red" : (ragSummary?.fatiguePct ?? stats.fatigue) > 50 ? "text-yellow-500" : "text-green-500")}>
                                                {(ragSummary?.fatiguePct ?? stats.fatigue) > 80 ? "RECUPERACIÓN CRÍTICA" : (ragSummary?.fatiguePct ?? stats.fatigue) > 50 ? "ESTRÉS ACUMULADO" : "ESTADO ÓPTIMO"}
                                            </span>
                                            <span className="text-[10px] font-mono text-muted-foreground font-bold">{ragSummary?.fatiguePct ?? stats.fatigue}%</span>
                                        </div>
                                        <div className="h-2.5 w-full bg-muted rounded-full overflow-hidden border border-border">
                                            <div
                                                className={clsx("h-full transition-all duration-1000", (ragSummary?.fatiguePct ?? stats.fatigue) > 80 ? "bg-brand-red" : (ragSummary?.fatiguePct ?? stats.fatigue) > 50 ? "bg-yellow-500" : "bg-green-500")}
                                                style={{ width: `${Math.min(100, Math.max(4, ragSummary?.fatiguePct ?? stats.fatigue))}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {profile && (
                            <div className="lg:col-span-5 flex justify-center">
                                <AthleteCard
                                    profile={profile}
                                    stats={{
                                        totalWorkouts: ragSummary?.sourcesCount.workouts ?? (stats.daily?.length || 0),
                                        totalVolume: Math.round((stats.daily || []).reduce((acc: number, s: any) => acc + (Number(s.total_volume_kg) || 0), 0)),
                                        streak: stats.daily?.length > 0 ? Math.min(stats.daily.length, 7) : 0,
                                        prCount: ragSummary?.sourcesCount.prs ?? prs.length,
                                        percentile: 0,
                                    }}
                                />
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

function QuickAction({ label, onClick }: { label: string, onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className="whitespace-nowrap bg-card border border-border px-3.5 py-2 rounded-full text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-white hover:bg-brand-red hover:border-brand-red transition-all"
        >
            {label}
        </button>
    )
}
