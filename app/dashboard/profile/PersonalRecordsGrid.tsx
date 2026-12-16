"use client";

import React, { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Dumbbell, Plus, X, Timer, Flame, Sparkles, ShieldCheck, Activity } from "lucide-react";
import { createClient } from "@/utils/supabase/client";

export interface FeaturedRmItem {
    id?: string | number;
    exercise: string;
    weight: string | number;
    unit?: string;
    date?: string;
    source?: 'featured' | 'workout' | 'manual';
}

export interface AutoRecordItem {
    exercise: string;
    weight: number | string;
    date?: string;
}

export interface PRItem {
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
    prs?: PRItem[];
    autoRecords?: AutoRecordItem[];
    featuredRms?: FeaturedRmItem[];
    isOwner: boolean;
    onFeaturedRmsUpdated?: (updatedRms: FeaturedRmItem[]) => void;
    onPRsUpdated?: (updatedPrs: PRItem[]) => void;
}

const PRESET_EXERCISES = [
    "Snatch",
    "Clean & Jerk",
    "Deadlift",
    "Back Squat",
    "Front Squat",
    "Bench Press",
    "Strict Press",
    "Overhead Press",
    "Push Press",
    "Overhead Squat",
    "Squat Clean",
    "Power Clean",
    "Weighted Pull-up",
    "Murph",
    "Fran",
    "Grace",
    "Isabel",
    "5k Run",
    "10k Run",
    "21k Run",
    "42k Run",
    "Hyrox",
    "Deka"
];

function getExerciseCategory(name: string): 'power' | 'lifting' | 'cardio' | 'wod' | 'all' {
    const lower = (name || '').toLowerCase();
    if (/snatch|clean|jerk|dos tiempos|arrancada|overhead squat/.test(lower)) return 'lifting';
    if (/squat|deadlift|peso muerto|bench|banca|press|sentadilla/.test(lower)) return 'power';
    if (/run|5k|10k|21k|42k|carrera|row|remo|bike|bici|hyrox|deka|cardio/.test(lower)) return 'cardio';
    if (/fran|murph|grace|isabel|wod|amrap/.test(lower)) return 'wod';
    return 'power';
}

export default function PersonalRecordsGrid({
    prs = [],
    autoRecords = [],
    featuredRms: initialFeaturedRms = [],
    isOwner,
    onFeaturedRmsUpdated
}: PersonalRecordsGridProps) {
    const supabase = createClient();
    const [rms, setRms] = useState<FeaturedRmItem[]>(initialFeaturedRms || []);
    const [selectedCategory, setSelectedCategory] = useState<'all' | 'power' | 'lifting' | 'cardio' | 'wod'>('all');
    const [newRm, setNewRm] = useState({ exercise: 'Snatch', weight: '', unit: 'KG' });
    const [saving, setSaving] = useState(false);

    // Sync state when props change
    React.useEffect(() => {
        if (initialFeaturedRms) {
            setRms(initialFeaturedRms);
        }
    }, [initialFeaturedRms]);

    // Merge featured RMs + workout auto records without duplicating
    const allRecords = useMemo(() => {
        const list: FeaturedRmItem[] = [];
        const seenNames = new Set<string>();

        // 1. Featured RMs (from user's profile)
        (rms || []).forEach((rm) => {
            const norm = (rm.exercise || '').trim().toLowerCase();
            if (norm) {
                seenNames.add(norm);
                list.push({
                    ...rm,
                    id: rm.id || `rm-${norm}`,
                    unit: (rm.unit || 'KG').toUpperCase(),
                    source: 'featured'
                });
            }
        });

        // 2. Auto records from workout_sets (if not already in featured)
        (autoRecords || []).forEach((ar, idx) => {
            const norm = (ar.exercise || '').trim().toLowerCase();
            if (norm && !seenNames.has(norm)) {
                seenNames.add(norm);
                list.push({
                    id: `auto-${idx}-${norm}`,
                    exercise: ar.exercise,
                    weight: ar.weight,
                    unit: 'KG',
                    date: ar.date,
                    source: 'workout'
                });
            }
        });

        // 3. Manual PRs (if not already present)
        (prs || []).forEach((p) => {
            const norm = (p.exercise_name || '').trim().toLowerCase();
            if (norm && !seenNames.has(norm)) {
                seenNames.add(norm);
                list.push({
                    id: p.id,
                    exercise: p.exercise_name,
                    weight: p.formatted_value,
                    unit: p.unit || '',
                    date: p.achieved_at,
                    source: 'manual'
                });
            }
        });

        return list;
    }, [rms, autoRecords, prs]);

    // Filter by category
    const filteredRecords = useMemo(() => {
        if (selectedCategory === 'all') return allRecords;
        return allRecords.filter(r => getExerciseCategory(r.exercise) === selectedCategory);
    }, [allRecords, selectedCategory]);

    const handleAddRm = async () => {
        if (!newRm.weight.trim()) return;

        setSaving(true);
        const newItem: FeaturedRmItem = {
            id: Date.now(),
            exercise: newRm.exercise,
            weight: newRm.weight.trim(),
            unit: newRm.unit.toUpperCase()
        };

        const updated = [...rms, newItem];
        setRms(updated);
        setNewRm(prev => ({ ...prev, weight: '' }));

        if (onFeaturedRmsUpdated) {
            onFeaturedRmsUpdated(updated);
        }

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                await supabase.from('profiles').update({ featured_rms: updated }).eq('id', user.id);
            }
        } catch (err) {
            console.error("Error saving featured RM:", err);
        } finally {
            setSaving(false);
        }
    };

    const handleRemoveRm = async (id: string | number) => {
        const updated = rms.filter(r => r.id !== id);
        setRms(updated);

        if (onFeaturedRmsUpdated) {
            onFeaturedRmsUpdated(updated);
        }

        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                await supabase.from('profiles').update({ featured_rms: updated }).eq('id', user.id);
            }
        } catch (err) {
            console.error("Error deleting featured RM:", err);
        }
    };

    return (
        <div className="space-y-4">
            {/* Header Title */}
            <div className="flex items-center justify-between pt-1">
                <label className="text-[10px] font-black font-outfit uppercase tracking-[0.2em] text-muted-foreground ml-1">
                    RÉCORDS PERSONALES DESTACADOS
                </label>
                <span className="text-[9px] font-black font-outfit uppercase tracking-wider text-muted-foreground">
                    {filteredRecords.length} {filteredRecords.length === 1 ? 'Marca' : 'Marcas'}
                </span>
            </div>

            {/* Subtle Filter Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                {[
                    { key: 'all', label: 'Todos' },
                    { key: 'lifting', label: 'Halterofilia' },
                    { key: 'power', label: 'Fuerza' },
                    { key: 'cardio', label: 'Cardio & Hyrox' },
                    { key: 'wod', label: 'WODs' },
                ].map(cat => {
                    const isActive = selectedCategory === cat.key;
                    return (
                        <button
                            key={cat.key}
                            onClick={() => setSelectedCategory(cat.key as any)}
                            className={`px-3 py-1.5 rounded-xl text-[10px] font-bold font-outfit uppercase tracking-wider whitespace-nowrap transition-all border ${
                                isActive
                                    ? 'bg-[#DC2626] border-red-500 text-white shadow-[0_0_12px_rgba(220,38,38,0.3)]'
                                    : 'bg-muted/60 dark:bg-black/40 border-border text-muted-foreground hover:text-foreground hover:bg-muted dark:hover:bg-white/[0.04]'
                            }`}
                        >
                            {cat.label}
                        </button>
                    );
                })}
            </div>

            {/* List of Records */}
            <div className="space-y-2">
                <AnimatePresence initial={false}>
                    {filteredRecords.map((rm) => {
                        const cat = getExerciseCategory(rm.exercise);
                        const isCardio = cat === 'cardio';

                        return (
                            <motion.div
                                key={rm.id}
                                layout
                                initial={{ opacity: 0, y: 4 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.98 }}
                                className="flex items-center justify-between bg-card dark:bg-black/40 p-3.5 rounded-2xl border border-border hover:border-foreground/20 transition-colors group"
                            >
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-9 h-9 bg-[#DC2626]/10 rounded-xl flex items-center justify-center text-[#DC2626] shrink-0">
                                        {isCardio ? (
                                            <Timer className="w-4 h-4" />
                                        ) : (
                                            <Dumbbell className="w-4 h-4" />
                                        )}
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-sm font-bold text-foreground font-outfit truncate leading-tight">
                                            {rm.exercise}
                                        </p>
                                        <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-wider mt-0.5">
                                            {rm.weight} {rm.unit || 'KG'}
                                        </p>
                                    </div>
                                </div>

                                {isOwner && (
                                    <button
                                        type="button"
                                        onClick={() => handleRemoveRm(rm.id!)}
                                        className="p-2 text-muted-foreground hover:text-[#DC2626] transition-colors shrink-0"
                                        title="Eliminar marca"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </motion.div>
                        );
                    })}
                </AnimatePresence>

                {filteredRecords.length === 0 && (
                    <div className="text-center py-8 bg-muted/40 dark:bg-black/30 rounded-2xl border border-border text-muted-foreground text-xs font-outfit">
                        No hay marcas registradas en esta categoría aún.
                    </div>
                )}
            </div>

            {/* Inline Add Record Row */}
            {isOwner && (
                <div className="pt-2">
                    <div className="flex gap-2">
                        <select
                            value={newRm.exercise}
                            onChange={(e) => setNewRm({ ...newRm, exercise: e.target.value })}
                            className="flex-1 bg-background dark:bg-black/40 border border-border rounded-xl p-3 text-foreground text-xs font-bold outline-none focus:border-[#DC2626]/50 min-w-0 transition-colors"
                        >
                            {PRESET_EXERCISES.map(ex => (
                                <option key={ex} value={ex} className="bg-card text-foreground">{ex}</option>
                            ))}
                        </select>
                        <input
                            type="text"
                            placeholder="0"
                            value={newRm.weight}
                            onChange={(e) => setNewRm({ ...newRm, weight: e.target.value })}
                            onKeyDown={(e) => {
                                if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddRm();
                                }
                            }}
                            className="w-16 md:w-20 bg-background dark:bg-black/40 border border-border rounded-xl p-3 text-foreground text-center text-xs font-bold outline-none focus:border-[#DC2626]/50 transition-colors"
                        />
                        <select
                            value={newRm.unit}
                            onChange={(e) => setNewRm({ ...newRm, unit: e.target.value })}
                            className="w-16 md:w-20 bg-background dark:bg-black/40 border border-border rounded-xl p-3 text-foreground text-xs font-bold outline-none focus:border-[#DC2626]/50 transition-colors"
                        >
                            <option value="KG" className="bg-card text-foreground">KG</option>
                            <option value="LB" className="bg-card text-foreground">LB</option>
                            <option value="MIN" className="bg-card text-foreground">MIN</option>
                            <option value="TIME" className="bg-card text-foreground">TIME</option>
                        </select>
                        <button
                            type="button"
                            onClick={handleAddRm}
                            disabled={saving || !newRm.weight}
                            className="p-3 bg-[#DC2626] hover:bg-red-700 disabled:opacity-40 text-white rounded-xl transition-all shrink-0 shadow-[0_0_15px_rgba(220,38,38,0.3)] active:scale-95 flex items-center justify-center"
                            title="Añadir marca"
                        >
                            <Plus className="w-4 h-4" />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
