"use client";

import { useState, useTransition } from "react";
import {
    Sparkles, Calendar, ChevronDown, ChevronUp, Dumbbell,
    Target, Clock, BookOpen, Trophy, Zap, CheckCircle2,
    Loader2, RefreshCw, Download, AlertCircle, Info,
    Play, ChevronRight,
} from "lucide-react";
import { saveMonthlyProgram, publishWodFromProgram } from "../../monthly-wod-actions";

// ─── Types ───────────────────────────────────────────────────────────────────

interface DailyWod {
    d: string;
    day_name: string;
    title: string;
    focus: string;
    warmup: string;
    scaled: string;
    inter: string;
    adv: string;
    notes: string;
}

interface WeekProgram {
    num: number;
    goal: string;
    wods: DailyWod[];
}

interface MonthlyProgram {
    theme: string;
    objective: string;
    month: string;
    monthName: string;
    disciplines: string[];
    trainingDays: number;
    weeks: WeekProgram[];
    generatedAt?: string;
}

type LevelKey = 'scaled' | 'inter' | 'adv';

// ─── Constants ───────────────────────────────────────────────────────────────

const CURRENT_YEAR = new Date().getFullYear();
const CURRENT_MONTH = new Date().getMonth() + 1;

const MONTHS = [
    'Enero','Febrero','Marzo','Abril','Mayo','Junio',
    'Julio','Agosto','Septiembre','Octubre','Noviembre','Diciembre',
];

const DISCIPLINES = [
    { id: 'CrossFit',      emoji: '⚡' },
    { id: 'Halterofilia',  emoji: '🏋️' },
    { id: 'Hyrox',         emoji: '🏃' },
    { id: 'Funcional',     emoji: '💪' },
    { id: 'Powerlifting',  emoji: '🔩' },
    { id: 'Boxeo',         emoji: '🥊' },
    { id: 'Running',       emoji: '👟' },
    { id: 'Natación',      emoji: '🏊' },
];

const LEVEL_CONFIG: Record<LevelKey, { label: string; color: string; dot: string }> = {
    scaled: { label: 'Escalado',   color: 'text-emerald-500', dot: '🟢' },
    inter:  { label: 'Intermedio', color: 'text-blue-500',    dot: '🔵' },
    adv:    { label: 'Avanzado (Rx)', color: 'text-brand-red', dot: '🔴' },
};

const RPE_TIPS: Record<number, string> = {
    1: 'Semana de activación — RPE 6-7, prioriza técnica',
    2: 'Semana de acumulación — RPE 7-8, sube el volumen',
    3: 'Semana pico — RPE 8-9, máximo esfuerzo',
    4: 'Semana de realización — RPE 8+, pesos altos, volumen bajo',
};

// ─── Component ───────────────────────────────────────────────────────────────

export default function MonthlyProgramming({ centerId }: { centerId: string }) {
    // Config state
    const [selYear,       setSelYear]       = useState(CURRENT_YEAR);
    const [selMonth,      setSelMonth]      = useState(CURRENT_MONTH);
    const [selDisciplines,setSelDisciplines]= useState<string[]>(['CrossFit']);
    const [trainingDays,  setTrainingDays]  = useState(5);

    // Program state
    const [program,       setProgram]       = useState<MonthlyProgram | null>(null);
    const [generating,    setGenerating]    = useState(false);
    const [genError,      setGenError]      = useState<string | null>(null);
    const [saved,         setSaved]         = useState(false);
    const [saving,        setSaving]        = useState(false);

    // UI state
    const [expandedWod,   setExpandedWod]   = useState<string | null>(null);
    const [activeLevel,   setActiveLevel]   = useState<LevelKey>('inter');
    const [publishedWods, setPublishedWods] = useState<Set<string>>(new Set());
    const [publishingId,  setPublishingId]  = useState<string | null>(null);

    const [, startTransition] = useTransition();

    // ── Helpers ──────────────────────────────────────────────────────────────

    function toggleDiscipline(d: string) {
        setSelDisciplines(prev =>
            prev.includes(d)
                ? prev.length > 1 ? prev.filter(x => x !== d) : prev
                : [...prev, d]
        );
    }

    function formatDate(dateStr: string) {
        const d = new Date(dateStr);
        return d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
    }

    // ── Generation ───────────────────────────────────────────────────────────

    async function handleGenerate() {
        setGenerating(true);
        setGenError(null);
        setProgram(null);
        setSaved(false);

        const month = `${selYear}-${String(selMonth).padStart(2, '0')}`;

        try {
            const res = await fetch('/api/wod/generate-monthly', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    centerId,
                    month,
                    disciplines: selDisciplines,
                    trainingDays,
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                if (data.error === 'plan_upgrade_required') {
                    setGenError(`Tu plan actual (${data.currentPlan}) no incluye Programación Mensual IA. Actualiza al plan Pro o Elite.`);
                } else {
                    setGenError(data.error || 'Error generando el programa. Inténtalo de nuevo.');
                }
                return;
            }

            setProgram(data.program);
            setExpandedWod(null);
        } catch {
            setGenError('Error de conexión. Verifica tu internet e inténtalo de nuevo.');
        } finally {
            setGenerating(false);
        }
    }

    // ── Save ─────────────────────────────────────────────────────────────────

    async function handleSave() {
        if (!program) return;
        setSaving(true);
        startTransition(async () => {
            const res = await saveMonthlyProgram(centerId, program);
            setSaving(false);
            if (res.success) setSaved(true);
        });
    }

    // ── Publish WOD ──────────────────────────────────────────────────────────

    async function handlePublishWod(wod: DailyWod) {
        setPublishingId(wod.d);
        startTransition(async () => {
            const res = await publishWodFromProgram(centerId, wod);
            setPublishingId(null);
            if (res.success) {
                setPublishedWods(prev => new Set([...prev, wod.d]));
            }
        });
    }

    // ── Render: Config Panel ─────────────────────────────────────────────────

    if (!program && !generating) {
        return (
            <div className="space-y-6 animate-fade-in">
                {/* Hero banner */}
                <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-brand-red/90 to-red-800 p-6 sm:p-8 text-white">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-32 translate-x-32 pointer-events-none" />
                    <div className="relative space-y-3">
                        <div className="flex items-center gap-2 text-sm font-mono font-bold uppercase tracking-widest opacity-80">
                            <Sparkles className="w-4 h-4" /> RivalFit · Especialista IA en Programación
                        </div>
                        <h2 className="text-2xl sm:text-3xl font-heading font-black italic uppercase keep-white">
                            Programación Mensual
                        </h2>
                        <p className="text-sm sm:text-base opacity-90 max-w-xl keep-white">
                            Nuestro especialista en acondicionamiento físico diseña el programa completo del mes
                            para tu box — periodización profesional, tres niveles y objetivos claros para cada sesión.
                        </p>
                        <div className="flex flex-wrap gap-2 pt-1">
                            {['Periodización táctica', 'Biomecánica', '3 niveles', 'Fisioterapia deportiva'].map(tag => (
                                <span key={tag} className="text-[11px] font-bold uppercase tracking-wider bg-white/20 px-2.5 py-1 rounded-full keep-white">
                                    {tag}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Config card */}
                <div className="bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-6">
                    <h3 className="text-base font-black uppercase tracking-wider text-foreground">
                        Configura tu programa
                    </h3>

                    {/* Month & Year */}
                    <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Mes</label>
                            <select
                                value={selMonth}
                                onChange={e => setSelMonth(Number(e.target.value))}
                                className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:ring-2 focus:ring-brand-red/40 focus:border-brand-red outline-none"
                            >
                                {MONTHS.map((m, i) => (
                                    <option key={m} value={i + 1}>{m}</option>
                                ))}
                            </select>
                        </div>
                        <div className="space-y-2">
                            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Año</label>
                            <select
                                value={selYear}
                                onChange={e => setSelYear(Number(e.target.value))}
                                className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground focus:ring-2 focus:ring-brand-red/40 focus:border-brand-red outline-none"
                            >
                                {[CURRENT_YEAR, CURRENT_YEAR + 1].map(y => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {/* Disciplines */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            Disciplinas del centro
                        </label>
                        <div className="flex flex-wrap gap-2">
                            {DISCIPLINES.map(d => {
                                const active = selDisciplines.includes(d.id);
                                return (
                                    <button
                                        key={d.id}
                                        type="button"
                                        onClick={() => toggleDiscipline(d.id)}
                                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider border transition-all ${
                                            active
                                                ? 'bg-brand-red text-white keep-white border-brand-red'
                                                : 'bg-muted/40 text-muted-foreground border-border hover:border-brand-red/50'
                                        }`}
                                    >
                                        <span>{d.emoji}</span> {d.id}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    {/* Training days */}
                    <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                            Días de entrenamiento / semana
                        </label>
                        <div className="flex gap-2">
                            {[4, 5, 6].map(n => (
                                <button
                                    key={n}
                                    type="button"
                                    onClick={() => setTrainingDays(n)}
                                    className={`flex-1 py-2.5 rounded-xl text-sm font-black border transition-all ${
                                        trainingDays === n
                                            ? 'bg-brand-red text-white keep-white border-brand-red'
                                            : 'bg-muted/40 text-muted-foreground border-border hover:border-brand-red/50'
                                    }`}
                                >
                                    {n} días
                                    <div className="text-[10px] font-normal opacity-70">
                                        {n === 4 ? 'Lun-Jue' : n === 5 ? 'Lun-Vie' : 'Lun-Sáb'}
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Info note */}
                    <div className="flex items-start gap-3 p-3 bg-muted/30 rounded-xl border border-border text-sm text-muted-foreground">
                        <Info className="w-4 h-4 shrink-0 mt-0.5 text-brand-red" />
                        <span>
                            La generación puede tardar <strong className="text-foreground">15-30 segundos</strong>.
                            El especialista IA diseña cada sesión con objetivos técnicos, calentamientos específicos y tres niveles de intensidad.
                        </span>
                    </div>

                    {/* Error */}
                    {genError && (
                        <div className="flex items-start gap-3 p-3 bg-destructive/10 rounded-xl border border-destructive/30 text-sm text-destructive">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>{genError}</span>
                        </div>
                    )}

                    {/* CTA */}
                    <button
                        onClick={handleGenerate}
                        className="w-full py-4 rounded-xl bg-brand-red text-white keep-white font-black uppercase tracking-widest text-sm flex items-center justify-center gap-2 hover:bg-red-600 transition-colors shadow-lg shadow-brand-red/30"
                    >
                        <Sparkles className="w-5 h-5" />
                        Generar Programa {MONTHS[selMonth - 1]} {selYear}
                    </button>
                </div>
            </div>
        );
    }

    // ── Render: Loading ───────────────────────────────────────────────────────

    if (generating) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center p-6">
                <div className="text-center space-y-6 max-w-sm">
                    <div className="relative mx-auto w-20 h-20">
                        <div className="absolute inset-0 rounded-full bg-brand-red/20 animate-ping" />
                        <div className="relative w-20 h-20 rounded-full bg-brand-red/10 border border-brand-red/30 flex items-center justify-center text-brand-red">
                            <Dumbbell className="w-9 h-9" />
                        </div>
                    </div>
                    <div className="space-y-2">
                        <h3 className="text-xl font-heading font-black italic uppercase text-foreground">
                            Diseñando tu programa...
                        </h3>
                        <p className="text-sm text-muted-foreground">
                            Nuestro especialista IA está aplicando periodización táctica,
                            biomecánica y escalado de niveles para cada sesión de {MONTHS[selMonth - 1]}.
                        </p>
                    </div>
                    <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
                        <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-red" />
                        Esto puede tardar 15-30 segundos
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-left">
                        {['Periodización mensual', 'Calentamientos específicos', '3 niveles por sesión', 'Notas de coaching'].map(item => (
                            <div key={item} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                                <div className="w-1.5 h-1.5 rounded-full bg-brand-red animate-pulse" />
                                {item}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        );
    }

    // ── Render: Program Result ────────────────────────────────────────────────

    if (!program) return null;

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Program header */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
                <div className="bg-gradient-to-r from-brand-red/10 to-transparent border-b border-border p-5 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                        <div className="space-y-2">
                            <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-widest text-brand-red">
                                <Calendar className="w-3.5 h-3.5" /> {program.monthName}
                            </div>
                            <h2 className="text-xl sm:text-2xl font-heading font-black italic uppercase text-foreground">
                                {program.theme}
                            </h2>
                            <p className="text-sm text-muted-foreground max-w-2xl">{program.objective}</p>
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {program.disciplines.map(d => (
                                    <span key={d} className="text-[11px] font-bold uppercase tracking-wider bg-brand-red/10 text-brand-red border border-brand-red/20 px-2 py-0.5 rounded-full">
                                        {d}
                                    </span>
                                ))}
                                <span className="text-[11px] font-bold uppercase tracking-wider bg-muted/50 text-muted-foreground border border-border px-2 py-0.5 rounded-full">
                                    {program.trainingDays}d/semana
                                </span>
                            </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                            {saved ? (
                                <span className="flex items-center gap-1.5 text-xs font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-3 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Guardado
                                </span>
                            ) : (
                                <button
                                    onClick={handleSave}
                                    disabled={saving}
                                    className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground bg-muted/50 hover:bg-muted border border-border px-3 py-2 rounded-xl transition-colors disabled:opacity-50"
                                >
                                    {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Download className="w-3.5 h-3.5" />}
                                    Guardar
                                </button>
                            )}
                            <button
                                onClick={() => setProgram(null)}
                                className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-white keep-white bg-brand-red hover:bg-red-600 px-3 py-2 rounded-xl transition-colors"
                            >
                                <RefreshCw className="w-3.5 h-3.5" /> Nuevo mes
                            </button>
                        </div>
                    </div>
                </div>

                {/* Level selector (global) */}
                <div className="flex border-b border-border">
                    {(Object.entries(LEVEL_CONFIG) as [LevelKey, typeof LEVEL_CONFIG[LevelKey]][]).map(([key, cfg]) => (
                        <button
                            key={key}
                            onClick={() => setActiveLevel(key)}
                            className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 ${
                                activeLevel === key
                                    ? `${cfg.color} border-current`
                                    : 'text-muted-foreground border-transparent hover:text-foreground'
                            }`}
                        >
                            {cfg.dot} {cfg.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Weeks */}
            {program.weeks.map((week) => (
                <div key={week.num} className="space-y-3">
                    {/* Week header */}
                    <div className="flex items-center gap-3">
                        <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2">
                            <span className="text-xs font-mono font-black text-brand-red uppercase">S{week.num}</span>
                            <span className="text-xs font-bold text-muted-foreground">·</span>
                            <span className="text-xs font-bold text-foreground">{week.goal}</span>
                        </div>
                        {RPE_TIPS[week.num] && (
                            <span className="hidden sm:block text-[11px] text-muted-foreground italic">
                                {RPE_TIPS[week.num]}
                            </span>
                        )}
                    </div>

                    {/* WODs grid */}
                    <div className="space-y-2">
                        {week.wods.map((wod) => {
                            const isExpanded = expandedWod === wod.d;
                            const isPublished = publishedWods.has(wod.d);
                            const isPublishing = publishingId === wod.d;
                            const levelCfg = LEVEL_CONFIG[activeLevel];

                            return (
                                <div
                                    key={wod.d}
                                    className="bg-card border border-border rounded-xl overflow-hidden transition-all"
                                >
                                    {/* WOD header row — always visible */}
                                    <button
                                        type="button"
                                        onClick={() => setExpandedWod(isExpanded ? null : wod.d)}
                                        className="w-full flex items-center gap-3 p-4 text-left hover:bg-muted/30 transition-colors"
                                    >
                                        {/* Date badge */}
                                        <div className="shrink-0 w-11 h-11 rounded-xl bg-muted/50 border border-border flex flex-col items-center justify-center">
                                            <span className="text-[9px] font-mono font-black uppercase text-brand-red leading-none">
                                                {wod.day_name.slice(0, 3)}
                                            </span>
                                            <span className="text-sm font-heading font-black text-foreground">
                                                {new Date(wod.d).getDate()}
                                            </span>
                                        </div>

                                        {/* Info */}
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <span className="text-sm font-black uppercase tracking-wide text-foreground truncate">
                                                    {wod.title}
                                                </span>
                                            </div>
                                            <span className="text-xs text-muted-foreground">{wod.focus}</span>
                                        </div>

                                        {/* Right side */}
                                        <div className="flex items-center gap-2 shrink-0">
                                            {isPublished && (
                                                <span className="hidden sm:flex items-center gap-1 text-[11px] font-bold text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20 px-2 py-1 rounded-lg border border-emerald-200 dark:border-emerald-800">
                                                    <CheckCircle2 className="w-3 h-3" /> Publicado
                                                </span>
                                            )}
                                            {isExpanded
                                                ? <ChevronUp className="w-4 h-4 text-muted-foreground" />
                                                : <ChevronDown className="w-4 h-4 text-muted-foreground" />
                                            }
                                        </div>
                                    </button>

                                    {/* Expanded WOD detail */}
                                    {isExpanded && (
                                        <div className="border-t border-border">
                                            {/* Warmup */}
                                            <div className="p-4 border-b border-border/60 bg-muted/20">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <Clock className="w-3.5 h-3.5 text-amber-500" />
                                                    <span className="text-[11px] font-black uppercase tracking-wider text-amber-500">Calentamiento</span>
                                                </div>
                                                <p className="text-sm text-foreground leading-relaxed whitespace-pre-line">{wod.warmup}</p>
                                            </div>

                                            {/* Level content */}
                                            <div className="p-4 border-b border-border/60">
                                                <div className="flex items-center gap-2 mb-3">
                                                    <span className={`text-[11px] font-black uppercase tracking-wider ${levelCfg.color}`}>
                                                        {levelCfg.dot} {levelCfg.label}
                                                    </span>
                                                </div>
                                                <div className="bg-muted/30 rounded-xl p-3 border border-border/60">
                                                    <p className="text-sm text-foreground leading-relaxed whitespace-pre-line">
                                                        {wod[activeLevel]}
                                                    </p>
                                                </div>
                                                {/* Level switcher mini */}
                                                <div className="flex gap-1.5 mt-3">
                                                    {(Object.entries(LEVEL_CONFIG) as [LevelKey, typeof LEVEL_CONFIG[LevelKey]][]).map(([key, cfg]) => (
                                                        <button
                                                            key={key}
                                                            onClick={() => setActiveLevel(key)}
                                                            className={`flex-1 py-1.5 rounded-lg text-[11px] font-bold uppercase tracking-wider border transition-colors ${
                                                                activeLevel === key
                                                                    ? `${cfg.color} border-current bg-current/10`
                                                                    : 'text-muted-foreground border-border hover:border-muted-foreground'
                                                            }`}
                                                        >
                                                            {cfg.dot} {cfg.label.split(' ')[0]}
                                                        </button>
                                                    ))}
                                                </div>
                                            </div>

                                            {/* Coaching notes */}
                                            <div className="p-4 border-b border-border/60 bg-muted/10">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <BookOpen className="w-3.5 h-3.5 text-purple-500" />
                                                    <span className="text-[11px] font-black uppercase tracking-wider text-purple-500">Notas del Coach</span>
                                                </div>
                                                <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">{wod.notes}</p>
                                            </div>

                                            {/* Publish action */}
                                            <div className="p-4 flex items-center justify-between gap-3">
                                                <span className="text-xs text-muted-foreground">
                                                    {formatDate(wod.d)} · {wod.day_name}
                                                </span>
                                                <button
                                                    onClick={() => handlePublishWod(wod)}
                                                    disabled={isPublished || isPublishing}
                                                    className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-all ${
                                                        isPublished
                                                            ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 border border-emerald-200 dark:border-emerald-800 cursor-default'
                                                            : 'bg-brand-red text-white keep-white hover:bg-red-600 shadow-md shadow-brand-red/30 disabled:opacity-50'
                                                    }`}
                                                >
                                                    {isPublishing
                                                        ? <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Publicando...</>
                                                        : isPublished
                                                        ? <><CheckCircle2 className="w-3.5 h-3.5" /> Publicado en WODs</>
                                                        : <><Play className="w-3.5 h-3.5" /> Publicar como WOD</>
                                                    }
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            ))}

            {/* Summary footer */}
            <div className="grid grid-cols-3 gap-3">
                <div className="bg-card border border-border rounded-xl p-4 text-center">
                    <div className="text-2xl font-heading font-black text-brand-red">
                        {program.weeks.reduce((acc, w) => acc + w.wods.length, 0)}
                    </div>
                    <div className="text-xs text-muted-foreground font-bold uppercase tracking-wider mt-1">Sesiones</div>
                </div>
                <div className="bg-card border border-border rounded-xl p-4 text-center">
                    <div className="text-2xl font-heading font-black text-foreground">
                        {program.weeks.length}
                    </div>
                    <div className="text-xs text-muted-foreground font-bold uppercase tracking-wider mt-1">Semanas</div>
                </div>
                <div className="bg-card border border-border rounded-xl p-4 text-center">
                    <div className="text-2xl font-heading font-black text-emerald-500">
                        {publishedWods.size}
                    </div>
                    <div className="text-xs text-muted-foreground font-bold uppercase tracking-wider mt-1">Publicados</div>
                </div>
            </div>
        </div>
    );
}
