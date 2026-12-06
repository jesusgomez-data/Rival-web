"use client";

import { useState, useEffect, useRef } from "react";
import { Send, MessageSquare, Loader2, User as UserIcon, Clock, Building2, Maximize2, Minimize2 } from "lucide-react";
import { getTeamMessages, sendTeamMessage, checkStaffRole } from "../team-actions";
import { createClient } from "@/utils/supabase/client";
import { motion, AnimatePresence } from "framer-motion";
import clsx from "clsx";
import Link from "next/link";
import MentionText from "@/components/MentionText";
import MentionInput from "@/components/MentionInput";

interface TeamMessage {
    id: string;
    content: string;
    created_at: string;
    user_id: string;
    as_org: boolean;
    user: {
        full_name: string | null;
        avatar_url: string | null;
    } | null;
    organization: {
        name: string;
        logo_url: string | null;
    } | null;
}

export default function TeamChat({ centerId, className, standalone = false }: { centerId: string, className?: string, standalone?: boolean }) {
    const [messages, setMessages] = useState<TeamMessage[]>([]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(true);
    const [isStaff, setIsStaff] = useState<boolean | null>(null);
    const [isOwner, setIsOwner] = useState(false);
    const [postAsOrg, setPostAsOrg] = useState(false);
    const [sending, setSending] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const [onlineCount, setOnlineCount] = useState(0);
    const [isFullScreen, setIsFullScreen] = useState(false);

    useEffect(() => {
        if (isFullScreen) {
            // Scroll to bottom after state transition
            setTimeout(() => {
                messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            }, 300);
        }
    }, [isFullScreen]);

    const loadMessages = async () => {
        if (isStaff === false) return;
        const res = await getTeamMessages(centerId);
        if (res.messages) {
            setMessages(res.messages);
        }
        setLoading(false);
    };

    useEffect(() => {
        let channel: any;
        let mounted = true;

        async function verifyRoleAndConnect() {
            const { isStaff } = await checkStaffRole(centerId);
            if (!mounted) return;
            setIsStaff(isStaff);

            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();

            if (!user || !isStaff) {
                setLoading(false);
                return;
            }

            const { data: org } = await supabase
                .from('organizations')
                .select('owner_id')
                .eq('id', centerId)
                .single();
            setIsOwner(org?.owner_id === user.id);

            await loadMessages();

            channel = supabase.channel(`team-chat:${centerId}`, {
                config: {
                    presence: {
                        key: user.id,
                    },
                },
            });

            channel
                .on('postgres_changes', {
                    event: '*',
                    schema: 'public',
                    table: 'team_messages',
                    filter: `organization_id=eq.${centerId}`
                }, () => {
                    loadMessages();
                })
                .on('presence', { event: 'sync' }, () => {
                    const newState = channel.presenceState();
                    const count = Object.keys(newState).length;
                    setOnlineCount(count);
                })
                .subscribe(async (status: string) => {
                    if (status === 'SUBSCRIBED') {
                        await channel.track({
                            online_at: new Date().toISOString(),
                            user_id: user.id,
                        });
                    }
                });
        }

        verifyRoleAndConnect();

        const handleFocus = () => {
            if (!document.hidden) loadMessages();
        };
        window.addEventListener('focus', handleFocus);
        document.addEventListener('visibilitychange', handleFocus);

        return () => {
            mounted = false;
            window.removeEventListener('focus', handleFocus);
            document.removeEventListener('visibilitychange', handleFocus);
            if (channel) {
                const supabase = createClient();
                supabase.removeChannel(channel);
            }
        };
    }, [centerId]);

    const [lastMessageCount, setLastMessageCount] = useState(0);

    useEffect(() => {
        if (messages.length > lastMessageCount) {
            messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
            setLastMessageCount(messages.length);
        }
    }, [messages, lastMessageCount]);

    const handleSend = async (e?: React.FormEvent) => {
        e?.preventDefault();
        if (!input.trim() || sending) return;

        setSending(true);
        const res = await sendTeamMessage(centerId, input, postAsOrg);
        if (res.success) {
            setInput("");
            await loadMessages();
        }
        setSending(false);
    };

    const formatTime = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    };

    const isToday = (dateStr: string) => {
        const date = new Date(dateStr);
        const today = new Date();
        return date.getUTCDate() === today.getUTCDate() &&
            date.getUTCMonth() === today.getUTCMonth() &&
            date.getUTCFullYear() === today.getUTCFullYear();
    };

    if (isStaff === false) return null;
    if (isStaff === null) return null; // Or a skeleton

    return (
        <div
            className={clsx(
                "bg-card border border-border flex flex-col overflow-hidden shadow-xl transition-all duration-300",
                isFullScreen
                    ? "fixed inset-0 z-[9999] h-screen h-[100dvh] w-screen rounded-none border-none bg-background md:items-center"
                    : clsx("rounded-2xl", className || "h-[700px]")
            )}
            style={isFullScreen ? { paddingTop: 'max(12px, env(safe-area-inset-top))' } : undefined}
        >
          <div className={clsx("flex flex-col min-h-0 w-full", isFullScreen && "h-full md:max-w-4xl md:mx-auto md:border-x md:border-border/60")}>
            {/* Header */}
            <div className={clsx("border-b border-border bg-muted/30 flex items-center justify-between", isFullScreen ? "p-4 md:px-6 md:py-5" : "p-4")}>
                <div className="flex items-center gap-2 md:gap-3">
                    <div className={clsx("bg-brand-red/10 rounded-lg", isFullScreen ? "p-2 md:p-2.5" : "p-2")}>
                        <MessageSquare className={clsx("text-brand-red", isFullScreen ? "w-5 h-5 md:w-6 md:h-6" : "w-5 h-5")} />
                    </div>
                    <div>
                        <h3 className={clsx("font-bold text-foreground", isFullScreen && "md:text-lg")}>{standalone ? 'Chat de Empresa' : 'Notas del Equipo'}</h3>
                        <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-black">{standalone ? 'Canal operativo del centro' : 'Solo Personal Autorizado'}</p>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    {onlineCount > 0 ? (
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-muted/50 border border-border">
                            <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full shrink-0" />
                            <span className="text-[10px] font-mono font-bold text-foreground/80 uppercase tracking-widest">
                                {onlineCount === 1 ? 'En línea' : `${onlineCount} en línea`}
                            </span>
                        </div>
                    ) : (
                        <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-muted/30 border border-border/60">
                            <span className="w-1.5 h-1.5 bg-muted-foreground/40 rounded-full shrink-0" />
                            <span className="text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-widest">
                                Sin conexión
                            </span>
                        </div>
                    )}

                    {/* Full Screen Toggle Button */}
                    <button
                        type="button"
                        onClick={() => setIsFullScreen(!isFullScreen)}
                        aria-label={isFullScreen ? "Salir de pantalla completa" : "Pantalla completa"}
                        className="p-1.5 bg-muted/50 border border-border hover:bg-muted text-muted-foreground hover:text-foreground rounded-md transition-colors flex items-center justify-center shrink-0"
                    >
                        {isFullScreen ? (
                            <Minimize2 className="w-4 h-4" />
                        ) : (
                            <Maximize2 className="w-4 h-4" />
                        )}
                    </button>
                </div>
            </div>

            {/* Messages Area */}
            <div className={clsx("flex-1 overflow-y-auto space-y-4 custom-scrollbar bg-card/50", isFullScreen ? "p-4 md:px-6 md:py-6 md:space-y-5" : "p-4")}>
                {loading && messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center gap-3 text-muted-foreground">
                        <Loader2 className="w-8 h-8 animate-spin text-brand-red" />
                        <p className="text-xs font-mono font-bold uppercase tracking-wider">Cargando mensajes del equipo...</p>
                    </div>
                ) : messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center gap-4 text-center px-8">
                        <div className="p-4 bg-muted/50 rounded-full">
                            <MessageSquare className="w-8 h-8 text-muted-foreground opacity-20" />
                        </div>
                        <div>
                            <p className="text-sm font-bold text-foreground italic uppercase">Sin notas hoy</p>
                            <p className="text-xs text-muted-foreground mt-1 leading-relaxed">Deja una nota para que el siguiente coach sepa el estado del centro o tareas pendientes.</p>
                        </div>
                    </div>
                ) : (
                    <AnimatePresence initial={false}>
                        {messages.map((msg, idx) => {
                            const msgDay = new Date(msg.created_at).toDateString();
                            const prevDay = idx > 0 ? new Date(messages[idx - 1].created_at).toDateString() : null;
                            const showDate = idx === 0 || msgDay !== prevDay;
                            const todayStr = new Date().toDateString();
                            const yesterdayStr = new Date(Date.now() - 86400000).toDateString();
                            const dayLabel = msgDay === todayStr
                                ? 'Hoy'
                                : msgDay === yesterdayStr
                                ? 'Ayer'
                                : new Date(msg.created_at).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

                            return (
                                <div key={msg.id} className="space-y-4">
                                    {showDate && (
                                        <div className="flex items-center gap-4 py-2">
                                            <div className="h-px flex-1 bg-border/50" />
                                            <span className="text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-widest">{dayLabel}</span>
                                            <div className="h-px flex-1 bg-border/50" />
                                        </div>
                                    )}
                                    <motion.div
                                        initial={{ opacity: 0, y: 10 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        className="flex gap-3"
                                    >
                                        <div className="shrink-0">
                                            {msg.as_org ? (
                                                msg.organization?.logo_url ? (
                                                    <img src={msg.organization.logo_url} alt="" className={clsx("rounded-full border-2 border-brand-red mt-1 p-0.5", isFullScreen ? "w-8 h-8 md:w-10 md:h-10" : "w-8 h-8")} />
                                                ) : (
                                                    <div className={clsx("rounded-full bg-brand-red flex items-center justify-center mt-1", isFullScreen ? "w-8 h-8 md:w-10 md:h-10" : "w-8 h-8")}>
                                                        <Building2 className="w-4 h-4 text-white" />
                                                    </div>
                                                )
                                            ) : msg.user?.avatar_url ? (
                                                <img src={msg.user.avatar_url} alt="" className={clsx("rounded-full border border-border mt-1", isFullScreen ? "w-8 h-8 md:w-10 md:h-10" : "w-8 h-8")} />
                                            ) : (
                                                <div className={clsx("rounded-full bg-muted border border-border flex items-center justify-center mt-1", isFullScreen ? "w-8 h-8 md:w-10 md:h-10" : "w-8 h-8")}>
                                                    <UserIcon className="w-4 h-4 text-muted-foreground" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <div className="flex items-baseline gap-2 mb-1">
                                                <span className={clsx("text-xs font-bold", msg.as_org ? "text-brand-red uppercase tracking-wider italic" : "text-foreground")}>
                                                    {msg.as_org ? msg.organization?.name : (msg.user?.full_name || 'Coach')}
                                                </span>
                                                {msg.as_org && <span className="text-[8px] bg-brand-red text-white px-1 rounded font-black uppercase">OFICIAL</span>}
                                                <span className="text-[9px] text-muted-foreground flex items-center gap-1 uppercase font-black">
                                                    <Clock className="w-2.5 h-2.5" /> {formatTime(msg.created_at)}
                                                </span>
                                            </div>
                                            <div className={clsx(
                                                "p-3 rounded-2xl rounded-tl-none text-sm leading-relaxed shadow-sm border",
                                                isFullScreen && "md:max-w-2xl md:p-4",
                                                msg.as_org
                                                    ? "bg-brand-red/10 border-brand-red/30 text-foreground font-medium"
                                                    : "bg-muted/40 border-border/50 text-foreground/90"
                                            )}>
                                                <MentionText text={msg.content} />
                                            </div>
                                        </div>
                                    </motion.div>
                                </div>
                            );
                        })}
                    </AnimatePresence>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <div className={clsx("border-t border-border bg-muted/20 space-y-3", isFullScreen ? "p-4 md:px-6 md:py-5" : "p-4")}>
                {isOwner && (
                    <div className="flex items-center gap-4">
                        <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Publicar como:</span>
                        <div className="flex bg-card border border-border rounded-lg p-0.5">
                            <button
                                onClick={() => setPostAsOrg(false)}
                                className={clsx(
                                    "px-3 py-1 text-[9px] font-black uppercase rounded-md transition-all",
                                    !postAsOrg ? "bg-muted text-foreground" : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                Personal
                            </button>
                            <button
                                onClick={() => setPostAsOrg(true)}
                                className={clsx(
                                    "px-3 py-1 text-[9px] font-black uppercase rounded-md transition-all flex items-center gap-1.5",
                                    postAsOrg ? "bg-brand-red text-white shadow-lg shadow-brand-red/20" : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                <Building2 className="w-3 h-3" /> Empresa
                            </button>
                        </div>
                    </div>
                )}
                <form onSubmit={handleSend} className="relative group">
                    <MentionInput
                        value={input}
                        onChange={setInput}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                handleSend(e);
                            }
                        }}
                        placeholder="Escribe una nota para el equipo..."
                        className={clsx(
                            "w-full bg-card border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-red/20 focus:border-brand-red/50 transition-all pr-12 placeholder:italic",
                            isFullScreen ? "px-4 py-3 md:px-5 md:py-3.5 md:text-base" : "px-4 py-3"
                        )}
                    />
                    <button
                        type="submit"
                        disabled={!input.trim() || sending}
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-brand-red text-white rounded-lg hover:bg-brand-red/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-brand-red/20"
                    >
                        {sending ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                        ) : (
                            <Send className="w-4 h-4" />
                        )}
                    </button>
                </form>
                <div className="mt-2 text-[9px] text-center text-muted-foreground font-bold uppercase tracking-widest opacity-50">
                    Protocolo de Comunicación Interna v1.0
                </div>
            </div>
          </div>
        </div>
    );
}
