"use client";

import { useState, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { Bell, X, CheckCircle2, Swords, UserPlus, Zap, MessageSquare, BookmarkCheck, ArrowRight } from "lucide-react";
import LikeFist from "@/components/LikeFist";
import { getNotifications, markAsRead, markAllAsRead } from "./notifications-actions";
import { playReceiveSound, playContactOnlineSound, playEmojiSound } from "./messages/emojiSounds";
import { createClient } from "@/utils/supabase/client";
import clsx from "clsx";
import Link from "next/link";
import { useRouter } from "next/navigation";

interface Notification {
    id: string;
    is_read: boolean;
    type: string;
    title: string;
    content: string;
    created_at: string;
    link?: string;
}

// ── Shared singleton store so mounting NotificationBell twice (mobile + desktop)
//    never duplicates auth.getUser(), getNotifications(), Realtime channels or intervals.
type NotifSnapshot = { notifications: Notification[]; unreadCount: number };
let notifState: NotifSnapshot = { notifications: [], unreadCount: 0 };
const notifListeners = new Set<() => void>();
let activeSubscribers = 0;
let teardownShared: (() => void) | null = null;
let sharedLoading = false;

function emitNotifState(next: NotifSnapshot) {
    notifState = next;
    notifListeners.forEach((fn) => fn());
}

async function refreshSharedNotifications() {
    if (sharedLoading) return;
    sharedLoading = true;
    try {
        const data = await getNotifications();
        emitNotifState({
            notifications: data,
            unreadCount: data.filter((n: any) => !n.is_read).length,
        });
    } catch {} finally {
        sharedLoading = false;
    }
}

function startSharedNotifications() {
    const supabase = createClient();
    let channel: any = null;
    let realtimeConnected = false;
    let disposed = false;

    async function setupRealtime() {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user || disposed) return;

        channel = supabase
            .channel(`notifications-live-${user.id}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'notifications',
                    filter: `user_id=eq.${user.id}`
                },
                (payload: any) => {
                    const n = payload.new as Notification;
                    if (notifState.notifications.some(x => x.id === n.id)) return;
                    emitNotifState({
                        notifications: [n, ...notifState.notifications],
                        unreadCount: notifState.unreadCount + 1,
                    });
                    try {
                        if (n.type === 'message') playReceiveSound();
                        else if (n.type === 'follow') playContactOnlineSound();
                        else if (n.type === 'pr_achievement') playEmojiSound('🏆');
                        else if (n.type === 'like') playEmojiSound('❤️');
                        else if (n.type === 'duel') playEmojiSound('⚔️');
                        else playReceiveSound();
                    } catch {}
                }
            )
            .on(
                'postgres_changes',
                {
                    event: 'UPDATE',
                    schema: 'public',
                    table: 'notifications',
                    filter: `user_id=eq.${user.id}`
                },
                (payload: any) => {
                    const nextList = notifState.notifications.map(n =>
                        n.id === payload.new.id ? { ...n, ...payload.new } : n
                    );
                    const nextUnread = payload.new.is_read && !payload.old?.is_read
                        ? Math.max(0, notifState.unreadCount - 1)
                        : notifState.unreadCount;
                    emitNotifState({ notifications: nextList, unreadCount: nextUnread });
                }
            )
            .on('broadcast', { event: 'new_notification' }, ({ payload }: any) => {
                if (!payload?.id) return;
                if (notifState.notifications.some(x => x.id === payload.id)) return;
                emitNotifState({
                    notifications: [payload, ...notifState.notifications],
                    unreadCount: notifState.unreadCount + 1,
                });
                try {
                    if (payload.type === 'message') playReceiveSound();
                    else playContactOnlineSound();
                } catch {}
            })
            .subscribe((status: string) => {
                realtimeConnected = status === 'SUBSCRIBED';
            });
    }

    refreshSharedNotifications();
    setupRealtime();

    const onVisible = () => {
        if (document.visibilityState === 'visible') refreshSharedNotifications();
    };
    document.addEventListener('visibilitychange', onVisible);

    // Only poll as fallback if Realtime is not connected
    const poll = setInterval(() => {
        if (!realtimeConnected && document.visibilityState === 'visible') {
            refreshSharedNotifications();
        }
    }, 60_000);

    return () => {
        disposed = true;
        if (channel) supabase.removeChannel(channel);
        document.removeEventListener('visibilitychange', onVisible);
        clearInterval(poll);
    };
}

export default function NotificationBell() {
    const router = useRouter();
    const [snapshot, setSnapshot] = useState<NotifSnapshot>(notifState);
    const [isOpen, setIsOpen] = useState(false);
    const [selectedNotif, setSelectedNotif] = useState<Notification | null>(null);

    const notifications = snapshot.notifications;
    const unreadCount = snapshot.unreadCount;

    useEffect(() => {
        const listener = () => setSnapshot({ ...notifState });
        notifListeners.add(listener);
        setSnapshot({ ...notifState });

        activeSubscribers += 1;
        if (activeSubscribers === 1) {
            teardownShared = startSharedNotifications();
        }

        return () => {
            notifListeners.delete(listener);
            activeSubscribers -= 1;
            if (activeSubscribers === 0 && teardownShared) {
                teardownShared();
                teardownShared = null;
            }
        };
    }, []);

    const handleMarkAllAsRead = useCallback(async () => {
        emitNotifState({
            notifications: notifState.notifications.map(n => ({ ...n, is_read: true })),
            unreadCount: 0,
        });
        await markAllAsRead();
    }, []);

    const handleMarkAsRead = useCallback(async (id: string) => {
        await markAsRead(id);
        emitNotifState({
            notifications: notifState.notifications.map(n => n.id === id ? { ...n, is_read: true } : n),
            unreadCount: Math.max(0, notifState.unreadCount - 1),
        });
    }, []);

    const getTypeIcon = (type: string) => {
        switch (type) {
            case 'duel_challenge': return <Swords className="w-4 h-4 text-brand-red" />;
            case 'follow': return <UserPlus className="w-4 h-4 text-blue-400" />;
            case 'mission_complete': return <CheckCircle2 className="w-4 h-4 text-green-400" />;
            case 'class_reservation': return <BookmarkCheck className="w-4 h-4 text-purple-400" />;
            case 'like':
            case 'post_like':
            case 'comment_like': return <LikeFist active size={16} />;
            case 'comment':
            case 'message':
            case 'post_comment': return <MessageSquare className="w-4 h-4 text-sky-400" />;
            default: return <Zap className="w-4 h-4 text-yellow-400" />;
        }
    };

    return (
        <div className="relative">
            <button
                onClick={() => {
                    if (!isOpen && unreadCount > 0) handleMarkAllAsRead();
                    setIsOpen(prev => !prev);
                }}
                className="relative p-2 text-gray-400 hover:text-white transition-colors"
            >
                <Bell className="w-6 h-6" />
                {unreadCount > 0 && (
                    <span
                        style={{ color: '#ffffff' }}
                        className="dark-section absolute top-1 right-1 min-w-[18px] h-[18px] bg-brand-red text-white text-[10px] font-black rounded-full flex items-center justify-center border-2 border-black px-0.5"
                    >
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <>
                    <div className="fixed inset-0 z-[200]" onClick={() => setIsOpen(false)} />
                    <div className="absolute -left-16 md:left-auto md:right-0 top-full mt-2 w-[300px] sm:w-[340px] bg-[#0e0e0e] border border-white/[0.07] rounded-3xl shadow-[0_20px_60px_rgba(0,0,0,0.7)] z-[210] overflow-hidden">
                        {/* Header */}
                        <div className="px-4 py-3 border-b border-white/[0.05] bg-white/[0.02] flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Zap className="w-4 h-4 text-brand-red" />
                                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-white/80">Notificaciones</h3>
                            </div>
                            <div className="flex items-center gap-3">
                                {unreadCount > 0 && (
                                    <button
                                        onClick={handleMarkAllAsRead}
                                        className="text-[8px] font-black text-white/25 hover:text-brand-red uppercase tracking-widest transition-colors"
                                    >
                                        Limpiar Todo
                                    </button>
                                )}
                                <button onClick={() => setIsOpen(false)} className="text-white/20 hover:text-white transition-colors">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>
                        </div>

                        {/* List */}
                        <div className="max-h-[420px] overflow-y-auto custom-scrollbar">
                            {notifications.length > 0 ? (
                                notifications.map((n) => {
                                    const isAnnouncement =
                                        n.type === 'announcement' ||
                                        n.type === 'system' ||
                                        n.type === 'broadcast' ||
                                        !n.link ||
                                        n.link === '/dashboard';
                                    const isLongText = (n.content || '').length > 90;

                                    return (
                                    <div
                                        key={n.id}
                                        className={clsx(
                                            "px-4 py-3.5 border-b border-white/[0.04] hover:bg-white/[0.03] transition-colors cursor-pointer relative group",
                                            !n.is_read && "bg-brand-red/[0.04]"
                                        )}
                                        onClick={async () => {
                                            if (!n.is_read) await handleMarkAsRead(n.id);
                                            setIsOpen(false);
                                            if (isAnnouncement || isLongText) {
                                                setSelectedNotif(n);
                                            } else if (n.link) {
                                                router.push(n.link);
                                            }
                                        }}
                                    >
                                        <div className="flex gap-3">
                                            <div className="mt-0.5 flex-shrink-0 w-8 h-8 rounded-2xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-center group-hover:scale-110 transition-transform">
                                                {getTypeIcon(n.type)}
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className={clsx("text-xs text-white leading-tight", !n.is_read ? "font-black" : "font-medium text-white/70")}>
                                                    {n.title}
                                                </p>
                                                {n.content && (
                                                    <p className="text-[10px] text-white/40 mt-0.5 line-clamp-2 leading-relaxed">{n.content}</p>
                                                )}
                                                <div className="flex items-center justify-between gap-2 mt-1.5">
                                                    <p className="text-[8px] text-white/25 font-bold uppercase tracking-widest">
                                                        {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {new Date(n.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                                                    </p>
                                                    {(isAnnouncement || isLongText) && (
                                                        <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-brand-red">
                                                            Leer completo →
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                            {!n.is_read && (
                                                <div className="w-2 h-2 rounded-full bg-brand-red mt-1 shrink-0" />
                                            )}
                                        </div>
                                    </div>
                                    );
                                })
                            ) : (
                                <div className="p-12 text-center">
                                    <div className="w-12 h-12 bg-white/[0.03] rounded-full flex items-center justify-center mx-auto mb-4 border border-white/[0.05]">
                                        <Bell className="w-6 h-6 text-white/10" />
                                    </div>
                                    <p className="text-[10px] font-black uppercase tracking-[0.2em] text-white/15">Sin notificaciones</p>
                                </div>
                            )}
                        </div>

                        {notifications.length > 0 && (
                            <Link
                                href="/dashboard/notifications"
                                onClick={() => setIsOpen(false)}
                                className="block py-3 text-center bg-white/[0.02] text-[10px] font-black text-brand-red uppercase tracking-[0.3em] hover:bg-brand-red hover:text-white transition-all border-t border-white/[0.05]"
                            >
                                Ver todas
                            </Link>
                        )}
                    </div>
                </>
            )}

            {/* Full notification / announcement reader modal */}
            {selectedNotif && typeof document !== "undefined" && createPortal(
                <div
                    className="fixed inset-0 z-[260] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
                    onClick={() => setSelectedNotif(null)}
                >
                    <div
                        className="w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl overflow-hidden text-foreground"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="px-5 py-4 border-b border-border flex items-start justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-xl bg-brand-red/10 border border-brand-red/20 flex items-center justify-center shrink-0">
                                    {getTypeIcon(selectedNotif.type)}
                                </div>
                                <div className="min-w-0">
                                    <p className="text-[10px] font-mono font-bold uppercase tracking-[0.18em] text-brand-red">
                                        {selectedNotif.type === 'announcement' || selectedNotif.type === 'system' || selectedNotif.type === 'broadcast'
                                            ? 'Comunicado RivalFit'
                                            : 'Notificación'}
                                    </p>
                                    <p className="text-[11px] font-mono text-muted-foreground mt-0.5">
                                        {new Date(selectedNotif.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })} · {new Date(selectedNotif.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedNotif(null)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer shrink-0"
                                aria-label="Cerrar"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="px-5 py-5 space-y-3 max-h-[65vh] overflow-y-auto">
                            <h4 className="text-base sm:text-lg font-heading font-black uppercase tracking-tight text-foreground leading-snug">
                                {selectedNotif.title}
                            </h4>
                            <p className="text-sm text-muted-foreground leading-relaxed whitespace-pre-line">
                                {selectedNotif.content}
                            </p>
                        </div>

                        <div className="px-5 py-3.5 border-t border-border bg-muted/25 flex items-center justify-end gap-2">
                            <button
                                type="button"
                                onClick={() => setSelectedNotif(null)}
                                className="px-4 py-2 rounded-lg text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
                            >
                                Cerrar
                            </button>
                            {selectedNotif.link && selectedNotif.link !== '/dashboard' && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        const target = selectedNotif.link!;
                                        setSelectedNotif(null);
                                        router.push(target);
                                    }}
                                    style={{ color: '#ffffff' }}
                                    className="dark-section inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-red hover:bg-red-700 text-white text-xs font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer"
                                >
                                    Abrir
                                    <ArrowRight className="w-3.5 h-3.5" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>,
                document.body
            )}
        </div>
    );
}
