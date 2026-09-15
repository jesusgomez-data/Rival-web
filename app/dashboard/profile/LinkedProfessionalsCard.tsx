"use client";

import React, { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import {
    HeartHandshake, UserCheck, Plus, Trash2, Search, ExternalLink,
    Shield, MessageCircle, X, Sparkles
} from "lucide-react";
import { linkProfessional, unlinkProfessional, searchProfessionals } from "./identity-actions";

interface ProfessionalItem {
    id: string;
    role: string;
    status: string;
    professional: {
        id: string;
        full_name: string;
        username: string;
        avatar_url?: string;
        account_type?: string;
        main_sport?: string;
        location?: string;
    };
}

interface LinkedProfessionalsCardProps {
    linkedProfessionals: ProfessionalItem[];
    isOwner: boolean;
    onProfessionalsUpdated: (updated: ProfessionalItem[]) => void;
}

const ROLE_LABELS: Record<string, { label: string; color: string }> = {
    coach: { label: 'Head Coach', color: 'from-red-500 to-amber-500' },
    personal_trainer: { label: 'Entrenador Personal (PT)', color: 'from-blue-500 to-indigo-500' },
    nutritionist: { label: 'Nutricionista Deportivo', color: 'from-emerald-500 to-teal-500' },
    physiotherapist: { label: 'Fisioterapeuta', color: 'from-purple-500 to-pink-500' },
};

export default function LinkedProfessionalsCard({
    linkedProfessionals: initialPros,
    isOwner,
    onProfessionalsUpdated
}: LinkedProfessionalsCardProps) {
    const [pros, setPros] = useState<ProfessionalItem[]>(initialPros || []);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [selectedRole, setSelectedRole] = useState('coach');
    const [searching, setSearching] = useState(false);
    const [linking, setLinking] = useState(false);

    const handleSearch = async (query: string) => {
        setSearchQuery(query);
        if (query.trim().length < 2) {
            setSearchResults([]);
            return;
        }

        setSearching(true);
        try {
            const results = await searchProfessionals(query);
            setSearchResults(results);
        } catch (err) {
            console.error(err);
        } finally {
            setSearching(false);
        }
    };

    const handleLink = async (profId: string) => {
        setLinking(true);
        try {
            const res = await linkProfessional(profId, selectedRole);
            if (res.success && res.link) {
                // Fetch fresh search target
                const target = searchResults.find(r => r.id === profId);
                const newProfItem: ProfessionalItem = {
                    id: res.link.id,
                    role: selectedRole,
                    status: 'active',
                    professional: target
                };
                const updated = [...pros, newProfItem];
                setPros(updated);
                onProfessionalsUpdated(updated);
                setIsAddModalOpen(false);
                setSearchQuery('');
                setSearchResults([]);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setLinking(false);
        }
    };

    const handleUnlink = async (linkId: string) => {
        if (!confirm("¿Desvincular a este profesional de tu equipo técnico?")) return;

        try {
            const res = await unlinkProfessional(linkId);
            if (res.success) {
                const updated = pros.filter(p => p.id !== linkId);
                setPros(updated);
                onProfessionalsUpdated(updated);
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
                        <HeartHandshake className="w-5 h-5 text-emerald-400" />
                        Staff Técnico & Profesionales Vinculados
                    </h3>
                    <p className="text-xs text-slate-400">
                        Equipo de entrenadores, nutricionistas y fisioterapeutas que supervisan tu rendimiento.
                    </p>
                </div>

                {isOwner && (
                    <button
                        onClick={() => setIsAddModalOpen(true)}
                        className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-black text-xs uppercase tracking-widest shadow-[0_0_20px_rgba(220,38,38,0.35)] border border-red-500/40 flex items-center gap-2 transition-all cursor-pointer active:scale-95"
                    >
                        <Plus className="w-4 h-4" />
                        + VINCULAR PROFESIONAL
                    </button>
                )}
            </div>

            {/* Grid of Linked Professionals */}
            {pros.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pros.map((p) => {
                        const roleObj = ROLE_LABELS[p.role] || { label: p.role, color: 'from-slate-600 to-slate-800' };
                        return (
                            <motion.div
                                key={p.id}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                className="bg-slate-900/90 border border-slate-800/90 hover:border-emerald-500/40 rounded-2xl p-4 shadow-lg transition-all flex flex-col justify-between space-y-4"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-12 h-12 rounded-full overflow-hidden relative bg-slate-800 border-2 border-slate-700 shrink-0">
                                        {p.professional?.avatar_url ? (
                                            <Image
                                                src={p.professional.avatar_url}
                                                alt={p.professional.full_name || 'Pro'}
                                                fill
                                                className="object-cover"
                                            />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center font-bold text-slate-300">
                                                {(p.professional?.full_name || 'P')[0]}
                                            </div>
                                        )}
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-extrabold text-white bg-gradient-to-r ${roleObj.color} uppercase tracking-wider mb-1`}>
                                            {roleObj.label}
                                        </span>
                                        <h4 className="text-sm font-bold text-white truncate">
                                            {p.professional?.full_name || 'Profesional'}
                                        </h4>
                                        <p className="text-xs text-slate-400 truncate">
                                            @{p.professional?.username || 'usuario'}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between border-t border-slate-800 pt-3 text-xs">
                                    <Link
                                        href={`/dashboard/profile/${p.professional?.username}`}
                                        className="text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1"
                                    >
                                        Ver Perfil <ExternalLink className="w-3 h-3" />
                                    </Link>

                                    {isOwner && (
                                        <button
                                            onClick={() => handleUnlink(p.id)}
                                            className="text-slate-500 hover:text-red-400 p-1"
                                            title="Desvincular profesional"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    )}
                                </div>
                            </motion.div>
                        );
                    })}
                </div>
            ) : (
                <div className="text-center py-12 bg-slate-900/50 rounded-2xl border border-slate-800 text-slate-500 text-sm">
                    No tienes entrenadores ni profesionales vinculados aún.
                </div>
            )}

            {/* Link Professional Modal */}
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
                                    <HeartHandshake className="w-4 h-4 text-emerald-400" /> Vincular Profesional al Equipo
                                </h3>
                                <button onClick={() => setIsAddModalOpen(false)} className="text-slate-400 hover:text-white">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>

                            <div className="space-y-4">
                                <div>
                                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                                        Rol del Profesional
                                    </label>
                                    <select
                                        value={selectedRole}
                                        onChange={(e) => setSelectedRole(e.target.value)}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                                    >
                                        <option value="coach">Head Coach / Entrenador Principal</option>
                                        <option value="personal_trainer">Personal Trainer (PT)</option>
                                        <option value="nutritionist">Nutricionista Deportivo</option>
                                        <option value="physiotherapist">Fisioterapeuta</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-1">
                                        Buscar Atleta o Profesional por Nombre / Username
                                    </label>
                                    <div className="relative">
                                        <input
                                            type="text"
                                            value={searchQuery}
                                            onChange={(e) => handleSearch(e.target.value)}
                                            placeholder="Escribe un nombre o @username..."
                                            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-sm text-white focus:outline-none focus:border-emerald-500"
                                        />
                                        <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
                                    </div>
                                </div>

                                {/* Results List */}
                                <div className="max-h-48 overflow-y-auto space-y-2 border border-slate-800 rounded-xl p-2 bg-slate-950/60">
                                    {searching ? (
                                        <div className="text-center py-4 text-xs text-slate-500">Buscando...</div>
                                    ) : searchResults.length > 0 ? (
                                        searchResults.map((user) => (
                                            <div
                                                key={user.id}
                                                className="flex items-center justify-between p-2 rounded-lg hover:bg-slate-900 transition-colors"
                                            >
                                                <div className="flex items-center gap-2">
                                                    <div className="w-8 h-8 rounded-full bg-slate-800 relative overflow-hidden">
                                                        {user.avatar_url ? (
                                                            <Image src={user.avatar_url} alt={user.full_name} fill className="object-cover" />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center font-bold text-xs text-slate-300">
                                                                {user.full_name[0]}
                                                            </div>
                                                        )}
                                                    </div>
                                                    <div>
                                                        <div className="text-xs font-bold text-white">{user.full_name}</div>
                                                        <div className="text-[10px] text-slate-400">@{user.username}</div>
                                                    </div>
                                                </div>

                                                <button
                                                    onClick={() => handleLink(user.id)}
                                                    disabled={linking}
                                                    className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-500 hover:to-rose-600 text-white font-black text-xs uppercase tracking-wider shadow-[0_0_12px_rgba(220,38,38,0.3)] border border-red-500/40 cursor-pointer active:scale-95 disabled:opacity-50"
                                                >
                                                    {linking ? '...' : 'VINCULAR'}
                                                </button>
                                            </div>
                                        ))
                                    ) : searchQuery.length >= 2 ? (
                                        <div className="text-center py-4 text-xs text-slate-500">No se encontraron resultados</div>
                                    ) : (
                                        <div className="text-center py-4 text-xs text-slate-500">Ingresa al menos 2 caracteres para buscar</div>
                                    )}
                                </div>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
