"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
    Building2, MapPin, Plus, Trash2, Shield, Compass, Sparkles, X, Check, Search, ShieldCheck, Loader2
} from "lucide-react";
import { addGymStamp, deleteGymStamp, searchRegisteredGyms } from "./identity-actions";
import Image from "next/image";

interface GymStampItem {
    id: string;
    gym_name: string;
    location?: string;
    stamp_type?: 'home_box' | 'visited' | 'seminar' | 'guest';
    visit_count?: number;
    last_visited_at?: string;
    gym_id?: string;
    logo_url?: string;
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

    // Sync with initial props & localStorage (only for owner to prevent leaking stamps onto other profiles)
    useEffect(() => {
        if (initialStamps && initialStamps.length > 0) {
            setStamps(initialStamps);
            if (isOwner && typeof window !== 'undefined') {
                try {
                    localStorage.setItem('rivalfit_gym_stamps', JSON.stringify(initialStamps));
                } catch (e) {}
            }
        } else if (isOwner && typeof window !== 'undefined') {
            try {
                const cached = localStorage.getItem('rivalfit_gym_stamps');
                if (cached) {
                    const parsed = JSON.parse(cached);
                    if (Array.isArray(parsed) && parsed.length > 0) {
                        setStamps(parsed);
                        onStampsUpdated(parsed);
                    }
                }
            } catch (e) {}
        } else {
            setStamps(initialStamps || []);
        }
    }, [initialStamps, isOwner]);

    // Form state
    const [gymName, setGymName] = useState('');
    const [location, setLocation] = useState('');
    const [stampType, setStampType] = useState<'home_box' | 'visited' | 'seminar' | 'guest'>('home_box');
    const [selectedGymId, setSelectedGymId] = useState<string | null>(null);
    const [selectedLogoUrl, setSelectedLogoUrl] = useState<string | null>(null);

    // Live search state for registered gyms
    const [gymQuery, setGymQuery] = useState('');
    const [gymSuggestions, setGymSuggestions] = useState<any[]>([]);
    const [isSearchingGym, setIsSearchingGym] = useState(false);
    const [showDropdown, setShowDropdown] = useState(false);
    const searchRef = useRef<HTMLDivElement>(null);

    // Debounced search for registered centers
    useEffect(() => {
        if (!gymQuery || gymQuery.trim().length < 2) {
            setGymSuggestions([]);
            setShowDropdown(false);
            return;
        }

        const timer = setTimeout(async () => {
            setIsSearchingGym(true);
            try {
                const results = await searchRegisteredGyms(gymQuery);
                setGymSuggestions(results || []);
                setShowDropdown(true);
            } catch (e) {
                console.error(e);
            } finally {
                setIsSearchingGym(false);
            }
        }, 250);

        return () => clearTimeout(timer);
    }, [gymQuery]);

    // Close dropdown on outside click
    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
                setShowDropdown(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => document.removeEventListener("mousedown", handleClickOutside);
    }, []);

    const handleSelectRegisteredGym = (gym: any) => {
        setGymName(gym.name);
        setGymQuery(gym.name);
        if (gym.location) setLocation(gym.location);
        setSelectedGymId(gym.id);
        setSelectedLogoUrl(gym.logo_url || null);
        setShowDropdown(false);
    };

    const handleManualGymInput = (val: string) => {
        setGymQuery(val);
        setGymName(val);
        setSelectedGymId(null);
        setSelectedLogoUrl(null);
    };

    const handleAddStamp = async (e: React.FormEvent) => {
        e.preventDefault();
        const finalName = gymName.trim() || gymQuery.trim();
        if (!finalName) return;

        setSaving(true);
        try {
            const res = await addGymStamp({
                gym_name: finalName,
                location: location.trim(),
                stamp_type: stampType,
                gym_id: selectedGymId || undefined,
                logo_url: selectedLogoUrl || undefined
            });

            if (res.success && res.stamp) {
                const updated = [res.stamp, ...stamps.filter(s => s.id !== res.stamp.id)];
                setStamps(updated);
                onStampsUpdated(updated);
                if (typeof window !== 'undefined') {
                    try {
                        localStorage.setItem('rivalfit_gym_stamps', JSON.stringify(updated));
                    } catch (e) {}
                }
                setIsAddModalOpen(false);
                setGymName('');
                setGymQuery('');
                setLocation('');
                setSelectedGymId(null);
                setSelectedLogoUrl(null);
                window.dispatchEvent(new CustomEvent('profile-updated'));
            } else {
                alert(res.error || "No se pudo guardar el sello.");
            }
        } catch (err: any) {
            console.error("Error adding stamp:", err);
            alert("Error al guardar el sello: " + (err?.message || "Inténtalo de nuevo"));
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
                if (typeof window !== 'undefined') {
                    try {
                        localStorage.setItem('rivalfit_gym_stamps', JSON.stringify(updated));
                    } catch (e) {}
                }
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                    <h3 className="text-lg font-outfit font-black text-foreground italic uppercase tracking-tight flex items-center gap-2">
                        <Compass className="w-4 h-4 text-brand-red" />
                        Pasaporte de Gimnasios &amp; Boxes
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">
                        Centros oficiales y boxes donde entrenas o has visitado.
                    </p>
                </div>

                {isOwner && (
                    <button
                        type="button"
                        onClick={() => {
                            setGymName('');
                            setGymQuery('');
                            setLocation('');
                            setSelectedGymId(null);
                            setSelectedLogoUrl(null);
                            setIsAddModalOpen(true);
                        }}
                        className="px-3.5 py-2 rounded-lg bg-brand-red hover:bg-red-700 text-white font-mono font-bold text-[10px] uppercase tracking-widest flex items-center gap-1.5 transition-colors cursor-pointer active:scale-95"
                    >
                        <Plus className="w-3.5 h-3.5" />
                        Añadir Sello
                    </button>
                )}
            </div>

            {/* Grid of Gym Stamps — RivalFit Editorial Monochrome */}
            {stamps.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {stamps.map((stamp) => {
                        const isHomeBox = stamp.stamp_type === 'home_box';
                        const visits = stamp.visit_count || 1;
                        return (
                            <motion.div
                                key={stamp.id}
                                initial={{ opacity: 0, y: 8 }}
                                animate={{ opacity: 1, y: 0 }}
                                className={`relative group bg-card border border-border rounded-xl p-4 transition-colors hover:border-foreground/25 ${
                                    isHomeBox ? 'border-l-2 border-l-brand-red' : ''
                                }`}
                            >
                                <div className="flex items-start justify-between gap-3">
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0 border border-border bg-muted/40 text-foreground overflow-hidden">
                                            {stamp.logo_url ? (
                                                <img src={stamp.logo_url} alt="" className="w-full h-full object-cover" />
                                            ) : (
                                                <Building2 className={`w-5 h-5 ${isHomeBox ? 'text-brand-red' : 'text-muted-foreground'}`} />
                                            )}
                                        </div>

                                        <div className="min-w-0">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                {isHomeBox && (
                                                    <span className="text-[9px] font-mono font-bold text-brand-red uppercase tracking-[0.14em]">
                                                        HOME BOX
                                                    </span>
                                                )}
                                                {stamp.gym_id && (
                                                    <span className="text-[9px] font-mono font-bold text-muted-foreground uppercase tracking-wider inline-flex items-center gap-1">
                                                        <ShieldCheck className="w-3 h-3 text-foreground" /> Oficial
                                                    </span>
                                                )}
                                            </div>
                                            <h4 className="text-sm font-heading font-bold text-foreground group-hover:text-brand-red transition-colors truncate mt-0.5">
                                                {stamp.gym_name}
                                            </h4>
                                            {stamp.location && (
                                                <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5 truncate">
                                                    <MapPin className="w-3 h-3 shrink-0" />
                                                    {stamp.location}
                                                </p>
                                            )}
                                        </div>
                                    </div>

                                    {isOwner && (
                                        <button
                                            type="button"
                                            onClick={() => handleDelete(stamp.id)}
                                            className="opacity-60 sm:opacity-0 sm:group-hover:opacity-100 p-1.5 rounded-lg hover:bg-red-500/10 text-muted-foreground hover:text-red-500 transition-all cursor-pointer"
                                            title="Eliminar sello"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    )}
                                </div>

                                <div className="mt-3.5 flex items-center justify-between border-t border-border/60 pt-2.5 text-[10px] font-mono">
                                    <span className="text-muted-foreground tracking-wider">RF-{stamp.id.slice(0, 4).toUpperCase()}</span>
                                    <span className="text-foreground font-bold tabular-nums">
                                        {visits === 1 ? '1 visita' : `${visits} visitas`}
                                    </span>
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            ) : (
                <div className="text-center py-12 bg-card rounded-xl border border-dashed border-border text-muted-foreground text-xs font-medium">
                    No has registrado sellos de gimnasios o boxes aún.
                </div>
            )}

            {/* Add Gym Stamp Modal (RivalFit Modernized) */}
            <AnimatePresence>
                {isAddModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.96, y: 10 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.96, y: 10 }}
                            className="w-full max-w-md bg-card border border-border rounded-3xl p-6 shadow-2xl text-foreground space-y-5 relative overflow-hidden"
                        >
                            {/* Accent Glow Header */}
                            <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-600 via-rose-500 to-amber-500" />

                            <div className="flex items-center justify-between border-b border-border pb-3">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500">
                                        <Compass className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-outfit font-black italic uppercase tracking-tight text-foreground">
                                            Añadir Sello de Centro
                                        </h3>
                                        <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-mono">
                                            RivalFit Athlete Passport
                                        </p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => setIsAddModalOpen(false)}
                                    className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <form onSubmit={handleAddStamp} className="space-y-4">
                                {/* Stamp Type */}
                                <div>
                                    <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-1.5">
                                        Tipo de Sello
                                    </label>
                                    <div className="relative">
                                        <select
                                            value={stampType}
                                            onChange={(e: any) => setStampType(e.target.value)}
                                            className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-xs font-semibold text-foreground focus:outline-none focus:border-red-500/60 transition-colors cursor-pointer appearance-none"
                                        >
                                            <option value="home_box">⭐ Home Box / Gimnasio Principal</option>
                                            <option value="visited">📍 Gimnasio / Box Visitado</option>
                                            <option value="guest">⚡ Atleta Invitado / Drop-in</option>
                                            <option value="seminar">🏆 Seminario / Stage de Entrenamiento</option>
                                        </select>
                                    </div>
                                </div>

                                {/* Gym Name with Dual Live Search / Manual Input */}
                                <div ref={searchRef} className="relative">
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">
                                            Nombre del Centro / Box
                                        </label>
                                        {selectedGymId && (
                                            <span className="text-[9px] font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1 uppercase tracking-wider">
                                                <Check className="w-3 h-3" /> Centro Oficial
                                            </span>
                                        )}
                                    </div>

                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={gymQuery}
                                            onChange={(e) => handleManualGymInput(e.target.value)}
                                            onFocus={() => {
                                                if (gymSuggestions.length > 0) setShowDropdown(true);
                                            }}
                                            placeholder="Busca centro en RivalFit o escríbelo libremente..."
                                            required
                                            className="w-full bg-background border border-border rounded-xl pl-9 pr-8 py-2.5 text-xs font-semibold text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-red-500/60 transition-colors"
                                        />
                                        <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                                        {isSearchingGym && (
                                            <Loader2 className="w-4 h-4 text-red-500 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                                        )}
                                    </div>

                                    {/* Dropdown with Registered Centers and Manual Selection */}
                                    {showDropdown && (
                                        <div className="absolute top-full left-0 right-0 mt-1.5 bg-card border border-border rounded-2xl shadow-2xl z-50 max-h-56 overflow-y-auto p-1.5 space-y-1 backdrop-blur-xl">
                                            <div className="px-2.5 py-1 text-[9px] font-black uppercase tracking-wider text-muted-foreground">
                                                Centros Registrados en RivalFit
                                            </div>

                                            {gymSuggestions.map((gym) => (
                                                <button
                                                    key={gym.id}
                                                    type="button"
                                                    onClick={() => handleSelectRegisteredGym(gym)}
                                                    className="w-full text-left flex items-center justify-between px-3 py-2 rounded-xl hover:bg-muted transition-colors group/item cursor-pointer"
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <div className="w-8 h-8 rounded-lg bg-red-500/10 border border-red-500/20 flex items-center justify-center shrink-0 overflow-hidden text-red-500">
                                                            {gym.logo_url ? (
                                                                <img src={gym.logo_url} alt="" className="w-full h-full object-cover" />
                                                            ) : (
                                                                <Building2 className="w-4 h-4" />
                                                            )}
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="text-xs font-bold text-foreground group-hover/item:text-brand-red truncate">
                                                                {gym.name}
                                                            </div>
                                                            {gym.location && (
                                                                <div className="text-[10px] text-muted-foreground truncate">
                                                                    {gym.location}
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                    <span className="text-[9px] font-black uppercase text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded border border-emerald-500/20 shrink-0 ml-2">
                                                        Registrado
                                                    </span>
                                                </button>
                                            ))}

                                            {/* Manual Entry Option inside dropdown */}
                                            <div className="border-t border-border pt-1 mt-1">
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setGymName(gymQuery);
                                                        setSelectedGymId(null);
                                                        setSelectedLogoUrl(null);
                                                        setShowDropdown(false);
                                                    }}
                                                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-muted text-[11px] text-muted-foreground flex items-center justify-between cursor-pointer"
                                                >
                                                    <span>Usar centro manual: <strong className="text-foreground font-bold">&ldquo;{gymQuery}&rdquo;</strong></span>
                                                    <span className="text-[9px] font-black uppercase text-muted-foreground">Manual</span>
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>

                                {/* Location */}
                                <div>
                                    <label className="text-[10px] font-black text-muted-foreground uppercase tracking-widest block mb-1.5">
                                        Ubicación / Ciudad
                                    </label>
                                    <input
                                        type="text"
                                        value={location}
                                        onChange={(e) => setLocation(e.target.value)}
                                        placeholder="Ej. Madrid, España"
                                        className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-xs font-semibold text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-red-500/60 transition-colors"
                                    />
                                </div>

                                {/* Actions */}
                                <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
                                    <button
                                        type="button"
                                        onClick={() => setIsAddModalOpen(false)}
                                        className="px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-foreground bg-muted hover:bg-muted/80 border border-border transition-all cursor-pointer active:scale-95"
                                    >
                                        CANCELAR
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={saving || !gymQuery.trim()}
                                        className="px-6 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest text-white bg-gradient-to-r from-red-600 via-rose-600 to-red-700 hover:from-red-500 hover:to-rose-500 shadow-[0_0_20px_rgba(220,38,38,0.4)] border border-red-500/50 flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                                    >
                                        {saving ? (
                                            <>
                                                <Loader2 className="w-3.5 h-3.5 animate-spin" /> GUARDANDO...
                                            </>
                                        ) : (
                                            <>
                                                <Check className="w-3.5 h-3.5" /> GUARDAR SELLO
                                            </>
                                        )}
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
