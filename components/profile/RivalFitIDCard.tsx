"use client";

import React, { useState, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
    Trophy, Zap, Building2, Flame, HeartHandshake,
    Edit2, Share2, Download, QrCode, RotateCcw,
    ShieldCheck, Check, X, Sparkles, ExternalLink,
    ChevronRight, Dumbbell, Activity, Star, UserCheck
} from "lucide-react";
import clsx from "clsx";
import { updateSportsModalitiesAndLevel } from "@/app/dashboard/profile/identity-actions";

export interface RivalFitIDCardProps {
    profile: {
        id?: string;
        full_name?: string;
        username?: string;
        avatar_url?: string;
        gym_home?: string;
        level?: string | number;
        xp_points?: number;
        country?: string;
        bio?: string;
        power_stat?: number;
        endurance_stat?: number;
        agility_stat?: number;
        consistency_stat?: number;
    };
    isOwner: boolean;
    sportsModalities: string[];
    athleteLevel: string;
    primaryDiscipline: string;
    homeBox?: string;
    linkedProfessionals: any[];
    stats?: {
        totalWorkouts?: number;
        totalVolume?: number;
        streak?: number;
        prCount?: number;
        wins?: number;
    };
    onUpdateHeader?: (newModalities: string[], newLevel: string, newDiscipline: string) => void;
    onOpenLinkCoach?: () => void;
}

const AVAILABLE_SPORTS = [
    "Hyrox", "CrossFit", "Running", "Powerlifting", "DEKA", "Halterofilia",
    "Track & Field", "Triatlón", "Padel", "Calistenia", "Natación", "Ciclismo", "Obstacle Course (OCR)"
];

const ATHLETE_LEVELS = [
    { level: "Amateur", label: "Amateur / Iniciación", color: "from-blue-500 to-indigo-600", border: "border-blue-500/40", glow: "shadow-blue-500/20" },
    { level: "Scaled", label: "Scaled / Adaptado", color: "from-emerald-500 to-teal-600", border: "border-emerald-500/40", glow: "shadow-emerald-500/20" },
    { level: "Rx", label: "Rx / Competidor Estándar", color: "from-amber-500 to-orange-600", border: "border-amber-500/40", glow: "shadow-amber-500/20" },
    { level: "Elite", label: "Elite / Alto Rendimiento", color: "from-rose-500 to-red-600", border: "border-red-500/40", glow: "shadow-red-500/30" },
    { level: "Pro", label: "Pro / Atleta Profesional", color: "from-purple-500 to-pink-600", border: "border-purple-500/40", glow: "shadow-purple-500/30" }
];

export default function RivalFitIDCard({
    profile,
    isOwner,
    sportsModalities: initialModalities,
    athleteLevel: initialLevel,
    primaryDiscipline: initialDiscipline,
    homeBox,
    linkedProfessionals = [],
    stats,
    onUpdateHeader,
    onOpenLinkCoach
}: RivalFitIDCardProps) {
    const cardRef = useRef<HTMLDivElement>(null);
    const [isFlipped, setIsFlipped] = useState(false);
    const [isEditingModal, setIsEditingModal] = useState(false);
    const [isDownloading, setIsDownloading] = useState(false);

    // Editing state
    const [modalities, setModalities] = useState<string[]>(initialModalities || ["Hyrox", "CrossFit", "Running"]);
    const [level, setLevel] = useState<string>(initialLevel || "Rx");
    const [discipline, setDiscipline] = useState<string>(initialDiscipline || "Functional Fitness");
    const [saving, setSaving] = useState(false);

    const currentLevelObj = ATHLETE_LEVELS.find(l => l.level === (initialLevel || level)) || ATHLETE_LEVELS[2];

    // Serial ID calculation
    const athleteSerial = `RF-${(profile.username || 'ATHL').slice(0, 4).toUpperCase()}-${(profile.id || '2026').slice(0, 4).toUpperCase()}`;

    // Overall Rating Calculation (0-99)
    const overallRating = Math.min(
        Math.max(
            Math.round(
                (Math.min((profile.power_stat || 70), 99) * 0.25) +
                (Math.min((profile.endurance_stat || 75), 99) * 0.25) +
                (Math.min((profile.agility_stat || 68), 99) * 0.2) +
                (Math.min((profile.consistency_stat || 80), 99) * 0.15) +
                (Math.min((stats?.streak || 3) * 3, 99) * 0.15)
            ),
            50
        ),
        99
    );

    const toggleModality = (sport: string) => {
        if (modalities.includes(sport)) {
            if (modalities.length === 1) return;
            setModalities(modalities.filter(s => s !== sport));
        } else {
            if (modalities.length >= 5) return;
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
                if (onUpdateHeader) {
                    onUpdateHeader(modalities, level, discipline);
                }
                setIsEditingModal(false);
            }
        } catch (err) {
            console.error("Error updating ID credentials:", err);
        } finally {
            setSaving(false);
        }
    };

    const handleDownload = async () => {
        if (!cardRef.current) return;
        setIsDownloading(true);
        try {
            const { toPng } = await import("html-to-image");
            await new Promise(r => setTimeout(r, 150));
            const dataUrl = await toPng(cardRef.current, {
                cacheBust: true,
                pixelRatio: 2.5,
                backgroundColor: '#09090b',
                style: {
                    transform: 'none'
                }
            });
            const link = document.createElement("a");
            link.download = `rivalfit-id-${profile.username || 'athlete'}.png`;
            link.href = dataUrl;
            link.click();
        } catch (e) {
            console.error("Error generating RivalFit ID image:", e);
        } finally {
            setIsDownloading(false);
        }
    };

    const handleShare = async () => {
        const publicUrl = typeof window !== 'undefined'
            ? `${window.location.origin}/dashboard/profile/${profile.username}`
            : `https://rivalfit.app/dashboard/profile/${profile.username}`;

        if (navigator.share) {
            try {
                await navigator.share({
                    title: `RivalFit ID · ${profile.full_name || 'Athlete'}`,
                    text: `Credencial Oficial de Atleta RivalFit · Nivel ${initialLevel || level} (${overallRating} OVR)`,
                    url: publicUrl
                });
            } catch (err) {
                // Ignore cancel
            }
        } else {
            navigator.clipboard.writeText(publicUrl);
            alert("Enlace a tu RivalFit ID copiado al portapapeles");
        }
    };

    const activeCoach = linkedProfessionals.find(p => p.role === 'coach' || p.role === 'head_coach') || linkedProfessionals[0];

    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?data=${encodeURIComponent(
        typeof window !== 'undefined' ? `${window.location.origin}/dashboard/profile/${profile.username}` : `https://rivalfit.app/dashboard/profile/${profile.username}`
    )}&size=200x200&color=ffffff&bgcolor=09090b`;

    return (
        <div className="w-full mb-6">
            {/* ── CARD CONTAINER (with perspective for flip) ── */}
            <div className="relative w-full perspective-[1200px]">
                <div
                    ref={cardRef}
                    className={clsx(
                        "relative w-full rounded-3xl overflow-hidden border transition-all duration-500 shadow-2xl backdrop-blur-2xl",
                        currentLevelObj.border,
                        currentLevelObj.glow,
                        "bg-gradient-to-b from-[#111317] via-[#0b0c0e] to-[#060708]"
                    )}
                >
                    {/* Metallic Holographic Sheen Overlay */}
                    <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_60%_at_50%_-20%,rgba(220,38,38,0.18),transparent)] pointer-events-none" />
                    <div className="absolute inset-0 opacity-[0.03] bg-[radial-gradient(#fff_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

                    {/* Corner Accent Lines for Passport Tech Look */}
                    <div className="absolute top-0 left-0 w-8 h-8 border-t-2 border-l-2 border-white/20 rounded-tl-2xl pointer-events-none" />
                    <div className="absolute top-0 right-0 w-8 h-8 border-t-2 border-r-2 border-white/20 rounded-tr-2xl pointer-events-none" />
                    <div className="absolute bottom-0 left-0 w-8 h-8 border-b-2 border-l-2 border-white/20 rounded-bl-2xl pointer-events-none" />
                    <div className="absolute bottom-0 right-0 w-8 h-8 border-b-2 border-r-2 border-white/20 rounded-br-2xl pointer-events-none" />

                    {/* ══════════════ FRONT OF THE CARD ══════════════ */}
                    {!isFlipped ? (
                        <div className="p-5 md:p-7 relative z-10 space-y-5">
                            {/* 1. Header Credential Bar */}
                            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-red-600 to-red-900 p-0.5 shadow-lg shadow-red-900/40 flex items-center justify-center">
                                        <div className="w-full h-full bg-black/40 rounded-[10px] flex items-center justify-center">
                                            <Trophy className="w-4 h-4 text-white" />
                                        </div>
                                    </div>
                                    <div>
                                        <div className="flex items-center gap-1.5">
                                            <span className="font-outfit font-black tracking-widest text-xs md:text-sm text-white uppercase italic">
                                                Rival<span className="text-[#DC2626]">Fit</span> ID
                                            </span>
                                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-wider bg-red-500/10 text-red-400 border border-red-500/20">
                                                <ShieldCheck className="w-2.5 h-2.5" /> Oficial
                                            </span>
                                        </div>
                                        <p className="text-[9px] font-mono text-gray-400 tracking-wider">
                                            {athleteSerial}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center gap-2">
                                    {/* Level Tier Badge */}
                                    <div className={`px-2.5 py-1 rounded-xl text-[10px] font-black uppercase tracking-wider text-white bg-gradient-to-r ${currentLevelObj.color} shadow-sm flex items-center gap-1`}>
                                        <Star className="w-3 h-3 fill-white" />
                                        {initialLevel || level}
                                    </div>

                                    {/* Flip Button */}
                                    <button
                                        type="button"
                                        onClick={() => setIsFlipped(true)}
                                        className="p-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-gray-400 hover:text-white border border-white/[0.08] transition-all"
                                        title="Ver QR Pass"
                                    >
                                        <QrCode className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>

                            {/* 2. Athlete Core Identity & Disciplines */}
                            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                                <div className="flex items-center gap-4">
                                    {/* Avatar with verified status ring */}
                                    <div className="relative shrink-0">
                                        <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl overflow-hidden ring-2 ring-white/10 relative shadow-xl bg-zinc-900">
                                            {profile.avatar_url ? (
                                                <Image
                                                    src={profile.avatar_url}
                                                    alt={profile.full_name || 'Athlete'}
                                                    fill
                                                    className="object-cover"
                                                />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center font-black text-xl text-gray-500">
                                                    {(profile.full_name || 'A')[0]}
                                                </div>
                                            )}
                                        </div>
                                        <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-red-600 border-2 border-[#09090b] flex items-center justify-center text-white shadow-md">
                                            <Zap className="w-2.5 h-2.5 fill-current" />
                                        </div>
                                    </div>

                                    {/* Name & Handle & Club */}
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <h2 className="text-xl md:text-2xl font-outfit font-black italic uppercase tracking-tight text-white leading-tight">
                                                {profile.full_name || 'Atleta'}
                                            </h2>
                                            {profile.country && (
                                                <span className="text-xs">{profile.country}</span>
                                            )}
                                        </div>

                                        <p className="text-[#DC2626] font-bold text-xs uppercase tracking-wider">
                                            @{profile.username || 'rival'}
                                        </p>

                                        {/* Primary discipline & Home box pills */}
                                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-white/[0.06] text-gray-300 border border-white/[0.08]">
                                                <Zap className="w-3 h-3 text-red-400" />
                                                {initialDiscipline || discipline}
                                            </span>

                                            {(homeBox || profile.gym_home) && (
                                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-semibold bg-white/[0.06] text-gray-300 border border-white/[0.08]">
                                                    <Building2 className="w-3 h-3 text-amber-400" />
                                                    {homeBox || profile.gym_home}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                {/* Overall Rating (OVR) Badge */}
                                <div className="sm:self-center shrink-0 flex sm:flex-col items-center justify-between w-full sm:w-auto bg-black/40 border border-white/[0.08] px-4 py-2.5 rounded-2xl">
                                    <span className="text-[9px] font-black uppercase tracking-widest text-gray-400">
                                        RIVAL OVR
                                    </span>
                                    <div className="flex items-baseline gap-1">
                                        <span className="text-3xl font-outfit font-black italic text-white leading-none">
                                            {overallRating}
                                        </span>
                                        <span className="text-[10px] font-bold text-[#DC2626]">/99</span>
                                    </div>
                                </div>
                            </div>

                            {/* 3. Modalities Bar + Affiliated Coach */}
                            <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
                                {/* Left: Sports Modalities Tags */}
                                <div className="md:col-span-8 bg-black/30 border border-white/[0.06] p-3 rounded-2xl">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-[10px] uppercase font-black tracking-widest text-gray-400 flex items-center gap-1.5">
                                            <Flame className="w-3.5 h-3.5 text-orange-400" /> Modalidades Activas
                                        </span>
                                        {isOwner && (
                                            <button
                                                type="button"
                                                onClick={() => setIsEditingModal(true)}
                                                className="text-[10px] text-red-400 hover:text-red-300 font-bold flex items-center gap-1 transition-colors"
                                            >
                                                <Edit2 className="w-2.5 h-2.5" /> Editar
                                            </button>
                                        )}
                                    </div>

                                    <div className="flex flex-wrap gap-1.5">
                                        {(initialModalities || modalities).map((sport) => (
                                            <span
                                                key={sport}
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-white/[0.05] hover:bg-white/[0.08] border border-white/[0.08] text-gray-200 text-[11px] font-bold transition-all"
                                            >
                                                <Flame className="w-3 h-3 text-orange-400" />
                                                {sport}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* Right: Coach / Staff Técnico Direct Connection */}
                                <div className="md:col-span-4 bg-black/30 border border-white/[0.06] p-3 rounded-2xl flex flex-col justify-between">
                                    <span className="text-[10px] uppercase font-black tracking-widest text-gray-400 flex items-center gap-1 mb-1.5">
                                        <HeartHandshake className="w-3.5 h-3.5 text-emerald-400" /> Coach / Staff
                                    </span>

                                    {activeCoach ? (
                                        <div className="flex items-center gap-2.5">
                                            <div className="w-7 h-7 rounded-full overflow-hidden bg-zinc-800 relative ring-1 ring-white/10 shrink-0">
                                                {activeCoach.professional?.avatar_url ? (
                                                    <Image
                                                        src={activeCoach.professional.avatar_url}
                                                        alt="Coach"
                                                        fill
                                                        className="object-cover"
                                                    />
                                                ) : (
                                                    <div className="w-full h-full flex items-center justify-center font-bold text-xs text-white">
                                                        {(activeCoach.professional?.full_name || 'C')[0]}
                                                    </div>
                                                )}
                                            </div>
                                            <div className="min-w-0">
                                                <p className="text-[11px] font-bold text-white truncate">
                                                    {activeCoach.professional?.full_name || 'Entrenador'}
                                                </p>
                                                <p className="text-[9px] text-emerald-400 uppercase font-semibold">
                                                    {activeCoach.role === 'coach' ? 'Head Coach' : activeCoach.role}
                                                </p>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex items-center justify-between">
                                            <span className="text-[10px] text-gray-500 italic">Sin vincular</span>
                                            {isOwner && (
                                                <button
                                                    type="button"
                                                    onClick={onOpenLinkCoach}
                                                    className="text-[10px] font-black text-red-400 hover:text-red-300 uppercase tracking-wider flex items-center gap-0.5"
                                                >
                                                    + Vincular
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* 4. Core Athletic Attributes Strip */}
                            <div className="grid grid-cols-4 gap-2 pt-1 border-t border-white/[0.06]">
                                {[
                                    { label: "Potencia", val: profile.power_stat || 70, color: "bg-red-500" },
                                    { label: "Resistencia", val: profile.endurance_stat || 75, color: "bg-amber-500" },
                                    { label: "Agilidad", val: profile.agility_stat || 68, color: "bg-blue-500" },
                                    { label: "Constancia", val: profile.consistency_stat || 80, color: "bg-emerald-500" },
                                ].map((item) => (
                                    <div key={item.label} className="bg-white/[0.02] border border-white/[0.04] p-2 rounded-xl text-center">
                                        <p className="text-xs font-black text-white">{Math.min(item.val, 99)}</p>
                                        <p className="text-[8px] font-black uppercase tracking-wider text-gray-400 mt-0.5 truncate">{item.label}</p>
                                        <div className="w-full h-1 bg-white/10 rounded-full mt-1.5 overflow-hidden">
                                            <div className={`h-full ${item.color} rounded-full`} style={{ width: `${Math.min(item.val, 99)}%` }} />
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* 5. Bottom Interactive Actions */}
                            <div className="flex items-center justify-between pt-2 border-t border-white/[0.06] text-xs">
                                <button
                                    type="button"
                                    onClick={() => setIsFlipped(true)}
                                    className="flex items-center gap-1.5 text-gray-400 hover:text-white font-bold text-[10px] uppercase tracking-wider transition-colors"
                                >
                                    <QrCode className="w-3.5 h-3.5 text-red-400" />
                                    <span>Girar QR Pass</span>
                                </button>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={handleShare}
                                        className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-gray-300 hover:text-white border border-white/[0.08] transition-all"
                                        title="Compartir ID"
                                    >
                                        <Share2 className="w-3.5 h-3.5" />
                                    </button>

                                    <button
                                        type="button"
                                        onClick={handleDownload}
                                        disabled={isDownloading}
                                        className="flex items-center gap-1.5 px-3 py-1.5 bg-[#DC2626] hover:bg-red-700 text-white rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-[0_0_15px_rgba(220,38,38,0.3)] disabled:opacity-50"
                                    >
                                        <Download className="w-3 h-3" />
                                        {isDownloading ? "..." : "Descargar ID"}
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        /* ══════════════ BACK OF THE CARD (QR PASS) ══════════════ */
                        <div className="p-6 md:p-8 relative z-10 space-y-6 flex flex-col items-center justify-center min-h-[380px] text-center">
                            <div className="flex items-center justify-between w-full pb-3 border-b border-white/[0.08]">
                                <span className="font-outfit font-black tracking-widest text-xs text-white uppercase italic">
                                    Rival<span className="text-[#DC2626]">Fit</span> Athlete Pass
                                </span>
                                <button
                                    type="button"
                                    onClick={() => setIsFlipped(false)}
                                    className="p-1.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.1] text-gray-400 hover:text-white border border-white/[0.08] transition-all flex items-center gap-1 text-[10px] font-bold"
                                >
                                    <RotateCcw className="w-3.5 h-3.5" /> Volver
                                </button>
                            </div>

                            {/* QR Code Graphic */}
                            <div className="p-3 bg-zinc-950 rounded-2xl border border-white/10 shadow-2xl relative group">
                                {/* eslint-disable-next-line @next/next/no-img-element */}
                                <img
                                    src={qrUrl}
                                    alt="Athlete QR Pass"
                                    className="w-40 h-40 rounded-xl"
                                />
                                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                    <div className="w-8 h-8 rounded-lg bg-[#DC2626] border-2 border-black flex items-center justify-center text-white font-black text-[10px]">
                                        RF
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-1">
                                <p className="font-mono text-xs tracking-widest text-gray-300 uppercase">
                                    {athleteSerial}
                                </p>
                                <p className="text-[10px] text-gray-500 uppercase tracking-wider font-medium">
                                    Escanear para acceso a boxes, check-in en competencias o perfil público
                                </p>
                            </div>

                            {/* Back Actions */}
                            <div className="flex items-center gap-3">
                                <button
                                    type="button"
                                    onClick={() => setIsFlipped(false)}
                                    className="px-4 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] text-white font-black text-xs uppercase tracking-wider transition-all"
                                >
                                    Ver Credencial Frontal
                                </button>
                                <button
                                    type="button"
                                    onClick={handleShare}
                                    className="p-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white transition-all"
                                    title="Compartir"
                                >
                                    <Share2 className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* ── EDIT CREDENTIALS MODAL ── */}
            <AnimatePresence>
                {isEditingModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-[#0e1013] border border-white/10 rounded-3xl p-6 w-full max-w-lg shadow-2xl relative max-h-[90vh] overflow-y-auto"
                        >
                            <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
                                <div className="flex items-center gap-2">
                                    <div className="w-8 h-8 rounded-xl bg-red-600/20 text-red-500 flex items-center justify-center font-bold">
                                        <Edit2 className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <h3 className="text-base font-outfit font-black uppercase text-white">
                                            Editar RivalFit ID
                                        </h3>
                                        <p className="text-[10px] text-gray-400">
                                            Ajusta tu disciplina principal, nivel y modalidades activas
                                        </p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setIsEditingModal(false)}
                                    className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-white/10"
                                >
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="space-y-5 py-4">
                                {/* Disciplina Principal */}
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-gray-300 mb-2">
                                        Disciplina Principal
                                    </label>
                                    <input
                                        type="text"
                                        value={discipline}
                                        onChange={(e) => setDiscipline(e.target.value)}
                                        placeholder="Ej: Functional Fitness, Hyrox, CrossFit"
                                        className="w-full bg-black/40 border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-red-500"
                                    />
                                </div>

                                {/* Nivel de Atleta */}
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-gray-300 mb-2">
                                        Nivel / Categoría
                                    </label>
                                    <div className="grid grid-cols-1 gap-2">
                                        {ATHLETE_LEVELS.map((lvl) => (
                                            <button
                                                type="button"
                                                key={lvl.level}
                                                onClick={() => setLevel(lvl.level)}
                                                className={clsx(
                                                    "flex items-center justify-between p-3 rounded-xl border text-left transition-all",
                                                    level === lvl.level
                                                        ? "bg-white/[0.08] border-red-500 text-white"
                                                        : "bg-black/30 border-white/[0.06] text-gray-400 hover:border-white/20"
                                                )}
                                            >
                                                <div className="flex items-center gap-2.5">
                                                    <span className={`w-3 h-3 rounded-full bg-gradient-to-r ${lvl.color}`} />
                                                    <span className="text-xs font-black uppercase">{lvl.label}</span>
                                                </div>
                                                {level === lvl.level && <Check className="w-4 h-4 text-red-500" />}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Modalidades & Deportes */}
                                <div>
                                    <label className="block text-xs font-black uppercase tracking-wider text-gray-300 mb-2">
                                        Modalidades Deportivas (Selecciona hasta 5)
                                    </label>
                                    <div className="flex flex-wrap gap-2">
                                        {AVAILABLE_SPORTS.map((sport) => {
                                            const isSelected = modalities.includes(sport);
                                            return (
                                                <button
                                                    type="button"
                                                    key={sport}
                                                    onClick={() => toggleModality(sport)}
                                                    className={clsx(
                                                        "px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 border",
                                                        isSelected
                                                            ? "bg-red-600 text-white border-red-500 shadow-md shadow-red-900/30"
                                                            : "bg-black/40 text-gray-400 border-white/[0.06] hover:border-white/20"
                                                    )}
                                                >
                                                    <Flame className="w-3 h-3 text-orange-400" />
                                                    {sport}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            <div className="flex gap-3 pt-3 border-t border-white/[0.08]">
                                <button
                                    type="button"
                                    onClick={() => setIsEditingModal(false)}
                                    className="flex-1 py-3 bg-white/[0.05] hover:bg-white/[0.1] text-gray-300 rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                                >
                                    Cancelar
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSave}
                                    disabled={saving}
                                    className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-red-900/40 disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {saving ? "Guardando..." : "Guardar Cambios"}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
