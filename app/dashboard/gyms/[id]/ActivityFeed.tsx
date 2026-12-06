"use client";
import { useEffect, useState } from "react";
import { getCenterActivity } from "../analytics-actions";
import { UserPlus, ShoppingBag, Calendar, AlertCircle, Clock } from "lucide-react";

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

    if (loading) return <div className="p-4 text-center text-xs text-muted-foreground animate-pulse">Cargando actividad...</div>;

    return (
        <div className="bg-card border border-border rounded-2xl overflow-hidden divide-y divide-border max-h-[400px] overflow-y-auto custom-scrollbar">
            {activities.length === 0 && (
                <div className="p-6 sm:p-8 text-center text-muted-foreground text-xs">
                    Sin actividad reciente todavía.
                </div>
            )}
            {activities.map((item, i) => (
                <div key={i} className="p-4 hover:bg-muted/40 transition-colors gap-3.5 flex items-start">
                    <ActivityItem item={item} />
                </div>
            ))}
        </div>
    );
}

function ActivityItem({ item }: any) {
    const date = new Date(item.date);
    const now = new Date();
    const diff = Math.max(0, (now.getTime() - date.getTime()) / 1000 / 60);

    let timeLabel = date.toLocaleDateString('es-ES', { day: '2-digit', month: 'short' });
    if (diff < 60) timeLabel = `hace ${Math.floor(diff)}m`;
    else if (diff < 1440 && date.getDate() === now.getDate()) timeLabel = date.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
    else if (diff < 2880) timeLabel = 'Ayer';

    if (item.type === 'member') {
        return (
            <>
                <div className="p-2 bg-muted border border-border rounded-lg text-brand-red mt-0.5 shrink-0"><UserPlus className="w-4 h-4" /></div>
                <div className="min-w-0">
                    <p className="font-bold text-foreground text-sm truncate">
                        {item.data.full_name} <span className="font-normal text-muted-foreground">se unió al centro</span>
                    </p>
                    <p className="text-[11px] font-mono text-brand-red font-bold uppercase tracking-wider">{item.data.plan || 'Socio'}</p>
                    <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> {timeLabel}</p>
                </div>
            </>
        );
    }

    if (item.type === 'sale') {
        return (
            <>
                <div className="p-2 bg-muted border border-border rounded-lg text-emerald-500 mt-0.5 shrink-0"><ShoppingBag className="w-4 h-4" /></div>
                <div className="min-w-0">
                    <p className="font-bold text-foreground text-sm truncate">Venta en tienda</p>
                    <p className="text-xs text-muted-foreground truncate">
                        {item.data.product?.name || 'Artículo'}
                        <span className="text-emerald-600 dark:text-emerald-400 font-mono font-bold ml-2">€{Number(item.data.total_amount || 0).toFixed(2)}</span>
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> {timeLabel}</p>
                </div>
            </>
        );
    }

    if (item.type === 'class') {
        return (
            <>
                <div className="p-2 bg-muted border border-border rounded-lg text-brand-red mt-0.5 shrink-0"><Calendar className="w-4 h-4" /></div>
                <div className="min-w-0">
                    <p className="font-bold text-foreground text-sm truncate">Nueva clase programada</p>
                    <p className="text-xs text-muted-foreground truncate">
                        {item.data.name} · {new Date(item.data.scheduled_time).toLocaleDateString('es-ES', { day: '2-digit', month: 'short' })}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> {timeLabel}</p>
                </div>
            </>
        );
    }

    if (item.type === 'trial') {
        return (
            <>
                <div className="p-2 bg-muted border border-border rounded-lg text-amber-500 mt-0.5 shrink-0"><AlertCircle className="w-4 h-4" /></div>
                <div className="min-w-0">
                    <p className="font-bold text-foreground text-sm truncate">
                        Solicitud de prueba{item.data.full_name ? `: ${item.data.full_name}` : ''}
                    </p>
                    <p className="text-[11px] font-mono text-amber-600 dark:text-amber-400 font-bold uppercase">
                        {item.data.status === 'pending' ? 'Pendiente' : item.data.status}
                    </p>
                    <p className="text-[10px] text-muted-foreground mt-1 flex items-center gap-1"><Clock className="w-3 h-3" /> {timeLabel}</p>
                </div>
            </>
        );
    }

    return null;
}
