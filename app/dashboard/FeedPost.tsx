"use client";

import { useState, useRef, useEffect, useMemo, useCallback, memo } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { MoreHorizontal, MessageCircle, Share2, Trophy, X, Send, Smile, Play, Pause, Trash2, Edit2, Save, Heart, Activity, Music, Plus, CheckCircle2, Instagram, Swords, Download, Loader2, Repeat, MessageSquare, Volume2, VolumeX, ChevronLeft, ChevronRight, ExternalLink, ZapOff, Eye, Quote, Maximize2 } from "lucide-react";
import LikeFist from "@/components/LikeFist";
import { VideoProcessor } from "./stories/VideoProcessor";
import { extensionFor } from "./stories/media/fileExtension";
import LikeButton from "./explore/LikeButton";
import DuelButton from "./explore/DuelButton";
import { addComment, getComments, deletePost, updatePost, toggleCommentLike, toggleLike, recordPostView } from "./explore/actions";
import { createRepost } from "./explore/repost-actions";
import { sharePostViaMessage } from "./explore/dm-actions";
import { getFollows } from "./explore/follows-actions";
import type { EmojiClickData } from 'emoji-picker-react';
import { createClient } from "@/utils/supabase/client";
import { clsx } from "clsx";
import { useTheme } from "../ThemeContext";
import { showToast } from "@/components/GlobalToast";
import { isImageUrl } from "@/lib/utils";
import { useStories } from "./stories/StoryContext";
import MentionText from "@/components/MentionText";
import MentionInput from "@/components/MentionInput";
import { useVideo } from "./VideoContext";
import { pauseAllMedia } from "@/lib/media-singleton";
import VerifiedBadge from "@/components/VerifiedBadge";
import { fetchWodCompletion } from "@/lib/wod-completion-cache";
import { fetchWodCompletionsCount } from "@/lib/wod-leaderboard-count-cache";
import dynamic from 'next/dynamic';

// ── Dynamic imports: loaded on-demand, NOT in the initial bundle ──────────────
const EmojiPicker        = dynamic(() => import('emoji-picker-react'),                          { ssr: false });
const InstagramShareCard = dynamic(() => import("./InstagramShareCard"),                         { ssr: false });
const PRCard             = dynamic(() => import("./explore/PRCard"),                           { ssr: false });
const WodCard            = dynamic(() => import("@/components/explore/WodCard"),               { ssr: false });
const VideoReelsModal    = dynamic(() => import("./VideoReelsModal"),                            { ssr: false });
const ShareableCard      = dynamic(() => import("@/components/ShareableCard"),                   { ssr: false });
const RunShareCard       = dynamic(() => import("@/components/training/RunShareCard"),           { ssr: false });
const WorkoutShareCard   = dynamic(() => import("@/components/training/WorkoutShareCard"),       { ssr: false });
const RouteMap           = dynamic(() => import("@/components/training/RouteMap"),               { ssr: false });
const ChallengeCard      = dynamic(() => import("./leaderboard/ChallengeCard"),                  { ssr: false });


function ShareButton({ 
    image, 
    workoutData, 
    mediaType, 
    postId, 
    className, 
    iconClassName = "w-5 h-5", 
    onInstagramShare, 
    onOpenShareCard, 
    onDownloadMedia, 
    onRepostClick,
    onMessageClick,
    isDownloadingVideo, 
    downloadProgress, 
    isVideo,
    highlight,
    caption,
    photoUrl
}: {
    image?: string,
    workoutData?: any,
    mediaType?: string,
    postId?: string,
    className?: string,
    iconClassName?: string,
    onInstagramShare?: () => void,
    onOpenShareCard?: () => void,
    onDownloadMedia?: () => void,
    onRepostClick?: () => void,
    onMessageClick?: () => void,
    isDownloadingVideo?: boolean,
    downloadProgress?: number,
    isVideo?: boolean,
    highlight?: string,
    caption?: string,
    photoUrl?: string
}) {
    const [isOpen, setIsOpen] = useState(false);
    const [desktopPos, setDesktopPos] = useState<{ top: number; right: number } | null>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    // The menu panel itself is rendered via a portal into <body> (see below), so it's
    // no longer a DOM descendant of menuRef — it needs its own ref for the
    // outside-click check below, or every tap inside the portaled menu would look
    // like a tap "outside" and close the menu before its own onClick runs.
    const panelRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // "click" (not "mousedown") on purpose: mousedown fires before the tap's
        // own click handler on touch devices, so closing on mousedown could race
        // ahead and unmount the menu button a beat before its own onClick runs —
        // on iOS that reliably eats the tap with zero error, zero visible effect.
        function handleClickOutside(event: MouseEvent) {
            const target = event.target as Node;
            const insideTrigger = menuRef.current?.contains(target);
            const insidePanel = panelRef.current?.contains(target);
            if (!insideTrigger && !insidePanel) {
                setIsOpen(false);
            }
        }
        document.addEventListener("click", handleClickOutside);
        return () => document.removeEventListener("click", handleClickOutside);
    }, []);

    const handleShareLink = () => {
        const url = postId
            ? `${window.location.origin}/dashboard/post/${postId}`
            : `${window.location.origin}/dashboard`;
        if (navigator.share) navigator.share({ title: 'RIVAL', url }).catch(() => {});
        else {
            navigator.clipboard.writeText(url).catch(() => {});
            showToast("Enlace copiado al portapapeles", "success");
        }
        setIsOpen(false);
    };

    const handleShareToStory = () => {
        if (workoutData) {
            window.dispatchEvent(new CustomEvent('share-to-story', { detail: { type: 'workout', data: workoutData, postId } }));
        } else if (mediaType === 'class_result' && image) {
            try {
                const data = JSON.parse(image);
                window.dispatchEvent(new CustomEvent('share-to-story', { detail: { type: 'class_result', data, postId } }));
            } catch (e) {
                console.error("Error parsing class result", e);
            }


        } else if (mediaType === 'pr' && image) {
            try {
                // Try to parse JSON if image is data
                const isJson = (image || '').trim().startsWith('{');
                let prData: any = null;

                if (isJson) {
                    const parsed = JSON.parse(image);
                    prData = {
                        exerciseName: parsed.exerciseName,
                        weight: parsed.weight,
                        unit: parsed.unit,
                        sport: parsed.sport || 'Cross Training'
                    };
                } else {
                    // Fallback to title parsing
                    const text = highlight || workoutData?.title || caption || '';
                    const weightMatch = text.match(/(\d+(?:\.\d+)?)\s*(kg|lbs|lb)/i);
                    const exerciseMatch = text.split(/[:!]/).pop()?.split(weightMatch?.[0] || '')[0]?.trim();
                    prData = {
                        exerciseName: exerciseMatch || 'Personal Record',
                        weight: weightMatch?.[0]?.replace(/[a-zA-Z]/g, '') || '0',
                        unit: weightMatch?.[1] || 'kg',
                        sport: 'Cross Training'
                    };
                }


                window.dispatchEvent(new CustomEvent('share-to-story', { 
                    detail: { 
                        type: 'pr', 
                        data: prData, 
                        backgroundImage: photoUrl,
                        postId 
                    } 
                }));
            } catch (e) {
                console.error("Error sharing PR to story", e);
                // Fallback to simple image
                window.dispatchEvent(new CustomEvent('share-to-story', { detail: { type: 'image', url: photoUrl, postId } }));
            }

        } else if (isVideo && image) {
            // Share reel/video directly to story
            window.dispatchEvent(new CustomEvent('share-to-story', {
                detail: { type: 'video', url: image, postId }
            }));
        } else {
            if (photoUrl) {
                window.dispatchEvent(new CustomEvent('share-to-story', { detail: { type: 'image', url: photoUrl, postId } }));
            } else {
                alert("Este contenido no se puede convertir a historia automáticamente.");
            }
        }
        setIsOpen(false);
    };

    return (
        <div className="relative" ref={menuRef}>
            <button
                onClick={(e) => {
                    e.stopPropagation();
                    const rect = e.currentTarget.getBoundingClientRect();
                    setDesktopPos({ top: rect.bottom + 8, right: window.innerWidth - rect.right });
                    setIsOpen(!isOpen);
                }}
                aria-label="Compartir"
                className={className}
            >
                <Share2 className={iconClassName} />
                {/* If the className contains flex-col (action bar context), show the label */}
                {className?.includes('flex-col') && (
                    <span className="text-[10px] font-black sr-only">Compartir</span>
                )}
            </button>
            {isOpen && createPortal(
                <>
                    {/* Rendered via portal straight into <body> — this menu lives inside
                        a post card that can contain its own stacking-context-creating
                        elements (video overlays, animated badges, etc). Any of those can
                        end up painting ABOVE a same-subtree z-index no matter how high,
                        because z-index only competes within its own stacking context.
                        Escaping to <body> guarantees this menu is never trapped under —
                        or have its taps swallowed by — something elsewhere in the card. */}
                    {/* Mobile overlay backdrop. z-[100]+ because the mobile bottom nav bar
                        sits at z-[90] (see app/dashboard/layout.tsx) — anything below that
                        gets visually covered AND has its taps swallowed by the nav bar. */}
                    <div className="fixed inset-0 bg-black/60 z-[100] md:hidden" onClick={() => setIsOpen(false)} />
                    {/* Share menu - fixed bottom sheet on mobile, absolute dropdown on desktop */}
                    <div
                        ref={panelRef}
                        style={desktopPos ? ({ '--menu-top': `${desktopPos.top}px`, '--menu-right': `${desktopPos.right}px` } as React.CSSProperties) : undefined}
                        className="fixed bottom-0 left-0 right-0 md:top-[var(--menu-top)] md:right-[var(--menu-right)] md:bottom-auto md:left-auto w-full md:w-56 bg-card border-t md:border border-border rounded-t-3xl md:rounded-2xl shadow-2xl z-[101] overflow-hidden animate-in slide-in-from-bottom-4 md:fade-in md:zoom-in-95 duration-200 pb-[env(safe-area-inset-bottom)] md:pb-0"
                    >
                        {/* Mobile drag handle */}
                        <div className="flex justify-center pt-3 pb-1 md:hidden">
                            <div className="w-10 h-1 rounded-full bg-border" />
                        </div>
                        <button onClick={handleShareLink} className="w-full text-left px-5 py-4 text-[10px] font-black uppercase tracking-widest text-foreground hover:bg-muted flex items-center gap-3">
                            <Share2 className="w-4 h-4" /> Compartir enlace
                        </button>
                        <button onClick={handleShareToStory} className="w-full text-left px-5 py-4 text-[10px] font-black uppercase tracking-widest text-foreground hover:bg-muted flex items-center gap-3 border-t border-border">
                            <Plus className="w-4 h-4" /> Enviar a Mis Historias
                        </button>
                        <button onClick={() => { setIsOpen(false); onRepostClick?.(); }} className="w-full text-left px-5 py-4 text-[10px] font-black uppercase tracking-widest text-brand-red hover:bg-brand-red/10 flex items-center gap-3 border-t border-border">
                            <Repeat className="w-4 h-4" /> Repostear
                        </button>
                        <button onClick={() => { setIsOpen(false); onMessageClick?.(); }} className="w-full text-left px-5 py-4 text-[10px] font-black uppercase tracking-widest text-foreground hover:bg-muted flex items-center gap-3 border-t border-border">
                            <MessageSquare className="w-4 h-4" /> Enviar Mensaje
                        </button>
                        <button
                            onClick={(e) => { e.stopPropagation(); onInstagramShare?.(); setIsOpen(false); }}
                            className="w-full text-left px-5 py-4 text-[10px] font-black uppercase tracking-widest text-foreground hover:bg-muted flex items-center gap-3 border-t border-border"
                        >
                            <Instagram className="w-4 h-4" /> Instagram Story
                        </button>
                        {onOpenShareCard && (
                            <button onClick={() => { onOpenShareCard(); setIsOpen(false); }} className="w-full text-left px-5 py-4 text-[10px] font-black uppercase tracking-widest text-brand-red bg-brand-red/5 hover:bg-brand-red/10 flex items-center gap-3 border-t border-border">
                                <Trophy className="w-4 h-4" /> Tarjeta Elite
                            </button>
                        )}
                        {isVideo && onDownloadMedia && (
                            <button
                                onClick={(e) => { e.stopPropagation(); onDownloadMedia(); setIsOpen(false); }}
                                disabled={isDownloadingVideo}
                                className="w-full text-left px-5 py-4 text-[10px] font-black uppercase tracking-widest text-white bg-brand-red hover:bg-brand-red/90 disabled:bg-muted disabled:text-muted-foreground flex items-center justify-between border-t border-border transition-all"
                            >
                                <div className="flex items-center gap-3">
                                    {isDownloadingVideo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                                    {isDownloadingVideo ? 'PROCESANDO...' : 'DESCARGAR VIDEO'}
                                </div>
                                {isDownloadingVideo && <span className="font-black">{downloadProgress}%</span>}
                            </button>
                        )}
                        {/* Safe area padding for mobile */}
                        <div className="h-4 md:hidden" />
                    </div>
                </>,
                document.body
            )}
        </div>
    );
}


function withFirstFrameFragment(url?: string, hasPoster?: boolean): string | undefined {
    if (!url) return url;
    if (hasPoster || url.includes('#') || url.startsWith('blob:') || url.startsWith('data:')) return url;
    return `${url}#t=0.001`;
}

function formatShortDuration(sec: number): string {
    if (!sec || !isFinite(sec)) return '';
    const total = Math.max(0, Math.round(sec));
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
}

function RepostVideoPlayer({ src, poster }: { src: string; poster?: string }) {
    const containerRef = useRef<HTMLDivElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [progress, setProgress] = useState(0);
    const [duration, setDuration] = useState(0);
    const { isMuted, toggleMute } = useVideo();

    const videoSrc = withFirstFrameFragment(src, Boolean(poster)) || src;

    // Auto-pause reposted video when scrolled out of viewport
    useEffect(() => {
        const el = containerRef.current;
        if (!el) return;
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (!entry.isIntersecting && videoRef.current && !videoRef.current.paused) {
                    videoRef.current.pause();
                }
            },
            { threshold: 0.2 }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    const handleTogglePlay = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        if (!videoRef.current) return;
        if (videoRef.current.paused) {
            pauseAllMedia(videoRef.current);
            videoRef.current.play().catch(() => {});
        } else {
            videoRef.current.pause();
        }
    };

    const handleMute = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        toggleMute();
    };

    return (
        <div
            ref={containerRef}
            onClick={handleTogglePlay}
            style={{ backgroundColor: '#09090b' }}
            className="dark-section relative w-full min-h-[260px] max-h-[620px] bg-black overflow-hidden flex items-center justify-center group/repost-video cursor-pointer border-t border-white/[0.06]"
        >
            <video
                ref={videoRef}
                src={videoSrc}
                poster={poster || undefined}
                data-feed-video="true"
                preload="metadata"
                className="w-full max-h-[620px] h-auto object-contain mx-auto block"
                playsInline
                loop
                muted={isMuted}
                onLoadedMetadata={(e) => {
                    const d = e.currentTarget.duration;
                    if (d && isFinite(d)) setDuration(d);
                }}
                onPlay={(e) => {
                    pauseAllMedia(e.currentTarget);
                    setIsPlaying(true);
                }}
                onPause={() => setIsPlaying(false)}
                onTimeUpdate={(e) => {
                    const v = e.currentTarget;
                    if (v.duration) setProgress((v.currentTime / v.duration) * 100);
                }}
            />

            {/* Crisp paused overlay (no blur, preserves clear video frame) */}
            {!isPlaying && (
                <div className="dark-section absolute inset-0 flex items-center justify-center bg-gradient-to-t from-black/55 via-transparent to-black/15 pointer-events-none transition-opacity">
                    <div
                        style={{ backgroundColor: 'rgba(9, 9, 11, 0.72)', color: '#ffffff' }}
                        className="w-14 h-14 rounded-full border border-white/25 flex items-center justify-center shadow-lg transform group-hover/repost-video:scale-105 transition-transform"
                    >
                        <Play className="w-6 h-6 ml-0.5" fill="#ffffff" color="#ffffff" />
                    </div>
                </div>
            )}

            {/* Duration badge when paused */}
            {!isPlaying && duration > 0 && (
                <div
                    style={{ backgroundColor: 'rgba(9, 9, 11, 0.72)', color: '#ffffff' }}
                    className="dark-section absolute bottom-4 left-3 px-2 py-0.5 rounded-md border border-white/15 font-mono text-[10px] font-bold tracking-wider tabular-nums pointer-events-none z-20"
                >
                    {formatShortDuration(duration)}
                </div>
            )}

            {/* Progress bar */}
            <div className="dark-section absolute bottom-0 left-0 right-0 h-[3px] bg-white/15 z-20 pointer-events-none">
                <div className="h-full bg-brand-red transition-all duration-100" style={{ width: `${progress}%` }} />
            </div>

            {/* Mute button */}
            <button
                type="button"
                onClick={handleMute}
                style={{ backgroundColor: 'rgba(9, 9, 11, 0.72)', color: '#ffffff' }}
                className="dark-section absolute bottom-4 right-3 p-2 rounded-full hover:opacity-90 border border-white/20 transition-all active:scale-95 z-20 cursor-pointer"
                title={isMuted ? "Activar sonido" : "Silenciar"}
                aria-label={isMuted ? "Activar sonido" : "Silenciar"}
            >
                {isMuted ? (
                    <VolumeX className="w-4 h-4" color="#ffffff" />
                ) : (
                    <Volume2 className="w-4 h-4 text-brand-red" />
                )}
            </button>
        </div>
    );
}

function RepostCard({ image, caption, prefetchedPost }: { image?: string; caption?: string; prefetchedPost?: any }) {
    const router = useRouter();
    const [originalPost, setOriginalPost] = useState<any>(prefetchedPost || null);
    const [loading, setLoading] = useState(!prefetchedPost);

    let originalPostId: string | null = null;
    try {
        const meta = JSON.parse(image || '{}');
        originalPostId = meta.originalPostId || null;
    } catch (e) {}

    useEffect(() => {
        // Only fetch if the post wasn't pre-loaded by the parent (fallback for direct renders)
        if (prefetchedPost || !originalPostId) { setLoading(false); return; }
        const supabase = createClient();
        supabase
            .from('posts')
            .select('id, caption, media_url, media_type, thumbnail_url, profiles:user_id(username, full_name, avatar_url, is_official)')
            .eq('id', originalPostId)
            .single()
            .then(({ data }: { data: typeof originalPost }) => {
                setOriginalPost(data);
                setLoading(false);
            });
    }, [originalPostId, prefetchedPost]);

    const isVideo = originalPost?.media_type === 'video' || 
        (typeof originalPost?.media_url === 'string' && (
            originalPost.media_url.endsWith('.mp4') || 
            originalPost.media_url.endsWith('.mov') || 
            originalPost.media_url.endsWith('.webm') ||
            originalPost.media_url.includes('/videos/') ||
            originalPost.media_url.includes('/video/')
        ));

    return (
        <div className="px-4 pb-4">
            {/* Embedded original post - Twitter/X Quote Tweet style. */}
            <div
                role="link"
                tabIndex={0}
                onClick={() => router.push(originalPostId ? `/dashboard/post/${originalPostId}` : '/dashboard')}
                onKeyDown={(e) => { if (e.key === 'Enter') router.push(originalPostId ? `/dashboard/post/${originalPostId}` : '/dashboard'); }}
                className="block border border-white/10 rounded-2xl overflow-hidden bg-white/[0.01] hover:bg-white/[0.04] hover:border-brand-red/25 transition-all group cursor-pointer"
            >
                {loading ? (
                    <div className="p-4 flex items-center gap-3 animate-pulse">
                        <div className="w-6 h-6 rounded-full bg-white/10 shrink-0" />
                        <div className="flex-1 space-y-1.5">
                            <div className="h-2.5 bg-white/10 rounded w-24" />
                            <div className="h-2 bg-white/5 rounded w-16" />
                        </div>
                    </div>
                ) : originalPost ? (
                    <>
                        {/* Original post header (compact) */}
                        <div className="flex items-center gap-2 px-4 py-3 border-b border-white/[0.04]">
                            <div className="w-6 h-6 rounded-full bg-gray-800 border border-white/10 overflow-hidden relative shrink-0">
                                {originalPost.profiles?.avatar_url ? (
                                    <Image src={originalPost.profiles.avatar_url} alt={originalPost.profiles.username} fill className="object-cover" />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center text-[8px] font-black text-gray-500 uppercase">
                                        {(originalPost.profiles?.full_name || 'U').substring(0, 2)}
                                    </div>
                                )}
                            </div>
                            <div className="flex-1 min-w-0 flex items-center gap-1.5 flex-wrap">
                                <span className="text-[11px] font-extrabold text-white uppercase tracking-wide leading-none truncate">
                                    {originalPost.profiles?.full_name || originalPost.profiles?.username}
                                </span>
                                {originalPost.profiles?.is_official && <VerifiedBadge size="sm" />}
                                <span className="text-[9px] text-white/35 font-bold tracking-wider leading-none">
                                    @{originalPost.profiles?.username}
                                </span>
                            </div>
                            <Repeat className="w-3.5 h-3.5 text-brand-red/50 shrink-0" />
                        </div>

                        {/* Original post caption */}
                        {originalPost.caption && (
                            <p className="text-xs sm:text-[13px] text-white/80 px-4 py-3 leading-relaxed line-clamp-3 whitespace-pre-wrap">
                                <MentionText text={originalPost.caption} />
                            </p>
                        )}

                        {/* Original post media or WOD content */}
                        {isVideo && originalPost.media_url ? (
                            <RepostVideoPlayer 
                                src={originalPost.media_url} 
                                poster={originalPost.thumbnail_url} 
                            />
                        ) : isImageUrl(originalPost.media_url) ? (
                            <div className="relative w-full max-h-[620px] bg-black overflow-hidden border-t border-white/[0.04] flex items-center justify-center">
                                <img src={originalPost.media_url} alt="Original Post Media" className="w-full max-h-[620px] object-contain" />
                            </div>
                        ) : (originalPost.media_type === 'wod' || originalPost.media_type === 'workout') ? (
                            <div className="px-4 pb-4">
                                <div className="p-3 bg-brand-red/[0.03] border border-brand-red/10 rounded-xl flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-lg bg-brand-red/10 border border-brand-red/25 flex items-center justify-center text-brand-red shrink-0">
                                        <Trophy className="w-4 h-4" />
                                    </div>
                                    <div className="text-left min-w-0">
                                        <div className="text-[7.5px] font-black tracking-widest text-brand-red uppercase leading-none">WOD / ENTRENAMIENTO</div>
                                        <p className="text-xs font-bold text-white uppercase tracking-wide mt-1 truncate">
                                            {(() => {
                                                try {
                                                    const wod = JSON.parse(originalPost.media_url);
                                                    return wod.title || "WOD DETECTADO";
                                                } catch { return "ENTRENAMIENTO"; }
                                            })()}
                                        </p>
                                    </div>
                                </div>
                            </div>
                        ) : null}

                        <div className="px-4 pt-3 pb-3.5 text-[9px] font-extrabold text-brand-red/70 uppercase tracking-widest flex items-center gap-1 group-hover:text-brand-red transition-colors">
                            <ExternalLink className="w-3 h-3" /> Ver publicación original
                        </div>
                    </>
                ) : (
                    <div className="p-4 flex items-center gap-2.5 text-gray-600">
                        <Repeat className="w-3.5 h-3.5" />
                        <span className="text-[10px] font-black uppercase tracking-widest">Publicación no disponible</span>
                    </div>
                )}
            </div>
        </div>
    );
}

interface FeedPostProps {
    postId: string;
    username?: string;
    user: string;
    action: string;
    time: string;
    avatar: string;
    image: string;
    initialLikes: number;
    hasLikedInitial: boolean;
    comments: number;
    highlight?: string;
    mediaType?: string;
    caption?: string;
    currentUserId?: string;
    authorId?: string;
    centerName?: string;
    isOfficial?: boolean;
    workoutData?: {
        title: string;
        total_volume_kg?: number;
        workout_sets?: any[];
        location_name?: string;
        sport_type?: string;
        metrics?: any;
        image?: string;
    };
    music_url?: string | null;
    music_title?: string | null;
    music_artist?: string | null;
    thumbnail_url?: string | null;
    isMember?: boolean;
    context?: 'following' | 'global';
    isAdminUser?: boolean;
    hasActiveDuel?: boolean;
    post_type?: string;
    wod_data?: any;
    repostOriginalPost?: any; // Pre-fetched original post for repost cards (avoids N+1)
    cover_url?: string | null;
    viewCount?: number;
}

interface Comment {
    id: string;
    content: string;
    created_at: string;
    parent_id: string | null;
    user: {
        username: string;
        avatar_url: string | null;
    };
    likes_count: number;
    has_liked: boolean;
    replies?: Comment[];
}

const FeedPost = memo(function FeedPost({ postId, username, user, action, time, avatar, image, initialLikes, hasLikedInitial, comments: initialCommentsCount, highlight, mediaType, caption, currentUserId, authorId, centerName,
    workoutData, music_url, music_title, music_artist, isOfficial, isMember = false, context = 'global', isAdminUser, hasActiveDuel, post_type, wod_data, repostOriginalPost, cover_url, thumbnail_url, viewCount: initialViewCount
}: FeedPostProps) {
    const { theme } = useTheme();
    const [currentCaption, setCurrentCaption] = useState(caption || "");
    const [currentCoverUrl, setCurrentCoverUrl] = useState(cover_url || thumbnail_url || null);
    const [isEditingLocal, setIsEditingLocal] = useState(false);
    const [localCaption, setLocalCaption] = useState(caption || "");
    const [localCoverPreview, setLocalCoverPreview] = useState<string | null>(cover_url || thumbnail_url || null);
    const [localCoverBlob, setLocalCoverBlob] = useState<Blob | File | null>(null);
    const [isSavingLocal, setIsSavingLocal] = useState(false);
    const [localFrames, setLocalFrames] = useState<string[]>([]);
    const [isLoadingFrames, setIsLoadingFrames] = useState(false);
    const localCoverInputRef = useRef<HTMLInputElement>(null);
    const [scrubTime, setScrubTime] = useState(0);
    const [isCustomCoverActive, setIsCustomCoverActive] = useState(false);
    const [videoDuration, setVideoDuration] = useState(0);
    const localVideoRef = useRef<HTMLVideoElement>(null);

    const handleEditClick = () => {
        setShowMenu(false);
        if (mediaType === 'wod' || mediaType === 'pr') {
            // Algunos posts tienen los bloques del WOD guardados solo en media_url
            // (columna wod_data vacía) — resolvedWorkoutData ya sabe leer de ahí,
            // por eso la tarjeta se ve completa al VER el post. Editar usaba
            // solo parsedWodData (wod_data a secas) y mandaba un WOD vacío al
            // editor para esos posts. Mismo fallback que usa el render.
            const editPayload = { postId, content: currentCaption || '', mediaType, mediaUrl: image, cover_url: currentCoverUrl || null, wodData: parsedWodData || resolvedWorkoutData };
            if (window.location.pathname === '/dashboard') {
                // Ya estamos en el dashboard: el editor está montado ahí mismo, el evento basta.
                window.dispatchEvent(new CustomEvent('edit-post', { detail: editPayload }));
            } else {
                // Editar/Explorar/perfil/post individual: no hay nada escuchando 'edit-post'
                // en estas páginas (los listeners solo viven en /dashboard), así que el evento
                // se perdía en el aire y el botón no hacía nada. Guardamos los datos y navegamos;
                // el dashboard los recoge al montar y abre el editor ya relleno.
                try { sessionStorage.setItem('rival_pending_wod_edit', JSON.stringify(editPayload)); } catch {}
                window.location.href = '/dashboard';
            }
        } else {
            setIsEditingLocal(true);
        }
    };

    const loadFramesForLocalEdit = async () => {
        if (!isVideo || !resolvedUrl || localFrames.length > 0) return;
        setIsLoadingFrames(true);
        try {
            const v = document.createElement('video');
            v.src = resolvedUrl;
            v.preload = 'metadata';
            v.muted = true;
            v.crossOrigin = 'anonymous';
            
            await new Promise((resolve, reject) => {
                v.onloadedmetadata = resolve;
                v.onerror = reject;
                setTimeout(reject, 12000);
            });

            const duration = v.duration || 10;
            const canvas = document.createElement('canvas');
            canvas.width = 120;
            canvas.height = 160;
            const ctx = canvas.getContext('2d');
            if (!ctx) throw new Error("Could not get canvas context");
            
            const frames: string[] = [];
            for (let i = 0; i < 12; i++) {
                v.currentTime = (i / 12) * duration;
                await new Promise(resolve => {
                    v.onseeked = resolve;
                });
                ctx.drawImage(v, 0, 0, 120, 160);
                frames.push(canvas.toDataURL('image/jpeg', 0.6));
            }
            setLocalFrames(frames);
        } catch (e) {
            console.error("Failed to load video frames for cover selection:", e);
        } finally {
            setIsLoadingFrames(false);
        }
    };

    const captureLocalFrame = async (timePct: number) => {
        if (!resolvedUrl) return;
        try {
            const v = document.createElement('video');
            v.src = resolvedUrl;
            v.preload = 'metadata';
            v.muted = true;
            v.crossOrigin = 'anonymous';
            
            await new Promise(resolve => {
                v.onloadedmetadata = resolve;
            });
            
            const duration = v.duration || 10;
            v.currentTime = timePct * duration;
            await new Promise(resolve => {
                v.onseeked = resolve;
            });
            
            const canvas = document.createElement('canvas');
            canvas.width = v.videoWidth || 720;
            canvas.height = v.videoHeight || 1280;
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
                canvas.toBlob((blob) => {
                    if (blob) {
                        setLocalCoverBlob(blob);
                        setLocalCoverPreview(URL.createObjectURL(blob));
                    }
                }, 'image/jpeg', 0.9);
            }
        } catch (e) {
            console.error("Failed to capture local frame:", e);
        }
    };

    const handleLocalCoverFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setLocalCoverBlob(file);
            setLocalCoverPreview(URL.createObjectURL(file));
            setIsCustomCoverActive(true);
        }
    };

    const handleVideoLoadedMetadata = (e: React.SyntheticEvent<HTMLVideoElement>) => {
        const video = e.currentTarget;
        setVideoDuration(video.duration || 10);
        video.currentTime = 0;
    };

    const handleScrubChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = parseFloat(e.target.value);
        setScrubTime(val);
        setIsCustomCoverActive(false);
        if (localVideoRef.current) {
            localVideoRef.current.currentTime = val;
        }
    };

    const handleResetToVideo = () => {
        setIsCustomCoverActive(false);
        if (localVideoRef.current) {
            localVideoRef.current.currentTime = scrubTime;
        }
    };

    const handleSaveLocalEdit = async () => {
        setIsSavingLocal(true);
        try {
            let finalCoverUrl = currentCoverUrl;
            let finalCoverBlob = localCoverBlob;

            // If we are choosing a video frame as cover (not custom gallery cover)
            if (isVideo && !isCustomCoverActive && localVideoRef.current) {
                const videoEl = localVideoRef.current;
                const capturedBlob = await new Promise<Blob | null>((resolve) => {
                    try {
                        const canvas = document.createElement('canvas');
                        canvas.width = videoEl.videoWidth || 720;
                        canvas.height = videoEl.videoHeight || 1280;
                        const ctx = canvas.getContext('2d');
                        if (ctx) {
                            ctx.drawImage(videoEl, 0, 0, canvas.width, canvas.height);
                            canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.9);
                        } else {
                            resolve(null);
                        }
                    } catch (e) {
                        console.error("Error drawing video frame to canvas:", e);
                        resolve(null);
                    }
                });
                if (capturedBlob) {
                    finalCoverBlob = capturedBlob;
                }
            }

            if (finalCoverBlob) {
                const supabase = createClient();
                const fileExt = finalCoverBlob instanceof File ? finalCoverBlob.name.split('.').pop() : 'jpg';
                const fileName = `${currentUserId}/cover_${Date.now()}.${fileExt}`;
                
                const { error: uploadError } = await supabase.storage
                    .from('posts')
                    .upload(fileName, finalCoverBlob, { cacheControl: '3600', upsert: true });
                    
                if (uploadError) throw uploadError;
                
                const { data: { publicUrl } } = supabase.storage
                    .from('posts')
                    .getPublicUrl(fileName);
                    
                finalCoverUrl = publicUrl;
            }
            
            const res = await updatePost(postId, localCaption, undefined, undefined, undefined, finalCoverUrl || undefined);
            if (res.error) {
                alert("Error al guardar: " + res.error);
            } else {
                setCurrentCaption(localCaption);
                setCurrentCoverUrl(finalCoverUrl);
                setIsEditingLocal(false);
            }
        } catch (e: any) {
            console.error("Error saving local edit:", e);
            alert("Ocurrió un error al guardar los cambios: " + (e.message || String(e)));
        } finally {
            setIsSavingLocal(false);
        }
    };

    useEffect(() => {
        if (isEditingLocal) {
            setLocalCaption(currentCaption || "");
            setLocalCoverPreview(currentCoverUrl || null);
            setLocalCoverBlob(null);
            setIsCustomCoverActive(!!currentCoverUrl && !currentCoverUrl.includes('/posts/'));
            setScrubTime(0);
            if (isVideo) {
                loadFramesForLocalEdit();
            }
        }
    }, [isEditingLocal]);

    const [isLightboxOpen, setIsLightboxOpen] = useState(false);
    const [showInstagramCard, setShowInstagramCard] = useState(false);
    const [showShareCard, setShowShareCard] = useState(false);
    const [showComments, setShowComments] = useState(false);
    const [commentList, setCommentList] = useState<Comment[]>([]);
    const [isReposting, setIsReposting] = useState(false);
    const [repostCaption, setRepostCaption] = useState("");
    const [showRepostModal, setShowRepostModal] = useState(false);
    const [showDMModal, setShowDMModal] = useState(false);
    const [dmMessage, setDmMessage] = useState("");
    const [dmFollows, setDmFollows] = useState<any[]>([]);
    const [selectedDmUser, setSelectedDmUser] = useState<string | null>(null);
    const [isSendingDM, setIsSendingDM] = useState(false);

    const handleShareRepost = async () => {
        if (!postId) return;
        setIsReposting(true);
        const res = await createRepost(postId, repostCaption);
        if (res.error) {
            alert("Error al repostear: " + res.error);
        } else {
            alert("¡Reposteado con éxito en tu perfil!");
            setShowRepostModal(false);
            setRepostCaption("");
        }
        setIsReposting(false);
    };

    const loadDMFollows = async () => {
        if (currentUserId) {
            const data = await getFollows(currentUserId, 'following');
            setDmFollows(data || []);
        }
    };

    const handleSendDM = async () => {
        if (!postId || !selectedDmUser) return;
        setIsSendingDM(true);
        const res = await sharePostViaMessage(postId, selectedDmUser, dmMessage);
        if (res.error) {
            alert(res.error);
        } else {
            alert("¡Mensaje enviado a tu amigo con éxito!");
            setShowDMModal(false);
            setDmMessage("");
            setSelectedDmUser(null);
        }
        setIsSendingDM(false);
    };
    
    // Robustly resolve the primary media URL and detection info
    const { resolvedUrl, resolvedIsVideo, resolvedIsCarousel, resolvedItems } = useMemo(() => {
        let url: string | undefined = image;
        let isVid = mediaType === 'video';
        let isCar = mediaType === 'carousel';
        let items: string[] = [];

        // 1. Extract from workoutData if image is missing
        if (!url && workoutData?.image) url = workoutData.image;
        if (!url && workoutData?.metrics?.image) url = workoutData.metrics.image;

        // 2. Handle JSON strings (objects or arrays)
        if (url && typeof url === 'string' && (url.trim().startsWith('{') || url.trim().startsWith('['))) {
            try {
                const parsed = JSON.parse(url.trim());
                if (Array.isArray(parsed)) {
                    if (mediaType !== 'class_result' && post_type !== 'class_result' && typeof parsed[0] === 'string') {
                        isCar = true;
                        items = parsed;
                        url = parsed[0];
                    } else {
                        // For class_result, we don't have a background image URL in the array itself
                        url = undefined;
                    }
                } else {
                    url = parsed.image || parsed.backgroundImage || parsed.media_url || parsed.mediaUrl || parsed.url || url;
                }
            } catch (e) {
                console.warn("[FeedPost] Error parsing media JSON:", e);
            }
        }

        // 3. Precise Video Detection based on resolved URL
        const videoExtensions = /\.(mp4|webm|ogg|mov|m4v)(\?.*)?$/i;
        const videoIndicators = ['/videos/', 'video/upload', '.mov?', '.mp4?'];
        
        if (!isVid && url && typeof url === 'string') {
            isVid = videoExtensions.test(url) || videoIndicators.some(ind => url.includes(ind));
        }

        // Clean up items if it's a carousel
        if (isCar && items.length === 0 && url) {
            items = [url];
        }

        return {
            resolvedUrl: isImageUrl(url) || isVid ? url : undefined,
            resolvedIsVideo: isVid,
            resolvedIsCarousel: isCar,
            resolvedItems: items
        };
    }, [image, workoutData, mediaType]);

    const photoUrl = resolvedUrl;
    const isVideo = resolvedIsVideo;
    const isCarousel = resolvedIsCarousel;
    const carouselItems = resolvedItems;
    const [carouselIndex, setCarouselIndex] = useState(0);

    const [commentTree, setCommentTree] = useState<Comment[]>([]);
    const [newComment, setNewComment] = useState("");
    const [commentsCount, setCommentsCount] = useState(initialCommentsCount);
    const [isLoadingComments, setIsLoadingComments] = useState(false);
    const [isPostingComment, setIsPostingComment] = useState(false);
    const [showEmojiPicker, setShowEmojiPicker] = useState(false);

    const [replyingTo, setReplyingTo] = useState<Comment | null>(null);
    const [expandedInnerBlocks, setExpandedInnerBlocks] = useState<number[]>([]);

    const toggleInnerBlock = (idx: number) => {
        setExpandedInnerBlocks(prev =>
            prev.includes(idx) ? prev.filter(i => i !== idx) : [...prev, idx]
        );
    };

    const [showMenu, setShowMenu] = useState(false);
    const [isCaptionExpanded, setIsCaptionExpanded] = useState(false);
    const [completionsCountWod, setCompletionsCountWod] = useState(0);
    const [hasCompletedWod, setHasCompletedWod] = useState(false);
    const [manualOriginalId, setManualOriginalId] = useState<string | null>(null);

    const [isDeleting, setIsDeleting] = useState(false);
    const [isDownloadingVideo, setIsDownloadingVideo] = useState(false);
    const [downloadProgress, setDownloadProgress] = useState(0);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [isMusicVisible, setIsMusicVisible] = useState(false);
    const [isManuallyPaused, setIsManuallyPaused] = useState(false);

    const postRef = useRef<HTMLDivElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const videoContainerRef = useRef<HTMLDivElement>(null);
    const videoRetryRef = useRef(0);
    const userPausedRef = useRef(false);
    const [isUserPaused, setIsUserPaused] = useState(false);
    const tapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [showHeartBurst, setShowHeartBurst] = useState(false);
    const { isMuted, toggleMute, setLastActiveVideoId, setIsMuted } = useVideo();

    const isMusicPlaying = isPlaying && !isMuted;

    useEffect(() => {
        const handleGlobalPlay = (e: any) => {
            if (e.detail?.activePostId !== postId) {
                setIsManuallyPaused(true);
            }
        };
        window.addEventListener('global-music-play', handleGlobalPlay);
        return () => {
            window.removeEventListener('global-music-play', handleGlobalPlay);
        };
    }, [postId]);

    const toggleMusicPlayback = (e: React.MouseEvent) => {
        e.stopPropagation();
        e.preventDefault();
        if (!music_url || !audioRef.current) return;

        const isCurrentlyPlayingAndAudible = isPlaying && !isMuted;

        if (isCurrentlyPlayingAndAudible) {
            setIsManuallyPaused(true);
        } else {
            setIsMuted(false);
            setIsManuallyPaused(false);
            window.dispatchEvent(new CustomEvent('global-music-play', { detail: { activePostId: postId } }));
            audioRef.current.play().catch(err => {
                console.warn("Playback failed:", err);
            });
        }
    };

    const [isVisible, setIsVisible] = useState(false);
    const [isNearViewport, setIsNearViewport] = useState(false);
    const [viewCount, setViewCount] = useState(initialViewCount || 0);
    const hasRecordedViewRef = useRef(false);
    const [showMuteHint, setShowMuteHint] = useState(false);
    // Combined state for buffering/loading
    const [isBuffering, setIsBuffering] = useState(false);
    const [isActuallyPlaying, setIsActuallyPlaying] = useState(false);
    const [hasFirstFrame, setHasFirstFrame] = useState(false);
    const [loadError, setLoadError] = useState(false);
    const [activeVideoUrl, setActiveVideoUrl] = useState<string | undefined>(image);
    const [isRepairingVideo, setIsRepairingVideo] = useState(false);
    const repairAttemptedRef = useRef(false);
    const [showPlayPauseHint, setShowPlayPauseHint] = useState<'play' | 'pause' | null>(null);
    const playPauseHintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const [videoProgress, setVideoProgress] = useState(0);

    useEffect(() => {
        setActiveVideoUrl(image);
        repairAttemptedRef.current = false;
    }, [image]);

    const attemptVideoRepair = useCallback(async (force = false) => {
        const src = activeVideoUrl || image;
        if (!src || (!force && repairAttemptedRef.current)) return false;
        const match = src.match(/\/storage\/v1\/object\/public\/([^/]+)\/(.+?)(?:\?.*)?$/);
        if (!match) return false;
        const [, bucket, rawPath] = match;
        const storagePath = decodeURIComponent(rawPath);
        repairAttemptedRef.current = true;
        setIsRepairingVideo(true);
        setLoadError(false);
        setIsBuffering(true);
        try {
            const res = await fetch('/api/transcode', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ storagePath, bucket, postId }),
            });
            if (res.ok) {
                const json = await res.json();
                if (json?.url) {
                    setActiveVideoUrl(json.url);
                    setIsRepairingVideo(false);
                    setLoadError(false);
                    setTimeout(() => {
                        if (videoRef.current) {
                            videoRef.current.load();
                            videoRef.current.play().catch(() => {});
                        }
                    }, 100);
                    return true;
                }
            }
        } catch (err) {
            console.error('[FeedPost] Auto video repair failed:', err);
        }
        setIsRepairingVideo(false);
        setIsBuffering(false);
        setLoadError(true);
        return false;
    }, [activeVideoUrl, image, postId]);
    
    // Auto-disable buffering if there's no media at all
    useEffect(() => {
        if (!image && !workoutData?.image) {
            setIsBuffering(false);
        }
    }, [image, workoutData]);

    // Track if post is near the viewport (within 600px) to start preloading
    useEffect(() => {
        if (!isVideo) return;
        const target = postRef.current;
        if (!target) return;

        const observer = new IntersectionObserver(([entry]) => {
            setIsNearViewport(entry.isIntersecting);
        }, { rootMargin: "600px 0px", threshold: 0.01 });

        observer.observe(target);
        return () => observer.disconnect();
    }, [isVideo]);

    
    // Check if post actually has visual media to display in the main container
    const hasMedia = !!(photoUrl || isVideo || isCarousel);

    // ── VIDEO CONTROL — single effect, correct cleanup, direct DOM ──────────
    useEffect(() => {
        if (!isVideo) return;

        // postRef is the outer card div — always rendered, never null
        const target = postRef.current;
        if (!target) return;

        const observer = new IntersectionObserver(([entry]) => {
            // Read refs at callback time — guaranteed non-null when callback fires
            const video = videoRef.current;
            if (!video) return;

            if (entry.isIntersecting) {
                setIsVisible(true);
                // Do not auto-play if user explicitly paused OR if a fullscreen modal/story/reel is open
                if (userPausedRef.current || document.body.style.overflow === 'hidden') return;
                pauseAllMedia(video);
                setIsBuffering(video.readyState < 3);
                setLastActiveVideoId(postId);
                video.play().catch(() => {});
            } else {
                // This video left the viewport — stop it and reset manual pause for next scroll-in
                setIsVisible(false);
                userPausedRef.current = false;
                setIsUserPaused(false);
                if (!video.paused) video.pause();
            }
        }, { threshold: 0.5 });

        observer.observe(target);

        // ✅ Correct cleanup — observer.disconnect() is always called
        return () => observer.disconnect();
    }, [isVideo, postId, setLastActiveVideoId]);

    // ── Pause when browser tab goes to background ────────────────────────────
    useEffect(() => {
        if (!isVideo) return;
        const onVisibilityChange = () => {
            const video = videoRef.current;
            if (!video) return;
            if (document.hidden) video.pause();
            else if (isVisible) video.play().catch(() => {});
        };
        document.addEventListener('visibilitychange', onVisibilityChange);
        return () => document.removeEventListener('visibilitychange', onVisibilityChange);
    }, [isVisible, isVideo]);

    // ── Mute hint ─────────────────────────────────────────────────────────────
    useEffect(() => {
        if (isVisible && isMuted && isVideo) {
            setShowMuteHint(true);
            const t = setTimeout(() => setShowMuteHint(false), 2500);
            return () => clearTimeout(t);
        }
        setShowMuteHint(false);
    }, [isVisible, isMuted, isVideo]);

    // Viewport visibility observer for post music
    useEffect(() => {
        if (!music_url) return;
        const target = postRef.current;
        if (!target) return;

        const observer = new IntersectionObserver(([entry]) => {
            setIsMusicVisible(entry.isIntersecting);
        }, { threshold: 0.15 });

        observer.observe(target);
        return () => observer.disconnect();
    }, [music_url]);

    // Record a view once this post becomes visible (counted once per mount, like IG/TikTok)
    useEffect(() => {
        const target = postRef.current;
        if (!target || !postId) return;

        const observer = new IntersectionObserver(([entry]) => {
            if (entry.isIntersecting && !hasRecordedViewRef.current) {
                hasRecordedViewRef.current = true;
                setViewCount(c => c + 1);
                recordPostView(postId);
            }
        }, { threshold: 0.5 });

        observer.observe(target);
        return () => observer.disconnect();
    }, [postId]);

    // Handle audio play/pause states reactively (STRICT SILENCE BY DEFAULT)
    useEffect(() => {
        if (!music_url || !audioRef.current) return;
        const audio = audioRef.current;

        // Sync mute state
        audio.muted = isMuted;

        const handlePlayState = async () => {
            // Only play if not muted, visible, not manually paused, and tab active
            if (isMusicVisible && !isManuallyPaused && !document.hidden && !isMuted) {
                try {
                    await audio.play();
                } catch (e) {
                    console.log("FeedPost music autoplay blocked:", e);
                }
            } else {
                audio.pause();
            }
        };

        handlePlayState();
    }, [music_url, isMusicVisible, isMuted, isManuallyPaused]);

    // Tab visibility changes
    useEffect(() => {
        if (!music_url) return;
        const onVisibilityChange = () => {
            const audio = audioRef.current;
            if (!audio) return;
            if (document.hidden || isMuted) {
                audio.pause();
            } else if (isMusicVisible && !isManuallyPaused && !isMuted) {
                audio.play().catch(() => {});
            }
        };
        document.addEventListener('visibilitychange', onVisibilityChange);
        return () => document.removeEventListener('visibilitychange', onVisibilityChange);
    }, [music_url, isMusicVisible, isManuallyPaused, isMuted]);

    // Parse wod_data if it's a string
    const parsedWodData = useMemo(() => {
        if (!wod_data) return null;
        if (typeof wod_data === 'object') return wod_data;
        try {
            return JSON.parse(wod_data);
        } catch (e) {
            console.error("Error parsing wod_data:", e);
            return null;
        }
    }, [wod_data]);



    const emojiPickerRef = useRef<HTMLDivElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const commentInputRef = useRef<HTMLInputElement>(null);

    // Memoize the workout data: use prop if available, otherwise try to parse from "image" (media_url)
    const resolvedWorkoutData = useMemo(() => {
        if (workoutData) return workoutData;
        if (!image || isImageUrl(image)) return null;
        try {
            let parsed = JSON.parse(image);
            if (Array.isArray(parsed) && parsed.length > 0) {
                parsed = parsed[0];
            }
            // Verify it's actually workout data (has blocks or metrics or title)
            if (parsed && (parsed.blocks || parsed.metrics || parsed.title)) {
                return parsed;
            }
        } catch (e) {
            return null;
        }
        return null;
    }, [workoutData, image]);

    // Check if the post only has written text (no photos, videos, or workout/WOD details)
    const isTextOnly = !hasMedia && !(resolvedWorkoutData || wod_data || post_type === 'wod' || mediaType === 'pr' || mediaType === 'class_result' || mediaType === 'membership_activation' || mediaType === 'repost' || mediaType === 'challenge');
    const displayCaption = post_type === 'wod' && currentCaption.length > 220 ? '' : currentCaption;

    // Extract IDs from workout data if possible
    const workoutWodId = (resolvedWorkoutData as any)?.original_wod_post_id || (resolvedWorkoutData as any)?.postId;
    const targetWodId = manualOriginalId || (parsedWodData as any)?.original_wod_post_id || workoutWodId || postId;


    const isOwner = currentUserId && authorId && currentUserId === authorId;
    const { userStories, openStory } = useStories();

    // Check if the post user has active stories
    const authorStories = userStories.find(us => us.user.id === authorId);
    const hasStory = authorStories && authorStories.stories.length > 0;
    const allSeen = hasStory && authorStories?.stories.every(s => s.has_seen);

    const handleAvatarClick = (e: React.MouseEvent) => {
        if (hasStory) {
            e.preventDefault();
            openStory(authorId || '');
        }
    };


    
    useEffect(() => {
        // Fetch completion data if it's a WOD post OR a post with resolved workout data that looks like a WOD
        const isWodData = resolvedWorkoutData && (resolvedWorkoutData.blocks || (resolvedWorkoutData.metrics && resolvedWorkoutData.metrics.blocks));
        if ((post_type === 'wod' || isWodData) && targetWodId) {
            // AbortController: cancela las peticiones si el componente se desmonta
            // (p.ej. al cambiar de pagina), evitando "Failed to fetch" y setState en desmontado.
            const ctrl = new AbortController();
            fetchCompletionsCount(targetWodId, ctrl.signal);
            // Only check if we don't have a manual ID set yet to avoid loops
            if (!hasCompletedWod) {
                checkUserCompletion(targetWodId, ctrl.signal);
            }
            return () => ctrl.abort();
        }
    }, [post_type, targetWodId, hasCompletedWod]);

    const fetchCompletionsCount = async (targetWodId: string, signal?: AbortSignal) => {
        try {
            const count = await fetchWodCompletionsCount(targetWodId);
            if (signal?.aborted) return;
            setCompletionsCountWod(count);
        } catch (e) {
            const msg = (e as Error)?.message || '';
            console.warn("Completions count no disponible:", msg);
        }
    };

    const checkUserCompletion = async (targetWodId: string, signal?: AbortSignal) => {
        try {
            // Antes esto hacía su propio fetch directo a /api/wod/my-completion,
            // en paralelo (y por fuera) del mismo endpoint que ya usa WodCard vía
            // fetchWodCompletion() — cada WOD del feed disparaba su llamada
            // aparte, sin deduplicar ni agrupar nada. Sentry lo marcó como N+1:
            // 7 WODs distintos en /dashboard = 7 requests de 1.5-3s cada uno.
            // Usando la misma caché compartida (que ahora además agrupa en un
            // solo request batch las peticiones que llegan juntas), esta
            // llamada se resuelve dentro de esa misma ráfaga en vez de sumar
            // una más.
            const { completion } = await fetchWodCompletion(targetWodId);
            if (signal?.aborted) return;
            if (completion) {
                setHasCompletedWod(true);
                // If we found a completion, and it has an original_wod_post_id, use it for everything!
                if (completion.original_wod_post_id && completion.original_wod_post_id !== targetWodId) {
                    setManualOriginalId(completion.original_wod_post_id);
                }
            }
        } catch (e) {
            console.warn("Estado de completado no disponible:", (e as Error)?.message);
        }
    };

    useEffect(() => {

        if (showComments && commentList.length === 0) {
            setIsLoadingComments(true);
            getComments(postId).then((data) => {
                const list = data || [];
                setCommentList(list);
                setCommentTree(buildTree(list));
                setIsLoadingComments(false);
            });
        }
    }, [showComments, postId]);


    useEffect(() => {
        setCommentTree(buildTree(commentList));
    }, [commentList]);

    useEffect(() => {
        function handleClickOutside(event: MouseEvent) {
            if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target as Node)) {
                setShowEmojiPicker(false);
            }
            if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
                setShowMenu(false);
            }
        }
        document.addEventListener("mousedown", handleClickOutside);
        return () => {
            document.removeEventListener("mousedown", handleClickOutside);
        };
    }, []);

    function buildTree(list: Comment[]) {
        const map: { [key: string]: Comment } = {};
        const roots: Comment[] = [];
        const deepList = JSON.parse(JSON.stringify(list));

        deepList.forEach((c: Comment) => {
            c.replies = [];
            map[c.id] = c;
        });

        deepList.forEach((c: Comment) => {
            if (c.parent_id && map[c.parent_id]) {
                map[c.parent_id].replies?.push(c);
            } else {
                roots.push(c);
            }
        });
        return roots;
    }

    async function handleAddComment(e: React.FormEvent, parentId: string | null = null) {
        e.preventDefault();
        if (!newComment.trim()) return;

        setIsPostingComment(true);
        const tempId = Date.now().toString();
        const optimisticComment: Comment = {
            id: tempId,
            content: newComment,
            created_at: new Date().toISOString(),
            parent_id: parentId,
            user: { username: "Tú", avatar_url: null },
            likes_count: 0,
            has_liked: false,
            replies: []
        };

        setCommentList(prev => [...prev, optimisticComment]);
        setNewComment("");
        setReplyingTo(null);
        setCommentsCount(prev => prev + 1);
        setShowEmojiPicker(false);

        const res = await addComment(postId, optimisticComment.content, parentId || undefined);
        if (res?.error) {
            setCommentList(prev => prev.filter(c => c.id !== tempId));
            setCommentsCount(prev => prev - 1);
            alert(`No se pudo publicar el comentario: ${res.error}`);
        }
        setIsPostingComment(false);
    }

    const handleCommentLike = async (commentId: string) => {
        setCommentList(prev => prev.map(c => {
            if (c.id === commentId) {
                return {
                    ...c,
                    likes_count: c.has_liked ? c.likes_count - 1 : c.likes_count + 1,
                    has_liked: !c.has_liked
                };
            }
            return c;
        }));
        await toggleCommentLike(commentId);
    };

    const handleDelete = async () => {
        if (!confirm("¿Estás seguro de que quieres eliminar esta publicación?")) return;
        setIsDeleting(true);
        const res = await deletePost(postId);
        if (res.error) {
            alert(res.error);
            setIsDeleting(false);
        }
    };

    // Local handleUpdate is removed as we use the global edit form now

    const toggleMusic = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!audioRef.current) return;

        if (isPlaying) {
            audioRef.current.pause();
            setIsManuallyPaused(true);
        } else {
            setIsManuallyPaused(false);
            if (isMuted) {
                setIsMuted(false);
            }
            audioRef.current.muted = false;
            audioRef.current.play().catch(console.error);
        }
    };

    const handleDownloadMedia = async () => {
        if (!image || isDownloadingVideo) return;

        setIsDownloadingVideo(true);
        setDownloadProgress(0);
        try {
            console.log("[FeedPost] Starting media processing for download:", image);
            const mediaTypeForProcessor = isVideo ? 'video' : 'image';
            const processedBlob = await VideoProcessor.processMedia(image, mediaTypeForProcessor, (percent) => {
                setDownloadProgress(Math.floor(percent));
            });
            setDownloadProgress(100);
            const ext = extensionFor(processedBlob.type, isVideo ? 'mp4' : 'jpg');
            const filename = `rival-fit-${postId || Date.now()}.${ext}`;
            await VideoProcessor.downloadBlob(processedBlob, filename);
        } catch (error) {
            console.error("[FeedPost] Media processing/download failed:", error);
            alert("No se pudo procesar el contenido para descargar. Por favor, inténtalo de nuevo.");
        } finally {
            setIsDownloadingVideo(false);
        }
    };

    const openRepostModal = () => {
        setRepostCaption("");
        setShowRepostModal(true);
    };

    const handleRepost = () => {
        // Fallback or legacy handler for backward compatibility in some events
        openRepostModal();
    };

    if (isDeleting) return null;

    const onEmojiClick = (emojiData: EmojiClickData) => {
        setNewComment(prev => prev + emojiData.emoji);
    };

    const CommentNode = ({ comment, depth = 0 }: { comment: Comment, depth?: number }) => (
        <div className={clsx("flex gap-3", depth > 0 && "mt-3")}>
            <div className="flex flex-col items-center">
                <div className="w-8 h-8 rounded-full bg-gray-700 overflow-hidden shrink-0">
                    {comment.user?.avatar_url && isImageUrl(comment.user.avatar_url) ? (
                        <Image src={comment.user.avatar_url} alt={comment.user.username} width={32} height={32} className="object-cover w-full h-full" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-[10px] bg-brand-red/10 font-bold text-brand-red capitalize whitespace-nowrap overflow-hidden">
                            {comment.user?.username?.substring(0, 2) || "?"}
                        </div>
                    )}
                </div>
                {comment.replies && comment.replies.length > 0 && (
                    <div className="w-px h-full bg-white/10 my-2" />
                )}
            </div>
            <div className="flex-1">
                <div className="bg-white/5 rounded-2xl rounded-tl-none p-3 text-sm group relative">
                    <span className="font-bold text-gray-200 mr-2">{comment.user?.username || "Usuario"}</span>
                    <span className="text-gray-300 mr-2">
                        <MentionText text={comment.content} className="whitespace-pre-wrap" />
                    </span>
                    <div className="absolute right-2 bottom-1 flex items-center gap-3">
                        <button
                            onClick={() => handleCommentLike(comment.id)}
                            className={clsx("flex items-center gap-1 text-[10px] font-bold transition-colors", comment.has_liked ? "text-brand-red" : "text-gray-500 hover:text-brand-red")}
                        >
                            <LikeFist active={comment.has_liked} size={12} />
                            {comment.likes_count > 0 && comment.likes_count}
                        </button>
                    </div>
                </div>
                <div className="flex items-center gap-4 text-[10px] text-gray-600 mt-1 ml-2 font-bold">
                    <span>{new Date(comment.created_at).toLocaleDateString()}</span>
                    <button
                        onClick={() => {
                            setReplyingTo(comment);
                            // Pre-fill mention if not already there
                            const mention = `@${comment.user?.username || ''} `;
                            if (!newComment.includes(mention)) {
                                setNewComment(prev => mention + prev);
                            }
                            // Focus input
                            setTimeout(() => {
                                const inputElement = document.getElementById(`comment-input-${postId}`);
                                if (inputElement) inputElement.focus();
                            }, 100);
                        }}
                        className="text-gray-500 hover:text-brand-red"
                    >
                        Responder
                    </button>
                </div>
                {comment.replies && comment.replies.length > 0 && (
                    <div className="mt-3">
                        {comment.replies.map(reply => (
                            <CommentNode key={reply.id} comment={reply} depth={depth + 1} />
                        ))}
                    </div>
                )}
            </div>
        </div>
    );

    return (
        <div
            ref={postRef}
            id={`post-${postId}`}
            className={clsx(
                "md:mb-8 transition-all duration-300 relative group/post",
                "rounded-none md:rounded-3xl overflow-hidden shadow-2xl",
                theme === 'dark' 
                    ? "bg-[#0a0a0a] md:bg-[#060606]/85 md:backdrop-blur-xl border border-white/[0.08] hover:border-brand-red/20" 
                    : "bg-white border border-zinc-100 hover:border-zinc-300 hover:shadow-lg"
            )}
        >
            {music_url && (
                <audio
                    ref={audioRef}
                    src={music_url}
                    loop
                    preload="none"
                    playsInline
                    onPlay={() => setIsPlaying(true)}
                    onPause={() => setIsPlaying(false)}
                    onEnded={() => setIsPlaying(false)}
                    onError={(e) => console.error("FeedPost Audio Error:", e)}
                />
            )}
            {/* CLASSIC HEADER: Always at the top */}
            <div className="px-6 py-5 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div
                        onClick={handleAvatarClick}
                        className={clsx(
                            "w-11 h-11 rounded-full p-0.5 relative transition-all shrink-0 cursor-pointer",
                            hasStory ? "ring-2 ring-brand-red shadow-glow animate-pulse" : "ring-1 ring-white/10"
                        )}
                    >
                        <div className="w-full h-full rounded-full overflow-hidden relative bg-zinc-900 border border-white/10">
                            {avatar && isImageUrl(avatar) ? (
                                <Image src={avatar} alt={user} fill className="object-cover" />
                            ) : (
                                <div className="w-full h-full flex items-center justify-center text-[10px] font-black text-white uppercase bg-brand-red">
                                    {user?.substring(0, 2) || "?"}
                                </div>
                            )}
                        </div>
                    </div>
                    <div>
                        <Link href={username ? `/dashboard/profile/${username}` : `/dashboard`} className="flex items-center gap-1.5 group">
                            <span className={clsx(
                                "font-black italic uppercase text-base tracking-tighter transition-colors group-hover:text-brand-red",
                                theme === 'dark' ? "text-white" : "text-zinc-900"
                            )}>
                                {user}
                            </span>
                            {isOfficial && <VerifiedBadge size="sm" />}
                        </Link>
                        <div className="flex items-center gap-2 flex-wrap max-w-full">
                            <span className="text-gray-500 text-[9px] font-black uppercase tracking-widest shrink-0">{time}</span>
                            {music_url && (
                                <>
                                    <span className="w-1 h-1 rounded-full bg-white/10 shrink-0" />
                                    <button
                                        onClick={toggleMusicPlayback}
                                        type="button"
                                        className={clsx(
                                            "flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider transition-all border shrink-0 active:scale-95",
                                            isMusicPlaying
                                                ? "bg-brand-red/25 border-brand-red/40 text-brand-red shadow-[0_0_10px_rgba(220,38,38,0.2)] animate-pulse"
                                                : "bg-white/5 border-white/10 text-gray-400 hover:text-white hover:border-white/30"
                                        )}
                                        title={isMusicPlaying ? "Silenciar música" : "Escuchar música"}
                                    >
                                        {isMusicPlaying ? (
                                            <>
                                                <Volume2 className="w-3 h-3 text-brand-red animate-bounce" />
                                                <span className="truncate italic max-w-[100px] sm:max-w-[140px] text-brand-red">{music_title} • {music_artist}</span>
                                            </>
                                        ) : (
                                            <>
                                                <VolumeX className="w-3 h-3 text-gray-500" />
                                                <span className="truncate italic max-w-[100px] sm:max-w-[140px]">{music_title} • {music_artist}</span>
                                            </>
                                        )}
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                <div className="relative" ref={menuRef}>
                    <button
                        onClick={(e) => { e.stopPropagation(); setShowMenu(!showMenu); }}
                        className={clsx(
                            "w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-90 border",
                            theme === 'dark' ? "bg-white/5 text-white border-white/10 hover:bg-brand-red" : "bg-gray-100 text-zinc-900 border-gray-200 hover:bg-zinc-200"
                        )}
                    >
                        <MoreHorizontal className="w-5 h-5" />
                    </button>
                    {showMenu && (
                        <div className="absolute right-0 top-full mt-2 w-52 bg-card border border-border rounded-2xl shadow-2xl z-[101] overflow-hidden animate-in zoom-in-95">
                            {isOwner && (
                                <button onClick={handleEditClick} className="w-full px-5 py-4 text-left text-[11px] font-black text-foreground hover:bg-brand-red hover:text-white flex items-center gap-3 border-b border-border transition-colors">
                                    <Edit2 className="w-4 h-4" /> EDITAR
                                </button>
                            )}
                            {/* Solo tiene sentido "descargar" cuando el post tiene una foto/video
                                real detras (photoUrl resuelto). Un post de WOD/PR/resultado de
                                clase no tiene un archivo de medios que bajar — su "image" es el
                                JSON del entrenamiento, y VideoProcessor fallaba siempre al
                                intentar procesarlo como si fuera media real. */}
                            {hasMedia && (
                                <button
                                    onClick={handleDownloadMedia}
                                    disabled={isDownloadingVideo}
                                    className="w-full px-5 py-4 text-left text-[11px] font-black text-white hover:bg-brand-red flex items-center justify-between gap-3 border-b border-white/5 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                                >
                                    <div className="flex items-center gap-3">
                                        {isDownloadingVideo ? <Loader2 className="w-4 h-4 animate-spin text-brand-red" /> : <Download className="w-4 h-4" />}
                                        {isDownloadingVideo ? 'DESCARGANDO...' : 'DESCARGAR'}
                                    </div>
                                    {isDownloadingVideo && downloadProgress > 0 && (
                                        <span className="text-brand-red font-black text-[10px]">{downloadProgress}%</span>
                                    )}
                                </button>
                            )}
                            {(isOwner || isAdminUser) && (
                                <button onClick={handleDelete} className="w-full px-5 py-4 text-left text-[11px] font-black text-red-500 hover:bg-red-600 hover:text-white flex items-center gap-3">
                                    <Trash2 className="w-4 h-4" /> ELIMINAR
                                </button>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Main Content Area (Media protagonism) - Only shown if there is photo/video/carousel */}
            {hasMedia && (
                <div
                    ref={videoContainerRef}
                    className={clsx(
                        "relative w-full overflow-hidden bg-black mx-auto",
                        isVideo ? "aspect-[9/16] max-w-[300px]" : "aspect-[4/5] max-w-[380px]"
                    )}
                >
                    {/* Media rendering */}
                    <div 
                        className="relative w-full h-full cursor-pointer overflow-hidden"
                        onClick={() => {
                            // Doble-tap = like (estilo Instagram) · Tap simple = abrir contenido
                            if (tapTimerRef.current) {
                                clearTimeout(tapTimerRef.current);
                                tapTimerRef.current = null;
                                setShowHeartBurst(true);
                                setTimeout(() => setShowHeartBurst(false), 750);
                                window.dispatchEvent(new CustomEvent('rival-external-like', { detail: { postId } }));
                                return;
                            }
                            tapTimerRef.current = setTimeout(() => {
                                tapTimerRef.current = null;
                                if (isVideo) {
                                    // Tap → toggle play/pause cleanly with persistent paused state
                                    const video = videoRef.current;
                                    if (!video) return;
                                    if (video.paused) {
                                        userPausedRef.current = false;
                                        setIsUserPaused(false);
                                        pauseAllMedia(video);
                                        video.play().catch(() => {});
                                        setShowPlayPauseHint('play');
                                    } else {
                                        userPausedRef.current = true;
                                        setIsUserPaused(true);
                                        video.pause();
                                        setShowPlayPauseHint('pause');
                                    }
                                    if (playPauseHintTimer.current) clearTimeout(playPauseHintTimer.current);
                                    playPauseHintTimer.current = setTimeout(() => setShowPlayPauseHint(null), 650);
                                } else {
                                    setIsLightboxOpen(true);
                                }
                            }, 280);
                        }}
                    >
                        {/* Puñito del doble-tap */}
                        {showHeartBurst && (
                            <div className="absolute inset-0 z-[60] flex items-center justify-center pointer-events-none">
                                <LikeFist
                                    active
                                    size={112}
                                    className="drop-shadow-[0_0_30px_rgba(220,38,38,0.8)]"
                                    style={{ animation: 'rival-heart-burst 0.75s cubic-bezier(0.16,1,0.3,1) both' }}
                                />
                            </div>
                        )}
                        {/* Persistent Play indicator when paused by user */}
                        {isVideo && isUserPaused && !showPlayPauseHint && !loadError && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30 bg-black/20">
                                <div className="w-16 h-16 rounded-full bg-black/70 border border-white/25 flex items-center justify-center shadow-2xl">
                                    <Play className="w-7 h-7 text-white fill-white ml-0.5" />
                                </div>
                            </div>
                        )}

                        {/* Play/pause tap feedback */}
                        {isVideo && showPlayPauseHint && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
                                <motion.div
                                    key={showPlayPauseHint}
                                    initial={{ opacity: 0, scale: 0.5 }}
                                    animate={{ opacity: 1, scale: 1 }}
                                    exit={{ opacity: 0, scale: 1.3 }}
                                    transition={{ duration: 0.15 }}
                                    className="bg-black/50 backdrop-blur-xl p-4 rounded-full border border-white/20"
                                >
                                    {showPlayPauseHint === 'play'
                                        ? <Play className="w-8 h-8 text-white fill-white" />
                                        : <Pause className="w-8 h-8 text-white fill-white" />
                                    }
                                </motion.div>
                            </div>
                        )}

                        {/* Play/Pause + Mute/unmute + expand buttons */}
                        {isVideo && (
                            <div className="absolute bottom-5 left-0 right-0 flex items-center justify-between px-4 z-40">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            const v = videoRef.current;
                                            if (!v) return;
                                            if (v.paused) {
                                                userPausedRef.current = false;
                                                setIsUserPaused(false);
                                                pauseAllMedia(v);
                                                v.play().catch(() => {});
                                            } else {
                                                userPausedRef.current = true;
                                                setIsUserPaused(true);
                                                v.pause();
                                            }
                                        }}
                                        aria-label={isUserPaused ? 'Reproducir vídeo' : 'Pausar vídeo'}
                                        style={{ color: '#ffffff' }}
                                        className="dark-section w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 flex items-center justify-center text-white border border-white/20 transition-all active:scale-90 cursor-pointer"
                                    >
                                        {isUserPaused ? <Play className="w-4 h-4 fill-white ml-0.5" /> : <Pause className="w-4 h-4 fill-white" />}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={(e) => { e.stopPropagation(); toggleMute(); setLastActiveVideoId(postId); }}
                                        aria-label={isMuted ? 'Activar sonido' : 'Silenciar'}
                                        style={{ color: isMuted ? '#ffffff' : undefined }}
                                        className="dark-section w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 flex items-center justify-center text-white border border-white/20 transition-all active:scale-90 cursor-pointer"
                                    >
                                        {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4 text-brand-red" />}
                                    </button>
                                </div>
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        pauseAllMedia(null);
                                        window.dispatchEvent(new CustomEvent('open-reels', {
                                            detail: { postId, src: image, username: username || user, userFullName: user, avatar, caption: currentCaption, initialLikes, hasLikedInitial, commentsCount: initialCommentsCount, currentUserId, authorId }
                                        }));
                                    }}
                                    aria-label="Pantalla completa"
                                    style={{ color: '#ffffff' }}
                                    className="dark-section w-9 h-9 rounded-full bg-black/70 hover:bg-black/90 flex items-center justify-center text-white border border-white/20 transition-all active:scale-90 cursor-pointer"
                                >
                                    <Maximize2 className="w-4 h-4" />
                                </button>
                            </div>
                        )}

                        {loadError && (
                            <div className="absolute inset-0 z-[45] flex flex-col items-center justify-center bg-black/80 backdrop-blur-md p-8 text-center animate-in fade-in duration-500">
                                <div className="w-20 h-20 rounded-full bg-brand-red/10 flex items-center justify-center mb-6 border border-brand-red/20">
                                    <ZapOff className="w-10 h-10 text-brand-red" />
                                </div>
                                <h4 className="text-lg font-black uppercase italic text-white mb-2 tracking-tighter">VIDEO_NO_DISPONIBLE</h4>
                                <p className="text-xs text-white/40 uppercase font-bold tracking-widest leading-relaxed mb-8 max-w-[200px]">EL FORMATO NO ES COMPATIBLE O EL ARCHIVO ESTÁ DAÑADO.</p>
                                <button 
                                    onClick={async (e) => {
                                        e.stopPropagation();
                                        const repaired = await attemptVideoRepair(true);
                                        if (repaired) return;
                                        setLoadError(false);
                                        setIsBuffering(true);
                                        videoRetryRef.current = 0;
                                        if (videoRef.current) {
                                            videoRef.current.load();
                                            videoRef.current.play().catch(() => {});
                                        }
                                    }}
                                    className="px-8 py-4 bg-brand-red text-white text-[10px] font-black uppercase tracking-[0.2em] rounded-2xl shadow-glow active:scale-95 transition-all"
                                >
                                    REINTENTAR CARGA
                                </button>
                            </div>
                        )}

                        {(isBuffering || isRepairingVideo) && !loadError && (
                            <div className="absolute inset-0 z-[45] flex flex-col items-center justify-center gap-3 pointer-events-none bg-black/30">
                                <div className="w-9 h-9 border-2 border-white/20 border-t-brand-red rounded-full animate-spin" />
                                {isRepairingVideo && (
                                    <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/80 bg-black/70 px-3 py-1.5 rounded-full">
                                        Optimizando vídeo...
                                    </span>
                                )}
                            </div>
                        )}

                        {/* Placeholder: solo mientras no hay miniatura ni primer fotograma decodificado */}
                        {isVideo && !currentCoverUrl && !hasFirstFrame && !isActuallyPlaying && !loadError && (
                            <div
                                style={{ backgroundColor: '#09090b' }}
                                className="dark-section absolute inset-0 z-[1] bg-gradient-to-br from-zinc-900 via-black to-zinc-950 flex items-center justify-center pointer-events-none"
                            >
                                <div className="w-16 h-16 rounded-full bg-white/[0.06] border border-white/15 flex items-center justify-center">
                                    <Play className="w-7 h-7 ml-0.5" color="#ffffff" fill="#ffffff" style={{ opacity: 0.55 }} />
                                </div>
                            </div>
                        )}

                        {isVideo ? (
                            <video
                                ref={videoRef}
                                src={withFirstFrameFragment(activeVideoUrl || image, Boolean(currentCoverUrl))}
                                poster={currentCoverUrl || undefined}
                                data-feed-video="true"
                                className="w-full h-full object-cover"
                                loop
                                playsInline
                                muted={isMuted || !isVisible || (typeof document !== 'undefined' && document.hidden) || !!music_url}
                                preload={isNearViewport ? "auto" : "metadata"}
                                onLoadedData={() => setHasFirstFrame(true)}
                                onCanPlay={() => {
                                    setIsBuffering(false);
                                    if (isVisible && !userPausedRef.current && document.body.style.overflow !== 'hidden' && videoRef.current) {
                                        pauseAllMedia(videoRef.current);
                                        videoRef.current.play().catch((err) => {
                                            console.warn("[FeedPost] Video play blocked:", err?.name || err);
                                            if (videoRef.current && err?.name === 'NotAllowedError') {
                                                videoRef.current.muted = true;
                                                videoRef.current.play().catch(() => {});
                                            }
                                            setIsBuffering(false);
                                        });
                                    }
                                }}
                                onLoadStart={() => setIsBuffering(true)}
                                onWaiting={() => setIsBuffering(true)}
                                onPlay={(e) => pauseAllMedia(e.currentTarget)}
                                onPlaying={() => { setIsBuffering(false); setIsActuallyPlaying(true); setLoadError(false); videoRetryRef.current = 0; }}
                                onPause={() => setIsActuallyPlaying(false)}
                                onEnded={() => setIsActuallyPlaying(false)}
                                onTimeUpdate={(e) => {
                                    const v = e.currentTarget;
                                    if (v.duration) setVideoProgress((v.currentTime / v.duration) * 100);
                                }}
                                onError={() => {
                                    if (!isNearViewport) return;
                                    const mediaError = videoRef.current?.error;
                                    const code = mediaError?.code;
                                    console.error("[FeedPost] Video load error. Code:", code, mediaError?.message);
                                    // 1 = ABORTED: carga cancelada por scroll/navegación → ignorar
                                    if (code === 1) return;
                                    // 2 = NETWORK: reintento automático silencioso (hasta 2 veces)
                                    if (code === 2 && videoRetryRef.current < 2) {
                                        videoRetryRef.current++;
                                        setTimeout(() => { videoRef.current?.load(); }, 1200 * videoRetryRef.current);
                                        return;
                                    }
                                    // 3 = DECODE / 4 = SRC_NOT_SUPPORTED: intentar auto-reparación en servidor una vez
                                    if (!repairAttemptedRef.current) {
                                        void attemptVideoRepair(false);
                                        return;
                                    }
                                    setLoadError(true);
                                    setIsBuffering(false);
                                }}
                            />
                        ) : null}

                        {/* Video progress bar */}
                        {isVideo && isActuallyPlaying && (
                            <div className="absolute bottom-0 left-0 right-0 h-[3px] bg-white/10 z-50 pointer-events-none">
                                <div className="h-full bg-brand-red transition-[width] duration-100 ease-linear" style={{ width: `${videoProgress}%` }} />
                            </div>
                        )}

                        {!isVideo && (isCarousel ? (
                            <div className="relative w-full h-full group/carousel">
                                <AnimatePresence mode="wait">
                                    <motion.div
                                        key={carouselIndex}
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                        className="relative w-full h-full"
                                    >
                                        <div className="relative w-full h-full">
                                            <Image 
                                                src={carouselItems[carouselIndex]} 
                                                alt="Slide" 
                                                fill 
                                                className="object-cover"
                                                onLoadingComplete={() => setIsBuffering(false)}
                                            />
                                        </div>
                                    </motion.div>
                                </AnimatePresence>
                                
                                {/* Carousel Navigation Arrows */}
                                {carouselItems.length > 1 && (
                                    <>
                                        {carouselIndex > 0 && (
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); setCarouselIndex(carouselIndex - 1); }}
                                                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md flex items-center justify-center text-white z-40 transition-all active:scale-90 shadow-lg border border-white/10"
                                            >
                                                <ChevronLeft className="w-6 h-6" />
                                            </button>
                                        )}
                                        {carouselIndex < carouselItems.length - 1 && (
                                            <button 
                                                onClick={(e) => { e.stopPropagation(); setCarouselIndex(carouselIndex + 1); }}
                                                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/40 hover:bg-black/60 backdrop-blur-md flex items-center justify-center text-white z-40 transition-all active:scale-90 shadow-lg border border-white/10"
                                            >
                                                <ChevronRight className="w-6 h-6" />
                                            </button>
                                        )}
                                        
                                        {/* Dots Indicator */}
                                        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-1.5 z-40">
                                            {carouselItems.map((_, i) => (
                                                <div 
                                                    key={i} 
                                                    className={clsx(
                                                        "w-1.5 h-1.5 rounded-full transition-all",
                                                        i === carouselIndex ? "bg-brand-red w-4 shadow-glow" : "bg-white/40"
                                                    )}
                                                />
                                            ))}
                                        </div>
                                    </>
                                )}
                            </div>
                        ) : (
                            <Image
                                src={photoUrl || '/placeholder.png'}
                                alt="Post Media"
                                fill
                                className="object-contain"
                                unoptimized={photoUrl?.startsWith('data:')}
                                onLoadingComplete={() => setIsBuffering(false)}
                                onError={() => {
                                    setIsBuffering(false);
                                    setLoadError(true);
                                }}
                            />
                        ))}

                    </div>
                </div>
            )}


            {/* CAPTION: Sleek text container */}
            {displayCaption && (
                <div className={clsx(
                    "px-6 pb-4",
                    isTextOnly ? "pt-4" : ""
                )}>
                    {isTextOnly ? (
                        <div className={clsx(
                            "relative overflow-hidden border rounded-[28px] p-8 md:p-10 shadow-2xl",
                            theme === 'dark'
                                ? "bg-gradient-to-br from-zinc-900 via-zinc-950 to-black border-white/10"
                                : "bg-gradient-to-br from-white via-gray-50 to-gray-100 border-gray-200"
                        )}>
                            {/* Textura de puntos sutil — mismo lenguaje visual que las
                                tarjetas de running (fondo "consola de datos"), a media
                                opacidad para no competir con el texto */}
                            <div
                                className="absolute inset-0 opacity-[0.04] pointer-events-none"
                                style={{ backgroundImage: 'radial-gradient(currentColor 1px, transparent 1px)', backgroundSize: '20px 20px' }}
                            />
                            {/* Resplandor ambiental */}
                            <div className="absolute -top-12 -right-12 w-48 h-48 bg-brand-red/10 blur-[70px] rounded-full pointer-events-none" />
                            <div className="absolute -bottom-16 -left-16 w-40 h-40 bg-brand-red/5 blur-[70px] rounded-full pointer-events-none" />

                            {/* Comilla decorativa de fondo */}
                            <Quote
                                className="absolute -top-3 -left-1 w-20 h-20 text-brand-red/[0.08] pointer-events-none"
                                strokeWidth={0}
                                fill="currentColor"
                            />

                            <p className={clsx(
                                "relative z-10 text-lg md:text-xl font-bold leading-[1.65] tracking-tight whitespace-pre-wrap",
                                theme === 'dark' ? "text-gray-100" : "text-zinc-800"
                            )}>
                                <MentionText text={displayCaption} className="whitespace-pre-wrap" />
                            </p>

                            {/* Firma inferior: acento degradado, sin texto fijo que no
                                encaje con cualquier cuenta que publique */}
                            <div className="relative z-10 mt-7 h-[2px] w-16 bg-gradient-to-r from-brand-red to-transparent rounded-full" />
                        </div>
                    ) : (
                        <div className="text-[13px] leading-relaxed whitespace-pre-wrap">
                            <span className="font-black uppercase italic tracking-tighter text-brand-red mr-2">{username || user}</span>
                            <div className={clsx(
                                "inline whitespace-pre-wrap transition-all duration-300",
                                theme === 'dark' ? "text-white/90" : "text-zinc-900"
                            )}>
                                <MentionText text={displayCaption} className="whitespace-pre-wrap" />
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* SECONDARY SECTION: WODs, PRs & Supplementary Data */}
            {(resolvedWorkoutData || wod_data || post_type === 'wod' || mediaType === 'pr' || mediaType === 'class_result' || mediaType === 'membership_activation' || mediaType === 'repost' || mediaType === 'challenge') && (
                <div className={clsx(
                    "p-4 md:p-8 border-t border-white/5",
                    theme === 'dark' ? "bg-zinc-950" : "bg-gray-50"
                )}>
                    {/* Challenge Card */}
                    {mediaType === 'challenge' && (
                        <div className="animate-in fade-in zoom-in-95 duration-500 max-w-sm">
                            {(() => {
                                let challengeData: any = null;
                                try {
                                    if (typeof image === 'string' && image.startsWith('{')) challengeData = JSON.parse(image);
                                } catch (e) { }
                                if (!challengeData) return null;
                                
                                const isParticipating = challengeData.participants?.some((p: any) => p.user_id === currentUserId);
                                
                                return (
                                    <ChallengeCard 
                                        challenge={challengeData}
                                        userId={currentUserId}
                                        isParticipatingInitial={isParticipating}
                                        isAdmin={false} // Don't show edit in feed
                                    />
                                );
                            })()}
                        </div>
                    )}
                    {/* WOD Display (WOD of the Day type) — misma tarjeta que se usa en
                        el resto de la app (explorador, perfil de gimnasio, etc.), para
                        que un WOD publicado se vea y funcione igual venga de donde venga. */}
                    {post_type === 'wod' && parsedWodData && (
                        <WodCard
                            completionsCount={completionsCountWod}
                            hasCompleted={hasCompletedWod}
                            data={parsedWodData}
                            userName={username || user}
                            publishDate={time}
                            postId={postId}
                            isOfficial={isOfficial}
                            authorAvatar={avatar}
                        />
                    )}

                    {/* PR Card */}
                    {mediaType === 'pr' && (
                        <div className="animate-in fade-in zoom-in-95 duration-500">
                             {(() => {
                                let prData: any = {};
                                try { if (typeof image === 'string' && image.startsWith('{')) prData = JSON.parse(image); } catch (e) { }
                                return (
                                    <PRCard
                                        userName={user}
                                        avatarUrl={avatar}
                                        sport={prData.sport || "Cross Training"}
                                        exerciseName={prData.exerciseName || "Ejercicio"}
                                        weight={prData.weight || "0"}
                                        unit={prData.unit || "kg"}
                                        backgroundImage={photoUrl}
                                    />
                                );
                            })()}
                        </div>
                    )}

                    {/* Class Result / Multi-exercise workout */}
                    {/* Class Result — misma tarjeta WodCard que el resto de la app,
                        para que un entrenamiento explique sus ejercicios exactamente
                        igual venga de un WOD publicado o de una clase completada.
                        Se le añade el centro donde se entrenó (dato propio de este
                        tipo de post, no de un WOD normal). */}
                    {mediaType === 'class_result' && (() => {
                        let blocks: any[] = [];
                        let resultEntries: any[] = [];
                        let resolvedCenterName = "";
                        try {
                            const parsed = JSON.parse(image);
                            if (Array.isArray(parsed)) {
                                // "custom" no es un bloque de ejercicios — es el resultado final
                                // (ej. "RESULTADO: 8"), se usa como resumen/puntuación en vez de
                                // intentar mostrarlo como bloque de ejercicios.
                                blocks = parsed.filter(b => b.type !== 'metadata' && b.type !== 'custom');
                                resultEntries = parsed.filter(b => b.type === 'custom');
                                const metadata = parsed.find(b => b.type === 'metadata');
                                resolvedCenterName = metadata?.centerName || centerName || "";
                            }
                        } catch (e) { }

                        // Los bloques "weight" guardan el peso en ex.value sin unidad propia
                        // (a diferencia de un WOD publicado, que ya trae weightUnit) — se
                        // completa aquí para que WodCard lo muestre igual que cualquier otro.
                        const normalizedBlocks = (blocks.length > 0 ? blocks : [{ format: 'FREE', title: 'Resultado', exercises: [] }]).map((b: any) => ({
                            ...b,
                            exercises: (b.exercises || []).map((ex: any) => (
                                b.type === 'weight' && ex.value != null && !ex.weightUnit && !ex.unit
                                    ? { ...ex, weightUnit: 'kg' }
                                    : ex
                            )),
                        }));

                        const summary = resultEntries.length > 0 ? {
                            scoreType: 'OTHER',
                            scoreLabel: resultEntries.map((r: any) => `${r.title || 'Resultado'}: ${r.value}${r.wod_weight ? ` (${r.wod_weight}KG)` : ''}`).join(' · '),
                            totalTime: '',
                        } : undefined;

                        return (
                            <WodCard
                                data={{
                                    title: 'Entrenamiento Completado',
                                    blocks: normalizedBlocks,
                                    summary: summary as any,
                                }}
                                userName={username || user}
                                publishDate={time}
                                postId={postId}
                                isOfficial={isOfficial}
                                authorAvatar={avatar}
                                centerName={resolvedCenterName}
                            />
                        );
                    })()}

                    {/* Repost Card */}
                    {mediaType === 'repost' && (
                        <RepostCard image={image} caption={currentCaption} prefetchedPost={repostOriginalPost} />
                    )}

                    {/* Membership Activation */}
                    {mediaType === 'membership_activation' && (() => {
                        // El caption tiene el formato "¡Me he unido a {box} con el plan {plan}! ⚔️"
                        const membershipMatch = (currentCaption || '').match(/me he unido a (.+?) con el plan ([^!]+)/i);
                        const gymName = membershipMatch?.[1]?.trim();
                        // centerId viaja en media_url (posts antiguos, previos a este fix,
                        // no lo tendrán — el nombre entonces no será clicable).
                        let centerId: string | null = null;
                        try {
                            if (image) centerId = JSON.parse(image)?.centerId || null;
                        } catch (e) { }
                        return (
                        <div className="rounded-[40px] p-10 bg-brand-red/5 border border-brand-red/20 text-center space-y-6 relative overflow-hidden">
                            <div className="absolute top-0 right-0 w-40 h-40 bg-brand-red/10 blur-3xl animate-pulse" />
                            <div className="w-24 h-24 rounded-full bg-brand-red/10 flex items-center justify-center mx-auto border border-brand-red/30 shadow-glow">
                                <CheckCircle2 className="w-12 h-12 text-brand-red" />
                            </div>
                            {gymName ? (
                                <>
                                    <h3 className="text-2xl font-black italic uppercase text-white tracking-tighter leading-tight">
                                        AHORA SOY MIEMBRO DE<br />
                                        {centerId ? (
                                            <Link href={`/gym/${centerId}`} className="text-brand-red hover:underline underline-offset-4">
                                                {gymName}
                                            </Link>
                                        ) : (
                                            <span className="text-brand-red">{gymName}</span>
                                        )}
                                    </h3>
                                    <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">
                                        Empieza una nueva etapa ⚔️
                                    </p>
                                </>
                            ) : (
                                <>
                                    <h3 className="text-2xl font-black italic uppercase text-white tracking-tighter">¡NUEVA MEMBRESÍA!</h3>
                                    <p className="text-xs text-gray-400 font-bold uppercase tracking-widest">{currentCaption || 'Iniciando una nueva etapa de alto rendimiento.'}</p>
                                </>
                            )}
                        </div>
                        )
                    })()}

                    {/* Normalized Workout Card (Endurance or Lift).
                        Skip when post_type === 'wod': the WodCard above already renders
                        this same data (resolvedWorkoutData is parsed from the same JSON as
                        wod_data), so showing both duplicated the whole workout on screen. */}
                    {resolvedWorkoutData && post_type !== 'wod' && !['pr', 'class_result', 'membership_activation'].includes(mediaType ?? '') && (
                        <WodCard
                            completionsCount={completionsCountWod}
                            hasCompleted={hasCompletedWod}
                            data={resolvedWorkoutData as any}
                            userName={username || user}
                            publishDate={time}
                            postId={postId}
                            isOfficial={isOfficial}
                            authorAvatar={avatar}
                        />
                    )}
                </div>
            )}

            {/* ACTION BAR: Horizontal layout below all content */}
            <div className="px-6 py-3 flex items-center justify-between border-t border-white/5 bg-black/[0.02]">
                <div className="flex items-center gap-6">
                    <LikeButton postId={postId} initialLikes={initialLikes} hasLikedInitial={hasLikedInitial} />
                    <button 
                        onClick={(e) => { e.stopPropagation(); setShowComments(!showComments); }} 
                        aria-label="Comentarios"
                        className={clsx(
                            "flex flex-col items-center gap-1 transition-all active:scale-90",
                            showComments ? "text-brand-red" : "text-zinc-400 hover:text-white"
                        )}
                    >
                        <MessageCircle className={clsx("w-7 h-7 transition-all", showComments && "fill-brand-red")} />
                        <span className="text-[10px] font-black">{commentsCount}</span>
                    </button>
                    <div className="flex flex-col items-center gap-1">
                        <ShareButton
                            image={image}
                            workoutData={resolvedWorkoutData}
                            mediaType={mediaType}
                            postId={postId}
                            photoUrl={photoUrl}
                            caption={currentCaption}
                            className="flex flex-col items-center gap-1 text-zinc-400 hover:text-white transition-all active:scale-90"
                            iconClassName="w-7 h-7"
                            onInstagramShare={() => setShowInstagramCard(true)}
                            onOpenShareCard={() => setShowShareCard(true)}
                            onDownloadMedia={handleDownloadMedia}
                            isVideo={isVideo}
                            onRepostClick={() => setShowRepostModal(true)}
                            onMessageClick={() => { setShowDMModal(true); loadDMFollows(); }}
                        />
                    </div>
                    {viewCount > 0 && (
                        <div className="flex items-center gap-1.5 text-zinc-500" title="Visualizaciones">
                            <Eye className="w-4 h-4" />
                            <span className="text-[11px] font-bold">{viewCount.toLocaleString('es-ES')}</span>
                        </div>
                    )}
                </div>

                {music_url && (
                    <button 
                        onClick={toggleMusic}
                        className={clsx(
                            "w-10 h-10 rounded-full border-2 border-brand-red/30 p-0.5 relative transition-all group active:scale-90 bg-black shadow-glow flex items-center justify-center hover:border-brand-red/60",
                            isPlaying && "animate-[spin_4s_linear_infinite]"
                        )}
                        title={isPlaying ? "Pausar música" : "Reproducir música"}
                    >
                        {isPlaying ? (
                            <div className="w-full h-full flex items-center justify-center bg-brand-red rounded-full shadow-[0_0_10px_rgba(220,38,38,0.4)]">
                                <Volume2 className="w-4 h-4 text-white animate-pulse" />
                            </div>
                        ) : (
                            <div className="w-full h-full flex items-center justify-center bg-zinc-950 rounded-full group-hover:bg-brand-red/10 transition-colors">
                                <Music className="w-4 h-4 text-brand-red group-hover:text-white transition-colors" />
                            </div>
                        )}
                    </button>
                )}
            </div>

            {/* Comments Section */}
            {
                showComments && (
                    <div className="px-4 pb-4 border-t border-white/5 pt-4">
                        <div className="space-y-4 mb-4 max-h-[400px] overflow-y-auto custom-scrollbar">
                            {isLoadingComments ? (
                                <div className="text-center text-gray-500 py-4 text-xs">Cargando...</div>
                            ) : commentTree.length > 0 ? (
                                commentTree.map((comment) => <CommentNode key={comment.id} comment={comment} />)
                            ) : (
                                <div className="text-center text-gray-500 py-4 text-xs italic">Aún no hay comentarios.</div>
                            )}
                        </div>
                        <form onSubmit={(e) => handleAddComment(e, replyingTo?.id)} className="flex flex-col gap-2 border-t border-white/5 pt-4 mt-2">
                            {replyingTo && (
                                <div className="flex items-center justify-between bg-white/5 p-2 rounded-lg text-xs">
                                    <span className="text-gray-400">Respondiendo a <span className="font-bold text-brand-red">{replyingTo.user?.username || 'usuario'}</span></span>
                                    <button type="button" onClick={() => setReplyingTo(null)}><X className="w-3 h-3" /></button>
                                </div>
                            )}
                            <div className="flex gap-2 items-center relative">
                                <div className="relative flex-1 flex items-center">
                                    <MentionInput
                                        id={`comment-input-${postId}`}
                                        value={newComment}
                                        onChange={setNewComment}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter' && !e.shiftKey) {
                                                e.preventDefault();
                                                handleAddComment(e, replyingTo?.id);
                                            }
                                        }}
                                        placeholder="Escribe un comentario..."
                                        className={clsx(
                                            "flex-1 border rounded-xl pl-4 pr-10 py-2.5 text-sm focus:outline-none focus:border-brand-red/50 transition-all",
                                            theme === 'dark' ? "bg-black/40 border-white/10 text-white" : "bg-gray-100 border-gray-200 text-gray-900"
                                        )}
                                    />
                                    <button 
                                        type="button"
                                        onClick={() => setShowEmojiPicker(!showEmojiPicker)}
                                        className="absolute right-3 text-gray-500 hover:text-brand-red transition-colors"
                                    >
                                        <Smile className="w-5 h-5" />
                                    </button>
                                </div>
                                <button type="submit" disabled={!newComment.trim() || isPostingComment} className="p-2.5 bg-brand-red text-white rounded-xl hover:bg-red-600 transition-colors shadow-glow disabled:opacity-50 disabled:shadow-none">
                                    {isPostingComment ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                                </button>

                                {showEmojiPicker && (
                                    <div className="absolute bottom-full right-0 mb-4 z-[60]" ref={emojiPickerRef}>
                                        <EmojiPicker 
                                            theme={theme as any}
                                            onEmojiClick={onEmojiClick}
                                            autoFocusSearch={false}
                                        />
                                    </div>
                                )}
                            </div>
                        </form>
                    </div>
                )
            }

            {/* Lightbox / Video Reels */}
            {
                isLightboxOpen && (
                    isVideo ? (
                        <VideoReelsModal
                            isOpen={isLightboxOpen}
                            onClose={() => setIsLightboxOpen(false)}
                            initialPostId={postId}
                            context={context}
                        />
                    ) : (
                        <div className="fixed inset-0 z-[100] bg-black/95 flex items-center justify-center p-4 backdrop-blur-sm" onClick={() => setIsLightboxOpen(false)}>
                            <button
                                onClick={() => setIsLightboxOpen(false)}
                                className="absolute right-6 text-white hover:text-brand-red focus:outline-none transition-colors z-[110] bg-black/20 p-2 rounded-full"
                                style={{ top: 'max(1.5rem, env(safe-area-inset-top))' }}
                            >
                                <X className="w-8 h-8 md:w-10 md:h-10" />
                            </button>
                            <div className="relative w-full max-w-5xl max-h-[90vh] flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
                                <img src={photoUrl || '/placeholder.png'} alt="Full size" className="max-w-full max-h-[90vh] object-contain rounded-3xl shadow-[0_0_50px_rgba(0,0,0,0.8)]" />
                            </div>
                        </div>
                    )
                )
            }
            {
                showInstagramCard && (() => {
                    const wd: any = Array.isArray(resolvedWorkoutData) ? resolvedWorkoutData[0] : resolvedWorkoutData;
                    // Blocks: try all sources — completed workout metrics, AI WOD data, or direct blocks
                    const wodBlocks =
                        wd?.metrics?.blocks ||
                        wd?.blocks ||
                        parsedWodData?.blocks ||
                        null;
                    // Duration: try all sources
                    const durLabel = wd?.metrics?.duration || wd?.metrics?.time || wd?.summary?.totalTime || parsedWodData?.summary?.totalTime || undefined;
                    const durSec = wd?.duration_seconds || wd?.metrics?.duration_seconds || wd?.duration || (() => {
                        // Parse durLabel string like "45:30" → total seconds
                        if (durLabel && typeof durLabel === 'string' && durLabel.includes(':')) {
                            const parts = durLabel.split(':').map(Number);
                            if (parts.length === 2) return parts[0] * 60 + (parts[1] || 0);
                            if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + (parts[2] || 0);
                        }
                        return 0;
                    })();
                    // Title & sport
                    const wodTitle = wd?.title || parsedWodData?.title || 'Entrenamiento';
                    const wodSport = wd?.sport_type || parsedWodData?.sportType || 'Cross Training';

                    // Resolve category and run metrics from all sources
                    const wodCategory = parsedWodData?.category || wd?.category || wd?.metrics?.type?.toUpperCase();
                    const isEndurancePost = ['RUNNING','CYCLING','SWIMMING'].includes(wodCategory || '') || wodSport?.toLowerCase() === 'running';
                    const runMetricsData = isEndurancePost ? {
                        distance: wd?.metrics?.distance ? `${(wd.metrics.distance / 1000).toFixed(2)} KM` : undefined,
                        pace: wd?.metrics?.pace || undefined,
                        elevation: wd?.metrics?.elevation ? `${wd.metrics.elevation}M` : undefined,
                    } : undefined;

                    // For WODs with real blocks → use WorkoutShareCard (shows exercises + reps + weights)
                    if (wodBlocks && wodBlocks.length > 0) {
                        return (
                            <WorkoutShareCard
                                blocks={wodBlocks}
                                workoutTitle={wodTitle}
                                sportType={wodSport}
                                category={wodCategory}
                                wodBlocks={parsedWodData?.blocks || wd?.blocks}
                                runMetrics={runMetricsData}
                                duration={durSec}
                                durationLabel={durLabel}
                                date={time}
                                userName={user}
                                onClose={() => setShowInstagramCard(false)}
                            />
                        );
                    }
                    // Fallback for running / PR / generic posts
                    return (
                        <InstagramShareCard
                            user={user}
                            username={username || user}
                            avatar={avatar}
                            content={{
                                type: (resolvedWorkoutData as any)?.metrics?.type === 'running' ? 'running' : (mediaType === 'pr' ? 'pr' : (mediaType === 'class_result' ? 'class_result' : (resolvedWorkoutData ? 'wod' : 'post'))),
                                title: (resolvedWorkoutData?.title === 'Entrenamiento Híbrido Libre' || resolvedWorkoutData?.title === 'Entrenamiento Híbrido') ? 'ENTRENAMIENTO HÍBRIDO' : (resolvedWorkoutData?.title === 'Simulación de Carrera Híbrida' ? 'SIMULACIÓN DE CARRERA' : (resolvedWorkoutData?.title || (mediaType === 'running' ? 'RUNNING' : (resolvedWorkoutData ? 'ENTRENAMIENTO' : 'PUBLICACIÓN')))),
                                highlight: highlight || currentCaption,
                                stats: (resolvedWorkoutData as any)?.metrics?.type === 'running'
                                    ? [
                                        { label: 'DISTANCIA', value: `${(((resolvedWorkoutData as any).metrics.distance || 0) / 1000).toFixed(2)} KM`, icon: 'distance' },
                                        { label: 'RITMO', value: (resolvedWorkoutData as any).metrics.pace || '0:00', icon: 'pace' },
                                        { label: 'TIEMPO', value: (resolvedWorkoutData as any).metrics.time || '00:00', icon: 'time' },
                                        { label: 'DESNIVEL', value: `${(resolvedWorkoutData as any).metrics.elevation || 0}m`, icon: 'elevation' },
                                        { label: 'PULSO MED.', value: `${(resolvedWorkoutData as any).metrics.avgHeartRate || 0}`, icon: 'heart' }
                                    ]
                                    : (() => {
                                        if (mediaType === 'pr') {
                                            try {
                                                const d = JSON.parse(image);
                                                return [
                                                    { label: 'EJERCICIO', value: d.exerciseName?.toUpperCase() },
                                                    { label: 'PESO', value: `${d.weight}${d.unit}` }
                                                ];
                                            } catch (e) {
                                                // Fallback: Parse from title "Back Squat : 180kg"
                                                const text = highlight || wodTitle || '';
                                                const weightMatch = text.match(/(\d+(?:\.\d+)?)\s*(kg|lbs|lb)/i);
                                                const exerciseMatch = text.split(/[:!]/).pop()?.split(weightMatch?.[0] || '')[0]?.trim();
                                                
                                                return [
                                                    { label: 'EJERCICIO', value: exerciseMatch?.toUpperCase() || 'PERSONAL RECORD' },
                                                    { label: 'PESO', value: weightMatch?.[0] || '0' }
                                                ];
                                            }
                                        }
                                        return [];
                                    })(),
                                image: photoUrl,
                                mapData: (resolvedWorkoutData as any)?.metrics?.path ? 'GPS_PATH_ACTIVE' : undefined
                            }}
                            onClose={() => setShowInstagramCard(false)}
                        />
                    );
                })()
            }
            {
                showShareCard && (() => {
                    const wd = resolvedWorkoutData;
                    const hasPath = (wd?.metrics?.path?.length ?? 0) > 0;
                    const sportTypeLower = (wd?.sport_type || '').toLowerCase();
                    const titleLower = (wd?.title || highlight || '').toLowerCase();
                    const isEndurance = hasPath ||
                        wd?.metrics?.type === 'running' ||
                        wd?.metrics?.distance > 0 ||
                        ['running', 'cycling', 'swimming'].includes(sportTypeLower) ||
                        titleLower.includes('running') || titleLower.includes('carrera') ||
                        titleLower.includes('cycling') || titleLower.includes('ciclismo') ||
                        titleLower.includes('swimming') || titleLower.includes('natación');

                    if (hasPath) {
                        return (
                            <RunShareCard
                                imageUrl={image && isImageUrl(image) ? image : null}
                                distance={wd.metrics.distance || 0}
                                time={wd.duration || 0}
                                pace={wd.metrics.pace || "0:00"}
                                elevation={wd.metrics.elevation || 0}
                                path={wd.metrics.path || []}
                                date={time}
                                userName={user}
                                onClose={() => setShowShareCard(false)}
                            />
                        );
                    }

                    if (isEndurance) {
                        const categoryMap: Record<string, string> = { running: 'RUNNING', cycling: 'CYCLING', swimming: 'SWIMMING' };
                        const category = categoryMap[sportTypeLower] ||
                            (titleLower.includes('cycling') || titleLower.includes('ciclismo') ? 'CYCLING' :
                             titleLower.includes('swimming') || titleLower.includes('natación') ? 'SWIMMING' : 'RUNNING');
                        const distM = wd?.metrics?.distance || 0;
                        const distKm = distM > 0 ? `${(distM / 1000).toFixed(2)} KM` : undefined;
                        const durationSecs = wd?.duration || wd?.metrics?.duration || 0;
                        const timeLabel = durationSecs > 0
                            ? `${Math.floor(durationSecs / 60)}:${String(durationSecs % 60).padStart(2, '0')}`
                            : undefined;
                        return (
                            <WorkoutShareCard
                                blocks={wd?.blocks || []}
                                workoutTitle={wd?.title || `SESIÓN DE ${category}`}
                                sportType={category.charAt(0) + category.slice(1).toLowerCase()}
                                category={category}
                                runMetrics={{
                                    distance: distKm,
                                    pace: wd?.metrics?.pace,
                                    elevation: wd?.metrics?.elevation ? `${wd.metrics.elevation}M` : undefined,
                                }}
                                duration={durationSecs}
                                durationLabel={timeLabel}
                                date={time}
                                userName={user}
                                onClose={() => setShowShareCard(false)}
                            />
                        );
                    }

                    return (
                        <div
                            className="fixed inset-0 z-[9999] flex items-center justify-center p-4 bg-black/90 backdrop-blur-sm animate-in fade-in duration-300 overscroll-contain"
                            onClick={() => setShowShareCard(false)}
                        >
                            <div className="relative w-full max-w-lg animate-in zoom-in-95 duration-500" onClick={(e) => e.stopPropagation()}>
                                <button
                                    onClick={() => setShowShareCard(false)}
                                    className="fixed right-5 z-[10010] bg-black/60 backdrop-blur-md p-3 rounded-full text-white hover:text-brand-red transition-all active:scale-95 flex items-center gap-2 border border-white/15 shadow-2xl"
                                    style={{ top: 'max(1.5rem, env(safe-area-inset-top))' }}
                                >
                                    <X className="w-5 h-5" />
                                    <span className="text-[10px] font-black uppercase tracking-widest mr-1 hidden sm:inline">Cerrar</span>
                                </button>
                                <ShareableCard
                                    onClose={() => setShowShareCard(false)}
                                    user={{
                                        name: user,
                                        username: username || user,
                                        avatar: avatar,
                                        level: 12,
                                        rank: "ELITE"
                                    }}
                                    data={{
                                        type: mediaType === 'pr' ? 'pr' : mediaType === 'class_result' ? 'medal' : 'workout',
                                        title: (wd?.sport_type && wd.sport_type !== 'fitness') ? wd.sport_type.toUpperCase() : (highlight || wd?.title || 'ENTRENAMIENTO'),
                                        date: time,
                                        stats: mediaType === 'pr' ? (() => {
                                            try { 
                                                const d = JSON.parse(image); 
                                                return [
                                                    { label: "PESO", value: `${d.weight}${d.unit}` }, 
                                                    { label: "EJERCICIO", value: d.exerciseName?.toUpperCase() }
                                                ]; 
                                            } catch (e) { 
                                                const text = highlight || wd?.title || '';
                                                const weightMatch = text.match(/(\d+(?:\.\d+)?)\s*(kg|lbs|lb)/i);
                                                const exerciseMatch = text.split(/[:!]/).pop()?.split(weightMatch?.[0] || '')[0]?.trim();
                                                return [
                                                    { label: "PESO", value: weightMatch?.[0] || '0' },
                                                    { label: "EJERCICIO", value: exerciseMatch?.toUpperCase() || 'PR' }
                                                ];
                                            }
                                        })() : (wd as any)?.metrics?.blocks?.map((b: any) => ({
                                            label: b.type?.toUpperCase(),
                                            value: b.result?.time || `${b.result?.rounds || 0} RDS`
                                        })).slice(0, 3) || [{ label: "DISCIPLINA", value: (wd?.sport_type || "FITNESS").toUpperCase() }, { label: "ESTADO", value: "FINALIZADO" }],
                                        image: isImageUrl(image) ? image : (() => {
                                            try { return JSON.parse(image).image; } catch(e) { return undefined; }
                                        })()
                                    }}
                                />
                            </div>
                        </div>
                    );
                })()
            }

            {/* Repost Modal */}
            {showRepostModal && (
                <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
                    <div className="bg-zinc-950 border border-white/10 rounded-2xl w-full max-w-md overflow-hidden flex flex-col shadow-2xl">
                        <div className="p-4 border-b border-white/10 flex items-center justify-between bg-black/50">
                            <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2"><Repeat className="w-4 h-4 text-brand-red" /> Repostear Publicación</h3>
                            <button onClick={() => setShowRepostModal(false)} className="text-gray-500 hover:text-white"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="p-4 flex flex-col gap-4">
                            <textarea
                                value={repostCaption}
                                onChange={(e) => setRepostCaption(e.target.value)}
                                placeholder="Escribe un comentario sobre esta publicación..."
                                className="w-full bg-black/40 border border-white/5 rounded-xl p-3 text-sm text-white focus:border-brand-red/50 focus:outline-none min-h-[100px] resize-none"
                            />
                            <div className="flex justify-end pt-2">
                                <button
                                    onClick={handleShareRepost}
                                    disabled={isReposting}
                                    className="px-6 py-2 bg-brand-red text-white font-black uppercase tracking-widest text-[10px] rounded-xl hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center gap-2"
                                >
                                    {isReposting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Repeat className="w-4 h-4" />}
                                    {isReposting ? 'Publicando...' : 'Compartir ahora'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Send DM Modal */}
            {showDMModal && (
                <div className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/80 backdrop-blur-sm animate-in fade-in slide-in-from-bottom-full sm:slide-in-from-bottom-0">
                    <div className="bg-zinc-950 border border-white/10 rounded-t-3xl sm:rounded-2xl w-full max-w-md flex flex-col shadow-2xl h-[80vh] sm:h-auto">
                        <div className="p-4 border-b border-white/10 flex items-center justify-between sticky top-0 bg-zinc-950 z-10 rounded-t-3xl sm:rounded-2xl">
                            <h3 className="text-sm font-black uppercase tracking-widest text-white flex items-center gap-2"><MessageSquare className="w-4 h-4 text-gray-300" /> Enviar por DM</h3>
                            <button onClick={() => setShowDMModal(false)} className="text-gray-500 hover:text-white"><X className="w-5 h-5" /></button>
                        </div>
                        <div className="p-4 overflow-y-auto custom-scrollbar flex-1">
                            <p className="text-xs text-gray-400 font-bold uppercase tracking-wider mb-3">Buscar amigos</p>
                            <div className="space-y-2">
                                {dmFollows.map(friend => (
                                    <button 
                                        key={friend.id} 
                                        onClick={() => setSelectedDmUser(friend.id)}
                                        className={clsx(
                                            "w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left",
                                            selectedDmUser === friend.id ? "bg-brand-red/10 border-brand-red" : "bg-black/20 border-white/5 hover:border-white/20"
                                        )}
                                    >
                                        <img src={friend.avatar_url || '/default-avatar.png'} alt={friend.username} className="w-10 h-10 rounded-full object-cover bg-gray-800" />
                                        <div className="flex-1">
                                            <p className="text-sm font-bold text-white">@{friend.username}</p>
                                            <p className="text-[10px] text-gray-500 uppercase tracking-widest">{friend.full_name}</p>
                                        </div>
                                        {selectedDmUser === friend.id && <CheckCircle2 className="w-5 h-5 text-brand-red" />}
                                    </button>
                                ))}
                                {dmFollows.length === 0 && (
                                    <div className="text-center py-8 text-gray-500 text-xs italic">Aún no sigues a nadie.</div>
                                )}
                            </div>
                        </div>
                        {selectedDmUser && (
                            <div className="p-4 border-t border-white/10 bg-black/50 animate-in slide-in-from-bottom-5">
                                <textarea
                                    value={dmMessage}
                                    onChange={(e) => setDmMessage(e.target.value)}
                                    placeholder="Añade un mensaje opcional..."
                                    className="w-full bg-black/40 border border-white/5 rounded-xl p-3 text-sm text-white focus:border-brand-red/50 focus:outline-none min-h-[60px] resize-none mb-3"
                                />
                                <button
                                    onClick={handleSendDM}
                                    disabled={isSendingDM}
                                    className="w-full py-3 bg-white text-black font-black uppercase tracking-widest text-[11px] rounded-xl hover:bg-gray-200 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {isSendingDM ? <Loader2 className="w-4 h-4 animate-spin text-black" /> : <Send className="w-4 h-4" />}
                                    {isSendingDM ? 'Enviando...' : 'Enviar mensaje'}
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Local Edit Modal (Instagram Style) */}
            {isEditingLocal && (
                <div className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center p-4 backdrop-blur-md" onClick={() => setIsEditingLocal(false)}>
                    <div className="bg-zinc-950 border border-white/10 rounded-3xl w-full max-w-4xl overflow-hidden flex flex-col md:flex-row shadow-[0_0_60px_rgba(0,0,0,0.85)] max-h-[90vh] md:h-[600px] animate-in zoom-in-95 duration-200" onClick={(e) => e.stopPropagation()}>
                        {/* Panel Izquierdo: Vista previa en formato exacto del Feed */}
                        <div className="md:w-1/2 flex flex-col bg-zinc-950 p-6 justify-between h-[45vh] md:h-full border-b md:border-b-0 border-white/10">
                            <div className="text-[10px] font-black text-white/40 uppercase tracking-[0.2em] text-center">
                                {isCustomCoverActive ? "Vista previa de Portada (Personalizada)" : "Vista previa de Portada (Ajuste en Feed)"}
                            </div>
                            
                            <div className="flex-1 flex items-center justify-center min-h-0 relative my-4">
                                <div className={clsx(
                                    "relative rounded-2xl overflow-hidden shadow-2xl bg-black border border-white/10 transition-all duration-300 w-auto h-[90%]",
                                    isVideo ? "aspect-[9/16]" : "aspect-[4/5]"
                                )}>
                                    {isCustomCoverActive && localCoverPreview ? (
                                        <img
                                            src={localCoverPreview}
                                            alt="Custom Cover Preview"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : isVideo ? (
                                        <video
                                            ref={localVideoRef}
                                            src={resolvedUrl}
                                            crossOrigin="anonymous"
                                            className="w-full h-full object-cover"
                                            muted
                                            playsInline
                                            onLoadedMetadata={handleVideoLoadedMetadata}
                                        />
                                    ) : (
                                        <img
                                            src={localCoverPreview || photoUrl || '/placeholder.png'}
                                            alt="Preview"
                                            className="w-full h-full object-cover"
                                        />
                                    )}
                                    
                                    {/* Cover Badge Overlay */}
                                    <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-full border border-white/10 text-[8px] font-black text-white uppercase tracking-widest pointer-events-none">
                                        PORTADA
                                    </div>
                                </div>
                            </div>

                            {/* Selector de portada para Video */}
                            {isVideo && (
                                <div className="mt-2 space-y-3 bg-black/40 p-3 rounded-2xl border border-white/5">
                                    <div className="flex justify-between items-center text-[9px] font-black text-white/50 uppercase tracking-widest">
                                        <span>Desliza para elegir portada</span>
                                        <span className="text-brand-red font-mono">{scrubTime.toFixed(1)}s / {videoDuration.toFixed(1)}s</span>
                                    </div>
                                    
                                    <input
                                        type="range"
                                        min={0}
                                        max={videoDuration || 10}
                                        step={0.05}
                                        value={scrubTime}
                                        onChange={handleScrubChange}
                                        className="w-full accent-brand-red h-1.5 bg-white/10 rounded-lg appearance-none cursor-pointer"
                                    />

                                    {/* Fotogramas y Galeria */}
                                    <div className="space-y-2">
                                        <div className="flex justify-between items-center">
                                            <span className="text-[8px] font-black text-white/30 uppercase tracking-widest">
                                                Fotogramas sugeridos
                                            </span>
                                            <div className="flex gap-2">
                                                {isCustomCoverActive && (
                                                    <button
                                                        type="button"
                                                        onClick={handleResetToVideo}
                                                        className="text-[8px] font-black text-white/60 hover:text-white uppercase tracking-widest transition-colors"
                                                    >
                                                        Usar fotograma
                                                    </button>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => localCoverInputRef.current?.click()}
                                                    className="text-[8px] font-black text-brand-red uppercase tracking-widest bg-brand-red/10 border border-brand-red/20 px-2 py-1 rounded-lg hover:bg-brand-red/20 transition-all flex items-center gap-1"
                                                >
                                                    <svg className="w-2.5 h-2.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth="2.5">
                                                        <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                                                        <circle cx="8.5" cy="8.5" r="1.5" />
                                                        <polyline points="21 15 16 10 5 21" />
                                                    </svg>
                                                    GALERÍA
                                                </button>
                                            </div>
                                            <input
                                                ref={localCoverInputRef}
                                                type="file"
                                                accept="image/*"
                                                onChange={handleLocalCoverFileChange}
                                                className="hidden"
                                            />
                                        </div>

                                        {localFrames.length > 0 && !isLoadingFrames && (
                                            <div className="flex gap-1 overflow-x-auto no-scrollbar py-0.5 border border-white/5 bg-zinc-950/40 p-1.5 rounded-xl">
                                                {localFrames.map((frame, idx) => {
                                                    const frameTime = (idx / 12) * videoDuration;
                                                    const isSelected = !isCustomCoverActive && Math.abs(scrubTime - frameTime) < (videoDuration / 20);
                                                    return (
                                                        <button
                                                            key={idx}
                                                            type="button"
                                                            onClick={() => {
                                                                setScrubTime(frameTime);
                                                                setIsCustomCoverActive(false);
                                                                if (localVideoRef.current) localVideoRef.current.currentTime = frameTime;
                                                            }}
                                                            className={clsx(
                                                                "w-10 h-14 rounded-lg overflow-hidden border transition-all shrink-0 relative",
                                                                isSelected ? "border-brand-red scale-105 shadow-glow" : "border-white/5 opacity-60 hover:opacity-100"
                                                            )}
                                                        >
                                                            <img src={frame} alt={`Frame ${idx}`} className="w-full h-full object-cover" />
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Panel Derecho: Descripción y Botones de Guardar */}
                        <div className="md:w-1/2 p-6 flex flex-col justify-between border-t md:border-t-0 md:border-l border-white/10 bg-zinc-900/40">
                            <div className="flex-1 flex flex-col gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full overflow-hidden relative border border-white/10 bg-black">
                                        {avatar && isImageUrl(avatar) ? (
                                            <Image src={avatar} alt={user} fill className="object-cover" />
                                        ) : (
                                            <div className="w-full h-full flex items-center justify-center text-[8px] font-black text-white bg-brand-red uppercase">
                                                {user?.substring(0, 2)}
                                            </div>
                                        )}
                                    </div>
                                    <div>
                                        <p className="text-xs font-black uppercase text-white tracking-wider leading-none">{user}</p>
                                        <p className="text-[8px] text-white/30 font-bold uppercase tracking-widest mt-1">EDITAR INFORMACIÓN</p>
                                    </div>
                                </div>

                                <div className="flex-1 flex flex-col min-h-[150px]">
                                    <label className="text-[10px] font-black text-white/40 uppercase tracking-widest mb-1.5 ml-1">DESCRIPCIÓN</label>
                                    <textarea
                                        value={localCaption}
                                        onChange={(e) => setLocalCaption(e.target.value)}
                                        placeholder="Escribe un pie de foto..."
                                        className="flex-1 bg-black/45 border border-white/5 rounded-2xl p-4 text-sm text-white focus:border-brand-red/50 focus:outline-none resize-none leading-relaxed"
                                    />
                                </div>
                            </div>

                            <div className="flex gap-3 mt-6 pt-4 border-t border-white/5">
                                <button
                                    type="button"
                                    onClick={() => setIsEditingLocal(false)}
                                    className="flex-1 py-3.5 bg-white/5 hover:bg-white/10 border border-white/5 hover:border-white/10 text-white font-black uppercase tracking-widest text-[10px] rounded-2xl transition-all active:scale-95 flex items-center justify-center"
                                >
                                    CANCELAR
                                </button>
                                <button
                                    type="button"
                                    onClick={handleSaveLocalEdit}
                                    disabled={isSavingLocal}
                                    className="flex-1 py-3.5 bg-brand-red hover:bg-red-600 text-white font-black uppercase tracking-widest text-[10px] rounded-2xl transition-all active:scale-95 shadow-glow disabled:opacity-50 flex items-center justify-center gap-2"
                                >
                                    {isSavingLocal ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            GUARDANDO...
                                        </>
                                    ) : (
                                        'GUARDAR CAMBIOS'
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

        </div>
    );
});

export default FeedPost;

function LikeButtonWithText({ postId, initialLikes, hasLikedInitial, text }: { postId: string, initialLikes: number, hasLikedInitial: boolean, text: string }) {
    const [likes, setLikes] = useState(initialLikes);
    const [hasLiked, setHasLiked] = useState(hasLikedInitial);
    const [isPending, setIsPending] = useState(false);

    const handleToggle = async () => {
        if (isPending) return;
        setIsPending(true);

        const newLikes = hasLiked ? Math.max(0, likes - 1) : likes + 1;
        const newHasLiked = !hasLiked;

        setLikes(newLikes);
        setHasLiked(newHasLiked);

        const result = await toggleLike(postId);
        if (result.error) {
            setLikes(likes);
            setHasLiked(hasLiked);
            alert("Error: " + result.error);
        }
        setIsPending(false);
    };

    return (
        <button
            onClick={handleToggle}
            disabled={isPending}
            className={clsx(
                "w-full py-3 md:py-4 rounded-xl md:rounded-2xl flex items-center justify-center gap-2 font-black uppercase tracking-widest text-[10px] md:text-xs transition-all active:scale-95 shadow-glow",
                hasLiked ? "bg-brand-red text-white" : "bg-white/5 text-gray-400 hover:text-white border border-white/5"
            )}
        >
            <span>{text}</span>
            <span className="bg-black/20 px-2 py-0.5 rounded-full text-[10px]">{likes}</span>
        </button>
    );
}
