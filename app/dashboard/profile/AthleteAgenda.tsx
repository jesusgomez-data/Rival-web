'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import {
    Calendar,
    ChevronLeft,
    ChevronRight,
    Plus,
    Play,
    Check,
    CheckCircle2,
    Share2,
    Send,
    Trash2,
    X,
    Clock,
    Loader2,
    ArrowRight,
} from 'lucide-react';
import clsx from 'clsx';
import {
    getAthleteAgenda,
    addAgendaReminder,
    publishAgendaItemToFeed,
    type AgendaItem,
    type AgendaItemKind,
} from './agenda-actions';
import {
    completeScheduledWorkout,
    deleteScheduledWorkout,
} from '../training/actions';

const WEEKDAYS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

function toIsoDate(d: Date): string {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

export default function AthleteAgenda() {
    const todayIso = useMemo(() => toIsoDate(new Date()), []);

    const [items, setItems] = useState<AgendaItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [viewMode, setViewMode] = useState<'day' | 'upcoming'>('day');
    const [selectedDate, setSelectedDate] = useState<string>(todayIso);
    const [viewMonth, setViewMonth] = useState<Date>(() => {
        const now = new Date();
        return new Date(now.getFullYear(), now.getMonth(), 1);
    });

    // Add reminder modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [title, setTitle] = useState('');
    const [formDate, setFormDate] = useState<string>(todayIso);
    const [category, setCategory] = useState<'Entreno' | 'Competencia' | 'Recordatorio'>('Entreno');
    const [saving, setSaving] = useState(false);

    // Complete & Publish to Feed modal state
    const [publishItem, setPublishItem] = useState<AgendaItem | null>(null);
    const [publishNotes, setPublishNotes] = useState('');
    const [publishDuration, setPublishDuration] = useState<number>(60);
    const [publishIntensity, setPublishIntensity] = useState<'Suave' | 'Moderada' | 'Intensa' | 'RX'>('Intensa');
    const [publishing, setPublishing] = useState(false);
    const [publishError, setPublishError] = useState<string | null>(null);
    const [publishDone, setPublishDone] = useState(false);
    const [publishedIds, setPublishedIds] = useState<Set<string>>(() => new Set());

    const loadAgenda = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getAthleteAgenda();
            setItems(data || []);
        } catch (err) {
            console.error('[AthleteAgenda] load error:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadAgenda();
    }, [loadAgenda]);

    // Map YYYY-MM-DD -> AgendaItem[]
    const itemsByDate = useMemo(() => {
        const map: Record<string, AgendaItem[]> = {};
        for (const it of items) {
            if (!map[it.date]) map[it.date] = [];
            map[it.date].push(it);
        }
        return map;
    }, [items]);

    // Build calendar cells for current viewMonth (Monday-first grid)
    const calendarCells = useMemo(() => {
        const year = viewMonth.getFullYear();
        const month = viewMonth.getMonth();
        const firstDay = new Date(year, month, 1);
        const daysInMonth = new Date(year, month + 1, 0).getDate();
        // JS getDay(): 0=Sun..6=Sat -> convert to Monday=0..Sunday=6
        const leadingBlanks = (firstDay.getDay() + 6) % 7;

        const cells: Array<{ iso: string | null; day: number | null }> = [];
        for (let i = 0; i < leadingBlanks; i++) cells.push({ iso: null, day: null });
        for (let d = 1; d <= daysInMonth; d++) {
            cells.push({ iso: toIsoDate(new Date(year, month, d)), day: d });
        }
        return cells;
    }, [viewMonth]);

    const monthLabel = useMemo(() => {
        const str = viewMonth.toLocaleDateString('es-ES', { month: 'long', year: 'numeric' });
        return str.charAt(0).toUpperCase() + str.slice(1);
    }, [viewMonth]);

    const selectedDayLabel = useMemo(() => {
        const d = new Date(`${selectedDate}T00:00:00`);
        const str = d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
        return str.charAt(0).toUpperCase() + str.slice(1);
    }, [selectedDate]);

    const displayedItems = useMemo(() => {
        if (viewMode === 'upcoming') return items;
        return itemsByDate[selectedDate] || [];
    }, [viewMode, items, itemsByDate, selectedDate]);

    const openAddForSelected = () => {
        setFormDate(selectedDate >= todayIso ? selectedDate : todayIso);
        setTitle('');
        setModalOpen(true);
    };

    const handleAddReminder = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title.trim() || !formDate) return;
        setSaving(true);
        try {
            const res = await addAgendaReminder({ title: title.trim(), date: formDate, category });
            if (res.success) {
                setTitle('');
                setModalOpen(false);
                setSelectedDate(formDate);
                setViewMode('day');
                await loadAgenda();
            }
        } finally {
            setSaving(false);
        }
    };

    const openPublishModal = (item: AgendaItem) => {
        setPublishItem(item);
        setPublishNotes('');
        setPublishDuration(60);
        setPublishIntensity('Intensa');
        setPublishError(null);
        setPublishDone(false);
    };

    const handleComplete = async (item: AgendaItem) => {
        setItems((prev) =>
            prev.map((it) => (it.sourceId === item.sourceId ? { ...it, isCompleted: true } : it))
        );
        openPublishModal({ ...item, isCompleted: true });
        await completeScheduledWorkout(item.sourceId);
    };

    const handlePublishToFeed = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!publishItem || publishing) return;
        setPublishing(true);
        setPublishError(null);
        try {
            const res = await publishAgendaItemToFeed({
                title: publishItem.title,
                durationMinutes: publishDuration,
                intensity: publishIntensity,
                sportType: publishItem.workoutPayload?.sportType,
                notes: publishNotes,
                exercises: publishItem.workoutPayload?.exercises,
            });
            if ('error' in res && res.error) {
                setPublishError(res.error);
            } else {
                setPublishDone(true);
                setPublishedIds((prev) => {
                    const next = new Set(prev);
                    next.add(publishItem.id);
                    return next;
                });
            }
        } catch {
            setPublishError('No se pudo publicar en el feed. Inténtalo de nuevo.');
        } finally {
            setPublishing(false);
        }
    };

    const handleDelete = async (sourceId: string) => {
        setItems((prev) => prev.filter((it) => it.sourceId !== sourceId));
        await deleteScheduledWorkout(sourceId);
    };

    const kindLabel: Record<AgendaItemKind, string> = {
        box_class: 'CLASE EN BOX',
        coach_workout: 'COACH ONLINE',
        competition: 'COMPETICIÓN',
        reminder: 'RECORDATORIO',
    };

    return (
        <section className="space-y-4">
            {/* Editorial Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                    <h3 className="text-lg font-outfit font-black text-foreground italic uppercase tracking-tight flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-brand-red" />
                        Agenda del Atleta
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        Clases reservadas en boxes, sesiones del Coach Online, competiciones y recordatorios.
                    </p>
                </div>

                <button
                    type="button"
                    onClick={openAddForSelected}
                    style={{ color: '#ffffff' }}
                    className="dark-section px-3.5 py-2 rounded-lg bg-brand-red hover:bg-red-700 text-white font-mono font-bold text-[10px] uppercase tracking-widest flex items-center gap-1.5 transition-colors cursor-pointer active:scale-95 shrink-0"
                >
                    <Plus className="w-3.5 h-3.5" />
                    Agendar
                </button>
            </div>

            {/* Literal 2-Column Agenda: Monthly Calendar + Day Sheet */}
            <div className="bg-card border border-border rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                {/* LEFT: Monthly Calendar Grid (5 cols) */}
                <div className="lg:col-span-5 p-4 sm:p-5 border-b lg:border-b-0 lg:border-r border-border">
                    {/* Month Nav */}
                    <div className="flex items-center justify-between mb-4">
                        <span className="text-sm font-heading font-black uppercase tracking-wide text-foreground">
                            {monthLabel}
                        </span>
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => {
                                    const now = new Date();
                                    setViewMonth(new Date(now.getFullYear(), now.getMonth(), 1));
                                    setSelectedDate(todayIso);
                                    setViewMode('day');
                                }}
                                className="px-2 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                            >
                                Hoy
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() - 1, 1))}
                                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                                aria-label="Mes anterior"
                            >
                                <ChevronLeft className="w-4 h-4" />
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMonth((d) => new Date(d.getFullYear(), d.getMonth() + 1, 1))}
                                className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                                aria-label="Mes siguiente"
                            >
                                <ChevronRight className="w-4 h-4" />
                            </button>
                        </div>
                    </div>

                    {/* Weekday headers */}
                    <div className="grid grid-cols-7 gap-1 mb-1.5 text-center">
                        {WEEKDAYS.map((w) => (
                            <div key={w} className="text-[10px] font-mono font-bold text-muted-foreground py-1">
                                {w}
                            </div>
                        ))}
                    </div>

                    {/* Days grid */}
                    <div className="grid grid-cols-7 gap-1">
                        {calendarCells.map((cell, idx) => {
                            if (!cell.iso || cell.day === null) {
                                return <div key={`blank-${idx}`} className="h-10" />;
                            }
                            const dayEvents = itemsByDate[cell.iso] || [];
                            const isSelected = viewMode === 'day' && cell.iso === selectedDate;
                            const isToday = cell.iso === todayIso;
                            const hasRedEvent = dayEvents.some((e) => e.kind === 'box_class' || e.kind === 'coach_workout');
                            const hasOtherEvent = dayEvents.some((e) => e.kind === 'competition' || e.kind === 'reminder');

                            return (
                                <button
                                    key={cell.iso}
                                    type="button"
                                    onClick={() => {
                                        setSelectedDate(cell.iso!);
                                        setViewMode('day');
                                    }}
                                    style={{ color: isSelected ? '#ffffff' : undefined }}
                                    className={clsx(
                                        'h-10 rounded-lg flex flex-col items-center justify-center relative text-xs font-mono font-bold transition-colors cursor-pointer',
                                        isSelected
                                            ? 'dark-section bg-brand-red text-white'
                                            : isToday
                                                ? 'bg-muted text-foreground ring-1 ring-brand-red/60'
                                                : 'text-foreground hover:bg-muted/70'
                                    )}
                                >
                                    <span className="leading-none tabular-nums">{cell.day}</span>
                                    {dayEvents.length > 0 && (
                                        <span className="flex items-center gap-0.5 mt-1">
                                            {hasRedEvent && (
                                                <span className={clsx('w-1 h-1 rounded-full', isSelected ? 'bg-white' : 'bg-brand-red')} />
                                            )}
                                            {hasOtherEvent && (
                                                <span className={clsx('w-1 h-1 rounded-full', isSelected ? 'bg-white/80' : 'bg-foreground/60')} />
                                            )}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Minimal legend */}
                    <div className="mt-4 pt-3 border-t border-border flex items-center justify-between text-[10px] font-mono text-muted-foreground">
                        <div className="flex items-center gap-3">
                            <span className="inline-flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-brand-red" />
                                Entreno / Box
                            </span>
                            <span className="inline-flex items-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-foreground/60" />
                                Evento
                            </span>
                        </div>
                        <span className="tabular-nums">{items.length} agendados</span>
                    </div>
                </div>

                {/* RIGHT: Agenda Page / Schedule Sheet (7 cols) */}
                <div className="lg:col-span-7 flex flex-col min-h-[300px]">
                    {/* Sheet Header */}
                    <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-2 bg-muted/20">
                        <div>
                            <p className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-brand-red">
                                {viewMode === 'upcoming'
                                    ? 'PRÓXIMAS FECHAS'
                                    : selectedDate === todayIso
                                        ? 'HOY EN TU AGENDA'
                                        : 'DÍA SELECCIONADO'}
                            </p>
                            <h4 className="text-sm sm:text-base font-heading font-black uppercase tracking-tight text-foreground mt-0.5">
                                {viewMode === 'upcoming' ? `Todos los próximos (${items.length})` : selectedDayLabel}
                            </h4>
                        </div>

                        <div className="inline-flex rounded-lg border border-border bg-background p-0.5">
                            <button
                                type="button"
                                onClick={() => setViewMode('day')}
                                style={{ color: viewMode === 'day' ? '#ffffff' : undefined }}
                                className={clsx(
                                    'px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer',
                                    viewMode === 'day' ? 'dark-section bg-brand-red text-white' : 'text-muted-foreground hover:text-foreground'
                                )}
                            >
                                Día
                            </button>
                            <button
                                type="button"
                                onClick={() => setViewMode('upcoming')}
                                style={{ color: viewMode === 'upcoming' ? '#ffffff' : undefined }}
                                className={clsx(
                                    'px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer',
                                    viewMode === 'upcoming' ? 'dark-section bg-brand-red text-white' : 'text-muted-foreground hover:text-foreground'
                                )}
                            >
                                Próximos ({items.length})
                            </button>
                        </div>
                    </div>

                    {/* Sheet Body */}
                    <div className="flex-1 p-5 flex flex-col">
                        {loading ? (
                            <div className="flex-1 flex items-center justify-center gap-2 text-muted-foreground text-xs font-mono py-10">
                                <Loader2 className="w-4 h-4 animate-spin text-brand-red" />
                                Cargando agenda...
                            </div>
                        ) : displayedItems.length > 0 ? (
                            <div className="divide-y divide-border">
                                {displayedItems.map((item) => {
                                    const canManage = item.id.startsWith('sw-');
                                    const d = new Date(`${item.date}T00:00:00`);
                                    const shortDate = d.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' }).toUpperCase();

                                    return (
                                        <div
                                            key={item.id}
                                            className={clsx(
                                                'py-3.5 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3',
                                                item.isCompleted && 'opacity-55'
                                            )}
                                        >
                                            <div className="flex items-start gap-3 min-w-0">
                                                {/* Vertical architectural accent bar — zero generic pastel pills */}
                                                <div
                                                    className={clsx(
                                                        'w-0.5 self-stretch rounded-full shrink-0 mt-0.5',
                                                        item.kind === 'box_class' || item.kind === 'coach_workout'
                                                            ? 'bg-brand-red'
                                                            : 'bg-foreground/40'
                                                    )}
                                                />
                                                <div className="min-w-0">
                                                    <div className="flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-[0.14em] text-muted-foreground flex-wrap">
                                                        <span className={item.kind === 'box_class' || item.kind === 'coach_workout' ? 'text-brand-red' : 'text-foreground/75'}>
                                                            {kindLabel[item.kind]}
                                                        </span>
                                                        {viewMode === 'upcoming' && (
                                                            <span>· {item.date === todayIso ? 'HOY' : shortDate}</span>
                                                        )}
                                                        {item.time && (
                                                            <span className="inline-flex items-center gap-1 text-foreground">
                                                                · <Clock className="w-3 h-3" /> {item.time}
                                                            </span>
                                                        )}
                                                        {item.isCompleted && (
                                                            <span className="text-emerald-600 dark:text-emerald-400">· HECHO</span>
                                                        )}
                                                    </div>

                                                    <p className={clsx('text-sm font-heading font-bold text-foreground mt-0.5 truncate', item.isCompleted && 'line-through')}>
                                                        {item.title}
                                                    </p>

                                                    {item.subtitle && (
                                                        <p className="text-xs text-muted-foreground mt-0.5 truncate">
                                                            {item.subtitle}
                                                        </p>
                                                    )}
                                                </div>
                                            </div>

                                            {/* Row Actions */}
                                            <div className="flex items-center gap-1.5 shrink-0 pl-3.5 sm:pl-0">
                                                {item.workoutPayload && !item.isCompleted && (
                                                    <Link
                                                        href={`/dashboard/training/session?mode=scheduled&scheduledId=${item.sourceId}&workout=${encodeURIComponent(JSON.stringify(item.workoutPayload))}`}
                                                        style={{ color: '#ffffff' }}
                                                        className="dark-section inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-brand-red hover:bg-red-700 text-white text-[10px] font-mono font-bold uppercase tracking-wider transition-colors"
                                                    >
                                                        <Play className="w-3 h-3 fill-current" />
                                                        Iniciar
                                                    </Link>
                                                )}
                                                {canManage && !item.isCompleted && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleComplete(item)}
                                                        className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-emerald-600 dark:hover:text-emerald-400 border border-border transition-colors cursor-pointer"
                                                        title="Marcar completado"
                                                    >
                                                        <Check className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                                {canManage && item.isCompleted && !publishedIds.has(item.id) && (
                                                    <button
                                                        type="button"
                                                        onClick={() => openPublishModal(item)}
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground border border-border text-[10px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer"
                                                        title="Publicar entrenamiento en el feed"
                                                    >
                                                        <Share2 className="w-3 h-3" />
                                                        Publicar
                                                    </button>
                                                )}
                                                {canManage && publishedIds.has(item.id) && (
                                                    <span className="px-2 py-1 text-[10px] font-mono font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
                                                        En Feed
                                                    </span>
                                                )}
                                                {canManage && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(item.sourceId)}
                                                        className="p-1.5 rounded-lg hover:bg-muted text-muted-foreground hover:text-red-500 border border-border transition-colors cursor-pointer"
                                                        title="Eliminar de la agenda"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-center py-8 space-y-3">
                                <p className="text-xs font-medium text-muted-foreground">
                                    Sin actividades agendadas para este día.
                                </p>
                                <div className="flex flex-wrap items-center justify-center gap-2">
                                    <button
                                        type="button"
                                        onClick={openAddForSelected}
                                        className="px-3 py-1.5 rounded-lg bg-muted hover:bg-muted/80 border border-border text-foreground text-[10px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer"
                                    >
                                        + Agendar este día
                                    </button>
                                    <Link
                                        href="/dashboard/coach"
                                        className="px-3 py-1.5 rounded-lg bg-background hover:bg-muted border border-border text-muted-foreground hover:text-foreground text-[10px] font-mono font-bold uppercase tracking-wider transition-colors"
                                    >
                                        Pedir entreno al Coach →
                                    </Link>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Add Reminder Modal */}
            {modalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm" onClick={() => setModalOpen(false)}>
                    <div
                        className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-4 text-foreground"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between border-b border-border pb-3">
                            <h4 className="text-sm font-heading font-black italic uppercase tracking-wide flex items-center gap-2">
                                <Calendar className="w-4 h-4 text-brand-red" />
                                Agendar en mi calendario
                            </h4>
                            <button
                                type="button"
                                onClick={() => setModalOpen(false)}
                                className="p-1 text-muted-foreground hover:text-foreground cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={handleAddReminder} className="space-y-4">
                            <div>
                                <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground mb-1.5">
                                    Tipo
                                </label>
                                <div className="grid grid-cols-3 gap-2">
                                    {(['Entreno', 'Competencia', 'Recordatorio'] as const).map((cat) => (
                                        <button
                                            key={cat}
                                            type="button"
                                            onClick={() => setCategory(cat)}
                                            style={{ color: category === cat ? '#ffffff' : undefined }}
                                            className={clsx(
                                                'py-2 rounded-lg text-[10px] font-mono font-bold uppercase tracking-wider border transition-colors cursor-pointer',
                                                category === cat
                                                    ? 'dark-section bg-brand-red border-brand-red text-white'
                                                    : 'bg-background border-border text-muted-foreground hover:text-foreground'
                                            )}
                                        >
                                            {cat}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div>
                                <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground mb-1.5">
                                    Título
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={title}
                                    onChange={(e) => setTitle(e.target.value)}
                                    placeholder="Ej. Hyrox Madrid, Sesión Piernas 18:00, Revisión Fisio..."
                                    className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-brand-red"
                                />
                            </div>

                            <div>
                                <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground mb-1.5">
                                    Fecha
                                </label>
                                <input
                                    type="date"
                                    required
                                    value={formDate}
                                    min={todayIso}
                                    onChange={(e) => setFormDate(e.target.value)}
                                    className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-brand-red dark:[color-scheme:dark]"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-3 border-t border-border">
                                <button
                                    type="button"
                                    onClick={() => setModalOpen(false)}
                                    className="px-4 py-2 rounded-lg text-xs font-mono font-bold uppercase text-muted-foreground hover:bg-muted cursor-pointer"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving || !title.trim()}
                                    style={{ color: '#ffffff' }}
                                    className="dark-section px-5 py-2 rounded-lg bg-brand-red hover:bg-red-700 disabled:opacity-50 text-white text-xs font-mono font-bold uppercase tracking-wider cursor-pointer"
                                >
                                    {saving ? 'Guardando...' : 'Guardar'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Complete & Publish to Feed Modal */}
            {publishItem && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
                    onClick={() => !publishing && setPublishItem(null)}
                >
                    <div
                        className="w-full max-w-md bg-card border border-border rounded-2xl p-6 shadow-2xl space-y-5 text-foreground"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-start justify-between gap-3 border-b border-border pb-3.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                <div className="min-w-0">
                                    <p className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-emerald-600 dark:text-emerald-400">
                                        Sesión completada
                                    </p>
                                    <h4 className="text-sm font-heading font-black uppercase tracking-tight text-foreground truncate">
                                        {publishItem.title}
                                    </h4>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => !publishing && setPublishItem(null)}
                                className="p-1 text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                                aria-label="Cerrar"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {publishDone ? (
                            <div className="space-y-4 py-2">
                                <div className="p-4 rounded-xl bg-muted/50 border border-border space-y-1">
                                    <p className="text-sm font-heading font-bold text-foreground">
                                        Entrenamiento publicado en el Feed
                                    </p>
                                    <p className="text-xs text-muted-foreground">
                                        Tu comunidad ya puede ver tu sesión completada y tus bloques de trabajo.
                                    </p>
                                </div>
                                <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
                                    <button
                                        type="button"
                                        onClick={() => setPublishItem(null)}
                                        className="px-4 py-2 rounded-lg text-xs font-mono font-bold uppercase text-muted-foreground hover:bg-muted cursor-pointer"
                                    >
                                        Seguir en Agenda
                                    </button>
                                    <Link
                                        href="/dashboard"
                                        style={{ color: '#ffffff' }}
                                        className="dark-section inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-red hover:bg-red-700 text-white text-xs font-mono font-bold uppercase tracking-wider transition-colors"
                                    >
                                        Ver en el Feed
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </Link>
                                </div>
                            </div>
                        ) : (
                            <form onSubmit={handlePublishToFeed} className="space-y-4">
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                    ¿Quieres compartir este entrenamiento en el Feed de RivalFit para registrar tu progreso con la comunidad?
                                </p>

                                {/* Compact preview of exercises if present */}
                                {publishItem.workoutPayload && publishItem.workoutPayload.exercises.length > 0 && (
                                    <div className="rounded-xl bg-muted/40 border border-border px-3.5 py-2.5 space-y-1">
                                        <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                                            Resumen ({publishItem.workoutPayload.exercises.length} ejercicios)
                                        </p>
                                        <ul className="space-y-0.5 text-xs text-foreground">
                                            {publishItem.workoutPayload.exercises.slice(0, 4).map((ex: any, i: number) => (
                                                <li key={i} className="truncate font-medium">
                                                    <span className="text-brand-red mr-1.5">·</span>
                                                    {ex.name}
                                                    {ex.sets || ex.reps ? (
                                                        <span className="text-muted-foreground font-mono text-[11px] ml-1.5">
                                                            {ex.sets && ex.sets !== '---' ? `${ex.sets}×` : ''}{ex.reps || ''}
                                                        </span>
                                                    ) : null}
                                                </li>
                                            ))}
                                            {publishItem.workoutPayload.exercises.length > 4 && (
                                                <li className="text-[11px] font-mono text-muted-foreground pl-3">
                                                    +{publishItem.workoutPayload.exercises.length - 4} ejercicios más
                                                </li>
                                            )}
                                        </ul>
                                    </div>
                                )}

                                {/* Duration + Intensity */}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground mb-1.5">
                                            Duración (min)
                                        </label>
                                        <div className="grid grid-cols-4 gap-1">
                                            {[45, 60, 75, 90].map((min) => (
                                                <button
                                                    key={min}
                                                    type="button"
                                                    onClick={() => setPublishDuration(min)}
                                                    style={{ color: publishDuration === min ? '#ffffff' : undefined }}
                                                    className={clsx(
                                                        'py-1.5 rounded-lg text-[11px] font-mono font-bold border transition-colors cursor-pointer tabular-nums',
                                                        publishDuration === min
                                                            ? 'dark-section bg-brand-red border-brand-red text-white'
                                                            : 'bg-background border-border text-muted-foreground hover:text-foreground'
                                                    )}
                                                >
                                                    {min}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <div>
                                        <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground mb-1.5">
                                            Intensidad
                                        </label>
                                        <div className="grid grid-cols-2 gap-1">
                                            {(['Suave', 'Moderada', 'Intensa', 'RX'] as const).map((lvl) => (
                                                <button
                                                    key={lvl}
                                                    type="button"
                                                    onClick={() => setPublishIntensity(lvl)}
                                                    style={{ color: publishIntensity === lvl ? '#ffffff' : undefined }}
                                                    className={clsx(
                                                        'py-1.5 rounded-lg text-[10px] font-mono font-bold uppercase border transition-colors cursor-pointer',
                                                        publishIntensity === lvl
                                                            ? 'dark-section bg-brand-red border-brand-red text-white'
                                                            : 'bg-background border-border text-muted-foreground hover:text-foreground'
                                                    )}
                                                >
                                                    {lvl}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground mb-1.5">
                                        Nota o sensaciones (opcional)
                                    </label>
                                    <textarea
                                        rows={2}
                                        value={publishNotes}
                                        onChange={(e) => setPublishNotes(e.target.value)}
                                        placeholder="Ej. Buenas sensaciones en press banca, subí peso en la última serie..."
                                        className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:border-brand-red resize-none"
                                    />
                                </div>

                                {publishError && (
                                    <p className="text-xs text-red-500 font-medium">{publishError}</p>
                                )}

                                <div className="flex items-center justify-end gap-2 pt-3 border-t border-border">
                                    <button
                                        type="button"
                                        disabled={publishing}
                                        onClick={() => setPublishItem(null)}
                                        className="px-4 py-2 rounded-lg text-xs font-mono font-bold uppercase text-muted-foreground hover:bg-muted cursor-pointer"
                                    >
                                        Solo completar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={publishing}
                                        style={{ color: '#ffffff' }}
                                        className="dark-section inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-red hover:bg-red-700 disabled:opacity-50 text-white text-xs font-mono font-bold uppercase tracking-wider cursor-pointer transition-colors"
                                    >
                                        {publishing ? (
                                            <>
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                Publicando...
                                            </>
                                        ) : (
                                            <>
                                                <Send className="w-3.5 h-3.5" />
                                                Publicar en el Feed
                                            </>
                                        )}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}
        </section>
    );
}
