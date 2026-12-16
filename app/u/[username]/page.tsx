import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { getPublicProfile } from "@/app/dashboard/explore/duel-actions";
import { Activity, Building2, Globe, Lock, MapPin, ShieldCheck, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export async function generateMetadata(props: {
    params: Promise<{ username: string }>;
}): Promise<Metadata> {
    const { username } = await props.params;
    const profile = await getPublicProfile(username);
    if (!profile) {
        return { title: "Atleta no encontrado · RivalFit" };
    }
    const name = profile.full_name || profile.username || "Atleta";
    const sport = profile.main_sport || profile.primary_discipline || "Atleta RivalFit";
    const description =
        profile.privacy_setting === "private"
            ? `Perfil oficial de @${profile.username} en RivalFit.`
            : `${name} (@${profile.username}) · ${sport}${profile.gym_home ? ` en ${profile.gym_home}` : ""}. Sigue su progreso en RivalFit.`;

    return {
        title: `${name} (@${profile.username}) · RivalFit`,
        description,
        openGraph: {
            title: `${name} (@${profile.username}) · RivalFit`,
            description,
            images: profile.avatar_url ? [profile.avatar_url] : undefined,
        },
    };
}

export default async function PublicAthleteCardPage(props: {
    params: Promise<{ username: string }>;
}) {
    const { username } = await props.params;
    const supabase = await createClient();

    const [profile, authRes] = await Promise.all([
        getPublicProfile(username),
        supabase.auth.getUser().catch(() => ({ data: { user: null } })),
    ]);

    if (!profile) {
        return notFound();
    }

    const targetSlug = profile.username || username;
    const dashboardProfilePath = `/dashboard/profile/${encodeURIComponent(targetSlug)}`;

    // Si ya tiene sesión activa en RivalFit, redirige directo al perfil interactivo
    if (authRes.data?.user) {
        redirect(dashboardProfilePath);
    }

    const admin = createAdminClient();
    const isPrivate = profile.privacy_setting === "private" && !profile.is_official;

    // Contadores públicos seguros (solo conteos, sin exponer datos privados)
    const [workoutsCountRes, classResultsCountRes, prPostsCountRes] = isPrivate
        ? [{ count: 0 }, { count: 0 }, { count: 0 }]
        : await Promise.all([
              admin
                  .from("workouts")
                  .select("id", { count: "exact", head: true })
                  .eq("user_id", profile.id),
              admin
                  .from("class_results")
                  .select("id", { count: "exact", head: true })
                  .eq("user_id", profile.id),
              admin
                  .from("posts")
                  .select("id", { count: "exact", head: true })
                  .eq("user_id", profile.id)
                  .eq("media_type", "pr"),
          ]);

    const totalWods = (workoutsCountRes.count ?? 0) + (classResultsCountRes.count ?? 0);
    const featuredRms: Array<{ exercise?: string; weight?: string | number; unit?: string }> =
        !isPrivate && Array.isArray(profile.featured_rms) ? profile.featured_rms : [];
    const totalPrs = (prPostsCountRes.count ?? 0) + featuredRms.length;
    const followersCount = profile.followers_count ?? 0;
    const followingCount = profile.following_count ?? 0;

    const athleteSerial = `RF-${(profile.username || "ATHL").slice(0, 4).toUpperCase()}-${(profile.id || "2026").slice(0, 4).toUpperCase()}`;
    const athleteLevel = profile.athlete_level || "Rx";
    const primaryDiscipline = profile.primary_discipline || profile.main_sport || "Functional Fitness";

    const signupUrl = `/signup?next=${encodeURIComponent(dashboardProfilePath)}`;
    const loginUrl = `/login?next=${encodeURIComponent(dashboardProfilePath)}`;

    return (
        <div className="min-h-screen bg-background text-foreground flex flex-col justify-between selection:bg-[#DC2626] selection:text-white">
            {/* Top Editorial Nav */}
            <header className="w-full border-b border-border bg-background/90 backdrop-blur-md sticky top-0 z-30">
                <div className="max-w-3xl mx-auto px-5 h-16 flex items-center justify-between">
                    <Link href="/" className="flex items-center gap-2.5 hover:opacity-85 transition-opacity">
                        <Image src="/logo.svg" alt="RivalFit" width={28} height={28} className="w-7 h-7" />
                        <span className="font-heading font-black text-xl italic uppercase tracking-tight text-foreground">
                            RIVAL<span className="text-[#DC2626]">FIT</span>
                        </span>
                    </Link>

                    <div className="flex items-center gap-2">
                        <Link
                            href={loginUrl}
                            className="px-3.5 py-2 rounded-lg text-[11px] font-mono font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground border border-border hover:border-foreground/30 transition-colors"
                        >
                            Entrar
                        </Link>
                        <Link
                            href={signupUrl}
                            className="px-3.5 py-2 rounded-lg text-[11px] font-mono font-bold uppercase tracking-wider bg-[#DC2626] hover:bg-red-700 text-white transition-colors"
                        >
                            Crear cuenta
                        </Link>
                    </div>
                </div>
            </header>

            {/* Main Public Athlete Card */}
            <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
                <article className="bg-card border border-border rounded-2xl overflow-hidden shadow-xl">
                    {/* Cover */}
                    <div className="h-44 sm:h-56 relative w-full overflow-hidden border-b border-border bg-zinc-900">
                        {profile.cover_url ? (
                            <>
                                <Image
                                    src={profile.cover_url}
                                    alt={profile.full_name || "Portada"}
                                    fill
                                    className="object-cover"
                                    style={{ objectPosition: `center ${profile.cover_position ?? 50}%` }}
                                    priority
                                />
                                <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-black/30" />
                            </>
                        ) : (
                            <div className="absolute inset-0 bg-gradient-to-br from-red-950/30 via-muted to-card dark:from-red-950/40 dark:via-zinc-900 dark:to-[#111114]" />
                        )}

                        <div className="dark-section absolute top-4 left-4 flex items-center gap-2 bg-black/80 backdrop-blur-md px-3 py-1 rounded-md border border-white/20 text-white">
                            <span style={{ color: '#ffffff' }} className="font-heading font-black italic text-[10px] uppercase tracking-widest">
                                RIVAL<span className="text-[#EF4444]">FIT</span> ID
                            </span>
                            <span style={{ color: 'rgba(255,255,255,0.4)' }} className="text-xs">|</span>
                            <span style={{ color: '#e4e4e7' }} className="font-mono text-[10px] tracking-wider">
                                {athleteSerial}
                            </span>
                        </div>
                    </div>

                    {/* Identity Body */}
                    <div className="px-5 sm:px-8 pb-7 -mt-14 relative z-10">
                        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                            <div className="flex items-end gap-4">
                                <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl border-4 border-card bg-muted overflow-hidden relative shrink-0 shadow-xl">
                                    {profile.avatar_url ? (
                                        <Image
                                            src={profile.avatar_url}
                                            alt={profile.full_name || "Atleta"}
                                            fill
                                            className="object-cover"
                                        />
                                    ) : (
                                        <div className="w-full h-full flex items-center justify-center text-3xl font-black italic text-foreground">
                                            {(profile.full_name || profile.username || "A")[0]}
                                        </div>
                                    )}
                                </div>

                                <div className="pb-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                        <h1 className="text-2xl sm:text-3xl font-heading font-black italic uppercase tracking-tight text-foreground leading-none">
                                            {profile.full_name || profile.username}
                                        </h1>
                                        {profile.is_official ? (
                                            <ShieldCheck className="w-5 h-5 text-blue-500 shrink-0" />
                                        ) : (
                                            <span className="px-2 py-0.5 rounded bg-[#DC2626] text-white font-mono text-[10px] font-bold uppercase tracking-wider">
                                                {athleteLevel}
                                            </span>
                                        )}
                                    </div>
                                    <p className="font-mono text-xs text-muted-foreground mt-1">
                                        @{profile.username}
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Discipline / Box / Location strip */}
                        {!isPrivate && (
                            <div className="mt-5 flex flex-wrap items-center gap-2 text-[11px] font-mono">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted/60 dark:bg-white/[0.04] border border-border text-foreground uppercase font-bold tracking-wider">
                                    <Activity className="w-3.5 h-3.5 text-[#DC2626]" />
                                    {primaryDiscipline}
                                </span>
                                {profile.gym_home && (
                                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted/60 dark:bg-white/[0.04] border border-border text-foreground uppercase font-bold tracking-wider">
                                        <Building2 className="w-3.5 h-3.5 text-muted-foreground" />
                                        {profile.gym_home}
                                    </span>
                                )}
                                {profile.location && (
                                    <span className="inline-flex items-center gap-1 text-muted-foreground px-1.5">
                                        <MapPin className="w-3.5 h-3.5" />
                                        {profile.location}
                                    </span>
                                )}
                                {profile.website && (
                                    <a
                                        href={profile.website.startsWith("http") ? profile.website : `https://${profile.website}`}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 text-[#DC2626] dark:text-[#EF4444] hover:underline px-1.5"
                                    >
                                        <Globe className="w-3.5 h-3.5" />
                                        {profile.website.replace(/^https?:\/\/(www\.)?/, "").split("/")[0]}
                                    </a>
                                )}
                            </div>
                        )}

                        {/* Bio */}
                        {!isPrivate && profile.bio && (
                            <p className="mt-4 text-sm text-foreground/85 leading-relaxed border-l-2 border-[#DC2626] pl-3.5 whitespace-pre-wrap">
                                {profile.bio}
                            </p>
                        )}

                        {/* Real Stats Row */}
                        <div className="mt-6 grid grid-cols-4 gap-2 sm:gap-3">
                            <div className="bg-muted/40 dark:bg-[#09090B] border border-border rounded-xl p-3 text-center">
                                <div className="text-xl sm:text-2xl font-heading font-black italic text-foreground tabular-nums">
                                    {isPrivate ? "—" : totalWods}
                                </div>
                                <div className="text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground mt-0.5">
                                    WODs
                                </div>
                            </div>
                            <div className="bg-muted/40 dark:bg-[#09090B] border border-border rounded-xl p-3 text-center">
                                <div className="text-xl sm:text-2xl font-heading font-black italic text-[#DC2626] dark:text-[#EF4444] tabular-nums">
                                    {isPrivate ? "—" : totalPrs}
                                </div>
                                <div className="text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground mt-0.5">
                                    PRs
                                </div>
                            </div>
                            <div className="bg-muted/40 dark:bg-[#09090B] border border-border rounded-xl p-3 text-center">
                                <div className="text-xl sm:text-2xl font-heading font-black italic text-foreground tabular-nums">
                                    {followersCount}
                                </div>
                                <div className="text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground mt-0.5">
                                    Seguidores
                                </div>
                            </div>
                            <div className="bg-muted/40 dark:bg-[#09090B] border border-border rounded-xl p-3 text-center">
                                <div className="text-xl sm:text-2xl font-heading font-black italic text-foreground tabular-nums">
                                    {followingCount}
                                </div>
                                <div className="text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground mt-0.5">
                                    Seguidos
                                </div>
                            </div>
                        </div>

                        {/* Featured PRs (if public and available) */}
                        {!isPrivate && featuredRms.length > 0 && (
                            <div className="mt-6 pt-5 border-t border-border">
                                <p className="text-[10px] font-mono font-bold uppercase tracking-[0.16em] text-muted-foreground mb-3">
                                    Marcas destacadas (1RM)
                                </p>
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                                    {featuredRms.slice(0, 6).map((rm, idx) => (
                                        <div
                                            key={idx}
                                            className="bg-muted/40 dark:bg-[#09090B] border border-border border-l-2 border-l-[#DC2626] rounded-lg px-3.5 py-2.5"
                                        >
                                            <div className="text-[10px] font-mono text-muted-foreground uppercase truncate">
                                                {rm.exercise || "PR"}
                                            </div>
                                            <div className="text-lg font-heading font-black italic text-foreground mt-0.5 tabular-nums">
                                                {rm.weight} {rm.unit || "kg"}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {isPrivate && (
                            <div className="mt-6 p-5 bg-muted/40 dark:bg-[#09090B] border border-border rounded-xl flex items-center gap-3 text-muted-foreground">
                                <Lock className="w-5 h-5 text-muted-foreground shrink-0" />
                                <p className="text-xs leading-relaxed">
                                    Este perfil es privado. Entra o crea tu cuenta en RivalFit para solicitar seguir a{" "}
                                    <span className="text-foreground font-semibold">@{profile.username}</span>.
                                </p>
                            </div>
                        )}

                        {/* Conversion CTA */}
                        <div className="mt-7 pt-6 border-t border-border flex flex-col sm:flex-row gap-3">
                            <Link
                                href={signupUrl}
                                className="flex-1 py-3.5 px-5 rounded-xl bg-[#DC2626] hover:bg-red-700 text-white font-mono font-bold text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-colors"
                            >
                                <span>Seguir a @{profile.username} en RivalFit</span>
                                <ArrowRight className="w-4 h-4" />
                            </Link>
                            <Link
                                href={loginUrl}
                                className="py-3.5 px-5 rounded-xl bg-muted hover:bg-muted/80 dark:bg-zinc-900 dark:hover:bg-zinc-800 border border-border text-foreground font-mono font-bold text-xs uppercase tracking-widest text-center transition-colors"
                            >
                                Ya tengo cuenta
                            </Link>
                        </div>
                    </div>
                </article>
            </main>

            <footer className="border-t border-border py-5 text-center text-[11px] font-mono text-muted-foreground">
                RIVALFIT.APP · ENTRENA CON DATOS
            </footer>
        </div>
    );
}
