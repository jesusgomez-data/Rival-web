"use client";

import { useState, useEffect, useMemo } from "react";
import { Trophy, Medal, Flame, Users, Swords, Star, Search, X, Crown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { clsx } from "clsx";
import FollowButton from "../explore/FollowButton";
import { getRankings } from "./ranking-actions";

interface LeaderboardClientProps {
    initialData: any[];
    currentUser: any;
    followedIds: string[] | Set<string>;
}

export default function LeaderboardClient({ initialData, currentUser, followedIds }: LeaderboardClientProps) {
    const [category, setCategory] = useState<'xp' | 'combat' | 'social'>('xp');
    const [athletes, setAthletes] = useState<any[]>(initialData);
    const [loading, setLoading] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const followedSet = useMemo(
        () => (followedIds instanceof Set ? followedIds : new Set(followedIds || [])),
        [followedIds]
    );

    useEffect(() => {
        if (category === 'xp') {
            setAthletes(initialData);
            return;
        }

        async function load() {
            setLoading(true);
            const data = await getRankings(category);
            setAthletes(data || []);
            setLoading(false);
        }
        load();
    }, [category, initialData]);

    const getStatValue = (athlete: any) => {
        if (category === 'xp') return (athlete.xp_points || 0).toLocaleString();
        if (category === 'combat') return athlete.duels_won?.[0]?.count || 0;
        if (category === 'social') return athlete.followers?.[0]?.count || 0;
        return athlete.level || 1;
    };

    const getStatUnit = () => {
        if (category === 'xp') return 'XP';
        if (category === 'combat') return 'Victorias';
        if (category === 'social') return 'Seguidores';
        return 'Nivel';
    };

    const filteredAthletes = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return athletes;
        return athletes.filter(
            (a) =>
                (a.full_name || '').toLowerCase().includes(q) ||
                (a.username || '').toLowerCase().includes(q)
        );
    }, [athletes, searchQuery]);

    // Mostrar podio visual solo cuando no hay filtro de búsqueda activo y hay al menos 3 atletas
    const showPodium = !loading && !searchQuery.trim() && filteredAthletes.length >= 3;
    const top3 = showPodium ? filteredAthletes.slice(0, 3) : [];
    const tableList = showPodium ? filteredAthletes.slice(3) : filteredAthletes;
    const tableOffset = showPodium ? 3 : 0;

    return (
        <div className="space-y-5 animate-in fade-in duration-300">
            {/* ── Tabs + Buscador ── */}
            <div className="flex flex-col sm:flex-row gap-3 sm:items-center justify-between">
                <div className="grid grid-cols-3 sm:inline-flex bg-card p-1 rounded-2xl border border-border gap-1">
                    <button
                        type="button"
                        onClick={() => setCategory('xp')}
                        className={clsx(
                            "flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all",
                            category === 'xp' ? "bg-brand-red text-white shadow-sm" : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        <Trophy className="w-3.5 h-3.5 shrink-0" />
                        <span>XP Global</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setCategory('combat')}
                        className={clsx(
                            "flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all",
                            category === 'combat' ? "bg-brand-red text-white shadow-sm" : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        <Swords className="w-3.5 h-3.5 shrink-0" />
                        <span>Duelos</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setCategory('social')}
                        className={clsx(
                            "flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-xl text-[10px] sm:text-xs font-black uppercase tracking-wider transition-all",
                            category === 'social' ? "bg-brand-red text-white shadow-sm" : "text-muted-foreground hover:text-foreground"
                        )}
                    >
                        <Users className="w-3.5 h-3.5 shrink-0" />
                        <span>Comunidad</span>
                    </button>
                </div>

                <div className="relative sm:w-64">
                    <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Buscar atleta..."
                        className="w-full bg-card border border-border rounded-xl pl-9 pr-8 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-brand-red transition-colors"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                            aria-label="Limpiar búsqueda"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>
            </div>

            {/* ── Podio Top 3 (#2 · #1 · #3) ── */}
            {showPodium && (
                <div className="grid grid-cols-3 gap-2.5 sm:gap-4 items-end pt-2">
                    {[
                        { athlete: top3[1], rank: 2, accent: 'border-zinc-400/40', medalColor: 'text-zinc-400', heightCls: 'pt-4 pb-4' },
                        { athlete: top3[0], rank: 1, accent: 'border-amber-400/60 bg-gradient-to-b from-brand-red/10 to-card', medalColor: 'text-amber-400', heightCls: 'pt-6 pb-5 sm:-mt-2 shadow-lg' },
                        { athlete: top3[2], rank: 3, accent: 'border-orange-500/40', medalColor: 'text-orange-500', heightCls: 'pt-4 pb-4' },
                    ].map(({ athlete, rank, accent, medalColor, heightCls }) => {
                        const isMe = athlete.id === currentUser?.id;
                        return (
                            <Link
                                key={athlete.id}
                                href={athlete.username ? `/dashboard/profile/${athlete.username}` : '/dashboard/leaderboard'}
                                className={clsx(
                                    "group bg-card border rounded-2xl sm:rounded-3xl px-2.5 sm:px-4 text-center flex flex-col items-center transition-all hover:border-brand-red/60",
                                    accent,
                                    heightCls
                                )}
                            >
                                <div className="flex items-center gap-1 mb-2">
                                    {rank === 1 ? (
                                        <Crown className="w-4 h-4 sm:w-5 sm:h-5 text-amber-400" />
                                    ) : (
                                        <Medal className={clsx("w-4 h-4", medalColor)} />
                                    )}
                                    <span className={clsx("font-mono text-[10px] sm:text-xs font-black", medalColor)}>
                                        #{rank}
                                    </span>
                                </div>

                                <div
                                    className={clsx(
                                        "rounded-2xl overflow-hidden relative border-2 bg-muted mb-2.5 shrink-0",
                                        rank === 1 ? "w-14 h-14 sm:w-16 sm:h-16 border-amber-400" : "w-11 h-11 sm:w-14 sm:h-14 border-border"
                                    )}
                                >
                                    <Image
                                        src={athlete.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(athlete.full_name || 'U')}&background=EF4444&color=fff`}
                                        alt={athlete.full_name || 'Atleta'}
                                        fill
                                        className="object-cover"
                                    />
                                </div>

                                <p className={clsx(
                                    "font-heading font-black italic uppercase text-[11px] sm:text-sm leading-tight truncate w-full group-hover:text-brand-red transition-colors",
                                    isMe ? "text-brand-red" : "text-foreground"
                                )}>
                                    {athlete.full_name || athlete.username}
                                </p>
                                <p className="text-[9px] font-mono text-muted-foreground truncate w-full mt-0.5">
                                    @{athlete.username}
                                </p>

                                <div className="mt-2.5 px-2.5 py-1 rounded-xl bg-muted/60 border border-border">
                                    <span className="font-heading font-black italic text-xs sm:text-base text-foreground tabular-nums">
                                        {getStatValue(athlete)}
                                    </span>
                                    <span className="text-[8px] sm:text-[9px] font-mono font-bold text-muted-foreground uppercase ml-1">
                                        {getStatUnit()}
                                    </span>
                                </div>
                            </Link>
                        );
                    })}
                </div>
            )}

            {/* ── Tabla de Clasificación ── */}
            <div className="bg-card border border-border rounded-3xl overflow-hidden shadow-sm">
                {loading ? (
                    <div className="p-16 flex flex-col items-center justify-center gap-3">
                        <Flame className="w-8 h-8 text-brand-red animate-pulse" />
                        <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">Cargando clasificación...</p>
                    </div>
                ) : tableList.length > 0 ? (
                    <div className="divide-y divide-border">
                        {tableList.map((athlete: any, idx: number) => {
                            const rank = tableOffset + idx + 1;
                            const isMe = athlete.id === currentUser?.id;

                            return (
                                <div
                                    key={athlete.id}
                                    className={clsx(
                                        "group flex items-center gap-3 px-3.5 py-3 sm:px-5 sm:py-4 transition-colors hover:bg-muted/40",
                                        isMe && "bg-brand-red/5"
                                    )}
                                >
                                    {/* Posición */}
                                    <div className="w-8 sm:w-10 flex justify-center shrink-0">
                                        <span className={clsx(
                                            "font-mono text-xs sm:text-sm font-black tabular-nums",
                                            rank === 1 ? "text-amber-400" :
                                            rank === 2 ? "text-zinc-400" :
                                            rank === 3 ? "text-orange-500" : "text-muted-foreground"
                                        )}>
                                            #{rank}
                                        </span>
                                    </div>

                                    {/* Avatar */}
                                    <Link
                                        href={athlete.username ? `/dashboard/profile/${athlete.username}` : '/dashboard/leaderboard'}
                                        className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-muted border border-border overflow-hidden relative group-hover:border-brand-red/50 transition-colors shrink-0"
                                    >
                                        <Image
                                            src={athlete.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(athlete.full_name || 'U')}&background=EF4444&color=fff`}
                                            alt={athlete.full_name || 'Atleta'}
                                            fill
                                            className="object-cover"
                                        />
                                    </Link>

                                    {/* Nombre y usuario */}
                                    <Link
                                        href={athlete.username ? `/dashboard/profile/${athlete.username}` : '/dashboard/leaderboard'}
                                        className="flex-1 min-w-0"
                                    >
                                        <div className="flex items-center gap-1.5">
                                            <h3 className={clsx(
                                                "font-heading font-black italic uppercase tracking-tight text-xs sm:text-sm group-hover:text-brand-red transition-colors truncate",
                                                isMe ? "text-brand-red" : "text-foreground"
                                            )}>
                                                {athlete.full_name || athlete.username}
                                            </h3>
                                            {isMe && (
                                                <span className="text-[8px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-brand-red/15 text-brand-red shrink-0">
                                                    Tú
                                                </span>
                                            )}
                                            {athlete.level >= 10 && <Star className="w-3 h-3 text-amber-400 fill-amber-400 shrink-0" />}
                                        </div>
                                        <p className="text-[10px] font-mono text-muted-foreground truncate mt-0.5">
                                            @{athlete.username} · Lvl {athlete.level || 1}
                                        </p>
                                    </Link>

                                    {/* Puntuación */}
                                    <div className="text-right shrink-0">
                                        <p className="text-sm sm:text-lg font-heading font-black text-foreground italic leading-none tabular-nums">
                                            {getStatValue(athlete)}
                                        </p>
                                        <p className="text-[8px] sm:text-[9px] font-mono text-muted-foreground font-bold uppercase tracking-wider mt-0.5">
                                            {getStatUnit()}
                                        </p>
                                    </div>

                                    {/* Follow */}
                                    {!isMe && (
                                        <div className="shrink-0">
                                            <span className="sm:hidden">
                                                <FollowButton targetId={athlete.id} isFollowingInitial={followedSet.has(athlete.id)} variant="icon" />
                                            </span>
                                            <span className="hidden sm:block">
                                                <FollowButton targetId={athlete.id} isFollowingInitial={followedSet.has(athlete.id)} variant="small" />
                                            </span>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="p-14 text-center">
                        <p className="text-sm font-bold text-muted-foreground">
                            {searchQuery
                                ? `No se encontraron atletas con "${searchQuery}".`
                                : 'No hay datos disponibles en esta categoría.'}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
