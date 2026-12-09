"use client";

import { useState, useTransition } from "react";
import {
    Megaphone, Send, Check, Clock, Bell, Mail, ChevronDown,
    AlertCircle, Filter, MessageSquare, History, Calendar, CreditCard, Trophy, Sparkles,
    Users, UserCheck, UserX, Flame
} from "lucide-react";
import { sendCenterAnnouncement } from "../../management-actions";

type FilterType = 'all' | 'active' | 'inactive' | 'trial';

const FILTER_LABELS: Record<FilterType, string> = {
    all: 'Todos los socios',
    active: 'Solo activos',
    inactive: 'Inactivos o cancelados',
    trial: 'En periodo de prueba',
};

function timeAgo(iso: string) {
    const diff = Math.max(0, Date.now() - new Date(iso).getTime());
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'ahora';
    if (mins < 60) return `hace ${mins}m`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `hace ${hrs}h`;
    return `hace ${Math.floor(hrs / 24)}d`;
}

const TEMPLATES = [
    { label: 'Recordatorio de clase', icon: Calendar, title: 'Recuerda tu clase de hoy', message: 'No olvides que tienes clase hoy. Te esperamos 5 minutos antes con tu equipo listo.' },
    { label: 'Aviso de renovación', icon: CreditCard, title: 'Renovación de membresía', message: 'Tu membresía está próxima a vencer. Renuévala desde la app para mantener acceso sin interrupciones.' },
    { label: 'Novedad del centro', icon: Megaphone, title: 'Novedades en el centro', message: 'Tenemos novedades esta semana. Consulta la app o pregunta en recepción para más detalles.' },
    { label: 'Motivación semanal', icon: Trophy, title: 'Vamos a por la semana', message: 'Cada entrenamiento suma. Reserva tus clases de la semana y mantén tu racha activa.' },
    { label: 'Cambio de horario', icon: Clock, title: 'Actualización de horario', message: 'Hemos actualizado los horarios de clases. Revisa el calendario en la app antes de tu próxima sesión.' },
];

export default function CommunicationsManager({ centerId, centerName, membersData, initialHistory }: {
    centerId: string;
    centerName: string;
    membersData: { members: any[]; stats: any };
    initialHistory: any[];
}) {
    const [tab, setTab] = useState<'compose' | 'history'>('compose');
    const [title, setTitle] = useState('');
    const [message, setMessage] = useState('');
    const [filter, setFilter] = useState<FilterType>('all');
    const [isPending, startTransition] = useTransition();
    const [result, setResult] = useState<any>(null);
    const [history, setHistory] = useState(initialHistory);
    const [showTemplates, setShowTemplates] = useState(false);
    const [confirming, setConfirming] = useState(false);

    const { stats } = membersData;
    const targetCount = filter === 'all' ? stats.total : filter === 'active' ? stats.active : filter === 'inactive' ? stats.inactive : stats.trial;

    function applyTemplate(t: typeof TEMPLATES[0]) {
        setTitle(t.title);
        setMessage(t.message);
        setShowTemplates(false);
    }

    function executeSend() {
        if (!title.trim() || !message.trim() || targetCount === 0) return;
        setConfirming(false);
        startTransition(async () => {
            setResult(null);
            const res = await sendCenterAnnouncement(centerId, title, message, filter, centerName);
            setResult(res);
            if (res.success) {
                setHistory(prev => [{ id: Date.now(), title, content: message, message, created_at: new Date().toISOString() }, ...prev]);
                setTitle('');
                setMessage('');
            }
        });
    }

    return (
        <div className="space-y-6">
            {/* Audience stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                    { label: 'Total socios', value: stats.total, Icon: Users, color: 'text-brand-red', bg: 'bg-brand-red/10', border: 'border-brand-red/20' },
                    { label: 'Activos', value: stats.active, Icon: UserCheck, color: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
                    { label: 'Inactivos', value: stats.inactive, Icon: UserX, color: 'text-zinc-500', bg: 'bg-zinc-500/10', border: 'border-zinc-500/20' },
                    { label: 'En prueba', value: stats.trial, Icon: Flame, color: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
                ].map(({ label, value, Icon, color, bg, border }) => (
                    <div key={label} className={`bg-card border ${border} rounded-xl p-4 flex items-center gap-3`}>
                        <div className={`${bg} ${border} border rounded-lg p-2 shrink-0`}>
                            <Icon className={`w-4 h-4 ${color}`} />
                        </div>
                        <div className="min-w-0">
                            <p className={`text-2xl font-heading font-black ${color} leading-none tabular-nums`}>{value}</p>
                            <p className="text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-wider mt-0.5 truncate">{label}</p>
                        </div>
                    </div>
                ))}
            </div>

            {/* Tab Bar */}
            <div className="flex gap-1.5 p-1 bg-muted/40 rounded-xl border border-border">
                <button
                    type="button"
                    onClick={() => setTab('compose')}
                    className={`flex-1 py-2 px-4 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 ${tab === 'compose' ? 'bg-brand-red text-white' : 'text-muted-foreground hover:text-foreground'}`}
                >
                    <MessageSquare className="w-3.5 h-3.5" /> Redactar
                </button>
                <button
                    type="button"
                    onClick={() => setTab('history')}
                    className={`flex-1 py-2 px-4 rounded-lg text-xs font-bold uppercase tracking-wider transition-colors flex items-center justify-center gap-2 ${tab === 'history' ? 'bg-brand-red text-white' : 'text-muted-foreground hover:text-foreground'}`}
                >
                    <History className="w-3.5 h-3.5" /> Historial ({history.length})
                </button>
            </div>

            {tab === 'compose' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 bg-card border border-border rounded-2xl p-5 sm:p-6 space-y-5">
                        <div className="flex items-center justify-between">
                            <h3 className="text-xs font-heading font-black text-foreground uppercase tracking-wider">Nuevo comunicado</h3>
                            <button
                                type="button"
                                onClick={() => setShowTemplates(v => !v)}
                                className="text-xs font-bold text-brand-red hover:underline flex items-center gap-1"
                            >
                                Plantillas <ChevronDown className={`w-3.5 h-3.5 transition-transform ${showTemplates ? 'rotate-180' : ''}`} />
                            </button>
                        </div>

                        {showTemplates && (
                            <div className="bg-muted/35 rounded-xl border border-border overflow-hidden divide-y divide-border">
                                {TEMPLATES.map(t => {
                                    const Icon = t.icon;
                                    return (
                                        <button
                                            key={t.label}
                                            type="button"
                                            onClick={() => applyTemplate(t)}
                                            className="w-full text-left px-4 py-2.5 hover:bg-muted/70 transition-colors flex items-center gap-2.5 text-xs font-semibold text-foreground"
                                        >
                                            <Icon className="w-3.5 h-3.5 text-brand-red shrink-0" />
                                            <span>{t.label}</span>
                                        </button>
                                    );
                                })}
                            </div>
                        )}

                        <div>
                            <label className="text-[11px] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-2 flex items-center gap-1.5">
                                <Filter className="w-3.5 h-3.5" /> Destinatarios
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                {(Object.keys(FILTER_LABELS) as FilterType[]).map(f => (
                                    <button
                                        key={f}
                                        type="button"
                                        onClick={() => { setFilter(f); setConfirming(false); }}
                                        className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-colors border text-left ${filter === f ? 'bg-brand-red/10 border-brand-red/40 text-brand-red' : 'bg-muted/30 border-border text-muted-foreground hover:text-foreground hover:bg-muted/60'}`}
                                    >
                                        {FILTER_LABELS[f]}
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div>
                            <label className="text-[11px] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-2 block">Asunto</label>
                            <input
                                value={title}
                                onChange={e => setTitle(e.target.value)}
                                placeholder="Ej: Cambio de horario esta semana"
                                maxLength={100}
                                className="w-full bg-muted/35 border border-border rounded-xl px-4 py-2.5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-red/50 text-sm"
                            />
                        </div>

                        <div>
                            <label className="text-[11px] font-mono font-bold text-muted-foreground uppercase tracking-wider mb-2 block">Mensaje</label>
                            <textarea
                                value={message}
                                onChange={e => setMessage(e.target.value)}
                                placeholder="Escribe aquí tu mensaje para los socios..."
                                rows={5}
                                maxLength={1000}
                                className="w-full bg-muted/35 border border-border rounded-xl px-4 py-2.5 text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-red/50 text-sm resize-none"
                            />
                            <p className="text-[11px] font-mono text-muted-foreground text-right mt-1">{message.length}/1000</p>
                        </div>

                        {result && (
                            <div className={`flex items-start gap-3 p-4 rounded-xl border text-xs ${result.success ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400' : 'bg-brand-red/10 border-brand-red/25 text-brand-red'}`}>
                                {result.success ? <Check className="w-4 h-4 mt-0.5 shrink-0" /> : <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />}
                                <div>
                                    {result.success
                                        ? <p>Enviado a <strong>{result.total}</strong> socios · <strong>{result.notificationsSent}</strong> notificaciones in-app · <strong>{result.emailsSent}</strong> correos.</p>
                                        : <p>{result.error}</p>
                                    }
                                </div>
                            </div>
                        )}

                        {confirming ? (
                            <div className="p-4 rounded-xl bg-muted/50 border border-brand-red/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <p className="text-xs font-semibold text-foreground">
                                    ¿Confirmas enviar este comunicado a <strong>{targetCount}</strong> {targetCount === 1 ? 'socio' : 'socios'}?
                                </p>
                                <div className="flex items-center gap-2 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setConfirming(false)}
                                        className="px-3 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:text-foreground"
                                    >
                                        Cancelar
                                    </button>
                                    <button
                                        type="button"
                                        onClick={executeSend}
                                        disabled={isPending}
                                        className="px-4 py-2 rounded-lg bg-brand-red hover:bg-red-600 text-white text-xs font-bold"
                                    >
                                        Confirmar envío
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button
                                type="button"
                                onClick={() => setConfirming(true)}
                                disabled={isPending || !title.trim() || !message.trim() || targetCount === 0}
                                className="w-full flex items-center justify-center gap-2 bg-brand-red hover:bg-red-600 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold uppercase tracking-wider py-3.5 rounded-xl transition-colors text-xs"
                            >
                                {isPending ? (
                                    <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Enviando...</>
                                ) : (
                                    <><Send className="w-4 h-4" /> Enviar a {targetCount} {targetCount === 1 ? 'socio' : 'socios'}</>
                                )}
                            </button>
                        )}
                    </div>

                    <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
                        <h3 className="text-[11px] font-mono font-bold text-muted-foreground uppercase tracking-wider">Vista previa</h3>
                        <div className="bg-muted/40 rounded-xl p-4 border border-border">
                            <div className="flex items-center gap-2.5 mb-2.5">
                                <div className="w-8 h-8 bg-brand-red rounded-lg flex items-center justify-center shrink-0">
                                    <Bell className="w-4 h-4 text-white" />
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-foreground">{centerName}</p>
                                    <p className="text-[10px] text-muted-foreground">Ahora</p>
                                </div>
                            </div>
                            <p className="text-sm font-bold text-foreground">{title || 'Asunto del mensaje...'}</p>
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-3">{message || 'El mensaje aparecerá aquí...'}</p>
                        </div>

                        <div className="pt-3 border-t border-border space-y-2.5">
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Bell className="w-3.5 h-3.5 text-brand-red shrink-0" />
                                <span>Notificación directa en la app</span>
                            </div>
                            <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <Mail className="w-3.5 h-3.5 text-brand-red shrink-0" />
                                <span>Envío automático por email a socios con correo</span>
                            </div>
                        </div>

                        <div className="pt-3 border-t border-border">
                            <p className="text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-wider">Audiencia estimada</p>
                            <p className="text-3xl font-heading font-black text-foreground mt-1">{targetCount}</p>
                            <p className="text-xs text-muted-foreground">{FILTER_LABELS[filter]}</p>
                        </div>
                    </div>
                </div>
            )}

            {tab === 'history' && (
                <div className="bg-card border border-border rounded-2xl overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                        <p className="text-xs font-heading font-black text-foreground uppercase tracking-wider">Comunicados enviados</p>
                        <span className="text-xs font-mono text-muted-foreground">{history.length} registros</span>
                    </div>
                    {history.length === 0 ? (
                        <div className="flex flex-col items-center justify-center py-16 text-center gap-4">
                            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
                                <Send className="w-6 h-6 text-muted-foreground" />
                            </div>
                            <div>
                                <p className="font-heading font-black italic uppercase text-base text-foreground">Sin comunicados aún</p>
                                <p className="text-sm text-muted-foreground mt-1">Los mensajes que envíes a tus socios aparecerán aquí.</p>
                            </div>
                        </div>
                    ) : (
                        <div className="divide-y divide-border">
                            {history.map((item: any) => (
                                <div key={item.id} className="p-4 sm:p-5 hover:bg-muted/30 transition-colors">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <p className="font-bold text-foreground truncate">{item.title}</p>
                                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">{item.content || item.message}</p>
                                        </div>
                                        <span className="text-xs font-mono text-muted-foreground whitespace-nowrap shrink-0 flex items-center gap-1">
                                            <Clock className="w-3 h-3" /> {timeAgo(item.created_at)}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
