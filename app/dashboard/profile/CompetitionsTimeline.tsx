"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Award, Calendar, Flag, Medal, Plus, Trash2, ExternalLink,
    Trophy, ChevronRight, X
} from "lucide-react";
import { addCompetitionResult, deleteCompetitionResult } from "./identity-actions";

interface CompetitionItem {
    id: string;
    event_name: string;
    division?: string;
    formatted_result: string;
    finish_time_seconds?: number;
    overall_rank?: number;
    category_rank?: number;
    total_participants?: number;
    certificate_url?: string;
    event_date?: string;
}

interface CompetitionsTimelineProps {
    competitions: CompetitionItem[];
    isOwner: boolean;
    onCompetitionsUpdated: (updatedComps: CompetitionItem[]) => void;
}

export default function CompetitionsTimeline({ competitions: initialComps, isOwner, onCompetitionsUpdated }: CompetitionsTimelineProps) {
    const [competitions, setCompetitions] = useState<CompetitionItem[]>(initialComps || []);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [saving, setSaving] = useState(false);

    // Form state
    const [eventName, setEventName] = useState('');
    const [division, setDivision] = useState('Open Men');
    const [formattedResult, setFormattedResult] = useState('');
    const [overallRank, setOverallRank] = useState('');
    const [categoryRank, setCategoryRank] = useState('');
    const [totalParticipants, setTotalParticipants] = useState('');
    const [certificateUrl, setCertificateUrl] = useState('');
    const [eventDate, setEventDate] = useState(new Date().toISOString().split('T')[0]);

    const handleAddCompetition = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!eventName || !formattedResult) return;

        setSaving(true);
        try {
            const res = await addCompetitionResult({
                event_name: eventName,
                division,
                formatted_result: formattedResult,
                overall_rank: overallRank ? parseInt(overallRank) : undefined,
                category_rank: categoryRank ? parseInt(categoryRank) : undefined,
                total_participants: totalParticipants ? parseInt(totalParticipants) : undefined,
                certificate_url: certificateUrl || undefined,
                event_date: eventDate
            });

            if (res.success && res.competition) {
                const updated = [res.competition, ...competitions];
                setCompetitions(updated);
                onCompetitionsUpdated(updated);
                setIsAddModalOpen(false);
                setEventName('');
                setFormattedResult('');
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (compId: string) => {
        if (!confirm("¿Seguro que deseas eliminar esta competencia?")) return;

        try {
            const res = await deleteCompetitionResult(compId);
            if (res.success) {
                const updated = competitions.filter(c => c.id !== compId);
                setCompetitions(updated);
                onCompetitionsUpdated(updated);
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h3 className="text-xl font-extrabold text-foreground flex items-center gap-2">
                        <Award className="w-5 h-5 text-amber-500" />
                        Historial de Competencias & Eventos
                    </h3>
                    <p className="text-xs text-muted-foreground">
                        Resultados oficiales y clasificación en carreras y torneos de atletismo/fitness.
                    </p>
                </div>

                {isOwner && (
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-black text-xs uppercase tracking-wider shadow-[0_0_20px_rgba(220,38,38,0.35)] border border-red-500/40 flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
                    >
                        <Plus className="w-4 h-4" />
                        + AÑADIR RESULTADO OFICIAL
                    </button>
                )}
            </div>

            {/* Timeline */}
            {competitions.length > 0 ? (
                <div className="relative border-l-2 border-border ml-4 space-y-6">
                    {competitions.map((comp) => (
                        <div key={comp.id} className="relative pl-6 group">
                            {/* Dot indicator */}
                            <div className="absolute -left-[9px] top-1.5 w-4 h-4 rounded-full bg-card border-2 border-red-500 flex items-center justify-center">
                                <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                            </div>

                            <div className="bg-card border border-border hover:border-red-500/30 rounded-2xl p-5 shadow-sm transition-all space-y-3">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-3">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <span className="text-xs font-semibold text-red-600 dark:text-red-400 bg-red-500/10 px-2.5 py-0.5 rounded-full border border-red-500/20">
                                                {comp.division || 'Open'}
                                            </span>
                                            {comp.event_date && (
                                                <span className="text-xs text-muted-foreground flex items-center gap-1">
                                                    <Calendar className="w-3 h-3" />
                                                    {comp.event_date}
                                                </span>
                                            )}
                                        </div>
                                        <h4 className="text-lg font-bold text-foreground mt-1">
                                            {comp.event_name}
                                        </h4>
                                    </div>

                                    <div className="text-right">
                                        <div className="text-xl font-black text-amber-600 dark:text-amber-400 font-mono">
                                            {comp.formatted_result}
                                        </div>
                                    </div>
                                </div>

                                {/* Rankings & Badges */}
                                <div className="flex flex-wrap items-center gap-4 text-xs">
                                    {comp.category_rank && (
                                        <div className="flex items-center gap-1.5 text-foreground font-semibold bg-muted/60 px-3 py-1.5 rounded-xl border border-border">
                                            <Medal className="w-4 h-4 text-amber-500" />
                                            Categoría: #{comp.category_rank}
                                        </div>
                                    )}

                                    {comp.overall_rank && (
                                        <div className="flex items-center gap-1.5 text-foreground font-semibold bg-muted/60 px-3 py-1.5 rounded-xl border border-border">
                                            <Trophy className="w-4 h-4 text-orange-500" />
                                            General: #{comp.overall_rank} {comp.total_participants && `de ${comp.total_participants}`}
                                        </div>
                                    )}

                                    {comp.certificate_url && (
                                        <a
                                            href={comp.certificate_url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-red-600 dark:text-red-400 hover:underline font-semibold flex items-center gap-1 ml-auto"
                                        >
                                            Ver Diploma Oficial <ExternalLink className="w-3 h-3" />
                                        </a>
                                    )}

                                    {isOwner && (
                                        <button
                                            onClick={() => handleDelete(comp.id)}
                                            className="text-muted-foreground hover:text-red-500 p-1 ml-auto"
                                            title="Eliminar competencia"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-12 bg-card rounded-2xl border border-dashed border-border text-muted-foreground text-sm">
                    No hay competencias ni carreras registradas aún.
                </div>
            )}

            {/* Add Competition Modal */}
            <AnimatePresence>
                {isAddModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="w-full max-w-md bg-card border border-border rounded-3xl p-6 shadow-2xl text-foreground space-y-4"
                        >
                            <div className="flex items-center justify-between border-b border-border pb-3">
                                <h3 className="text-base font-bold flex items-center gap-2 text-foreground">
                                    <Award className="w-4 h-4 text-amber-500" /> Registrar Competencia / Evento
                                </h3>
                                <button onClick={() => setIsAddModalOpen(false)} className="text-muted-foreground hover:text-foreground">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleAddCompetition} className="space-y-4">
                                <div>
                                    <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                                        Nombre del Evento
                                    </label>
                                    <input
                                        type="text"
                                        value={eventName}
                                        onChange={(e) => setEventName(e.target.value)}
                                        placeholder="Ej. Hyrox Madrid 2026, Campeonato España CrossFit"
                                        required
                                        className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-red-500"
                                    />
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                                            División / Categoría
                                        </label>
                                        <input
                                            type="text"
                                            value={division}
                                            onChange={(e) => setDivision(e.target.value)}
                                            placeholder="Ej. Open Men, Pro Doubles"
                                            className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-red-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                                            Resultado / Tiempo
                                        </label>
                                        <input
                                            type="text"
                                            value={formattedResult}
                                            onChange={(e) => setFormattedResult(e.target.value)}
                                            placeholder="Ej. 1h 08m 42s"
                                            required
                                            className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-red-500"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                                            Puesto Categoría
                                        </label>
                                        <input
                                            type="number"
                                            value={categoryRank}
                                            onChange={(e) => setCategoryRank(e.target.value)}
                                            placeholder="Ej. 14"
                                            className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-red-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                                            Puesto General
                                        </label>
                                        <input
                                            type="number"
                                            value={overallRank}
                                            onChange={(e) => setOverallRank(e.target.value)}
                                            placeholder="Ej. 42"
                                            className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-red-500"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-2">
                                    <div>
                                        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                                            Fecha del Evento
                                        </label>
                                        <input
                                            type="date"
                                            value={eventDate}
                                            onChange={(e) => setEventDate(e.target.value)}
                                            className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-red-500"
                                        />
                                    </div>

                                    <div>
                                        <label className="text-xs font-semibold text-muted-foreground uppercase tracking-wider block mb-1">
                                            Diploma / Enlace
                                        </label>
                                        <input
                                            type="url"
                                            value={certificateUrl}
                                            onChange={(e) => setCertificateUrl(e.target.value)}
                                            placeholder="https://..."
                                            className="w-full bg-background border border-border rounded-xl px-3 py-2 text-sm text-foreground focus:outline-none focus:border-red-500"
                                        />
                                    </div>
                                </div>

                                <div className="flex justify-end gap-2 pt-3 border-t border-border">
                                    <button
                                        type="button"
                                        onClick={() => setIsAddModalOpen(false)}
                                        className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:bg-muted"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 shadow-md"
                                    >
                                        {saving ? 'Guardando...' : 'Guardar Resultado'}
                                    </button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
