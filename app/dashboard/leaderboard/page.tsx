import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { TrendingUp, Swords, Trophy } from "lucide-react";
import Link from "next/link";
import LeaderboardClient from "./LeaderboardClient";
import ChallengesSection from "./ChallengesSection";
import { getActiveChallenges } from "./ranking-actions";

export const dynamic = 'force-dynamic';

export const metadata = {
    title: "Clasificación | RivalFit",
    description: "Ranking global de atletas por XP, victorias en duelos y comunidad.",
};

export default async function LeaderboardPage() {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    const [athletesRes, myFollowsRes, challenges, myProfileRes] = await Promise.all([
        supabase
            .from('profiles')
            .select('id, username, full_name, avatar_url, xp_points, level, is_official')
            .neq('is_official', true)
            .order('xp_points', { ascending: false })
            .limit(30),
        user
            ? createAdminClient().from('follows').select('following_id').eq('follower_id', user.id)
            : Promise.resolve({ data: [] as { following_id: string }[] }),
        getActiveChallenges(),
        user
            ? supabase
                .from('profiles')
                .select('xp_points, full_name, avatar_url, username, level, is_admin, subscription_tier')
                .eq('id', user.id)
                .single()
            : Promise.resolve({ data: null }),
    ]);

    const athletes = athletesRes.data || [];
    const followedIds = (myFollowsRes.data || []).map((f) => f.following_id);

    let myRank: number | null = null;
    const myProfile: any = myProfileRes.data;
    if (myProfile) {
        const { count } = await supabase
            .from('profiles')
            .select('id', { count: 'exact', head: true })
            .neq('is_official', true)
            .gt('xp_points', myProfile.xp_points || 0);
        myRank = (count || 0) + 1;
    }

    const isPremium = myProfile?.subscription_tier === 'premium' || myProfile?.subscription_tier === 'elite';

    return (
        <div className="max-w-6xl mx-auto px-3 sm:px-6 py-5 sm:py-6 space-y-6 pb-20 animate-in fade-in duration-300">
            {/* ── Header limpio ── */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl sm:text-4xl font-heading font-black text-foreground uppercase italic tracking-tight leading-none">
                        CLASIFICACIÓN <span className="text-brand-red">GLOBAL</span>
                    </h1>
                    <p className="text-muted-foreground text-xs sm:text-sm mt-1.5 max-w-xl">
                        Compara tu constancia, victorias en duelos y actividad frente a la comunidad RivalFit.
                    </p>
                </div>

                {myProfile && myRank != null && (
                    <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-card border border-brand-red/30 self-start sm:self-auto">
                        <Trophy className="w-4 h-4 text-brand-red shrink-0" />
                        <div className="flex items-baseline gap-2">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                                Tu posición
                            </span>
                            <span className="font-heading text-xl font-black italic text-foreground tabular-nums">
                                #{myRank}
                            </span>
                        </div>
                        <span className="text-border">·</span>
                        <span className="font-mono text-xs font-bold text-brand-red tabular-nums">
                            {(myProfile.xp_points || 0).toLocaleString()} XP
                        </span>
                    </div>
                )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* ── Izquierda: Podio + Ranking ── */}
                <div className="lg:col-span-8 space-y-6">
                    <LeaderboardClient
                        initialData={athletes}
                        currentUser={user}
                        followedIds={followedIds}
                    />
                </div>

                {/* ── Derecha: Tu Estatus + Retos ── */}
                <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
                    {myProfile && myRank != null && (
                        <div className="bg-card border border-brand-red/35 rounded-3xl p-6 relative overflow-hidden shadow-sm">
                            <TrendingUp className="absolute -right-4 -top-4 w-28 h-28 text-brand-red opacity-[0.06] pointer-events-none" />
                            <div className="relative z-10 text-center">
                                <span className="inline-block text-[10px] font-mono font-bold text-brand-red uppercase tracking-[0.25em] mb-2">
                                    Tu Estatus Actual
                                </span>
                                <div className="text-5xl font-heading font-black text-foreground italic tracking-tight tabular-nums">
                                    #{myRank}
                                </div>
                                <p className="text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-widest mt-1 mb-5">
                                    Rango Global
                                </p>
                                <div className="h-px bg-border w-full mb-5" />
                                <div className="grid grid-cols-2 gap-3">
                                    <div className="bg-muted/40 border border-border rounded-2xl p-3">
                                        <p className="font-heading text-xl font-black text-foreground italic tabular-nums">
                                            {(myProfile.xp_points || 0).toLocaleString()}
                                        </p>
                                        <p className="text-[9px] font-mono font-bold text-muted-foreground uppercase tracking-widest mt-0.5">
                                            XP Total
                                        </p>
                                    </div>
                                    <div className="bg-muted/40 border border-border rounded-2xl p-3">
                                        <p className="font-heading text-xl font-black text-brand-red italic tabular-nums">
                                            Nivel {myProfile.level || 1}
                                        </p>
                                        <p className="text-[9px] font-mono font-bold text-muted-foreground uppercase tracking-widest mt-0.5">
                                            Progreso
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Retos de la comunidad */}
                    <ChallengesSection
                        challenges={challenges}
                        userId={user?.id}
                        isAdmin={!!myProfile?.is_admin}
                    />

                    {/* Promo solo para cuentas no premium */}
                    {!isPremium && (
                        <div className="dark-section bg-gradient-to-br from-brand-red to-red-950 p-6 rounded-3xl shadow-lg relative overflow-hidden">
                            <Swords className="absolute -bottom-8 -left-8 w-36 h-36 opacity-10 -rotate-12 pointer-events-none" />
                            <h3 className="text-xl font-heading font-black text-white italic uppercase tracking-tight mb-2 leading-tight">
                                Sube de nivel con Rival Pro
                            </h3>
                            <p className="text-xs text-white/80 mb-5 leading-relaxed">
                                Desbloquea multiplicadores de XP, analíticas avanzadas y duelos exclusivos de temporada.
                            </p>
                            <Link
                                href="/dashboard/settings/billing"
                                className="block w-full bg-white text-black py-3 rounded-xl font-black uppercase text-[10px] tracking-widest hover:bg-black hover:text-white transition-all text-center"
                            >
                                Ver Planes
                            </Link>
                        </div>
                    )}
                </aside>
            </div>
        </div>
    );
}
