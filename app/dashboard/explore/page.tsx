'use client'

import { PROFILE_PUBLIC_COLUMNS } from "@/lib/profile-columns";
import { createClient } from "@/utils/supabase/client";
import Image from "next/image";
import Link from "next/link";
import {
    Trophy, UserSearch, Flame, Compass, Users, TrendingUp,
    Swords, Dumbbell, Film, Hash, Sparkles, Clock, Loader2
} from "lucide-react";
import DuelButton from "./DuelButton";
import FollowButton from "./FollowButton";
import SearchAthletes from "./SearchAthletes";
import { getMyDuels, searchAthletesAction } from "./duel-actions";
import { useEffect, useState, Suspense, Fragment, useMemo } from "react";
import FeedPost from "../FeedPost";
import { useLanguage } from "@/app/LanguageContext";
import SidebarAd from "./SidebarAd";
import FeedAd from "./FeedAd";
import clsx from "clsx";
import VerifiedBadge from "@/components/VerifiedBadge";

type ContentFilter = 'all' | 'wod' | 'media' | 'athletes';
type SortMode = 'recent' | 'trending';

const PAGE_SIZE = 20;

export default function ExplorePage({
    searchParams
}: {
    searchParams: any
}) {
    const { t } = useLanguage();
    const [query, setQuery] = useState("");
    const [contentFilter, setContentFilter] = useState<ContentFilter>('all');
    const [sortBy, setSortBy] = useState<SortMode>('recent');
    const [loadingMore, setLoadingMore] = useState(false);
    const [hasMore, setHasMore] = useState(true);

    const [data, setData] = useState<any>({
        user: null,
        profile: null,
        followedIds: new Set<string>(),
        searchResults: [],
        suggestedAthletes: [],
        posts: [],
        loading: true,
        isMember: false,
        centerId: null,
        gymEvents: [],
        activeDuelUserIds: new Set<string>()
    });

    const supabase = createClient();

    useEffect(() => {
        async function fetchParams() {
            const params = await searchParams;
            setQuery(params?.q || "");
        }
        fetchParams();
    }, [searchParams]);

    // Handle edit-wod event: redirect to dashboard where the WOD editor lives
    useEffect(() => {
        const handleEditWod = (e: any) => {
            const { postId } = e.detail || {};
            if (postId) {
                window.location.href = `/dashboard#post-${postId}`;
            } else {
                window.location.href = '/dashboard';
            }
        };
        window.addEventListener('edit-wod', handleEditWod as any);
        return () => window.removeEventListener('edit-wod', handleEditWod as any);
    }, []);

    useEffect(() => {
        async function loadContent() {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (!user) return;

                const [
                    { data: myFollows },
                    { data: profile },
                    { data: membership },
                    { data: topAthletes },
                    duelsData,
                    { data: posts }
                ] = await Promise.all([
                    supabase.from('follows').select('following_id').eq('follower_id', user.id),
                    supabase.from('profiles').select(PROFILE_PUBLIC_COLUMNS).eq('id', user.id).single(),
                    supabase.from('members').select('id, center_id').eq('user_id', user.id).in('status', ['active', 'trial']).limit(1),
                    supabase
                        .from('profiles')
                        .select('id, full_name, username, avatar_url, main_sport, primary_discipline, level, xp_points, is_official')
                        .neq('id', user.id)
                        .not('username', 'is', null)
                        .order('xp_points', { ascending: false, nullsFirst: false })
                        .limit(18),
                    getMyDuels(),
                    supabase
                        .from('posts')
                        .select(`
                            *,
                            profiles:user_id (id, full_name, avatar_url, username, is_official),
                            workouts:workout_id (title, sport_type, total_volume_kg, workout_sets(*), location_name, metrics),
                            likes:likes(user_id),
                            comments:comments(count)
                        `)
                        .order('created_at', { ascending: false })
                        .limit(query ? 60 : PAGE_SIZE)
                ]);

                // Fetch gym events if member
                let gymEvents: any[] = [];
                const centerId = membership?.[0]?.center_id || null;
                if (centerId) {
                    const { data: events } = await supabase
                        .from('gym_events')
                        .select('id, title, description, event_date, status, event_type, attendees_count')
                        .eq('center_id', centerId)
                        .neq('status', 'past')
                        .order('event_date', { ascending: true })
                        .limit(3);
                    gymEvents = events || [];
                }

                const followedIds = new Set<string>(myFollows?.map((f: any) => f.following_id) || []);
                const activeDuelUserIds = new Set<string>(
                    duelsData
                        ?.filter((d: any) => d.status === 'active' || d.status === 'pending')
                        .map((d: any) => (d.challenger_id === user.id ? d.opponent_id : d.challenger_id)) || []
                );

                let searchResults: any[] = [];
                if (query) {
                    searchResults = await searchAthletesAction(query);
                }

                const loadedPosts = posts || [];
                setHasMore(!query && loadedPosts.length >= PAGE_SIZE);

                setData({
                    user,
                    profile,
                    followedIds,
                    searchResults,
                    suggestedAthletes: topAthletes || [],
                    posts: loadedPosts,
                    loading: false,
                    isMember: Boolean(centerId),
                    centerId,
                    gymEvents,
                    activeDuelUserIds
                });
            } catch (e) {
                console.error(e);
                setData((prev: any) => ({ ...prev, loading: false }));
            }
        }
        loadContent();
    }, [query]);

    async function handleLoadMore() {
        if (loadingMore || !hasMore || data.posts.length === 0) return;
        setLoadingMore(true);
        try {
            const lastDate = data.posts[data.posts.length - 1]?.created_at;
            const { data: morePosts } = await supabase
                .from('posts')
                .select(`
                    *,
                    profiles:user_id (id, full_name, avatar_url, username, is_official),
                    workouts:workout_id (title, sport_type, total_volume_kg, workout_sets(*), location_name, metrics),
                    likes:likes(user_id),
                    comments:comments(count)
                `)
                .lt('created_at', lastDate)
                .order('created_at', { ascending: false })
                .limit(PAGE_SIZE);

            const batch = morePosts || [];
            setHasMore(batch.length >= PAGE_SIZE);
            setData((prev: any) => ({
                ...prev,
                posts: [...prev.posts, ...batch],
            }));
        } catch (e) {
            console.error(e);
        } finally {
            setLoadingMore(false);
        }
    }

    const formatTimeAgo = (date: string) => {
        try {
            const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
            if (seconds < 60) return `${t.community.timeAgoPrefix} ${seconds}s`;
            const minutes = Math.floor(seconds / 60);
            if (minutes < 60) return `${minutes}m`;
            const hours = Math.floor(minutes / 60);
            if (hours < 24) return `${hours}h`;
            return `${Math.floor(hours / 24)}d`;
        } catch {
            return "reciente";
        }
    };

    // Filtrar y ordenar publicaciones de forma inteligente
    const displayedPosts = useMemo(() => {
        const q = query.trim().toLowerCase();
        let list = [...(data.posts || [])];

        if (q) {
            list = list.filter((p: any) => {
                const text = `${p.caption || ''} ${p.profiles?.full_name || ''} ${p.profiles?.username || ''} ${p.workouts?.title || ''}`.toLowerCase();
                return text.includes(q);
            });
        }

        if (contentFilter === 'wod') {
            list = list.filter((p: any) => p.media_type === 'wod' || p.media_type === 'pr' || p.workout_id || p.wod_data);
        } else if (contentFilter === 'media') {
            list = list.filter((p: any) => Boolean(p.media_url) && p.media_type !== 'wod');
        }

        if (sortBy === 'trending') {
            list.sort((a: any, b: any) => {
                const scoreA = (a.likes?.length || 0) * 2 + (a.comments?.[0]?.count || 0) * 3 + (a.view_count || 0) * 0.1;
                const scoreB = (b.likes?.length || 0) * 2 + (b.comments?.[0]?.count || 0) * 3 + (b.view_count || 0) * 0.1;
                return scoreB - scoreA;
            });
        }

        return list;
    }, [data.posts, contentFilter, sortBy, query]);

    // Extraer hashtags reales en tendencia desde las publicaciones cargadas
    const trendingTags = useMemo(() => {
        const counts = new Map<string, number>();
        for (const post of data.posts || []) {
            const matches = String(post.caption || '').match(/#[a-zA-Z0-9_áéíóúÁÉÍÓÚñÑ]+/g);
            if (!matches) continue;
            for (const raw of matches) {
                const tag = raw.slice(1).toLowerCase();
                if (tag.length >= 2) {
                    counts.set(tag, (counts.get(tag) || 0) + 1);
                }
            }
        }
        return Array.from(counts.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 6);
    }, [data.posts]);

    const athletesToDiscover = useMemo(() => {
        const list = data.suggestedAthletes || [];
        // Priorizar atletas que aún no sigue
        const notFollowed = list.filter((a: any) => !data.followedIds.has(a.id));
        const followed = list.filter((a: any) => data.followedIds.has(a.id));
        return [...notFollowed, ...followed];
    }, [data.suggestedAthletes, data.followedIds]);

    const isPremiumTier = data.profile?.subscription_tier === 'premium' || data.profile?.subscription_tier === 'elite';

    return (
        <div className="max-w-7xl mx-auto space-y-6 pb-20 px-3 sm:px-6 lg:px-8 pt-2">
            {/* ── Header ── */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
                <div>
                    <h1 className="text-3xl sm:text-4xl font-heading font-black text-foreground uppercase italic tracking-tight leading-none">
                        EXPLORAR <span className="text-brand-red">RIVAL</span>
                    </h1>
                    <p className="text-muted-foreground text-xs sm:text-sm mt-1.5">
                        Descubre atletas, WODs destacados y actividad real de la comunidad.
                    </p>
                </div>
                <div className="w-full md:w-80">
                    <Suspense fallback={<div className="h-11 w-full bg-card border border-border animate-pulse rounded-2xl" />}>
                        <SearchAthletes />
                    </Suspense>
                </div>
            </div>

            {/* ── Barra de Filtros y Ordenación ── */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                    {(
                        [
                            { id: 'all', label: 'Todo', icon: Compass },
                            { id: 'wod', label: 'WODs y PRs', icon: Dumbbell },
                            { id: 'media', label: 'Fotos y Videos', icon: Film },
                            { id: 'athletes', label: 'Atletas', icon: Users },
                        ] as const
                    ).map(({ id, label, icon: Icon }) => (
                        <button
                            key={id}
                            type="button"
                            onClick={() => setContentFilter(id)}
                            className={clsx(
                                "shrink-0 px-3.5 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider border transition-all flex items-center gap-1.5",
                                contentFilter === id
                                    ? "bg-brand-red border-brand-red text-white shadow-sm"
                                    : "bg-card border-border text-muted-foreground hover:text-foreground"
                            )}
                        >
                            <Icon className="w-3.5 h-3.5" />
                            <span>{label}</span>
                        </button>
                    ))}
                </div>

                {contentFilter !== 'athletes' && (
                    <div className="inline-flex bg-card border border-border rounded-xl p-1 gap-0.5 self-start sm:self-auto shrink-0">
                        <button
                            type="button"
                            onClick={() => setSortBy('recent')}
                            className={clsx(
                                "px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all",
                                sortBy === 'recent' ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            <Clock className="w-3 h-3" /> Recientes
                        </button>
                        <button
                            type="button"
                            onClick={() => setSortBy('trending')}
                            className={clsx(
                                "px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all",
                                sortBy === 'trending' ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground"
                            )}
                        >
                            <Flame className="w-3 h-3" /> Tendencia
                        </button>
                    </div>
                )}
            </div>

            {data.loading ? (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start animate-pulse">
                    <div className="lg:col-span-8 space-y-5">
                        {[1, 2, 3].map((i) => (
                            <div key={i} className="bg-card border border-border rounded-3xl p-5 space-y-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-full bg-muted shrink-0" />
                                    <div className="space-y-2 flex-1">
                                        <div className="h-3 bg-muted rounded-full w-32" />
                                        <div className="h-2 bg-muted/60 rounded-full w-20" />
                                    </div>
                                </div>
                                <div className="h-44 bg-muted/50 rounded-2xl" />
                            </div>
                        ))}
                    </div>
                    <div className="lg:col-span-4 space-y-4">
                        <div className="h-60 bg-card border border-border rounded-3xl" />
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* ── Columna Principal ── */}
                    <div className="lg:col-span-8 space-y-6">
                        {/* Resultados de búsqueda de atletas */}
                        {query && (
                            <div className="space-y-3 animate-in fade-in">
                                <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                                    <UserSearch className="w-4 h-4 text-brand-red" />
                                    <h2 className="text-sm font-heading font-black text-foreground italic uppercase">
                                        {t.community.matchingAthletes} &ldquo;{query}&rdquo;
                                    </h2>
                                </div>
                                {data.searchResults.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                        {data.searchResults.map((profile: any) => (
                                            <div
                                                key={profile.id}
                                                className="bg-card border border-border p-3.5 rounded-2xl flex items-center justify-between gap-3 hover:border-brand-red/35 transition-colors group"
                                            >
                                                <Link href={`/dashboard/profile/${profile.username}`} className="flex items-center gap-3 min-w-0">
                                                    <div className="w-10 h-10 rounded-full bg-muted overflow-hidden relative border border-border shrink-0">
                                                        <Image
                                                            src={profile.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.full_name || 'User')}&background=EF4444&color=fff`}
                                                            alt={profile.full_name || 'Atleta'}
                                                            fill
                                                            className="object-cover"
                                                        />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="text-sm text-foreground font-bold group-hover:text-brand-red transition-colors flex items-center gap-1 truncate">
                                                            <span className="truncate">{profile.full_name}</span>
                                                            {profile.is_official && <VerifiedBadge size="sm" />}
                                                        </p>
                                                        <p className="text-[10px] font-mono text-muted-foreground truncate">@{profile.username}</p>
                                                    </div>
                                                </Link>
                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <FollowButton
                                                        targetId={profile.id}
                                                        isFollowingInitial={data.followedIds.has(profile.id)}
                                                        variant="icon"
                                                    />
                                                    <DuelButton
                                                        targetId={profile.id}
                                                        isRival={data.followedIds.has(profile.id)}
                                                        hasActiveDuel={data.activeDuelUserIds.has(profile.id)}
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="bg-card/40 border border-dashed border-border rounded-2xl p-6 text-center">
                                        <p className="text-muted-foreground text-xs">{t.community.noAthletesFound}</p>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Vista dedicada de Atletas */}
                        {contentFilter === 'athletes' ? (
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 animate-in fade-in">
                                {athletesToDiscover.length === 0 ? (
                                    <div className="sm:col-span-2 text-center py-16 border border-dashed border-border rounded-3xl bg-card/40">
                                        <Users className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-30" />
                                        <p className="text-sm font-bold text-muted-foreground">No hay atletas para mostrar todavía.</p>
                                    </div>
                                ) : (
                                    athletesToDiscover.map((athlete: any) => (
                                        <div
                                            key={athlete.id}
                                            className="bg-card border border-border rounded-2xl p-4 flex items-center justify-between gap-3 hover:border-brand-red/35 transition-all"
                                        >
                                            <Link href={`/dashboard/profile/${athlete.username}`} className="flex items-center gap-3 min-w-0">
                                                <div className="w-12 h-12 rounded-2xl bg-muted overflow-hidden relative border border-border shrink-0">
                                                    <Image
                                                        src={athlete.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(athlete.full_name || athlete.username || 'A')}&background=EF4444&color=fff`}
                                                        alt={athlete.full_name || 'Atleta'}
                                                        fill
                                                        className="object-cover"
                                                    />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="font-heading font-bold text-sm text-foreground flex items-center gap-1 truncate">
                                                        <span className="truncate">{athlete.full_name || athlete.username}</span>
                                                        {athlete.is_official && <VerifiedBadge size="sm" />}
                                                    </p>
                                                    <p className="text-[11px] font-mono text-muted-foreground truncate">@{athlete.username}</p>
                                                    <div className="flex items-center gap-2 mt-1">
                                                        {(athlete.primary_discipline || athlete.main_sport) && (
                                                            <span className="text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-brand-red/10 text-brand-red truncate max-w-[120px]">
                                                                {athlete.primary_discipline || athlete.main_sport}
                                                            </span>
                                                        )}
                                                        {athlete.xp_points > 0 && (
                                                            <span className="text-[9px] font-mono text-muted-foreground">
                                                                {athlete.xp_points} XP
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </Link>

                                            <div className="flex items-center gap-1.5 shrink-0">
                                                <FollowButton
                                                    targetId={athlete.id}
                                                    isFollowingInitial={data.followedIds.has(athlete.id)}
                                                    variant="icon"
                                                />
                                                <DuelButton
                                                    targetId={athlete.id}
                                                    isRival={data.followedIds.has(athlete.id)}
                                                    hasActiveDuel={data.activeDuelUserIds.has(athlete.id)}
                                                />
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        ) : displayedPosts.length > 0 ? (
                            <div className="space-y-6 animate-in fade-in duration-300">
                                {displayedPosts.map((post: any, index: number) => (
                                    <Fragment key={post.id}>
                                        <FeedPost
                                            postId={post.id}
                                            username={post.profiles?.username}
                                            user={post.profiles?.full_name || "Atleta"}
                                            action={post.workout_id ? t.community.completedWorkout : t.community.postedUpdate}
                                            time={formatTimeAgo(post.created_at)}
                                            avatar={post.profiles?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(post.profiles?.full_name || 'User')}&background=EF4444&color=fff`}
                                            image={post.media_url}
                                            initialLikes={post.likes ? post.likes.length : 0}
                                            hasLikedInitial={post.likes && post.likes.some((l: any) => l.user_id === data.user?.id)}
                                            comments={post.comments?.[0]?.count || 0}
                                            highlight={post.workouts?.title}
                                            mediaType={post.media_type}
                                            caption={post.caption}
                                            currentUserId={data.user?.id}
                                            authorId={post.user_id}
                                            workoutData={post.workouts}
                                            music_url={post.music_url}
                                            music_title={post.music_title}
                                            music_artist={post.music_artist}
                                            thumbnail_url={post.thumbnail_url}
                                            isOfficial={post.profiles?.is_official}
                                            isAdminUser={data.profile?.is_official}
                                            hasActiveDuel={data.activeDuelUserIds.has(post.user_id)}
                                            cover_url={post.cover_url}
                                            viewCount={post.view_count || 0}
                                            post_type={post.post_type}
                                            wod_data={post.wod_data}
                                        />
                                        {!isPremiumTier && (index + 1) % 5 === 0 && (
                                            <FeedAd tier={data.profile?.subscription_tier} />
                                        )}
                                    </Fragment>
                                ))}

                                {hasMore && !query && (
                                    <div className="flex justify-center pt-2">
                                        <button
                                            type="button"
                                            onClick={handleLoadMore}
                                            disabled={loadingMore}
                                            className="px-6 py-3 rounded-2xl bg-card border border-border hover:border-brand-red/40 text-xs font-black uppercase tracking-widest text-foreground flex items-center gap-2 transition-all disabled:opacity-50"
                                        >
                                            {loadingMore ? (
                                                <>
                                                    <Loader2 className="w-4 h-4 animate-spin text-brand-red" /> Cargando...
                                                </>
                                            ) : (
                                                'Cargar más publicaciones'
                                            )}
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="text-center py-20 border border-dashed border-border rounded-3xl bg-card/40 px-6">
                                <Flame className="w-10 h-10 text-muted-foreground mx-auto mb-3 opacity-30" />
                                <p className="font-heading text-base font-black uppercase italic text-foreground">
                                    Sin publicaciones en esta categoría
                                </p>
                                <p className="text-xs text-muted-foreground mt-1">
                                    Prueba con otro filtro o explora los atletas destacados de la comunidad.
                                </p>
                            </div>
                        )}
                    </div>

                    {/* ── Sidebar Inteligente de Descubrimiento ── */}
                    <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-24">
                        {/* Atletas sugeridos para seguir */}
                        {athletesToDiscover.length > 0 && (
                            <div className="bg-card border border-border rounded-3xl p-5 space-y-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                                        <h3 className="font-heading text-xs font-black uppercase tracking-widest text-foreground">
                                            Atletas Destacados
                                        </h3>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setContentFilter('athletes')}
                                        className="text-[10px] font-black uppercase tracking-wider text-brand-red hover:underline"
                                    >
                                        Ver todos
                                    </button>
                                </div>

                                <div className="space-y-3">
                                    {athletesToDiscover.slice(0, 5).map((athlete: any) => (
                                        <div key={athlete.id} className="flex items-center justify-between gap-2.5">
                                            <Link href={`/dashboard/profile/${athlete.username}`} className="flex items-center gap-2.5 min-w-0 group">
                                                <div className="w-9 h-9 rounded-xl bg-muted overflow-hidden relative border border-border shrink-0">
                                                    <Image
                                                        src={athlete.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(athlete.full_name || athlete.username || 'A')}&background=EF4444&color=fff`}
                                                        alt={athlete.full_name || 'Atleta'}
                                                        fill
                                                        className="object-cover"
                                                    />
                                                </div>
                                                <div className="min-w-0">
                                                    <p className="text-xs font-bold text-foreground group-hover:text-brand-red transition-colors flex items-center gap-1 truncate">
                                                        <span className="truncate">{athlete.full_name || athlete.username}</span>
                                                        {athlete.is_official && <VerifiedBadge size="sm" />}
                                                    </p>
                                                    <p className="text-[10px] font-mono text-muted-foreground truncate">
                                                        {athlete.primary_discipline || athlete.main_sport || `@${athlete.username}`}
                                                    </p>
                                                </div>
                                            </Link>
                                            <FollowButton
                                                targetId={athlete.id}
                                                isFollowingInitial={data.followedIds.has(athlete.id)}
                                                variant="icon"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Hashtags en tendencia reales */}
                        {trendingTags.length > 0 && (
                            <div className="bg-card border border-border rounded-3xl p-5 space-y-3.5">
                                <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                                    <h3 className="font-heading text-xs font-black uppercase tracking-widest text-foreground">
                                        Tendencias
                                    </h3>
                                </div>
                                <div className="flex flex-wrap gap-2">
                                    {trendingTags.map(([tag, count]) => (
                                        <Link
                                            key={tag}
                                            href={`/dashboard/hashtags/${encodeURIComponent(tag)}`}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-muted/60 border border-border hover:border-brand-red/40 text-xs font-bold text-foreground transition-all"
                                        >
                                            <Hash className="w-3 h-3 text-brand-red" />
                                            <span>{tag}</span>
                                            <span className="text-[10px] font-mono text-muted-foreground">{count}</span>
                                        </Link>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Eventos del Gimnasio — solo si realmente hay eventos próximos */}
                        {data.isMember && data.gymEvents.length > 0 && (
                            <div className="bg-card border border-border rounded-3xl p-5 space-y-4">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                                        <h3 className="font-heading text-xs font-black uppercase tracking-widest text-foreground">
                                            Eventos de tu Centro
                                        </h3>
                                    </div>
                                    <TrendingUp className="w-4 h-4 text-brand-red" />
                                </div>

                                <div className="space-y-3.5">
                                    {data.gymEvents.map((event: any) => {
                                        const isActive = event.status === 'active';
                                        const EventIcon = event.event_type === 'competition' ? Swords : Trophy;
                                        const subtitle = event.attendees_count > 0
                                            ? `${event.attendees_count} atletas participando`
                                            : event.event_date
                                                ? new Date(event.event_date).toLocaleDateString('es-ES', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
                                                : event.description || '';
                                        return (
                                            <Link
                                                key={event.id}
                                                href={data.centerId ? `/gym/${data.centerId}` : '/dashboard/gyms'}
                                                className="flex gap-3 group/item items-center"
                                            >
                                                <div className="w-10 h-10 bg-muted rounded-xl flex items-center justify-center border border-border shrink-0 group-hover/item:border-brand-red/40 transition-colors">
                                                    <EventIcon className={clsx("w-4 h-4", isActive ? "text-brand-red" : "text-amber-500")} />
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <p className={clsx("text-[9px] font-mono font-black uppercase tracking-widest", isActive ? "text-brand-red" : "text-amber-500")}>
                                                        {isActive ? 'Activo' : 'Próximamente'}
                                                    </p>
                                                    <h4 className="text-foreground font-bold text-xs truncate uppercase italic group-hover/item:text-brand-red transition-colors">
                                                        {event.title}
                                                    </h4>
                                                    <p className="text-[10px] text-muted-foreground truncate">{subtitle}</p>
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>

                                <Link
                                    href={data.centerId ? `/gym/${data.centerId}` : '/dashboard/gyms'}
                                    className="block w-full text-center py-2.5 bg-muted/60 hover:bg-muted text-foreground rounded-xl text-[10px] font-black uppercase tracking-widest border border-border transition-all"
                                >
                                    Ver en mi centro
                                </Link>
                            </div>
                        )}

                        {/* Solo mostrar SidebarAd si el usuario NO es Premium/Elite */}
                        {!isPremiumTier && <SidebarAd tier={data.profile?.subscription_tier} />}
                    </aside>
                </div>
            )}
        </div>
    );
}
