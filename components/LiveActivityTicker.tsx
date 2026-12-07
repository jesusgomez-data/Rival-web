"use client";

import { useEffect, useState, useMemo, useCallback } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/utils/supabase/client";
import {
    Dumbbell,
    Trophy,
    Calendar,
    Newspaper,
    HeartPulse,
    ChevronRight,
} from "lucide-react";
import clsx from "clsx";
import { COMPETITIONS_DATA, getCompetitionTypeLabel } from "@/app/dashboard/competitions/data";

type TickerCategory = "wod" | "pr" | "evento" | "deporte" | "salud";

interface TickerItem {
    id: string;
    category: TickerCategory;
    badge: string;
    text: string;
    href?: string;
    isLive?: boolean;
}

const SPORTS_NEWS_ITEMS: TickerItem[] = [
    {
        id: "news-hyrox",
        category: "deporte",
        badge: "DEPORTE",
        text: "Temporada HYROX España en marcha: Madrid, Barcelona, Valencia, Málaga y Bilbao lideran récords de participación.",
        href: "/dashboard/competitions",
    },
    {
        id: "news-crossfit",
        category: "deporte",
        badge: "DEPORTE",
        text: "CrossFit Open: tres semanas de clasificatorios globales con divisiones RX, Scaled y Masters abiertas a todos los boxes.",
        href: "/dashboard/competitions",
    },
    {
        id: "news-running",
        category: "deporte",
        badge: "DEPORTE",
        text: "Auge del running y maratón en Europa: Valencia, Barcelona, Madrid y Sevilla baten marcas históricas de inscritos.",
        href: "/dashboard/competitions",
    },
    {
        id: "news-tri-padel",
        category: "deporte",
        badge: "DEPORTE",
        text: "Calendario multideporte activo: circuitos de Triatlón 70.3, Premier Padel y ligas amateur con inscripciones abiertas.",
        href: "/dashboard/competitions",
    },
];

const HEALTH_ITEMS: TickerItem[] = [
    {
        id: "health-sleep",
        category: "salud",
        badge: "SALUD",
        text: "Dormir entre 7,5 y 9 horas reduce hasta un 40% el riesgo de lesión muscular y acelera la síntesis proteica post-entreno.",
        href: "/dashboard/coach",
    },
    {
        id: "health-hydration",
        category: "salud",
        badge: "SALUD",
        text: "Una pérdida del 2% de peso corporal por deshidratación reduce hasta un 10% tu potencia aeróbica: hidrátate con electrolitos.",
        href: "/dashboard/coach",
    },
    {
        id: "health-protein",
        category: "salud",
        badge: "SALUD",
        text: "Distribuir 1,6–2,2 g de proteína por kg de peso al día mejora la recuperación de fuerza y preserva la masa muscular.",
        href: "/dashboard/coach",
    },
    {
        id: "health-deload",
        category: "salud",
        badge: "SALUD",
        text: "Incluir movilidad articular y control de carga semanal (RPE) previene sobrecargas tendinosas en hombro, rodilla y tendón de Aquiles.",
        href: "/dashboard/coach",
    },
];

function getUpcomingEventItems(): TickerItem[] {
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    const upcoming = COMPETITIONS_DATA.map((comp) => {
        const dt = new Date(comp.date);
        while (dt < now) {
            dt.setFullYear(dt.getFullYear() + 1);
        }
        const daysLeft = Math.ceil((dt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        return { comp, dt, daysLeft };
    })
        .sort((a, b) => a.daysLeft - b.daysLeft)
        .slice(0, 5);

    return upcoming.map(({ comp, dt, daysLeft }) => {
        const dateStr = dt.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
        const sport = getCompetitionTypeLabel(comp.type);
        const countdown =
            daysLeft === 0
                ? "hoy"
                : daysLeft === 1
                ? "mañana"
                : `en ${daysLeft} días`;

        return {
            id: `evt-${comp.id}`,
            category: "evento",
            badge: "EVENTO",
            text: `${comp.name} (${sport}) · ${comp.location} · ${dateStr} (${countdown})`,
            href: "/dashboard/competitions",
        };
    });
}

const CATEGORY_ICON: Record<TickerCategory, any> = {
    wod: Dumbbell,
    pr: Trophy,
    evento: Calendar,
    deporte: Newspaper,
    salud: HeartPulse,
};

export default function LiveActivityTicker() {
    const supabase = useMemo(() => createClient(), []);
    const [events, setEvents] = useState<TickerItem[]>([]);
    const [tickerIndex, setTickerIndex] = useState(0);
    const [paused, setPaused] = useState(false);

    const buildFeed = useCallback(async () => {
        const workoutItems: TickerItem[] = [];

        try {
            // Fetch ONLY real uploaded workouts / WODs (never plain-text or emoji posts)
            const [workoutsRes, wodPostsRes] = await Promise.all([
                supabase
                    .from("workouts")
                    .select(`
                        id,
                        title,
                        sport_type,
                        is_pr,
                        created_at,
                        profiles:user_id (
                            full_name,
                            username
                        )
                    `)
                    .order("created_at", { ascending: false })
                    .limit(8),
                supabase
                    .from("posts")
                    .select(`
                        id,
                        media_type,
                        created_at,
                        workout_id,
                        profiles:user_id (
                            full_name,
                            username
                        ),
                        workouts:workout_id (
                            title,
                            is_pr,
                            sport_type
                        )
                    `)
                    .or("workout_id.not.is.null,media_type.in.(wod,pr,class_result)")
                    .order("created_at", { ascending: false })
                    .limit(8),
            ]);

            const seenWorkoutIds = new Set<string>();

            for (const post of wodPostsRes.data || []) {
                const profile: any = Array.isArray(post.profiles) ? post.profiles[0] : post.profiles;
                const workout: any = Array.isArray(post.workouts) ? post.workouts[0] : post.workouts;
                if (!profile) continue;
                if (post.workout_id) seenWorkoutIds.add(post.workout_id);

                const athleteName = profile.full_name || profile.username || "Atleta";
                const profileHref = profile.username ? `/dashboard/profile/${profile.username}` : undefined;
                const isPr = Boolean(workout?.is_pr || post.media_type === "pr");
                const wodTitle = workout?.title?.trim();

                workoutItems.push({
                    id: `post-wod-${post.id}`,
                    category: isPr ? "pr" : "wod",
                    badge: isPr ? "NUEVO PR" : "WOD",
                    text: isPr
                        ? `${athleteName} registró un nuevo PR${wodTitle ? ` en ${wodTitle}` : ""}`
                        : `${athleteName} subió un entrenamiento${wodTitle ? `: ${wodTitle}` : " (WOD)"}`,
                    href: profileHref,
                });
            }

            for (const w of workoutsRes.data || []) {
                if (seenWorkoutIds.has(w.id)) continue;
                const profile: any = Array.isArray(w.profiles) ? w.profiles[0] : w.profiles;
                if (!profile) continue;

                const athleteName = profile.full_name || profile.username || "Atleta";
                const profileHref = profile.username ? `/dashboard/profile/${profile.username}` : undefined;
                const isPr = Boolean(w.is_pr);
                const wodTitle = w.title?.trim();

                workoutItems.push({
                    id: `w-${w.id}`,
                    category: isPr ? "pr" : "wod",
                    badge: isPr ? "NUEVO PR" : "WOD",
                    text: isPr
                        ? `${athleteName} batió su marca personal${wodTitle ? ` en ${wodTitle}` : ""}`
                        : `${athleteName} completó el entrenamiento${wodTitle ? `: ${wodTitle}` : ""}`,
                    href: profileHref,
                });
            }
        } catch (err) {
            console.warn("[LiveActivityTicker] Error fetching WODs:", err);
        }

        const eventItems = getUpcomingEventItems();

        // Interleave WODs, Upcoming Events, Sports News & Health tips for a balanced, dynamic feed
        const mixed: TickerItem[] = [];
        const maxLen = Math.max(
            workoutItems.length,
            eventItems.length,
            SPORTS_NEWS_ITEMS.length,
            HEALTH_ITEMS.length
        );

        for (let i = 0; i < maxLen; i++) {
            if (workoutItems[i]) mixed.push(workoutItems[i]);
            if (eventItems[i]) mixed.push(eventItems[i]);
            if (SPORTS_NEWS_ITEMS[i]) mixed.push(SPORTS_NEWS_ITEMS[i]);
            if (HEALTH_ITEMS[i]) mixed.push(HEALTH_ITEMS[i]);
        }

        setEvents(mixed);
    }, [supabase]);

    useEffect(() => {
        buildFeed();

        // Live subscription: surface newly uploaded workouts immediately
        const channel = supabase
            .channel("live-wods-ticker")
            .on(
                "postgres_changes",
                { event: "INSERT", schema: "public", table: "workouts" },
                () => {
                    buildFeed();
                    setTickerIndex(0);
                }
            )
            .subscribe();

        const refreshInterval = setInterval(() => {
            if (typeof document !== "undefined" && document.visibilityState === "visible") {
                buildFeed();
            }
        }, 120000);

        return () => {
            clearInterval(refreshInterval);
            supabase.removeChannel(channel);
        };
    }, [supabase, buildFeed]);

    useEffect(() => {
        if (events.length <= 1 || paused) return;
        const timer = setInterval(() => {
            setTickerIndex((prev) => (prev + 1) % events.length);
        }, 5200);
        return () => clearInterval(timer);
    }, [events.length, paused]);

    if (events.length === 0) return null;

    const current = events[tickerIndex % events.length];
    const Icon = CATEGORY_ICON[current.category];

    const badgeStyles: Record<TickerCategory, string> = {
        wod: "bg-brand-red/15 text-brand-red border-brand-red/30",
        pr: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
        evento: "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30",
        deporte: "bg-muted text-foreground border-border",
        salud: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
    };

    const innerContent = (
        <div className="flex items-center gap-2.5 w-full min-w-0">
            <span
                className={clsx(
                    "shrink-0 inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] border text-[9px] font-mono font-bold uppercase tracking-wider",
                    badgeStyles[current.category]
                )}
            >
                <Icon className="w-3 h-3 shrink-0" />
                <span>{current.badge}</span>
            </span>
            <span className="text-xs font-medium text-foreground/90 truncate">
                {current.text}
            </span>
        </div>
    );

    return (
        <div
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            className="w-full bg-card/90 backdrop-blur-md rounded-xl border border-border border-l-2 border-l-brand-red py-2 px-3 sm:px-3.5 flex items-center justify-between gap-2 overflow-hidden"
        >
            {/* Left Live Pulse */}
            <div className="hidden sm:flex items-center gap-1.5 shrink-0 pr-2 border-r border-border select-none">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-red" />
                <span className="text-[10px] font-mono font-bold tracking-widest text-muted-foreground uppercase">
                    Pulso
                </span>
            </div>

            {/* Rotating Item */}
            <div className="flex-1 min-w-0 overflow-hidden h-6 flex items-center">
                <AnimatePresence mode="wait">
                    <motion.div
                        key={current.id}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.25, ease: "easeOut" }}
                        className="w-full min-w-0"
                    >
                        {current.href ? (
                            <Link
                                href={current.href}
                                className="block w-full hover:opacity-80 transition-opacity"
                            >
                                {innerContent}
                            </Link>
                        ) : (
                            innerContent
                        )}
                    </motion.div>
                </AnimatePresence>
            </div>

            {/* Manual Next Item Button */}
            <button
                type="button"
                onClick={() => setTickerIndex((prev) => (prev + 1) % events.length)}
                aria-label="Siguiente noticia"
                title="Siguiente"
                className="shrink-0 p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            >
                <ChevronRight className="w-3.5 h-3.5" />
            </button>
        </div>
    );
}
