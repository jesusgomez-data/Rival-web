"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Trophy, Dumbbell, Flame, CheckCircle, Plus, Trash2, ExternalLink,
    Timer, ShieldCheck, Filter, X, Sparkles
} from "lucide-react";
import { addPersonalRecord, deletePersonalRecord } from "./identity-actions";

interface PRItem {
    id: string;
    category: string;
    exercise_name: string;
    formatted_value: string;
    numeric_value?: number;
    unit?: string;
    is_verified?: boolean;
    proof_url?: string;
    achieved_at?: string;
}

interface PersonalRecordsGridProps {
    prs: PRItem[];
    isOwner: boolean;
    onPRsUpdated: (updatedPrs: PRItem[]) => void;
}

const CATEGORIES = [
    { key: 'all', label: 'Todos los PRs', icon: Trophy },
    { key: 'endurance', label: 'Carrera & Cardio', icon: Timer },
    { key: 'olympic_lifting', label: 'Halterofilia', icon: Dumbbell },
    { key: 'powerlifting', label: 'Fuerza Máxima', icon: Flame },
    { key: 'functional', label: 'Benchmark WODs', icon: ShieldCheck },
    { key: 'hyrox', label: 'Hyrox / DEKA', icon: Sparkles },
];

export default function PersonalRecordsGrid({ prs: initialPrs, isOwner, onPRsUpdated }: PersonalRecordsGridProps) {
    const [prs, setPrs] = useState<PRItem[]>(initialPrs || []);
    const [activeTab, setActiveTab] = useState<string>('all');
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [saving, setSaving] = useState(false);

    // Form state
    const [category, setCategory] = useState('endurance');
    const [exerciseName, setExerciseName] = useState('5K');
    const [formattedValue, setFormattedValue] = useState('');
    const [proofUrl, setProofUrl] = useState('');

    const filteredPrs = activeTab === 'all'
        ? prs
        : prs.filter(p => p.category === activeTab);

    const handleAddPR = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!exerciseName || !formattedValue) return;

        setSaving(true);
        try {
            const res = await addPersonalRecord({
                category,
                exercise_name: exerciseName,
                formatted_value: formattedValue,
                proof_url: proofUrl || undefined
            });

            if (res.success && res.pr) {
                const newPrs = [res.pr, ...prs];
                setPrs(newPrs);
                onPRsUpdated(newPrs);
                setIsAddModalOpen(false);
                setFormattedValue('');
                setProofUrl('');
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (prId: string) => {
        if (!confirm("¿Seguro que deseas eliminar este Récord Personal?")) return;

        try {
            const res = await deletePersonalRecord(prId);
            if (res.success) {
                const updated = prs.filter(p => p.id !== prId);
                setPrs(updated);
                onPRsUpdated(updated);
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header + Add button */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h3 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <Trophy className="w-5 h-5 text-amber-400" />
                        Libro de Récords Personales (PRs / PBs)
                    </h3>
                    <p className="text-xs text-slate-400">
                        Marcas oficiales y de entrenamiento registradas en tu perfil de atleta.
                    </p>
                </div>

                {isOwner && (
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 text-white font-bold text-xs shadow-lg shadow-red-900/20 flex items-center gap-1.5 transition-all"
                    >
                        <Plus className="w-4 h-4" />
                        Añadir Nuevo PR
                    </button>
                )}
            </div>

            {/* Category Filter Tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
                {CATEGORIES.map((cat) => {
                    const Icon = cat.icon;
                    const isActive = activeTab === cat.key;
                    return (
                        <button
                            key={cat.key}
                            onClick={() => setActiveTab(cat.key)}
                            className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all flex items-center gap-1.5 border ${isActive
                                    ? 'bg-red-500/15 border-red-500/40 text-red-400'
                                    : 'bg-slate-900 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                                }`}
                        >
                            <Icon className="w-3.5 h-3.5" />
                            {cat.label}
                        </button>
                    );
                })}
            </div>

            {/* Grid of PR Cards */}
            {filteredPrs.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredPrs.map((pr) => (
                        <motion.div
                            key={pr.id}
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="relative group bg-slate-900/90 border border-slate-800/90 hover:border-red-500/40 rounded-2xl p-4 shadow-lg transition-all"
                        >
                            <div className="flex items-start justify-between">
                                <div>
                                    <div className="text-xs uppercase tracking-wider font-semibold text-slate-400 mb-1">
                                        {pr.category.replace('_', ' ')}
                                    </div>
                                    <h4 className="text-base font-bold text-white group-hover:text-red-400 transition-colors">
                                        {pr.exercise_name}
                                    </h4>
                                </div>

                                {pr.is_verified ? (
                                    <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                                        <CheckCircle className="w-3 h-3" /> Verificado
                                    </span>
                                ) : (
                                    <span className="text-[10px] text-slate-500 font-mono">
                                        Personal
                                    </span>
                                )}
                            </div>

                            <div className="mt-3 flex items-baseline justify-between border-t border-slate-800/80 pt-3">
                                <div className="text-2xl font-black text-amber-400 font-mono tracking-tight">
                                    {pr.formatted_value}
                                </div>

                                {isOwner && (
                                    <button
                                        onClick={() => handleDelete(pr.id)}
                                        className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-red-400 transition-opacity"
                                        title="Eliminar PR"
                                    >
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                )}
                            </div>

                            {pr.proof_url && (
                                <a
                                    href={pr.proof_url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-red-400 mt-2 transition-colors"
                                >
                                    Ver prueba / Strava <ExternalLink className="w-3 h-3" />
                                </a>
                            )}
                        </motion.div>
                    ))}
                </div>
            ) : (
                <div className="text-center py-12 bg-slate-900/50 rounded-2xl border border-slate-800 text-slate-500 text-sm">
                    No hay récords guardados en esta categoría aún.
                </div>
            )}

            {/* Add PR Modal */}
            <AnimatePresence>
                {isAddModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl text-slate-100 space-y-4"
                        >
                            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                                <h3 className="text-base font-bold flex items-center gap-2">
                                    <Trophy className="w-4 h-4 text-amber-400" /> Registrar Nuevo PR
                                </h3>
                                <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-white">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleAddPR} className="space-y-4">
                                <div>
                                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                                        Categoría
                                    </label>
                                    <select
                                        value={category}
                                        onChange={(e) => setCategory(e.target.value)}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                                    >
                                        <option value="endurance">Carrera & Cardio (5K, 10K, 21K, 1K Row...)</option>
                                        <option value="olympic_lifting">Halterofilia (Snatch, Clean & Jerk...)</option>
                                        <option value="powerlifting">Fuerza Máxima (Squat, Deadlift, Bench...)</option>
                                        <option value="functional">Benchmark WODs (Fran, Grace, Murph...)</option>
                                        <option value="hyrox">Hyrox / DEKA (Open Time, Pro Time...)</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                                        Ejercicio / Prueba
                                    </label>
                                    <input
                                        type="text"
                                        value={exerciseName}
                                        onChange={(e) => setExerciseName(e.target.value)}
                                        placeholder="Ej. Snatch, 5K, Clean & Jerk, Hyrox Pro"
                                        required
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                                    />
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                                        Marca / Tiempo / Peso
                                    </label>
                                    <input
                                        type="text"
                                        value={formattedValue}
                                        onChange={(e) => setFormattedValue(e.target.value)}
                                        placeholder="Ej. 19:45 (tiempo) o 105 kg (peso)"
                                        required
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                                    />
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                                        Enlace de prueba / Strava (Opcional)
                                    </label>
                                    <input
                                        type="url"
                                        value={proofUrl}
                                        onChange={(e) => setProofUrl(e.target.value)}
                                        placeholder="https://strava.com/activities/..."
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-red-500"
                                    />
                                </div>

                                <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
                                    <button
                                        type="button"
                                        onClick={() => setIsAddModalOpen(false)}
                                        className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:bg-slate-800"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={saving}
                                        className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 shadow-md"
                                    >
                                        {saving ? 'Guardando...' : 'Guardar Récord'}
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
