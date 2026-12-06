'use client';

import { useState, useMemo, useTransition, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import {
    Search, MapPin, ExternalLink, Trophy, Filter, Plus,
    Users, Calendar, Loader2, X, Trash2, Pencil, Check, Clock
} from 'lucide-react';
import {
    Competition,
    COMPETITION_FILTER_ORDER,
    COMPETITION_SPORT_META,
    CompetitionSportType,
    getCompetitionTypeLabel,
} from './data';
import Image from 'next/image';
import Link from 'next/link';
import clsx from 'clsx';
import { motion, AnimatePresence } from 'framer-motion';
import EventRegistrationModal from './EventRegistrationModal';
import EventRequestsModal from './EventRequestsModal';
import { createCompetition, deleteCompetition, updateCompetition } from './actions';
import { showToast } from '@/components/GlobalToast';

interface DbCompetition {
    id: string;
    title: string;
    description?: string;
    type: string;
    date: string;
    location?: string;
    image_url?: string;
    status: string;
    max_participants?: number;
    registration_deadline?: string;
    registration_url?: string;
    organizer?: { full_name: string; username: string; avatar_url?: string };
    _count?: Array<{ count: number }>;
}

interface Props {
    staticCompetitions: Competition[];
    dbCompetitions: DbCompetition[];
    isAdmin: boolean;
}

function getDaysUntilLabel(dateStr: string): string {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const target = new Date(dateStr);
    target.setHours(0, 0, 0, 0);
    const diffDays = Math.round((target.getTime() - now.getTime()) / 86400000);
    if (diffDays <= 0) return 'Hoy';
    if (diffDays === 1) return 'Mañana';
    if (diffDays <= 30) return `En ${diffDays} días`;
    const months = Math.round(diffDays / 30);
    return `En ${months} mes${months !== 1 ? 'es' : ''}`;
}

function StatusBadge({ status }: { status: string }) {
    if (status === 'open') {
        return (
            <span className="text-[9px] font-mono font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 px-2.5 py-0.5 rounded-md backdrop-blur-md">
                Abierto
            </span>
        );
    }
    if (status === 'closed') {
        return (
            <span className="text-[9px] font-mono font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-400/30 px-2.5 py-0.5 rounded-md backdrop-blur-md">
                Cerrado
            </span>
        );
    }
    return (
        <span className="text-[9px] font-mono font-bold uppercase tracking-wider bg-brand-red/20 text-red-300 border border-brand-red/30 px-2.5 py-0.5 rounded-md backdrop-blur-md">
            Finalizado
        </span>
    );
}

// ─── Create / Edit Competition Modal ──────────────────────────────────────────

function CreateCompetitionModal({
    onClose,
    onCreated,
    initialData,
}: {
    onClose: () => void;
    onCreated: () => void;
    initialData?: DbCompetition;
}) {
    const [isPending, startTransition] = useTransition();
    const [error, setError] = useState('');
    const [form, setForm] = useState({
        title: initialData?.title || '',
        description: initialData?.description || '',
        type: initialData?.type || 'CROSSFIT',
        date: initialData?.date ? new Date(initialData.date).toISOString().slice(0, 16) : '',
        location: initialData?.location || '',
        image_url: initialData?.image_url || '',
        status: initialData?.status || 'open',
        max_participants: initialData?.max_participants?.toString() || '',
        registration_deadline: initialData?.registration_deadline
            ? new Date(initialData.registration_deadline).toISOString().slice(0, 16)
            : '',
        registration_url: initialData?.registration_url || '',
    });

    const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!form.title.trim() || !form.date) {
            setError('Título y fecha son obligatorios.');
            return;
        }
        startTransition(async () => {
            try {
                const dataToSubmit = {
                    title: form.title.trim(),
                    description: form.description.trim(),
                    type: form.type,
                    date: form.date,
                    location: form.location.trim(),
                    image_url: form.image_url.trim() || undefined,
                    status: form.status,
                    max_participants: form.max_participants ? parseInt(form.max_participants, 10) : undefined,
                    registration_deadline: form.registration_deadline || undefined,
                    registration_url: form.registration_url.trim() || undefined,
                };
                if (initialData) {
                    await updateCompetition(initialData.id, dataToSubmit);
                } else {
                    await createCompetition(dataToSubmit);
                }
                onCreated();
                onClose();
            } catch (err: any) {
                setError(err.message || 'Error al guardar la competición.');
            }
        });
    };

    const inputCls =
        'w-full bg-background border border-border rounded-xl py-2.5 px-3.5 text-foreground text-sm placeholder:text-muted-foreground focus:outline-none focus:border-brand-red transition-colors';
    const labelCls = 'block text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-widest mb-1';

    return (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4">
            <div className="bg-card border border-border rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl animate-in zoom-in-95 duration-150">
                <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-border">
                    <h2 className="text-lg font-heading font-black text-foreground italic uppercase">
                        {initialData ? 'Editar Competición' : 'Nueva Competición'}
                    </h2>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-2 rounded-xl bg-muted/60 text-muted-foreground hover:text-foreground transition-colors"
                        aria-label="Cerrar"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4">
                    <div>
                        <label className={labelCls}>Título *</label>
                        <input
                            className={inputCls}
                            placeholder="Nombre de la competición"
                            value={form.title}
                            onChange={(e) => set('title', e.target.value)}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className={labelCls}>Disciplina</label>
                            <select className={inputCls} value={form.type} onChange={(e) => set('type', e.target.value)}>
                                {(Object.keys(COMPETITION_SPORT_META) as CompetitionSportType[]).map((key) => (
                                    <option key={key} value={key}>
                                        {COMPETITION_SPORT_META[key].label}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <div>
                            <label className={labelCls}>Estado</label>
                            <select className={inputCls} value={form.status} onChange={(e) => set('status', e.target.value)}>
                                <option value="open">Abierto</option>
                                <option value="closed">Cerrado</option>
                            </select>
                        </div>
                    </div>
                    <div>
                        <label className={labelCls}>Fecha y hora *</label>
                        <input
                            type="datetime-local"
                            className={inputCls}
                            value={form.date}
                            onChange={(e) => set('date', e.target.value)}
                        />
                    </div>
                    <div>
                        <label className={labelCls}>Ubicación</label>
                        <input
                            className={inputCls}
                            placeholder="Ciudad, País"
                            value={form.location}
                            onChange={(e) => set('location', e.target.value)}
                        />
                    </div>
                    <div>
                        <label className={labelCls}>URL de imagen</label>
                        <input
                            className={inputCls}
                            placeholder="https://..."
                            value={form.image_url}
                            onChange={(e) => set('image_url', e.target.value)}
                        />
                    </div>
                    <div>
                        <label className={labelCls}>Enlace de inscripción externa</label>
                        <input
                            className={inputCls}
                            placeholder="https://..."
                            value={form.registration_url}
                            onChange={(e) => set('registration_url', e.target.value)}
                        />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label className={labelCls}>Máx. participantes</label>
                            <input
                                type="number"
                                min="1"
                                className={inputCls}
                                placeholder="Ilimitado"
                                value={form.max_participants}
                                onChange={(e) => set('max_participants', e.target.value)}
                            />
                        </div>
                        <div>
                            <label className={labelCls}>Límite inscripción</label>
                            <input
                                type="datetime-local"
                                className={inputCls}
                                value={form.registration_deadline}
                                onChange={(e) => set('registration_deadline', e.target.value)}
                            />
                        </div>
                    </div>
                    <div>
                        <label className={labelCls}>Descripción</label>
                        <textarea
                            className={clsx(inputCls, 'resize-none h-24')}
                            placeholder="Describe el formato, categorías y detalles..."
                            value={form.description}
                            onChange={(e) => set('description', e.target.value)}
                        />
                    </div>
                    {error && <p className="text-xs text-red-500 font-bold">{error}</p>}
                    <button
                        type="submit"
                        disabled={isPending}
                        className="w-full bg-brand-red hover:bg-red-600 text-white py-3.5 rounded-xl font-black text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                    >
                        {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                        {isPending ? 'Guardando...' : initialData ? 'Actualizar Competición' : 'Crear Competición'}
                    </button>
                </form>
            </div>
        </div>
    );
}

// ─── Unified Competition Card ─────────────────────────────────────────────────

function CompetitionCard({
    title,
    type,
    date,
    location,
    organizer,
    description,
    imageUrl,
    status,
    participantCount,
    isFeatured,
    externalUrl,
    internalHref,
    isAdmin,
    onEdit,
    onDelete,
}: {
    title: string;
    type: string;
    date: string;
    location?: string;
    organizer?: string;
    description?: string;
    imageUrl?: string;
    status?: string;
    participantCount?: number;
    isFeatured?: boolean;
    externalUrl?: string;
    internalHref?: string;
    isAdmin?: boolean;
    onEdit?: () => void;
    onDelete?: () => void;
}) {
    const dateObj = new Date(date);
    const [confirmDelete, setConfirmDelete] = useState(false);

    return (
        <motion.article
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="group bg-card border border-border rounded-2xl overflow-hidden hover:border-brand-red/40 transition-all shadow-sm hover:shadow-xl flex flex-col"
        >
            {/* Cover */}
            <div className="h-44 relative overflow-hidden bg-zinc-900">
                {imageUrl ? (
                    <Image
                        src={imageUrl}
                        alt={title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                ) : (
                    <div className="absolute inset-0 bg-gradient-to-br from-brand-red/40 via-zinc-900 to-black" />
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-black/20" />

                {/* Top badges */}
                <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5">
                    {status ? (
                        <StatusBadge status={status} />
                    ) : isFeatured ? (
                        <span className="text-[9px] font-mono font-bold uppercase tracking-wider bg-brand-red text-white px-2.5 py-0.5 rounded-md shadow-sm">
                            Destacado
                        </span>
                    ) : null}
                    <span className="text-[9px] font-mono font-bold uppercase tracking-wider bg-black/70 text-white/90 border border-white/15 px-2.5 py-0.5 rounded-md backdrop-blur-md">
                        {getCompetitionTypeLabel(type)}
                    </span>
                </div>

                {/* Date chip */}
                <div className="absolute top-3 right-3 z-10 bg-black/75 backdrop-blur-md text-white border border-white/15 px-2.5 py-1 rounded-xl flex flex-col items-center min-w-[46px]">
                    <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-brand-red leading-none">
                        {dateObj.toLocaleDateString('es-ES', { month: 'short' }).replace('.', '')}
                    </span>
                    <span className="text-lg font-heading font-black leading-tight tabular-nums">
                        {dateObj.getDate()}
                    </span>
                </div>

                {/* Countdown + participants at bottom of image */}
                <div className="absolute bottom-3 left-3 right-3 z-10 flex items-center justify-between gap-2 text-[10px] font-mono text-white/90">
                    <span className="inline-flex items-center gap-1 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded-md border border-white/10">
                        <Clock className="w-3 h-3 text-brand-red" />
                        {getDaysUntilLabel(date)}
                    </span>
                    {typeof participantCount === 'number' && (
                        <span className="inline-flex items-center gap-1 bg-black/60 backdrop-blur-sm px-2 py-0.5 rounded-md border border-white/10">
                            <Users className="w-3 h-3" />
                            {participantCount}
                        </span>
                    )}
                </div>
            </div>

            {/* Body */}
            <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-heading text-lg font-black italic uppercase leading-snug text-foreground group-hover:text-brand-red transition-colors line-clamp-2">
                    {title}
                </h3>

                {organizer && (
                    <p className="text-[11px] font-mono font-bold text-brand-red uppercase tracking-wider mt-1 truncate">
                        {organizer}
                    </p>
                )}

                {location && (
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-2.5">
                        <MapPin className="w-3.5 h-3.5 text-brand-red/80 shrink-0" />
                        <span className="truncate">{location}</span>
                    </div>
                )}

                {description && (
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed mt-2">
                        {description}
                    </p>
                )}

                <div className="mt-auto pt-4 space-y-2">
                    {externalUrl ? (
                        <a
                            href={externalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="w-full bg-brand-red hover:bg-red-600 text-white py-2.5 rounded-xl font-black text-[11px] uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-sm"
                        >
                            <span>Ver e Inscribirse</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                    ) : internalHref ? (
                        <Link
                            href={internalHref}
                            className="w-full bg-brand-red hover:bg-red-600 text-white py-2.5 rounded-xl font-black text-[11px] uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-sm"
                        >
                            <span>Ver Competición</span>
                            <Trophy className="w-3.5 h-3.5" />
                        </Link>
                    ) : null}

                    {isAdmin && (onEdit || onDelete) && (
                        <div className="flex items-center gap-2 pt-1">
                            {onEdit && (
                                <button
                                    type="button"
                                    onClick={onEdit}
                                    className="flex-1 bg-muted/60 hover:bg-muted border border-border text-foreground py-2 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all flex items-center justify-center gap-1.5"
                                >
                                    <Pencil className="w-3 h-3" /> Editar
                                </button>
                            )}
                            {onDelete &&
                                (confirmDelete ? (
                                    <div className="flex-1 flex items-center justify-center gap-1.5 bg-red-500/10 border border-red-500/30 rounded-xl py-1.5 px-2">
                                        <span className="text-[9px] font-black uppercase text-red-500">¿Borrar?</span>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setConfirmDelete(false);
                                                onDelete();
                                            }}
                                            className="p-0.5 text-red-500 hover:text-red-400"
                                            aria-label="Confirmar"
                                        >
                                            <Check className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setConfirmDelete(false)}
                                            className="p-0.5 text-muted-foreground hover:text-foreground"
                                            aria-label="Cancelar"
                                        >
                                            <X className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setConfirmDelete(true)}
                                        className="flex-1 bg-red-500/10 border border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white py-2 rounded-xl font-black text-[10px] uppercase tracking-wider transition-all flex items-center justify-center gap-1.5"
                                    >
                                        <Trash2 className="w-3 h-3" /> Borrar
                                    </button>
                                ))}
                        </div>
                    )}
                </div>
            </div>
        </motion.article>
    );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

export default function CompetitionsClient({ staticCompetitions, dbCompetitions, isAdmin }: Props) {
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedType, setSelectedType] = useState<string>('ALL');
    const [showCreate, setShowCreate] = useState(false);
    const [showRequests, setShowRequests] = useState(false);
    const [editingComp, setEditingComp] = useState<DbCompetition | null>(null);
    const [hiddenStaticIds, setHiddenStaticIds] = useState<string[]>([]);
    const searchParams = useSearchParams();
    const [, startTransition] = useTransition();

    useEffect(() => {
        if (searchParams.get('new') === 'true') setShowCreate(true);
    }, [searchParams]);

    // Rollover automático de eventos anuales al próximo ciclo futuro
    const upcomingStatic = useMemo(() => {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return staticCompetitions
            .filter((c) => !hiddenStaticIds.includes(c.id))
            .map((comp) => {
                const compDate = new Date(comp.date);
                while (compDate < today) {
                    compDate.setFullYear(compDate.getFullYear() + 1);
                }
                return {
                    ...comp,
                    date: compDate.toISOString().split('T')[0],
                };
            })
            .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    }, [staticCompetitions, hiddenStaticIds]);

    // Contadores por disciplina (combinando BD + calendario oficial)
    const countBySport = useMemo(() => {
        const map: Record<string, number> = { ALL: dbCompetitions.length + upcomingStatic.length };
        for (const c of dbCompetitions) {
            const k = (c.type || 'OTHER').toUpperCase();
            map[k] = (map[k] || 0) + 1;
        }
        for (const c of upcomingStatic) {
            const k = (c.type || 'OTHER').toUpperCase();
            map[k] = (map[k] || 0) + 1;
        }
        return map;
    }, [dbCompetitions, upcomingStatic]);

    const filteredDb = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return dbCompetitions.filter((comp) => {
            const matchesSearch =
                !q ||
                comp.title.toLowerCase().includes(q) ||
                (comp.location || '').toLowerCase().includes(q) ||
                getCompetitionTypeLabel(comp.type).toLowerCase().includes(q);
            const matchesType = selectedType === 'ALL' || (comp.type || 'OTHER').toUpperCase() === selectedType;
            return matchesSearch && matchesType;
        });
    }, [searchTerm, selectedType, dbCompetitions]);

    const filteredStatic = useMemo(() => {
        const q = searchTerm.trim().toLowerCase();
        return upcomingStatic.filter((comp) => {
            const matchesSearch =
                !q ||
                comp.name.toLowerCase().includes(q) ||
                comp.location.toLowerCase().includes(q) ||
                comp.organizer.toLowerCase().includes(q) ||
                getCompetitionTypeLabel(comp.type).toLowerCase().includes(q);
            const matchesType = selectedType === 'ALL' || comp.type === selectedType;
            return matchesSearch && matchesType;
        });
    }, [searchTerm, selectedType, upcomingStatic]);

    const totalVisible = filteredDb.length + filteredStatic.length;

    return (
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-6 space-y-6 animate-in fade-in duration-300">
            {/* Create / Edit modal */}
            {(showCreate || editingComp) && (
                <CreateCompetitionModal
                    initialData={editingComp || undefined}
                    onClose={() => {
                        setShowCreate(false);
                        setEditingComp(null);
                    }}
                    onCreated={() =>
                        showToast(editingComp ? 'Competición actualizada.' : 'Competición creada correctamente.', 'success')
                    }
                />
            )}

            {/* Admin Requests modal */}
            <EventRequestsModal open={showRequests} onClose={() => setShowRequests(false)} />

            {/* ── Header ── */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                    <h1 className="text-3xl sm:text-4xl font-heading font-black text-foreground tracking-tight uppercase italic leading-none">
                        PRÓXIMAS <span className="text-brand-red">COMPETICIONES</span>
                    </h1>
                    <p className="text-muted-foreground mt-1.5 text-xs sm:text-sm max-w-2xl">
                        Calendario multideporte actualizado: CrossFit, HYROX, Triatlón, Maratones, Pádel, Fútbol, Béisbol, Voleibol, Ciclismo y más.
                    </p>
                </div>

                {isAdmin && (
                    <div className="flex flex-wrap gap-2 w-full md:w-auto">
                        <button
                            type="button"
                            onClick={() => setShowRequests(true)}
                            className="flex-1 md:flex-none px-4 py-2.5 rounded-xl bg-card border border-border text-foreground hover:border-brand-red/40 font-black text-[11px] uppercase tracking-wider transition-all"
                        >
                            Solicitudes
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowCreate(true)}
                            className="flex-1 md:flex-none flex items-center justify-center gap-1.5 bg-brand-red hover:bg-red-600 text-white px-5 py-2.5 rounded-xl font-black text-[11px] uppercase tracking-widest transition-all shadow-md"
                        >
                            <Plus className="w-4 h-4" /> Nueva Competición
                        </button>
                    </div>
                )}
            </div>

            {/* ── Barra de Búsqueda + Filtros Multideporte ── */}
            <div className="space-y-3 bg-card border border-border rounded-2xl p-3.5 sm:p-4">
                <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                    <div className="relative flex-1">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground w-4 h-4 pointer-events-none" />
                        <input
                            type="text"
                            placeholder="Buscar por nombre, deporte o ciudad (ej: Madrid, Pádel, Maratón...)"
                            className="w-full bg-background border border-border rounded-xl py-2.5 pl-10 pr-9 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-red transition-colors text-sm"
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => setSearchTerm('')}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                aria-label="Limpiar búsqueda"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        )}
                    </div>
                    <span className="text-[11px] font-mono font-bold uppercase text-muted-foreground shrink-0">
                        {totalVisible} evento{totalVisible !== 1 ? 's' : ''} próximo{totalVisible !== 1 ? 's' : ''}
                    </span>
                </div>

                {/* Pills multideporte */}
                <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {COMPETITION_FILTER_ORDER.map((type) => {
                        const count = countBySport[type] || 0;
                        const active = selectedType === type;
                        const label = type === 'ALL' ? 'Todos' : COMPETITION_SPORT_META[type].shortLabel;
                        return (
                            <button
                                key={type}
                                type="button"
                                onClick={() => setSelectedType(type)}
                                className={clsx(
                                    'px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider whitespace-nowrap transition-all border flex items-center gap-1.5 shrink-0',
                                    active
                                        ? 'bg-brand-red text-white border-brand-red shadow-sm'
                                        : 'bg-background text-muted-foreground border-border hover:text-foreground hover:border-brand-red/35'
                                )}
                            >
                                <span>{label}</span>
                                <span
                                    className={clsx(
                                        'font-mono text-[9px] px-1.5 py-0.5 rounded',
                                        active ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground'
                                    )}
                                >
                                    {count}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* ── Competiciones de la Comunidad (BD) ── */}
            {filteredDb.length > 0 && (
                <section className="space-y-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                            <h2 className="font-heading text-xs sm:text-sm font-black text-foreground uppercase tracking-widest">
                                Competiciones de la Comunidad
                            </h2>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-muted-foreground">
                            {filteredDb.length}
                        </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                        <AnimatePresence>
                            {filteredDb.map((comp) => (
                                <CompetitionCard
                                    key={comp.id}
                                    title={comp.title}
                                    type={comp.type}
                                    date={comp.date}
                                    location={comp.location}
                                    organizer={comp.organizer ? `@${comp.organizer.username}` : undefined}
                                    description={comp.description}
                                    imageUrl={comp.image_url}
                                    status={comp.status}
                                    participantCount={comp._count?.[0]?.count ?? 0}
                                    externalUrl={comp.registration_url}
                                    internalHref={`/dashboard/competitions/${comp.id}`}
                                    isAdmin={isAdmin}
                                    onEdit={() => setEditingComp(comp)}
                                    onDelete={() => {
                                        startTransition(async () => {
                                            try {
                                                await deleteCompetition(comp.id);
                                                showToast('Competición eliminada.', 'info');
                                            } catch (e: any) {
                                                showToast(e.message || 'Error al eliminar', 'error');
                                            }
                                        });
                                    }}
                                />
                            ))}
                        </AnimatePresence>
                    </div>
                </section>
            )}

            {/* ── Calendario Oficial Multideporte ── */}
            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                        <h2 className="font-heading text-xs sm:text-sm font-black text-foreground uppercase tracking-widest">
                            Calendario Multideporte
                        </h2>
                    </div>
                    <span className="text-[10px] font-mono font-bold text-muted-foreground">
                        {filteredStatic.length}
                    </span>
                </div>

                {filteredStatic.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                        <AnimatePresence>
                            {filteredStatic.map((comp) => (
                                <CompetitionCard
                                    key={comp.id}
                                    title={comp.name}
                                    type={comp.type}
                                    date={comp.date}
                                    location={comp.location}
                                    organizer={comp.organizer}
                                    description={comp.description}
                                    imageUrl={comp.image_url}
                                    isFeatured={comp.is_featured}
                                    externalUrl={comp.registration_url || '#'}
                                    isAdmin={isAdmin}
                                    onDelete={() => {
                                        setHiddenStaticIds((prev) => [...prev, comp.id]);
                                        showToast('Evento ocultado de esta vista.', 'info');
                                    }}
                                />
                            ))}
                        </AnimatePresence>
                    </div>
                ) : filteredDb.length === 0 ? (
                    <div className="py-16 px-6 text-center rounded-3xl border border-dashed border-border bg-card/40">
                        <Filter className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-35" />
                        <p className="font-heading text-base font-black uppercase italic text-foreground">
                            No se encontraron competiciones
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                            Prueba limpiando el buscador o cambiando de disciplina.
                        </p>
                        <button
                            type="button"
                            onClick={() => {
                                setSearchTerm('');
                                setSelectedType('ALL');
                            }}
                            className="mt-4 px-4 py-2 rounded-xl bg-brand-red text-white text-xs font-black uppercase tracking-wider hover:bg-red-600 transition-colors"
                        >
                            Ver todas las disciplinas
                        </button>
                    </div>
                ) : null}
            </section>

            {/* ── Banner: ¿Organizas una competición? ── */}
            <div className="dark-section bg-zinc-950 border border-brand-red/25 rounded-3xl p-6 sm:p-8 relative overflow-hidden">
                <Image
                    src="https://images.unsplash.com/photo-1599058945522-28d584b6f0ff?q=80&w=1200&auto=format&fit=crop"
                    alt="Organiza tu competición"
                    fill
                    className="object-cover opacity-20"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/70 to-black/30" />
                <div className="relative z-10 max-w-2xl">
                    <span className="inline-block text-[10px] font-mono font-bold uppercase tracking-widest text-brand-red mb-2">
                        Para organizadores y clubes
                    </span>
                    <h3 className="text-2xl font-heading font-black text-white italic uppercase mb-2">
                        ¿Organizas una competición o torneo?
                    </h3>
                    <p className="text-gray-300 text-xs sm:text-sm mb-5 leading-relaxed">
                        Publica tu evento en RivalFit (CrossFit, HYROX, Pádel, Fútbol, Running, Béisbol, Voleibol o cualquier disciplina) y llega a miles de atletas.
                    </p>
                    <EventRegistrationModal />
                </div>
            </div>
        </div>
    );
}
