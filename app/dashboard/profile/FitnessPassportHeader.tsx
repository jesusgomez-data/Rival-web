"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
    Flame, Dumbbell, Trophy, ShieldCheck, MapPin, Building2,
    Users, Edit2, Plus, Sparkles, Check, X, Award, Activity, HeartHandshake, ChevronRight, Zap
} from "lucide-react";
import VerifiedBadge from "@/components/VerifiedBadge";
import { updateSportsModalitiesAndLevel } from "./identity-actions";

interface FitnessPassportHeaderProps {
    profile: any;
    isOwner: boolean;
    sportsModalities: string[];
    athleteLevel: string;
    primaryDiscipline: string;
    homeBox?: string;
    linkedProfessionals: any[];
    onUpdateHeader: (newModalities: string[], newLevel: string, newDiscipline: string) => void;
}

const AVAILABLE_SPORTS = [
    "Hyrox", "CrossFit", "Running", "Powerlifting", "DEKA", "Halterofilia",
    "Track & Field", "Triatlón", "Padel", "Calistenia", "Natación", "Ciclismo", "Obstacle Course (OCR)"
];

const ATHLETE_LEVELS = [
    { level: "Amateur", label: "Amateur / En Iniciación", color: "from-blue-500 to-indigo-500" },
    { level: "Scaled", label: "Scaled / Adaptado", color: "from-emerald-500 to-teal-500" },
    { level: "Rx", label: "Rx / Competidor Estándar", color: "from-amber-500 to-orange-500" },
    { level: "Elite", label: "Elite / Alto Rendimiento", color: "from-rose-500 to-red-600" },
    { level: "Pro", label: "Pro / Atleta Profesional", color: "from-purple-500 to-pink-500" }
];

export default function FitnessPassportHeader({
    profile,
    isOwner,
    sportsModalities: initialModalities,
    athleteLevel: initialLevel,
    primaryDiscipline: initialDiscipline,
    homeBox,
    linkedProfessionals,
    onUpdateHeader
}: FitnessPassportHeaderProps) {
    const [isEditingModal, setIsEditingModal] = useState(false);
    const [modalities, setModalities] = useState<string[]>(initialModalities || ["Hyrox", "CrossFit", "Running"]);
    const [level, setLevel] = useState<string>(initialLevel || "Rx");
    const [discipline, setDiscipline] = useState<string>(initialDiscipline || "Functional Training");
    const [saving, setSaving] = useState(false);

    const toggleModality = (sport: string) => {
        if (modalities.includes(sport)) {
            if (modalities.length === 1) return; // Keep at least one
            setModalities(modalities.filter(s => s !== sport));
        } else {
            if (modalities.length >= 6) return;
            setModalities([...modalities, sport]);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await updateSportsModalitiesAndLevel({
                sports_modalities: modalities,
                athlete_level: level,
                primary_discipline: discipline
            });

            if (res.success) {
                onUpdateHeader(modalities, level, discipline);
                setIsEditingModal(false);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setSaving(false);
        }
    };

    const currentLevelObj = ATHLETE_LEVELS.find(l => l.level === (initialLevel || level)) || ATHLETE_LEVELS[2];

    return (
        <div className="relative w-full rounded-3xl overflow-hidden bg-slate-900/90 border border-slate-800 shadow-2xl backdrop-blur-xl mb-6">
            {/* Header Ambient Background */}
            <div className="absolute inset-0 bg-gradient-to-br from-red-600/10 via-amber-500/5 to-purple-600/10 pointer-events-none" />

            <div className="p-6 md:p-8 relative z-10">
                <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">

                    {/* Left: Modalities & Athlete Level Badge */}
                    <div className="flex-1 space-y-4">

                        {/* Top Pills: Discipline & Athlete Level */}
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-red-500/15 text-red-400 border border-red-500/30">
                                <Zap className="w-3.5 h-3.5 text-red-400" />
                                {initialDiscipline || "Functional Training"}
                            </span>

                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold text-white bg-gradient-to-r ${currentLevelObj.color} shadow-sm`}>
                                <Trophy className="w-3.5 h-3.5" />
                                Nivel {initialLevel || "Rx"}
                            </span>

                            {homeBox && (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
                                    <Building2 className="w-3.5 h-3.5 text-amber-400" />
                                    {homeBox}
                                </span>
                            )}
                        </div>

                        {/* Sports Modalities Tags */}
                        <div>
                            <div className="text-xs uppercase tracking-wider text-slate-400 font-medium mb-2 flex items-center justify-between">
                                <span>Modalidades & Deportes</span>
                                {isOwner && (
                                    <button
                                        onClick={() => setIsEditingModal(true)}
                                        className="text-xs text-red-400 hover:text-red-300 font-semibold flex items-center gap-1 transition-colors"
                                    >
                                        <Edit2 className="w-3 h-3" />
                                        Editar Identidad
                                    </button>
                                )}
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {(initialModalities || ["Hyrox", "CrossFit", "Running"]).map((sport) => (
                                    <div
                                        key={sport}
                                        className="px-3.5 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/80 text-slate-200 text-xs font-semibold flex items-center gap-1.5 shadow-sm hover:border-red-500/40 hover:bg-slate-800 transition-all cursor-default"
                                    >
                                        <Flame className="w-3.5 h-3.5 text-orange-400" />
                                        {sport}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Right: Technical Staff / Linked Professionals */}
                    <div className="w-full md:w-auto bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 flex flex-col gap-2 min-w-[240px]">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
                                <HeartHandshake className="w-3.5 h-3.5 text-emerald-400" />
                                Staff Técnico & Pros
                            </span>
                            <span className="text-[10px] text-slate-500 bg-slate-800 px-2 py-0.5 rounded-md font-mono">
                                {linkedProfessionals.length} Vinculados
                            </span>
                        </div>

                        {linkedProfessionals.length > 0 ? (
                            <div className="flex items-center gap-2 mt-1">
                                <div className="flex -space-x-2 overflow-hidden">
                                    {linkedProfessionals.slice(0, 4).map((link, idx) => (
                                        <div key={idx} className="inline-block h-8 w-8 rounded-full ring-2 ring-slate-950 relative overflow-hidden bg-slate-800">
                                            {link.professional?.avatar_url ? (
                                                <Image
                                                    src={link.professional.avatar_url}
                                                    alt={link.professional.full_name || 'Pro'}
                                                    fill
                                                    className="object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center font-bold text-xs text-slate-300">
                                                    {(link.professional?.full_name || 'P')[0]}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                <div className="text-xs text-slate-300 font-medium truncate max-w-[150px]">
                                    {linkedProfessionals[0]?.professional?.full_name}
                                    {linkedProfessionals.length > 1 && ` +${linkedProfessionals.length - 1}`}
                                </div>
                            </div>
                        ) : (
                            <div className="text-xs text-slate-500 italic py-1">
                                Sin entrenador o staff vinculado
                            </div>
                        )}
                    </div>

                </div>
            </div>

            {/* Edit Identity Modal */}
            <AnimatePresence>
                {isEditingModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl space-y-6 text-slate-100"
                        >
                            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                                <div className="flex items-center gap-2">
                                    <Sparkles className="w-5 h-5 text-red-500" />
                                    <h3 className="text-lg font-bold">Personalizar Identidad Fitness</h3>
                                </div>
                                <button
                                    onClick={() => setIsEditingModal(false)}
                                    className="p-1 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            {/* Disciplina Principal */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                                    Disciplina Principal
                                </label>
                                <input
                                    type="text"
                                    value={discipline}
                                    onChange={(e) => setDiscipline(e.target.value)}
                                    placeholder="Ej. Functional Fitness, Hyrox Athlete, Runner"
                                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-500"
                                />
                            </div>

                            {/* Nivel Atleta */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                                    Nivel de Atleta
                                </label>
                                <div className="grid grid-cols-2 gap-2">
                                    {ATHLETE_LEVELS.map((lvl) => (
                                        <button
                                            key={lvl.level}
                                            type="button"
                                            onClick={() => setLevel(lvl.level)}
                                            className={`px-3 py-2 rounded-xl text-xs font-semibold text-left transition-all border ${level === lvl.level
                                                    ? 'border-red-500 bg-red-500/10 text-white'
                                                    : 'border-slate-800 bg-slate-950 text-slate-400 hover:bg-slate-800'
                                                }`}
                                        >
                                            <div className="font-bold">{lvl.level}</div>
                                            <div className="text-[10px] opacity-75">{lvl.label}</div>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {/* Deportes / Modalidades */}
                            <div className="space-y-2">
                                <label className="text-xs font-semibold text-slate-300 uppercase tracking-wider flex justify-between">
                                    <span>Deportes y Modalidades</span>
                                    <span className="text-slate-500">{modalities.length}/6 selec.</span>
                                </label>
                                <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto p-1">
                                    {AVAILABLE_SPORTS.map((sport) => {
                                        const isSelected = modalities.includes(sport);
                                        return (
                                            <button
                                                key={sport}
                                                type="button"
                                                onClick={() => toggleModality(sport)}
                                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border flex items-center gap-1.5 ${isSelected
                                                        ? 'border-red-500 bg-red-500/20 text-red-300'
                                                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700'
                                                    }`}
                                            >
                                                {isSelected && <Check className="w-3 h-3 text-red-400" />}
                                                {sport}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Footer actions */}
                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                                <button
                                    type="button"
                                    onClick={() => setIsEditingModal(false)}
                                    className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:bg-slate-800"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSave}
                                    disabled={saving}
                                    className="px-5 py-2 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-red-600 to-amber-600 hover:from-red-500 hover:to-amber-500 shadow-lg shadow-red-900/30 flex items-center gap-1.5 disabled:opacity-50"
                                >
                                    {saving ? 'Guardando...' : 'Guardar Cambios'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
