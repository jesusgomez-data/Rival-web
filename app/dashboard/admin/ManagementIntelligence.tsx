'use client';

import { useEffect, useState } from 'react';
import { TrendingDown, Users, DollarSign, AlertTriangle, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getManagementIntelligenceData } from './actions';

interface ChurnUser {
    id: string;
    name: string;
    risk: string;
    daysInactive: number;
    tier: string;
}

interface IntelligenceData {
    kpis: {
        projectedRevenue: string;
        revenueChange: string;
        newMembers: number;
        memberChange: string;
        churnRate: string;
        churnChange: string;
    };
    heatmap: number[][];
    churnRisk: ChurnUser[];
    aiInsight: string;
}

export default function ManagementIntelligence({ onSendIncentive }: { onSendIncentive?: (userName: string) => void }) {
    const [data, setData] = useState<IntelligenceData | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        getManagementIntelligenceData()
            .then(setData)
            .catch(console.error)
            .finally(() => setLoading(false));
    }, []);

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <div className="w-7 h-7 border-2 border-brand-red border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (!data) return null;

    const { kpis, heatmap, churnRisk, aiInsight } = data;

    return (
        <div className="space-y-6 animate-fade-in">
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <KPICard
                    title="MRR + Pipeline Pruebas"
                    value={kpis.projectedRevenue}
                    change={kpis.revenueChange}
                    icon={<DollarSign className="w-4 h-4" />}
                />
                <KPICard
                    title="Nuevos Atletas (30d)"
                    value={kpis.newMembers}
                    change={kpis.memberChange}
                    icon={<Users className="w-4 h-4" />}
                />
                <KPICard
                    title="Tasa de Abandono (30d)"
                    value={kpis.churnRate}
                    change={kpis.churnChange}
                    icon={<TrendingDown className="w-4 h-4" />}
                    inverse
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Heatmap */}
                <div className="lg:col-span-8 bg-card border border-border rounded-2xl p-5 sm:p-6">
                    <div className="flex items-center justify-between mb-6 gap-3">
                        <div>
                            <h3 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">
                                Mapa de Calor de Actividad
                            </h3>
                            <p className="text-xs text-muted-foreground mt-0.5">
                                Entrenamientos registrados por franja horaria (últimos 30 días)
                            </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[10px] font-mono text-muted-foreground mr-1">Menor</span>
                            {[1, 2, 3, 4].map(i => (
                                <div
                                    key={i}
                                    className={cn(
                                        'w-3 h-3 rounded-sm',
                                        i === 1 ? 'bg-brand-red/15' : i === 2 ? 'bg-brand-red/40' : i === 3 ? 'bg-brand-red/70' : 'bg-brand-red'
                                    )}
                                />
                            ))}
                            <span className="text-[10px] font-mono text-muted-foreground ml-1">Mayor</span>
                        </div>
                    </div>

                    <div className="space-y-3 overflow-x-auto pb-2 custom-scrollbar">
                        <div className="min-w-[460px] space-y-2.5">
                            {heatmap.map((row, i) => (
                                <div key={i} className="flex items-center gap-3">
                                    <span className="text-[10px] font-mono font-bold text-muted-foreground w-8 uppercase">
                                        {['08h', '10h', '14h', '18h', '20h'][i]}
                                    </span>
                                    <div className="flex-1 grid grid-cols-7 gap-2">
                                        {row.map((val, j) => (
                                            <div
                                                key={j}
                                                className={cn(
                                                    'h-9 rounded-lg relative group transition-transform hover:scale-105 cursor-default border border-border/50',
                                                    val === 0 && 'bg-muted/40'
                                                )}
                                                style={
                                                    val > 0
                                                        ? {
                                                              backgroundColor:
                                                                  val > 80
                                                                      ? 'rgba(220, 38, 38, 0.85)'
                                                                      : val > 50
                                                                      ? 'rgba(220, 38, 38, 0.5)'
                                                                      : val > 20
                                                                      ? 'rgba(220, 38, 38, 0.25)'
                                                                      : 'rgba(220, 38, 38, 0.12)',
                                                          }
                                                        : undefined
                                                }
                                            >
                                                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <span className="text-[10px] font-mono font-bold text-foreground bg-card/90 px-1.5 py-0.5 rounded">
                                                        {val}%
                                                    </span>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}
                            <div className="flex items-center gap-3 pt-1">
                                <span className="w-8" />
                                <div className="flex-1 grid grid-cols-7 gap-2">
                                    {['L', 'M', 'X', 'J', 'V', 'S', 'D'].map(day => (
                                        <span key={day} className="text-center text-[10px] font-mono font-bold text-muted-foreground uppercase">
                                            {day}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Churn + Insight */}
                <div className="lg:col-span-4 space-y-5">
                    <div className="bg-card border border-border rounded-2xl p-5">
                        <div className="flex items-center gap-2 mb-4">
                            <AlertTriangle className="w-4 h-4 text-brand-red" />
                            <h3 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">
                                Riesgo de Abandono (Pago)
                            </h3>
                        </div>

                        {churnRisk.length === 0 ? (
                            <p className="text-xs text-muted-foreground text-center py-8">
                                Sin usuarios de pago inactivos (&gt;14 días).
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {churnRisk.map(user => (
                                    <div
                                        key={user.id}
                                        className="p-3.5 bg-muted/35 border border-border rounded-xl hover:border-brand-red/30 transition-colors"
                                    >
                                        <div className="flex justify-between items-start gap-2 mb-2">
                                            <div className="font-bold text-sm text-foreground truncate">{user.name}</div>
                                            <span
                                                className={cn(
                                                    'text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border shrink-0',
                                                    user.risk === 'Alto'
                                                        ? 'bg-brand-red/10 text-brand-red border-brand-red/25'
                                                        : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/25'
                                                )}
                                            >
                                                Riesgo {user.risk}
                                            </span>
                                        </div>
                                        <div className="flex items-center justify-between text-xs text-muted-foreground">
                                            <span>
                                                Inactivo: <strong className="text-foreground">{user.daysInactive}d</strong>
                                            </span>
                                            <span>
                                                Plan: <strong className="text-foreground capitalize">{user.tier}</strong>
                                            </span>
                                        </div>
                                        {onSendIncentive && (
                                            <button
                                                type="button"
                                                onClick={() => onSendIncentive(user.name)}
                                                className="w-full mt-3 py-2 rounded-lg bg-card border border-border hover:border-brand-red/40 hover:bg-brand-red hover:text-white text-[10px] font-bold uppercase tracking-wider text-foreground transition-colors"
                                            >
                                                Enviar comunicado de reactivación
                                            </button>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="bg-card border border-border border-l-2 border-l-brand-red rounded-2xl p-5 relative overflow-hidden">
                        <div className="relative z-10">
                            <h4 className="text-[10px] font-mono font-bold text-brand-red uppercase mb-2 tracking-widest">
                                Diagnóstico automático
                            </h4>
                            <p className="text-xs text-foreground/90 leading-relaxed">{aiInsight}</p>
                        </div>
                        <TrendingUp className="absolute -right-2 -bottom-2 w-16 h-16 text-brand-red/10 -rotate-12" />
                    </div>
                </div>
            </div>
        </div>
    );
}

function KPICard({
    title,
    value,
    change,
    icon,
    inverse,
}: {
    title: string;
    value: string | number;
    change: string;
    icon: React.ReactNode;
    inverse?: boolean;
}) {
    const isZero = change.startsWith('0');
    const isGood = inverse ? isZero : !change.startsWith('-');

    return (
        <div className="bg-card border border-border rounded-2xl p-5">
            <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-8 rounded-lg bg-muted/60 border border-border flex items-center justify-center text-brand-red">
                    {icon}
                </div>
                <span
                    className={cn(
                        'text-[10px] font-mono font-bold px-2 py-0.5 rounded-md border',
                        isGood
                            ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                            : 'bg-brand-red/10 text-brand-red border-brand-red/20'
                    )}
                >
                    {change}
                </span>
            </div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground mb-1">
                {title}
            </div>
            <div className="text-2xl font-heading font-black text-foreground tracking-tight">{value}</div>
        </div>
    );
}
