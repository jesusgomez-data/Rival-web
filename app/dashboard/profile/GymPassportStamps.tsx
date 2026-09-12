"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Building2, MapPin, Plus, Trash2, Shield, Compass, Sparkles, X
} from "lucide-react";
import { addGymStamp, deleteGymStamp } from "./identity-actions";

interface GymStampItem {
    id: string;
    gym_name: string;
    location?: string;
    stamp_type?: 'home_box' | 'visited' | 'seminar' | 'guest';
    visit_count?: number;
    last_visited_at?: string;
}

interface GymPassportStampsProps {
    stamps: GymStampItem[];
    isOwner: boolean;
    onStampsUpdated: (updated: GymStampItem[]) => void;
}

export default function GymPassportStamps({ stamps: initialStamps, isOwner, onStampsUpdated }: GymPassportStampsProps) {
    const [stamps, setStamps] = useState<GymStampItem[]>(initialStamps || []);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [saving, setSaving] = useState(false);

    // Form state
    const [gymName, setGymName] = useState('');
    const [location, setLocation] = useState('');
    const [stampType, setStampType] = useState<'home_box' | 'visited' | 'seminar' | 'guest'>('visited');

    const handleAddStamp = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!gymName) return;

        setSaving(true);
        try {
            const res = await addGymStamp({
                gym_name: gymName,
                location,
                stamp_type: stampType
            });

            if (res.success && res.stamp) {
                const updated = [res.stamp, ...stamps];
                setStamps(updated);
                onStampsUpdated(updated);
                setIsAddModalOpen(false);
                setGymName('');
                setLocation('');
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (stampId: string) => {
        if (!confirm("¿Seguro que deseas eliminar este sello de gimnasio?")) return;

        try {
            const res = await deleteGymStamp(stampId);
            if (res.success) {
                const updated = stamps.filter(s => s.id !== stampId);
                setStamps(updated);
                onStampsUpdated(updated);
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h3 className="text-xl font-extrabold text-white flex items-center gap-2">
                        <Compass className="w-5 h-5 text-amber-400" />
                        Pasaporte de Gimnasios & Centros Visitados
                    </h3>
                    <p className="text-xs text-slate-400">
                        Historial de boxes, gimnasios y centros de entrenamiento donde has entrenado.
                    </p>
                </div>

                {isOwner && (
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white font-bold text-xs shadow-lg shadow-amber-900/20 flex items-center gap-1.5 transition-all"
                    >
                        <Plus className="w-4 h-4" />
                        Añadir Sello de Centro
                    </button>
                )}
            </div>

            {/* Grid of Gym Stamps */}
            {stamps.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {stamps.map((stamp) => {
                        const isHomeBox = stamp.stamp_type === 'home_box';
                        return (
                            <motion.div
                                key={stamp.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={`relative group bg-slate-900/90 border rounded-2xl p-5 shadow-lg transition-all ${isHomeBox
                                        ? 'border-amber-500/50 bg-gradient-to-br from-amber-950/20 to-slate-900'
                                        : 'border-slate-800/90 hover:border-amber-500/30'
                                    }`}
                            >
                                <div className="flex items-start justify-between">
                                    <div className="flex items-center gap-3">
                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center border ${isHomeBox
                                                ? 'bg-amber-500/20 border-amber-500/40 text-amber-400'
                                                : 'bg-slate-800 border-slate-700 text-slate-400'
                                            }`}>
                                            <Building2 className="w-5 h-5" />
                                        </div>

                                        <div>
                                            {isHomeBox && (
                                                <span className="text-[10px] font-extrabold text-amber-400 uppercase tracking-wider block">
                                                    ⭐ Home Box Principal
                                                </span>
                                            )}
                                            <h4 className="text-base font-bold text-white group-hover:text-amber-400 transition-colors">
                                                {stamp.gym_name}
                                            </h4>
                                            {stamp.location && (
                                                <p className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                                                    <MapPin className="w-3 h-3 text-slate-500" />
                                                    {stamp.location}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {isOwner && (
                                        <button
                                            onClick={() => handleDelete(stamp.id)}
                                            className="opacity-0 group-hover:opacity-100 p-1 text-slate-500 hover:text-red-400 transition-opacity"
                                            title="Eliminar sello"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>

                                <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-500 font-mono">
                                    <span>Sello #{stamp.id.slice(0, 6)}</span>
                                    <span className="text-amber-400 font-semibold">{stamp.visit_count || 1} Visita(s)</span>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            ) : (
                <div className="text-center py-12 bg-slate-900/50 rounded-2xl border border-slate-800 text-slate-500 text-sm">
                    No has registrado sellos de gimnasios o boxes aún.
                </div>
            )}

            {/* Add Gym Stamp Modal */}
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
                                    <Compass className="w-4 h-4 text-amber-400" /> Añadir Sello de Gimnasio
                                </h3>
                                <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-white">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleAddStamp} className="space-y-4">
                                <div>
                                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                                        Tipo de Sello
                                    </label>
                                    <select
                                        value={stampType}
                                        onChange={(e: any) => setStampType(e.target.value)}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                                    >
                                        <option value="visited">Gimnasio / Box Visitado</option>
                                        <option value="home_box">Home Box / Gimnasio Principal</option>
                                        <option value="seminar">Seminario / Stage de Entrenamiento</option>
                                        <option value="guest">Atleta Invitado / Drop-in</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                                        Nombre del Centro / Box
                                    </label>
                                    <input
                                        type="text"
                                        value={gymName}
                                        onChange={(e) => setGymName(e.target.value)}
                                        placeholder="Ej. CrossFit Madrid Central, Gymkhana Fitness"
                                        required
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
                                    />
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                                        Ubicación / Ciudad
                                    </label>
                                    <input
                                        type="text"
                                        value={location}
                                        onChange={(e) => setLocation(e.target.value)}
                                        placeholder="Ej. Madrid, España"
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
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
                                        className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 shadow-md"
                                    >
                                        {saving ? 'Guardando...' : 'Guardar Sello'}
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
