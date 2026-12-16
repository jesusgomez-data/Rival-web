"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";
import { motion } from "framer-motion";
import { Trophy, Swords, ShieldCheck, Dumbbell, Calendar, MapPin, Hash, TrendingUp, Award, Star, Lock, Image as ImageIcon, LayoutGrid, List, Activity, MessageCircle, Sunrise, Flame, X, MessageSquare, Edit2, Globe, Users, Plus, ArrowRight, Play, Loader2, CheckCircle, AlertTriangle, ChevronLeft, HeartHandshake, Building2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import DuelButton from "../../explore/DuelButton";
import FollowButton from "../../explore/FollowButton";
import UserMediaGallery from "../../UserMediaGallery";
import TrophyCabinet from "./TrophyCabinet";
import FeedPost from "../../FeedPost";
import ActivityHeatmap from "@/components/ActivityHeatmap";
import InfoTooltip from "@/components/InfoTooltip";

import { getFollows } from "../../explore/follows-actions";
import StoryBar from "../../stories/StoryBar";
import MedalShelf from "./MedalShelf";
import VerifiedBadge from "@/components/VerifiedBadge";
import { createClient } from "@/utils/supabase/client";
import { sendWorkoutReminder } from "../../notifications-actions";
import CancellationRequestModal from "../../gyms/CancellationRequestModal";
import FitnessPassportHeader from "../FitnessPassportHeader";
import PersonalRecordsGrid from "../PersonalRecordsGrid";
import CompetitionsTimeline from "../CompetitionsTimeline";
import LinkedProfessionalsCard from "../LinkedProfessionalsCard";
import GymPassportStamps from "../GymPassportStamps";
import AthleteCard from "@/components/AthleteCard";

interface ProfileContentProps {
    profile: any;
    combatStats: any;
    user: any;
    isFollowing: boolean;
    posts: any[];
    canViewContent: boolean;
    privacy: string;
    workouts: any[];
    badges: any[];
    gear: any[];
    isAdminUser?: boolean;
    hasActiveDuel?: boolean;
    medals?: any[];
    professionalMembership?: { memberId: string; orgId: string; orgName: string } | null;
    identityData?: any;
}

export default function ProfileContent({
    profile,
    combatStats,
    user,
    isFollowing: isFollowingProp,
    posts,
    canViewContent,
    privacy,
    workouts,
    badges,
    gear,
    isAdminUser = false,
    hasActiveDuel = false,
    medals = [],
    professionalMembership = null,
    identityData = null
}: ProfileContentProps) {
    const router = useRouter();
    const [following, setFollowing] = useState(isFollowingProp);
    const [followersCount, setFollowersCount] = useState<number>(profile.followers_count ?? 0);
    const [showCancellationModal, setShowCancellationModal] = useState(false);

    // Sync server-side value on navigation (handles Next.js page cache)
    useEffect(() => { setFollowing(isFollowingProp); }, [isFollowingProp]);
    useEffect(() => { setFollowersCount(profile.followers_count ?? 0); }, [profile.followers_count]);

    const handleFollowToggle = (nextFollowing: boolean) => {
        setFollowing(nextFollowing);
        setFollowersCount((prev) => Math.max(0, prev + (nextFollowing ? 1 : -1)));
    };

    const [activeTab, setActiveTab] = useState<'feed' | 'gallery' | 'prs' | 'calendar' | 'affiliations'>('feed');
    const [currentIdentity, setCurrentIdentity] = useState<any>(identityData || {
        prs: [],
        competitions: [],
        gymStamps: [],
        linkedProfessionals: [],
        profileData: { sports_modalities: ['Hyrox', 'CrossFit', 'Running'], athlete_level: 'Rx', primary_discipline: 'Functional Fitness' }
    });
    const [modalOpen, setModalOpen] = useState<'followers' | 'following' | null>(null);
    const [avatarModalOpen, setAvatarModalOpen] = useState(false);
    const [modalData, setModalData] = useState<any[]>([]);
    const [loadingModal, setLoadingModal] = useState(false);

    // Profile Calendar State
    const [scheduledWorkouts, setScheduledWorkouts] = useState<any[]>([]);
    const [loadingCalendar, setLoadingCalendar] = useState(false);
    const supabase = createClient();

    useEffect(() => {
        async function fetchCalendar() {
            if (!user || !canViewContent || activeTab !== 'calendar') return;
            setLoadingCalendar(true);
            try {
                // Anyone can view the scheduled workouts of the profile owner,
                // but security: only query profile owner's workouts.
                const { data, error } = await supabase
                    .from('scheduled_workouts')
                    .select('*')
                    .eq('user_id', profile.id)
                    .order('scheduled_date', { ascending: true });
                if (!error && data) {
                    setScheduledWorkouts(data);
                }
            } catch (err) {
                console.error("Error fetching calendar:", err);
            } finally {
                setLoadingCalendar(false);
            }
        }
        fetchCalendar();
    }, [profile.id, user, canViewContent, activeTab]);

    const handleDiscardWorkout = async (workout: any) => {
        if (!user || user.id !== profile.id) return;
        if (!confirm(`¿Descartar "${workout.title}"? Se eliminará de tu agenda.`)) return;
        await supabase.from('scheduled_workouts').delete().eq('id', workout.id).eq('user_id', user.id);
        setScheduledWorkouts(prev => prev.filter(w => w.id !== workout.id));
    };

    const handleSendReminder = async (workout: any) => {
        try {
            const result = await sendWorkoutReminder(profile.id, workout.title);
            if ('success' in result && result.success) {
                alert("¡Recordatorio enviado con éxito al atleta! 🚀");
            } else {
                alert("Error al enviar recordatorio: " + ((result as any).error || ""));
            }
        } catch (err: any) {
            console.error(err);
            alert("Error al enviar recordatorio: " + err.message);
        }
    };

    const handleOpenModal = async (type: 'followers' | 'following') => {
        setModalOpen(type);
        setLoadingModal(true);
        setModalData([]);
        try {
            const data = await getFollows(profile.id, type);
            setModalData(data || []);
        } catch (error) {
            console.error(error);
        } finally {
            setLoadingModal(false);
        }
    };

    const stats = {
        wods: profile.is_official ? (posts || []).filter(p => p.media_type === 'wod').length : workouts.length,
        prs: profile.is_official ? (posts || []).length : (((posts || []).filter(p => p.media_type === 'pr').length) + (profile.featured_rms?.length || 0)),
        retos: combatStats.total,
        followers: followersCount,
        following: profile.following_count ?? 0
    };

    const scrollToSection = (id: string, tab?: 'prs' | 'feed') => {
        if (tab) setActiveTab(tab);
        setTimeout(() => {
            const element = document.getElementById(id);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }, 100);
    };

    return (
        <div className="max-w-5xl mx-auto space-y-6 md:space-y-12 pb-20 px-0 md:px-4">
            <StoryBar currentUser={user} hideBar={true} />
            
            {/* New Premium Profile Header with Cover Photo */}
            <section className="bg-card dark:glass-dark border border-border rounded-[2rem] md:rounded-[3rem] overflow-hidden relative mb-8 shadow-xl">
                {/* Cover Photo Banner */}
                <div className="h-48 md:h-64 relative w-full select-none overflow-hidden border-b border-border"
                    style={profile.is_official ? { background: 'linear-gradient(135deg, #000 0%, #0a0a0a 40%, #1a0000 70%, #000 100%)' } : { background: 'linear-gradient(to right, #dc2626, rgba(220,38,38,0.8), #111)' }}>
                    
                    {/* Back Arrow Button */}
                    <button
                        onClick={() => router.back()}
                        style={{ color: '#ffffff' }}
                        className="dark-section absolute top-5 left-5 w-10 h-10 bg-black/70 border border-white/20 hover:bg-black/90 hover:border-brand-red/50 text-white rounded-full flex items-center justify-center backdrop-blur-md transition-all shadow-lg hover:scale-105 active:scale-95 group z-30"
                        title="Volver"
                    >
                        <ChevronLeft className="w-5 h-5 group-hover:-translate-x-0.5 transition-transform" />
                    </button>

                    {profile.is_official ? (
                        /* Official branded cover — HUD-style scanline, no repeated badges */
                        <>
                            <div className="absolute inset-0 bg-[linear-gradient(180deg,transparent_0%,rgba(0,0,0,0.4)_100%)]" />
                            {/* Waveform / telemetry line, echoes the live-pulse icon in the top bar */}
                            <svg className="absolute inset-x-0 bottom-0 w-full h-16 text-brand-red/[0.12]" preserveAspectRatio="none" viewBox="0 0 400 40" fill="none">
                                <path d="M0 20 L60 20 L72 6 L84 34 L96 12 L108 28 L120 20 L400 20" stroke="currentColor" strokeWidth="1.5" />
                            </svg>
                            {/* Corner tick marks — technical, not decorative-blob */}
                            <div className="absolute top-5 right-5 w-8 h-8 border-t border-r border-white/10" />
                            <div className="absolute bottom-5 left-5 w-8 h-8 border-b border-l border-white/10" />
                        </>
                    ) : profile.cover_url ? (
                        <>
                            <Image src={profile.cover_url} alt="Cover" fill className="object-cover pointer-events-none" style={{ objectPosition: `center ${profile.cover_position ?? 50}%` }} priority />
                            <div className="absolute inset-0 bg-brand-red/10 mix-blend-multiply" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
                        </>
                    ) : (
                        <>
                            <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=2070&auto=format&fit=crop')] bg-cover opacity-20 mix-blend-overlay" />
                            <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-transparent" />
                        </>
                    )}
                    <div className="hidden md:block absolute top-0 right-0 w-[300px] h-[300px] bg-brand-red/20 blur-[80px] -mr-20 -mt-20 rounded-full pointer-events-none" />
                </div>

                {/* Details (Avatar & Info) Container */}
                <div className="p-6 md:p-8 lg:p-12 pt-0 flex flex-col md:flex-row items-center md:items-start gap-6 md:gap-10 relative">
                    {/* Background Ambience inside details */}
                    <div className="hidden md:block absolute bottom-0 left-0 w-[300px] h-[300px] bg-brand-orange/5 blur-[100px] -ml-20 -mb-20 rounded-full pointer-events-none" />
                    
                    {/* Avatar (Overlapping Cover Photo) */}
                    <div className="relative group shrink-0 -mt-16 md:-mt-24 z-10">
                        <div className="absolute -inset-2 bg-gradient-to-tr from-brand-red to-brand-orange rounded-full blur-xl opacity-30 group-hover:opacity-60 transition-opacity duration-500 pointer-events-none" />
                        <button
                            onClick={() => setAvatarModalOpen(true)}
                            className={clsx(
                                "relative w-28 h-28 md:w-32 md:h-32 lg:w-40 lg:h-40 rounded-full border-4 overflow-hidden bg-muted dark:bg-black transition-transform active:scale-95",
                                profile.is_official
                                    ? "border-blue-500 shadow-[0_0_30px_rgba(59,130,246,0.5)]"
                                    : "border-card shadow-glow-red"
                            )}
                        >
                            {profile.avatar_url ? (
                                <Image
                                    src={profile.avatar_url}
                                    alt={profile.full_name}
                                    fill
                                    className={clsx(
                                        profile.is_official ? "object-contain p-2 md:p-3 bg-white" : "object-cover grayscale hover:grayscale-0 transition-all duration-500"
                                    )}
                                />
                            ) : (
                                <div className="flex items-center justify-center w-full h-full text-2xl md:text-4xl font-black text-foreground italic">
                                    {profile.full_name?.charAt(0)}
                                </div>
                            )}
                        </button>
                        {profile.is_official ? (
                            <div className="absolute bottom-1 right-1 w-6 h-6 md:w-8 md:h-8 bg-blue-500 rounded-full flex items-center justify-center border-2 border-card shadow-[0_0_15px_rgba(59,130,246,0.5)] z-20">
                                <ShieldCheck className="w-3 h-3 md:w-4 md:h-4 text-white" />
                            </div>
                        ) : (
                            <div className="absolute bottom-1 right-1 w-6 h-6 md:w-8 md:h-8 bg-brand-red rounded-full flex items-center justify-center border-2 border-card shadow-glow-red z-20">
                                <Activity className="w-3 h-3 md:w-4 md:h-4 text-white fill-white" />
                            </div>
                        )}
                    </div>

                    {/* Info & Stats */}
                    <div className="flex-1 space-y-6 text-center md:text-left relative z-10 w-full mt-4 md:mt-0">
                    <div className="space-y-2">
                        <div className="flex flex-col items-center md:items-start gap-2">
                            {profile.is_official && (
                                <div className="flex items-center gap-2 font-mono">
                                    <span className="relative flex w-1.5 h-1.5">
                                        <span className="absolute inline-flex h-full w-full rounded-full bg-blue-400 animate-ping opacity-75" />
                                        <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-blue-400" />
                                    </span>
                                    <span className="text-[9px] font-bold text-blue-400/80 uppercase tracking-[0.2em]">root@rivalfit</span>
                                </div>
                            )}
                            <div className="flex flex-col md:flex-row items-center justify-center md:justify-start gap-2 md:gap-3">
                                <h1 className="text-3xl md:text-4xl lg:text-5xl font-black italic uppercase tracking-tighter text-foreground">
                                    {profile.full_name}
                                </h1>
                                {!profile.is_official && (
                                    <div className="flex items-center gap-2">
                                        {/* Athlete Level Badge */}
                                        <span
                                            style={{ color: '#ffffff' }}
                                            className="dark-section inline-flex items-center bg-[#DC2626] text-white font-mono font-bold text-[10px] tracking-widest uppercase px-2.5 py-0.5 rounded-md"
                                        >
                                            {currentIdentity?.profileData?.athlete_level || 'Rx'}
                                        </span>

                                        {/* RivalFit ID Serial Pill with click to copy */}
                                        <div 
                                            onClick={() => {
                                                const idCode = `#RF-${(profile.username || 'ATHL').slice(0, 4).toUpperCase()}-${(profile.id || '2026').slice(0, 4).toUpperCase()}`;
                                                navigator.clipboard.writeText(idCode);
                                                alert(`Matrícula RivalFit copiada: ${idCode}`);
                                            }}
                                            title="Click para copiar RivalFit ID"
                                            className="group/rfid flex items-center gap-1.5 bg-muted hover:bg-muted/80 dark:bg-[#0e1217] dark:hover:bg-black text-foreground px-2.5 py-0.5 rounded-md border border-border hover:border-red-500/40 font-mono text-[9px] tracking-wider cursor-pointer transition-all shadow-inner"
                                        >
                                            <span className="text-red-500 font-black">ID</span>
                                            <span className="text-muted-foreground group-hover/rfid:text-foreground">
                                                #RF-{(profile.username || 'ATHL').slice(0, 4).toUpperCase()}-{(profile.id || '2026').slice(0, 4).toUpperCase()}
                                            </span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                        <div className="flex items-center justify-center md:justify-start gap-2 text-brand-red font-black tracking-[0.15em] text-[10px] uppercase flex-wrap">
                            <span className="text-foreground hover:text-brand-red transition-colors">@{profile.username}</span>
                            {!profile.is_official && (
                                <>
                                    <span className="text-muted-foreground/40">•</span>
                                    <span className="inline-flex items-center gap-1.5 bg-muted/70 dark:bg-black/60 border border-border hover:border-foreground/20 text-foreground px-2.5 py-1 rounded-md text-[9px] font-bold tracking-wider transition-all">
                                        <Activity className="w-3 h-3 text-red-500" />
                                        <span>{currentIdentity?.profileData?.primary_discipline || profile.main_sport || 'Functional Fitness'}</span>
                                    </span>
                                    {profile.gym_home && (
                                        <>
                                            <span className="text-muted-foreground/40">•</span>
                                            <span className="inline-flex items-center gap-1.5 bg-amber-500/10 dark:bg-black/60 border border-amber-500/30 text-amber-700 dark:text-amber-300 px-2.5 py-1 rounded-md text-[9px] font-bold tracking-wider transition-all">
                                                <Building2 className="w-3 h-3 text-amber-500 dark:text-amber-400" />
                                                <span>{profile.gym_home}</span>
                                            </span>
                                        </>
                                    )}
                                </>
                            )}
                            {profile.location && (
                                <>
                                    <span className="text-muted-foreground/40">•</span>
                                    <span className="inline-flex items-center gap-1 text-muted-foreground text-[9px] font-semibold tracking-normal normal-case">
                                        <MapPin className="w-3 h-3 text-muted-foreground" />
                                        {profile.location}
                                    </span>
                                </>
                            )}
                        </div>
                        {profile.website && (
                             <a href={profile.website.startsWith('http') ? profile.website : `https://${profile.website}`}
                                 target="_blank" rel="noopener noreferrer"
                                 className="inline-flex items-center justify-center md:justify-start gap-1 text-[9px] text-brand-red/80 font-bold uppercase tracking-wider hover:text-brand-red transition-colors mt-1">
                                 <Globe className="w-3 h-3" /> {profile.website.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}
                             </a>
                         )}
                    </div>

                    {/* Integrated Stats (Compact Single Row) */}
                    <div className="grid grid-cols-4 gap-1.5 sm:gap-2.5 md:flex md:flex-wrap justify-center md:justify-start w-full md:w-auto">
                        {profile.is_official ? (
                            /* Official profile: show content stats, no follower/following counts */
                            <>
                                <button onClick={() => scrollToSection('activity-feed', 'feed')} className="bg-muted/60 dark:glass px-2.5 sm:px-4 md:px-6 py-2 md:py-3 rounded-xl md:rounded-2xl border border-blue-500/20 text-center flex-1 md:flex-none min-w-0 hover:border-blue-500/40 transition-colors cursor-pointer">
                                    <div className="text-lg sm:text-xl md:text-2xl font-black italic text-foreground">{stats.wods}</div>
                                    <div className="text-[7.5px] sm:text-[8.5px] md:text-[9px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400/70 truncate">WODs</div>
                                </button>
                                <button onClick={() => scrollToSection('activity-feed', 'feed')} className="bg-muted/60 dark:glass px-2.5 sm:px-4 md:px-6 py-2 md:py-3 rounded-xl md:rounded-2xl border border-blue-500/20 text-center flex-1 md:flex-none min-w-0 hover:border-blue-500/40 transition-colors cursor-pointer">
                                    <div className="text-lg sm:text-xl md:text-2xl font-black italic text-brand-red">{stats.prs}</div>
                                    <div className="text-[7.5px] sm:text-[8.5px] md:text-[9px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400/70 truncate">Posts</div>
                                </button>
                                <div className="bg-muted/60 dark:glass px-2.5 sm:px-4 md:px-6 py-2 md:py-3 rounded-xl md:rounded-2xl border border-blue-500/20 text-center flex-1 md:flex-none min-w-0">
                                    <div className="text-lg sm:text-xl md:text-2xl font-black italic text-blue-500">∞</div>
                                    <div className="text-[7.5px] sm:text-[8.5px] md:text-[9px] font-black uppercase tracking-wider text-blue-600 dark:text-blue-400/70 truncate">Miembros</div>
                                </div>
                            </>
                        ) : (
                            /* Regular profile */
                            <>
                                <button onClick={() => scrollToSection('activity-feed', 'feed')} className="bg-muted/60 dark:glass px-2 sm:px-3.5 md:px-6 py-1.5 sm:py-2 md:py-3 rounded-xl md:rounded-2xl border border-border text-center flex-1 md:flex-none min-w-0 hover:border-brand-red/30 transition-colors cursor-pointer">
                                    <div className="text-base sm:text-xl md:text-2xl font-black italic text-foreground">{stats.wods}</div>
                                    <div className="text-[7.5px] sm:text-[8.5px] md:text-[9px] font-black uppercase tracking-wider text-muted-foreground truncate">WODs</div>
                                </button>
                                <button onClick={() => scrollToSection('personal-records', 'prs')} className="bg-muted/60 dark:glass px-2 sm:px-3.5 md:px-6 py-1.5 sm:py-2 md:py-3 rounded-xl md:rounded-2xl border border-border text-center flex-1 md:flex-none min-w-0 hover:border-brand-red/30 transition-colors cursor-pointer">
                                    <div className="text-base sm:text-xl md:text-2xl font-black italic text-brand-red">{stats.prs}</div>
                                    <div className="text-[7.5px] sm:text-[8.5px] md:text-[9px] font-black uppercase tracking-wider text-muted-foreground truncate">PRs</div>
                                </button>
                                <button onClick={() => handleOpenModal('followers')} className="bg-muted/60 dark:glass px-2 sm:px-3.5 md:px-6 py-1.5 sm:py-2 md:py-3 rounded-xl md:rounded-2xl border border-border text-center flex-1 md:flex-none min-w-0 hover:border-brand-red/30 transition-colors cursor-pointer">
                                    <div className="text-base sm:text-xl md:text-2xl font-black italic text-foreground">{stats.followers}</div>
                                    <div className="text-[7.5px] sm:text-[8.5px] md:text-[9px] font-black uppercase tracking-wider text-muted-foreground truncate">Seguidores</div>
                                </button>
                                <button onClick={() => handleOpenModal('following')} className="bg-muted/60 dark:glass px-2 sm:px-3.5 md:px-6 py-1.5 sm:py-2 md:py-3 rounded-xl md:rounded-2xl border border-border text-center flex-1 md:flex-none min-w-0 hover:border-brand-red/30 transition-colors cursor-pointer">
                                    <div className="text-base sm:text-xl md:text-2xl font-black italic text-foreground">{stats.following}</div>
                                    <div className="text-[7.5px] sm:text-[8.5px] md:text-[9px] font-black uppercase tracking-wider text-muted-foreground truncate">Seguidos</div>
                                </button>
                            </>
                        )}
                    </div>

                    {/* Action Buttons */}
                    <div className="flex flex-col sm:flex-row items-center justify-center md:justify-start gap-2 pt-2 w-full">
                        {(user?.id === profile.id || (isAdminUser && profile.is_official)) ? (
                            <Link href="/dashboard/profile" className="w-full sm:w-auto bg-brand-red text-white px-5 md:px-6 py-2.5 md:py-3 font-black uppercase tracking-[0.2em] text-[9px] md:text-[10px] btn-sport-tech hover:bg-brand-accent transition-colors text-center shadow-glow-red rounded-xl">
                                <span className="skew-x-[10deg] block">Editar Perfil</span>
                            </Link>
                        ) : !profile.is_official ? (
                            <div className="flex flex-wrap w-full sm:w-auto gap-2">
                                <FollowButton targetId={profile.id} isFollowingInitial={following} onToggle={handleFollowToggle} />
                                <DuelButton targetId={profile.id} isRival={following} hasActiveDuel={hasActiveDuel} />
                                {following && (
                                    <Link href={`/dashboard/messages?userId=${profile.id}`}
                                        className="p-2.5 bg-muted dark:bg-white/5 border border-border rounded-xl text-muted-foreground hover:bg-brand-red hover:text-white hover:border-brand-red transition-all flex items-center justify-center"
                                        title="Enviar mensaje">
                                        <MessageCircle className="w-4 h-4" />
                                    </Link>
                                )}
                                {/* Solicitar Baja — only visible if current user is active/trial student */}
                                {professionalMembership && user?.id !== profile.id && (
                                    <button
                                        type="button"
                                        onClick={() => setShowCancellationModal(true)}
                                        className="flex items-center gap-1.5 px-3 py-2.5 bg-red-500/10 hover:bg-red-500/20 border border-red-500/20 hover:border-red-500/40 text-red-400 rounded-xl font-black text-[9px] uppercase tracking-widest transition-all active:scale-95"
                                        title="Solicitar baja como alumno"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                        Solicitar Baja
                                    </button>
                                )}
                            </div>
                        ) : null}
                    </div>

                    {/* Cancellation Modal */}
                    {showCancellationModal && professionalMembership && (
                        <CancellationRequestModal
                            orgId={professionalMembership.orgId}
                            orgName={professionalMembership.orgName || profile.full_name}
                            orgType="professional"
                            onClose={() => setShowCancellationModal(false)}
                            onSuccess={() => setShowCancellationModal(false)}
                        />
                    )}

                    {/* Bio inline — just below buttons */}
                    {!profile.is_official && profile.bio && (
                        <p className="text-sm text-foreground/85 font-medium italic leading-relaxed border-l-2 border-brand-red/60 pl-4 py-1 whitespace-pre-wrap mt-3">
                            {profile.bio}
                        </p>
                    )}
                </div>
            </div>
            </section>

            {/* ── UNIFIED RIVALFIT PROFILE NAVIGATION (ICON-ONLY STYLE) ── */}
            <div className="sticky top-16 md:top-20 z-30 -mx-4 md:mx-0 bg-card/95 backdrop-blur-xl border-b border-border md:rounded-2xl md:border my-4">
                <div className="grid grid-cols-4 w-full">
                    {[
                        { id: 'feed', label: 'WODs & Actividad', icon: List },
                        { id: 'gallery', label: 'Galería de Momentos', icon: LayoutGrid },
                        { id: 'prs', label: 'Récords & Rendimiento', icon: Activity },
                        { id: 'calendar', label: 'Agenda & Competencias', icon: Calendar },
                    ].map((tab) => {
                        const Icon = tab.icon;
                        const isActive = activeTab === tab.id;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id as any)}
                                className={`relative flex items-center justify-center py-4 transition-colors cursor-pointer group ${
                                    isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'
                                }`}
                                title={tab.label}
                            >
                                <Icon className="w-5 h-5 transition-transform group-active:scale-90" />
                                {isActive && (
                                    <motion.div
                                        layoutId="publicProfileTabIndicator"
                                        className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#DC2626]"
                                        transition={{ type: "spring", stiffness: 500, damping: 35 }}
                                    />
                                )}
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Bio / Manifiesto — OFFICIAL ONLY */}
            {profile.is_official && (
                <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#050608] font-mono mb-6">
                    <div className="flex items-center gap-2 px-5 py-3 border-b border-white/10 bg-white/[0.02]">
                        <div className="flex gap-1.5">
                            <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
                            <div className="w-2.5 h-2.5 rounded-full bg-white/10" />
                            <div className="w-2.5 h-2.5 rounded-full bg-brand-red/60" />
                        </div>
                        <span className="ml-2 text-[10px] text-white/30 tracking-wide">rivalfit://broadcast</span>
                    </div>

                    <div className="p-6 md:p-10 space-y-5">
                        <p className="text-sm md:text-base text-gray-300 leading-relaxed whitespace-pre-wrap">
                            <span className="text-blue-400/70 select-none">$ </span>
                            {profile.bio || "Bienvenidos a la plataforma oficial de RivalFit. Aquí encontrarás entrenamientos, retos y toda la información para llevar tu rendimiento al siguiente nivel."}
                            <span className="inline-block w-[7px] h-[15px] bg-blue-400/60 align-middle ml-1 animate-pulse" />
                        </p>

                        <div className="flex items-center gap-2 pt-4 border-t border-white/5 text-[9px] text-white/25 tracking-widest">
                            <span className="relative flex w-1 h-1">
                                <span className="absolute inline-flex h-full w-full rounded-full bg-brand-red/70 animate-ping" />
                                <span className="relative inline-flex rounded-full h-1 w-1 bg-brand-red/70" />
                            </span>
                            broadcasting · rivalfit official
                        </div>
                    </div>
                </div>
            )}

            {!canViewContent ? (
                <div className="bg-card border border-border p-12 rounded-[40px] text-center flex flex-col items-center justify-center space-y-4 min-h-[360px] my-6">
                    <div className="w-20 h-20 bg-muted rounded-full flex items-center justify-center mb-4">
                        <Lock className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <h3 className="text-xl font-black text-foreground italic uppercase font-outfit">Esta Cuenta es Privada</h3>
                    <p className="text-muted-foreground max-w-sm mx-auto text-xs">Sigue a este atleta para ver sus fotos, videos e historial de entrenamiento.</p>
                    {user?.id !== profile.id && (
                        <div className="pt-4">
                            <FollowButton targetId={profile.id} isFollowingInitial={following} onToggle={setFollowing} variant="large" />
                        </div>
                    )}
                </div>
            ) : (
                <div className="space-y-6">
                    {/* ── TAB 1: FEED DE ACTIVIDAD & WODs (LIST) ── */}
                    {activeTab === 'feed' && (
                        <div className="space-y-6 py-2">
                            <div id="activity-feed">
                                <h3 className="text-xs font-black font-outfit text-gray-500 uppercase tracking-[0.4em] mb-6 ml-2 flex items-center gap-2">
                                    <List className="w-4 h-4 text-brand-red" /> Publicaciones & WODs
                                </h3>

                                {posts.length > 0 ? (
                                    <div className="space-y-6">
                                        {posts.map((post: any) => (
                                            <FeedPost
                                                key={post.id}
                                                postId={post.id}
                                                username={post.profiles?.username}
                                                user={post.profiles?.full_name || post.profiles?.username || 'Atleta'}
                                                action={post.workouts ? `completó ${post.workouts.title}` : "publicó una actualización"}
                                                time={new Date(post.created_at).toLocaleDateString()}
                                                avatar={post.profiles?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(post.profiles?.full_name || 'User')}&background=random`}
                                                image={post.media_url}
                                                mediaType={post.media_type}
                                                initialLikes={post.likes ? post.likes.length : 0}
                                                hasLikedInitial={!!(user && post.likes && post.likes.some((l: any) => l.user_id === user.id))}
                                                comments={post.comments?.[0]?.count || 0}
                                                caption={post.caption}
                                                workoutData={post.workouts}
                                                music_url={post.music_url}
                                                thumbnail_url={post.thumbnail_url}
                                                cover_url={post.cover_url}
                                                isAdminUser={isAdminUser}
                                                currentUserId={user?.id}
                                                authorId={post.user_id}
                                                viewCount={post.view_count || 0}
                                                post_type={post.post_type}
                                                wod_data={post.wod_data}
                                            />
                                        ))}
                                    </div>
                                ) : (
                                    <div className="bg-card border border-border p-12 rounded-3xl text-center space-y-3">
                                        <ImageIcon className="w-8 h-8 text-muted-foreground mx-auto" />
                                        <p className="text-xs font-black font-outfit text-muted-foreground uppercase tracking-widest">Sin publicaciones todavía</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* ── TAB 2: GALERÍA DE MOMENTOS (LAYOUTGRID) ── */}
                    {activeTab === 'gallery' && (
                        <div className="space-y-6 py-2">
                            <div className="bg-card border border-border rounded-3xl p-5">
                                <div className="flex items-center gap-2 mb-4 px-1">
                                    <LayoutGrid className="w-4 h-4 text-brand-red" />
                                    <span className="text-[10px] font-black font-outfit uppercase tracking-widest text-foreground">Galería de Momentos</span>
                                </div>
                                <UserMediaGallery userId={profile.id} />
                            </div>
                        </div>
                    )}

                    {/* ── TAB 3: RÉCORDS PERSONALES & RENDIMIENTO (ACTIVITY PULSE ICON) ── */}
                    {activeTab === 'prs' && (
                        <div className="space-y-6 py-2">
                            {/* Récords Personales Destacados */}
                            <PersonalRecordsGrid
                                prs={currentIdentity?.prs || []}
                                featuredRms={profile.featured_rms || []}
                                isOwner={user?.id === profile.id}
                                onPRsUpdated={(updated) => setCurrentIdentity((prev: any) => ({ ...prev, prs: updated }))}
                            />

                            {/* Rendimiento & Salud */}
                            {!profile.is_official && (
                                <div id="combat-history" className="bg-card border border-brand-red/25 rounded-3xl p-6 relative overflow-hidden shadow-lg">
                                    <div className="absolute top-0 right-0 p-6 text-brand-red/5 pointer-events-none">
                                        <Swords className="w-28 h-28 rotate-12" />
                                    </div>
                                    <div className="relative z-10">
                                        <h3 className="font-outfit font-black text-foreground italic uppercase tracking-wider mb-6 flex items-center gap-3">
                                            <TrendingUp className="w-5 h-5 text-brand-red" /> Registro de Combate
                                        </h3>
                                        <div className="grid grid-cols-3 gap-2">
                                            <div className="text-center p-3 bg-muted/50 dark:bg-black/40 rounded-2xl border border-border">
                                                <p className="text-3xl font-black font-outfit text-foreground italic">{combatStats.wins}</p>
                                                <p className="text-[8px] font-black uppercase text-green-600 dark:text-green-500 tracking-widest mt-1">Wins</p>
                                            </div>
                                            <div className="text-center p-3 bg-muted/50 dark:bg-black/40 rounded-2xl border border-border">
                                                <p className="text-3xl font-black font-outfit text-foreground italic">{combatStats.losses}</p>
                                                <p className="text-[8px] font-black uppercase text-brand-red tracking-widest mt-1">Losses</p>
                                            </div>
                                            <div className="text-center p-3 bg-muted/50 dark:bg-black/40 rounded-2xl border border-border">
                                                <p className="text-3xl font-black font-outfit text-foreground italic">{combatStats.draws}</p>
                                                <p className="text-[8px] font-black uppercase text-muted-foreground tracking-widest mt-1">Draws</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}

                            <div className="bg-card border border-border p-6 rounded-3xl">
                                <h3 className="text-xs font-black font-outfit text-muted-foreground uppercase tracking-widest mb-4 flex items-center gap-2">
                                    <Activity className="w-4 h-4 text-brand-red" /> Mapa de Actividad
                                </h3>
                                <ActivityHeatmap workouts={workouts} userId={profile.id} />
                            </div>

                            {badges.length > 0 && (
                                <div className="bg-card border border-border p-6 rounded-3xl">
                                    <div className="flex items-center justify-between mb-4">
                                        <h3 className="text-xs font-black font-outfit text-muted-foreground uppercase tracking-widest flex items-center gap-2">
                                            <Award className="w-4 h-4 text-brand-red" /> Medallas Desbloqueadas
                                        </h3>
                                        <span className="text-[10px] font-black text-brand-red bg-brand-red/10 px-2.5 py-0.5 rounded-full border border-brand-red/20">
                                            {badges.length} Logros
                                        </span>
                                    </div>
                                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                        {badges.map((ub: any) => (
                                            <div key={ub.id} className="bg-muted/50 dark:bg-black/50 border border-border p-4 rounded-2xl flex flex-col justify-between">
                                                <div>
                                                    <div className="w-9 h-9 bg-brand-red/10 rounded-xl flex items-center justify-center text-brand-red mb-2">
                                                        <Award className="w-4 h-4" />
                                                    </div>
                                                    <h4 className="text-[11px] font-black text-foreground uppercase tracking-wider mb-1 line-clamp-1">{ub.badges.name}</h4>
                                                    <p className="text-[9px] text-muted-foreground font-bold uppercase line-clamp-2">{ub.badges.description}</p>
                                                </div>
                                                <div className="mt-3 pt-2 border-t border-border text-[8px] text-brand-red font-black tracking-wider">
                                                    +{ub.badges.xp_reward} XP
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}

                            {profile.is_official && (
                                <div className="bg-card bg-gradient-to-br from-brand-red/10 to-purple-600/10 border border-border rounded-3xl p-6">
                                    <h3 className="text-xs font-black font-outfit text-foreground uppercase tracking-[0.4em] mb-4 flex items-center gap-2">
                                        Explora el Ecosistema RivalFit
                                    </h3>
                                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                        <Link href="/dashboard/explore" className="p-4 bg-card/80 dark:bg-black/40 border border-border rounded-2xl flex items-center justify-between group hover:border-brand-red/40 transition-colors">
                                            <div>
                                                <p className="text-xs font-black text-foreground uppercase">WODs del Día</p>
                                                <p className="text-[9px] text-muted-foreground">Entrenamientos diarios</p>
                                            </div>
                                            <ArrowRight className="w-4 h-4 text-brand-red group-hover:translate-x-1 transition-transform" />
                                        </Link>
                                        <Link href="/dashboard/competitions" className="p-4 bg-card/80 dark:bg-black/40 border border-border rounded-2xl flex items-center justify-between group hover:border-brand-red/40 transition-colors">
                                            <div>
                                                <p className="text-xs font-black text-foreground uppercase">Retos Globales</p>
                                                <p className="text-[9px] text-muted-foreground">Compite con la comunidad</p>
                                            </div>
                                            <ArrowRight className="w-4 h-4 text-purple-500 group-hover:translate-x-1 transition-transform" />
                                        </Link>
                                        <Link href="/dashboard/leaderboard" className="p-4 bg-card/80 dark:bg-black/40 border border-border rounded-2xl flex items-center justify-between group hover:border-brand-red/40 transition-colors">
                                            <div>
                                                <p className="text-xs font-black text-foreground uppercase">Ranking Élite</p>
                                                <p className="text-[9px] text-muted-foreground">Top atletas RivalFit</p>
                                            </div>
                                            <ArrowRight className="w-4 h-4 text-green-500 group-hover:translate-x-1 transition-transform" />
                                        </Link>
                                    </div>
                                </div>
                            )}
                        </div>
                    )}

                    {/* ── TAB 4: COMPETENCIAS & AGENDA (CALENDAR) ── */}
                    {activeTab === 'calendar' && (
                        <div className="space-y-6 py-2">
                            {medals && medals.length > 0 && (
                                <div className="bg-card border border-border p-6 rounded-3xl">
                                    <MedalShelf medals={medals} />
                                </div>
                            )}

                            <CompetitionsTimeline
                                competitions={currentIdentity?.competitions || []}
                                isOwner={user?.id === profile.id}
                                onCompetitionsUpdated={(updated) => setCurrentIdentity((prev: any) => ({ ...prev, competitions: updated }))}
                            />

                            <div className="bg-card border border-border p-6 rounded-3xl">
                                <div className="flex items-center justify-between mb-8">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-gradient-to-br from-brand-red to-orange-600 rounded-2xl flex items-center justify-center shadow-lg shadow-brand-red/20">
                                            <Calendar className="w-5 h-5 text-white" />
                                        </div>
                                        <div>
                                            <h3 className="text-sm font-black font-outfit text-foreground uppercase tracking-wider">Agenda de Entrenamientos</h3>
                                            <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-[0.3em]">Sesiones y WODs Programados</p>
                                        </div>
                                    </div>
                                    {scheduledWorkouts.length > 0 && (
                                        <div className="flex items-center gap-2 bg-muted dark:bg-white/5 border border-border px-3 py-1.5 rounded-full">
                                            <span className="text-[9px] font-black font-outfit text-foreground uppercase tracking-widest">
                                                {scheduledWorkouts.filter((w: any) => !w.is_completed).length} Activos
                                            </span>
                                        </div>
                                    )}
                                </div>

                                {loadingCalendar ? (
                                    <div className="flex flex-col items-center justify-center py-16 gap-3">
                                        <Loader2 className="w-6 h-6 text-brand-red animate-spin" />
                                        <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest">Cargando agenda...</p>
                                    </div>
                                ) : scheduledWorkouts.length > 0 ? (
                                    <div className="relative pl-6 md:pl-8">
                                        <div className="absolute left-[11px] md:left-[15px] top-2 bottom-2 w-px bg-gradient-to-b from-brand-red/40 via-white/10 to-transparent" />
                                        <div className="space-y-3">
                                            {scheduledWorkouts.map((workout: any, wIdx: number) => {
                                                const workoutDate = new Date(workout.scheduled_date + 'T00:00:00');
                                                const today = new Date();
                                                today.setHours(0,0,0,0);
                                                const workoutDateZero = new Date(workoutDate);
                                                workoutDateZero.setHours(0,0,0,0);

                                                const isToday = workoutDateZero.getTime() === today.getTime();
                                                const isPast = workoutDateZero.getTime() < today.getTime() && !workout.is_completed;
                                                const dayName = workoutDate.toLocaleDateString('es-ES', { weekday: 'short' }).toUpperCase();
                                                const dayNum = workoutDate.getDate();
                                                const monthName = workoutDate.toLocaleDateString('es-ES', { month: 'short' }).toUpperCase();

                                                return (
                                                    <motion.div
                                                        key={workout.id}
                                                        initial={{ opacity: 0, x: -10 }}
                                                        animate={{ opacity: 1, x: 0 }}
                                                        transition={{ delay: wIdx * 0.05, duration: 0.3 }}
                                                        className="relative group/row"
                                                    >
                                                        <div className={clsx(
                                                            "absolute -left-6 md:-left-8 top-5 w-[9px] h-[9px] rounded-full border-2 z-10 transition-all",
                                                            workout.is_completed
                                                                ? "bg-emerald-500 border-emerald-400"
                                                                : isToday
                                                                    ? "bg-brand-red border-red-400 scale-125"
                                                                    : isPast
                                                                        ? "bg-amber-500 border-amber-400"
                                                                        : "bg-muted-foreground/30 border-border"
                                                        )} />

                                                        <div className={clsx(
                                                            "rounded-2xl border transition-all duration-300 overflow-hidden",
                                                            workout.is_completed
                                                                ? "bg-emerald-500/[0.05] border-emerald-500/20 opacity-70"
                                                                : isToday
                                                                    ? "bg-gradient-to-r from-brand-red/[0.08] to-transparent border-brand-red/25 shadow-[0_0_30px_rgba(220,38,38,0.06)]"
                                                                    : isPast
                                                                        ? "bg-amber-500/[0.05] border-amber-500/20"
                                                                        : "bg-muted/40 dark:bg-black/40 border-border hover:border-foreground/20"
                                                        )}>
                                                            <div className="flex items-stretch">
                                                                <div className="w-16 md:w-20 shrink-0 flex flex-col items-center justify-center py-4 border-r border-border">
                                                                    <span className={clsx("text-[8px] font-black uppercase tracking-[0.2em] mb-0.5", isToday ? "text-brand-red" : "text-muted-foreground")}>
                                                                        {isToday ? 'HOY' : dayName}
                                                                    </span>
                                                                    <span className={clsx("text-2xl md:text-3xl font-black font-outfit leading-none", workout.is_completed ? "text-emerald-600/60 dark:text-emerald-500/40" : isToday ? "text-foreground" : "text-foreground/60")}>
                                                                        {dayNum}
                                                                    </span>
                                                                    <span className="text-[7px] font-bold uppercase tracking-widest text-muted-foreground mt-0.5">
                                                                        {monthName}
                                                                    </span>
                                                                </div>

                                                                <div className="flex-1 min-w-0 p-4 md:p-5">
                                                                    <div className="flex items-start justify-between gap-3 mb-2.5">
                                                                        <div className="min-w-0">
                                                                            <h4 className={clsx("text-sm md:text-base font-black uppercase tracking-wide leading-tight truncate font-outfit", workout.is_completed ? "text-emerald-600/70 dark:text-emerald-400/60 line-through" : "text-foreground")}>
                                                                                {workout.title}
                                                                            </h4>
                                                                            {workout.sport_type && (
                                                                                <p className="text-[8px] font-bold text-gray-500 uppercase tracking-[0.2em] mt-0.5">
                                                                                    {workout.sport_type}
                                                                                </p>
                                                                            )}
                                                                        </div>
                                                                        {workout.is_completed ? (
                                                                            <span className="shrink-0 flex items-center gap-1 bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-md text-[7px] font-black uppercase tracking-wider border border-emerald-500/20">
                                                                                <CheckCircle className="w-2.5 h-2.5" /> Hecho
                                                                            </span>
                                                                        ) : isPast ? (
                                                                            <span className="shrink-0 flex items-center gap-1 bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-md text-[7px] font-black uppercase tracking-wider border border-amber-500/20">
                                                                                <AlertTriangle className="w-2.5 h-2.5" /> Vencido
                                                                            </span>
                                                                        ) : isToday ? (
                                                                            <span className="shrink-0 flex items-center gap-1 bg-brand-red/15 text-brand-red px-2 py-0.5 rounded-md text-[7px] font-black uppercase tracking-wider border border-brand-red/25">
                                                                                <Flame className="w-2.5 h-2.5" /> Hoy
                                                                            </span>
                                                                        ) : null}
                                                                    </div>

                                                                    {workout.exercises && workout.exercises.length > 0 && (
                                                                        <div className="flex flex-wrap gap-1.5 mb-3">
                                                                            {workout.exercises.slice(0, 5).map((ex: any, idx: number) => (
                                                                                <span key={idx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[9px] font-bold border bg-muted/60 dark:bg-white/[0.03] border-border text-foreground">
                                                                                    <Dumbbell className="w-2.5 h-2.5 text-brand-red/70" />
                                                                                    {ex.name}
                                                                                    {ex.reps && <span className="text-muted-foreground font-normal">×{ex.reps}</span>}
                                                                                </span>
                                                                            ))}
                                                                            {workout.exercises.length > 5 && (
                                                                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[9px] font-bold text-muted-foreground bg-muted/40 border border-border">
                                                                                    +{workout.exercises.length - 5}
                                                                                </span>
                                                                            )}
                                                                        </div>
                                                                    )}

                                                                    {!workout.is_completed && (
                                                                        <div className="flex items-center gap-2">
                                                                            <Link
                                                                                href={`/dashboard/training/session?mode=scheduled&scheduledId=${workout.id}&workout=${encodeURIComponent(JSON.stringify({
                                                                                    title: workout.title,
                                                                                    exercises: workout.exercises,
                                                                                    sportType: workout.sport_type
                                                                                }))}`}
                                                                                className={clsx(
                                                                                    "flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider transition-all active:scale-95",
                                                                                    isToday
                                                                                        ? "bg-gradient-to-r from-brand-red to-orange-600 text-white shadow-lg shadow-brand-red/20"
                                                                                        : "bg-muted dark:bg-white/10 text-foreground hover:bg-muted/80 dark:hover:bg-white/15 border border-border"
                                                                                )}
                                                                            >
                                                                                <Play className="w-3 h-3 fill-current" /> Iniciar
                                                                            </Link>
                                                                            {isPast && (
                                                                                <button
                                                                                    onClick={() => handleSendReminder(workout)}
                                                                                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider bg-amber-500/10 text-amber-400 border border-amber-500/15 hover:bg-amber-500/20 transition-all active:scale-95"
                                                                                >
                                                                                    <MessageCircle className="w-3 h-3" /> Recordar
                                                                                </button>
                                                                            )}
                                                                            {user?.id === profile.id && (
                                                                                <button
                                                                                    onClick={() => handleDiscardWorkout(workout)}
                                                                                    className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-wider bg-white/5 text-gray-500 border border-white/5 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20 transition-all active:scale-95"
                                                                                >
                                                                                    <X className="w-3 h-3" /> Descartar
                                                                                </button>
                                                                            )}
                                                                        </div>
                                                                    )}
                                                                </div>
                                                            </div>
                                                        </div>
                                                    </motion.div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center py-14 px-6 bg-muted/30 border border-dashed border-border rounded-3xl">
                                        <Calendar className="w-8 h-8 text-muted-foreground mb-2 opacity-60" />
                                        <p className="text-xs font-black font-outfit uppercase tracking-wider text-muted-foreground mb-1">Sin entrenamientos programados</p>
                                        <p className="text-[10px] text-muted-foreground/80 font-medium">No hay sesiones en la agenda de este atleta</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* ── TAB: EQUIPO & BOX ── */}
                    {activeTab === 'affiliations' && (
                        <div className="space-y-6 py-2">
                            <LinkedProfessionalsCard
                                linkedProfessionals={currentIdentity?.linkedProfessionals || []}
                                isOwner={user?.id === profile.id}
                                onProfessionalsUpdated={(updated) => setCurrentIdentity((prev: any) => ({ ...prev, linkedProfessionals: updated }))}
                            />
                            <GymPassportStamps
                                stamps={currentIdentity?.gymStamps || []}
                                isOwner={user?.id === profile.id}
                                onStampsUpdated={(updated) => setCurrentIdentity((prev: any) => ({ ...prev, gymStamps: updated }))}
                            />
                        </div>
                    )}
                </div>
            )}

            {/* Modales */}
            {avatarModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/95 backdrop-blur-md animate-fade-in" onClick={() => setAvatarModalOpen(false)}>
                    <button className="absolute top-6 right-6 text-white/50 hover:text-white transition-colors" onClick={() => setAvatarModalOpen(false)}>
                        <X className="w-8 h-8" />
                    </button>
                    <div className="relative w-full max-w-2xl aspect-square rounded-3xl overflow-hidden shadow-2xl border border-white/10" onClick={e => e.stopPropagation()}>
                        <Image src={profile.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(profile.full_name || 'User')}&background=random`} alt={profile.full_name} fill className="object-contain bg-black" />
                    </div>
                </div>
            )}

            {modalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in" onClick={() => setModalOpen(null)}>
                    <div className="bg-card border border-border rounded-3xl w-full max-w-md max-h-[80vh] flex flex-col shadow-2xl overflow-hidden" onClick={e => e.stopPropagation()}>
                        <div className="p-4 border-b border-border flex items-center justify-between bg-muted/40">
                            <h3 className="text-foreground font-heading font-black italic uppercase tracking-wider text-lg flex items-center gap-2">
                                <Users className="w-5 h-5 text-brand-red" />
                                {modalOpen === 'followers' ? 'Seguidores' : 'Siguiendo'}
                                {!loadingModal && <span className="text-muted-foreground font-normal text-sm">({modalData.filter(p => p?.id).length})</span>}
                            </h3>
                            <button onClick={() => setModalOpen(null)} className="text-muted-foreground hover:text-foreground transition-colors text-2xl">&times;</button>
                        </div>
                        <div className="overflow-y-auto p-4 space-y-2 flex-1 scrollbar-hide">
                            {loadingModal ? (
                                <div className="flex justify-center py-8"><Activity className="w-8 h-8 text-brand-red animate-spin" /></div>
                            ) : modalData.filter((person) => person && person.id).length > 0 ? (
                                modalData.filter((person) => person && person.id).map((person) => (
                                    <Link key={person.id} href={`/dashboard/profile/${person.username || ''}`} className="flex items-center gap-3 p-3 hover:bg-muted rounded-xl transition-colors group" onClick={() => setModalOpen(null)}>
                                        <div className="w-10 h-10 rounded-full bg-muted overflow-hidden relative border border-border">
                                            <Image src={person.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(person.full_name || person.username || 'User')}&background=random`} alt={person.full_name || person.username || 'Usuario'} fill className="object-cover" />
                                        </div>
                                        <div>
                                            <p className="text-foreground font-bold text-sm group-hover:text-brand-red transition-colors">{person.full_name || person.username || 'Usuario'}</p>
                                            <p className="text-muted-foreground text-xs">@{person.username || '—'}</p>
                                        </div>
                                    </Link>
                                ))
                            ) : (
                                <div className="text-center py-12"><p className="text-muted-foreground italic text-sm">No hay usuarios en esta lista aún.</p></div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}

