"use client";
import { useEffect, useState } from "react";
import { getCenterActivity } from "../analytics-actions";
import { UserPlus, ShoppingBag, Calendar, AlertCircle, Clock, Activity } from "lucide-react";

export default function ActivityFeed({ centerId }: { centerId: string }) {
    const [activities, setActivities] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        load();
        const interval = setInterval(load, 30000);
        return () => clearInterval(interval);
    }, [centerId]);

    const load = async () => {
        try {
            const data = await getCenterActivity(centerId);
            setActivities(data);
        } catch (error) {
            console.error("[ActivityFeed] Failed to load activities:", error);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex flex-col gap-3 p-4">
                {[1, 2, 3].map(i => (
                    <div key={i} className="flex items-center gap-3 animate-pulse">
                        <div className="w-9 h-9 rounded-full bg-white/5 shrink-0" />
                        <div className="flex-1 space-y-1.5">
                            <div className="h-3 bg-white/5 rounded-full w-3/4" />
                            <div className="h-2.5 bg-white/5 rounded-full w-1/2" />
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    if (activities.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 px-6 text-center">
                <div className="relative mb-5">
                    <div className="w-16 h-16 rounded-2xl bg-white/[0.03] border border-white/8 flex items-center justify-center">
                        <Activity className="w-7 h-7 text-muted-foreground/40" />
                    </div>
                    {/* Live indicator */}
                    <span className="absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-brand-red/40" />
                        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-brand-red/60" />
                    </span>
                </div>
                <p className="text-sm font-black italic uppercase text-foreground/70 tracking-tight mb-1">
                    Todo en calma
                </p>
                <p className="text-xs text-muted-foreground max-w-[200px] leading-relaxed">
                    Reservas, nuevos socios y ventas aparecerán aquí en tiempo real.
                </p>
            </div>
        );
    }

    return (
        <div className="relative px-4 py-3 max-h-[400px] overflow-y-auto custom-scrollbar">
            {/* Timeline line */}
            <div className="absolute left-[2.15rem] top-6 bottom-6 w-px bg-white/[0.06]" />

            <div className="space-y-1">
                {activities.map((item, i) => (
                    <ActivityItem key={i} item={item} isLast={i === activities.length - 1} />
                ))}
            </div>
        </div>
    );
}

function ActivityItem({ item, isLast }: { item: any; isLast: boolean }) {
    const date = new Date(item.date);
    const now = new Date();
    const diff = Math.max(0, (now.getTime() - date.getTime()) / 1000 / 60);

    let timeLabel = date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
    if (diff < 60) timeLabel = `hace ${Math.floor(diff)}m`;
    else if (diff < 1440 && date.getDate() === now.getDate()) timeLabel = date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    else if (diff < 2880) timeLabel = 'Ayer';

    const isNew = diff < 60;

    if (item.type === 'member') {
        return (
            <div className="relative flex items-start gap-3 py-2.5 group">
                <div className="relative z-10 w-9 h-9 rounded-full bg-brand-red/15 border border-brand-red/25 flex items-center justify-center shrink-0">
                    <UserPlus className="w-4 h-4 text-brand-red" />
                </div>
                <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-foreground leading-tight truncate">
                                {item.data.full_name}
                            </p>
                            <p className="text-xs text-muted-foreground leading-snug">
                                Nuevo socio · <span className="text-brand-red font-bold">{item.data.plan || 'Estándar'}</span>
                            </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                            {isNew && <span className="w-1.5 h-1.5 rounded-full bg-brand-red animate-pulse" />}
                            <span className="text-[10px] font-mono text-muted-foreground whitespace-nowrap">{timeLabel}</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (item.type === 'sale') {
        return (
            <div className="relative flex items-start gap-3 py-2.5 group">
                <div className="relative z-10 w-9 h-9 rounded-full bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center shrink-0">
                    <ShoppingBag className="w-4 h-4 text-emerald-500" />
                </div>
                <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-foreground leading-tight truncate">
                                {item.data.product?.name || 'Venta en tienda'}
                            </p>
                            <p className="text-xs text-muted-foreground leading-snug">
                                Tienda · <span className="text-emerald-400 font-bold font-mono">+€{Number(item.data.total_amount || 0).toFixed(2)}</span>
                            </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                            {isNew && <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                            <span className="text-[10px] font-mono text-muted-foreground whitespace-nowrap">{timeLabel}</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (item.type === 'class') {
        return (
            <div className="relative flex items-start gap-3 py-2.5 group">
                <div className="relative z-10 w-9 h-9 rounded-full bg-blue-500/15 border border-blue-500/25 flex items-center justify-center shrink-0">
                    <Calendar className="w-4 h-4 text-blue-400" />
                </div>
                <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-foreground leading-tight truncate">
                                {item.data.name}
                            </p>
                            <p className="text-xs text-muted-foreground leading-snug">
                                Clase programada · {new Date(item.data.scheduled_time).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })}
                            </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                            {isNew && <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />}
                            <span className="text-[10px] font-mono text-muted-foreground whitespace-nowrap">{timeLabel}</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    if (item.type === 'trial') {
        return (
            <div className="relative flex items-start gap-3 py-2.5 group">
                <div className="relative z-10 w-9 h-9 rounded-full bg-amber-500/15 border border-amber-500/25 flex items-center justify-center shrink-0">
                    <AlertCircle className="w-4 h-4 text-amber-400" />
                </div>
                <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                            <p className="text-sm font-bold text-foreground leading-tight truncate">
                                {item.data.full_name || 'Solicitud de prueba'}
                            </p>
                            <p className="text-xs text-muted-foreground leading-snug">
                                Prueba gratuita · <span className="text-amber-400 font-bold uppercase text-[10px] tracking-wide">{item.data.status === 'pending' ? 'Pendiente' : item.data.status}</span>
                            </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                            {isNew && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />}
                            <span className="text-[10px] font-mono text-muted-foreground whitespace-nowrap">{timeLabel}</span>
                        </div>
                    </div>
                </div>
            </div>
        );
    }

    return null;
}
