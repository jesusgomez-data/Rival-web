'use client';

import { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
    Shield,
    Users,
    Building2,
    TrendingUp,
    CreditCard,
    Activity,
    Search,
    Download,
    MoreHorizontal,
    Flag,
    Plus,
    Trash2,
    Edit2,
    Brain,
    RefreshCw,
    Megaphone,
    ExternalLink,
    Eye,
    MousePointer2,
    Zap,
    ZapOff,
    BarChart3,
    Terminal as TerminalIcon,
    ArrowUpRight,
    CheckCircle2,
    AlertTriangle,
    Sparkles,
    Clock,
    Wallet,
    ChevronDown,
    Image as ImageIcon,
    Bell,
    Check,
} from 'lucide-react';
import {
    getCEOCommandSnapshot,
    getRecentOrganizations,
    getAllUsers,
    deleteUser,
    getBusinessStats,
    logVisit,
    getExportData,
    getAdminAuditLogs,
    getSystemActivity,
    getFinanceStats,
    getApplicationPlans,
    deleteApplicationPlan,
} from './actions';
import { getSupportTickets } from './support-actions';
import { getModerationReports, takeModerationAction, deleteModerationReport } from './report-actions';
import { getAds, toggleAd, deleteAd } from './ad-actions';
import CreateAdModal from './CreateAdModal';
import EditAdModal from './EditAdModal';
import BroadcastModal from './BroadcastModal';
import TerminalActivity from './TerminalActivity';
import ManagementIntelligence from './ManagementIntelligence';
import ViewAnalytics from './ViewAnalytics';
import SupportInbox from './SupportInbox';
import EditCenterModal from './EditCenterModal';
import EditUserModal from './EditUserModal';
import ReviewReportModal from './ReviewReportModal';
import EditPlanModal from './EditPlanModal';
import AITeamDashboard, { type Agent } from './ai-team/AITeamDashboard';
import EmailCampaignHub from './EmailCampaignHub';
import OfficialContentHub from './OfficialContentHub';
import { createClient } from '@/utils/supabase/client';
import { cn } from '@/lib/utils';
import { CENTER_PLANS, ATHLETE_PLANS } from '@/lib/pricing';
import type { CEOCommandSnapshot, CEOOpportunity } from '@/lib/ceo-snapshot';

type AdminTab = 'radar' | 'content' | 'emails' | 'centers' | 'users' | 'analytics' | 'plans' | 'ads' | 'reports' | 'system';

const AGENT_BADGE_LABELS: Record<CEOOpportunity['agent'], string> = {
    ceo: 'CEO',
    cfo: 'CFO',
    cmo: 'CMO',
    coo: 'COO',
    cto: 'CTO',
};

export default function AdminDashboard() {
    const [snapshot, setSnapshot] = useState<CEOCommandSnapshot | null>(null);
    const [centers, setCenters] = useState<any[]>([]);
    const [users, setUsers] = useState<any[]>([]);
    const [tickets, setTickets] = useState<any[]>([]);
    const [reports, setReports] = useState<any[]>([]);
    const [ads, setAds] = useState<any[]>([]);
    const [businessStats, setBusinessStats] = useState<any>({ visits: [], churn: [], inactiveUsers: [], topPages: [] });
    const [auditLogs, setAuditLogs] = useState<any[]>([]);
    const [systemActivity, setSystemActivity] = useState<any[]>([]);
    const [financeData, setFinanceData] = useState<any>({ orders: [], sales: [] });
    const [plans, setPlans] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    // Navigation & Filters
    const [activeTab, setActiveTab] = useState<AdminTab>('radar');
    const [signupFilter, setSignupFilter] = useState<'all' | 'athlete' | 'center'>('all');
    const [systemSubTab, setSystemSubTab] = useState<'terminal' | 'audit' | 'finance'>('terminal');
    const [analyticsSubTab, setAnalyticsSubTab] = useState<'intelligence' | 'views'>('intelligence');
    const [searchQuery, setSearchQuery] = useState('');
    const [filterPlan, setFilterPlan] = useState('all');
    const [showExportMenu, setShowExportMenu] = useState(false);

    // Executive Notifications (center signups, center payments, athlete signups)
    const [ceoNotifs, setCeoNotifs] = useState<Array<{
        id: string;
        type: string;
        title: string;
        content: string;
        is_read: boolean;
        created_at: string;
    }>>([]);
    const [showNotifMenu, setShowNotifMenu] = useState(false);
    const [notifFilter, setNotifFilter] = useState<'all' | 'payments' | 'centers' | 'athletes'>('all');
    const [adminUserId, setAdminUserId] = useState<string | null>(null);

    // AI Team inline prompt handoff
    const [agentPromptHandoff, setAgentPromptHandoff] = useState<{
        agentId: Agent['id'];
        text: string;
        nonce: number;
    } | null>(null);

    // Inline delete confirmations (no native confirm())
    const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
    const [toast, setToast] = useState<string | null>(null);

    // Modals
    const [editingCenter, setEditingCenter] = useState<any>(null);
    const [editingUser, setEditingUser] = useState<any>(null);
    const [reviewingReport, setReviewingReport] = useState<any>(null);
    const [editingPlan, setEditingPlan] = useState<any>(null);
    const [editingAd, setEditingAd] = useState<any>(null);
    const [isCreatingAd, setIsCreatingAd] = useState(false);
    const [isBroadcasting, setIsBroadcasting] = useState(false);

    const [deletingUserId, setDeletingUserId] = useState<string | null>(null);

    const showToast = useCallback((msg: string) => {
        setToast(msg);
        setTimeout(() => setToast(null), 3200);
    }, []);

    const refreshData = useCallback(async (isManual = false) => {
        if (isManual) setRefreshing(true);
        const safeCall = async <T,>(fn: () => Promise<T>, fallback: T): Promise<T> => {
            try {
                return await fn();
            } catch (err) {
                console.error('Admin dashboard query failed:', err);
                return fallback;
            }
        };

        const [
            snapData,
            centersData,
            usersData,
            ticketsData,
            reportsData,
            adsData,
            bizData,
            auditData,
            activityData,
            finData,
            plansData,
        ] = await Promise.all([
            safeCall(getCEOCommandSnapshot, null),
            safeCall(getRecentOrganizations, []),
            safeCall(getAllUsers, []),
            safeCall(getSupportTickets, []),
            safeCall(getModerationReports, []),
            safeCall(getAds, []),
            safeCall(getBusinessStats, { visits: [], churn: [], inactiveUsers: [], topPages: [] }),
            safeCall(getAdminAuditLogs, []),
            safeCall(getSystemActivity, []),
            safeCall(getFinanceStats, { orders: [], sales: [] }),
            safeCall(getApplicationPlans, []),
        ]);

        if (snapData) setSnapshot(snapData);
        setCenters(centersData || []);
        setUsers(usersData || []);
        setTickets(ticketsData || []);
        setReports(reportsData || []);
        setAds(adsData || []);
        setBusinessStats(bizData);
        setAuditLogs(auditData || []);
        setSystemActivity(activityData || []);
        setFinanceData(finData || { orders: [], sales: [] });
        setPlans(plansData || []);
        if (isManual) {
            setRefreshing(false);
            showToast('Datos sincronizados en tiempo real');
        }
    }, [showToast]);

    useEffect(() => {
        async function loadData() {
            try {
                const supabase = createClient();
                const { data: { user } } = await supabase.auth.getUser();

                const adminEmails = ['rival.app.official@gmail.com', 'jesusgomez.s@hotmail.com'];
                const userEmail = user?.email?.toLowerCase().trim();

                if (!user || !userEmail || !adminEmails.includes(userEmail)) {
                    window.location.href = '/dashboard';
                    return;
                }

                setAdminUserId(user.id);

                // Cargar notificaciones ejecutivas del CEO (pagos de centros, altas de centros y atletas)
                const loadCeoNotifs = async () => {
                    const { data: rows } = await supabase
                        .from('notifications')
                        .select('id, type, title, content, is_read, created_at')
                        .eq('user_id', user.id)
                        .in('type', ['center_payment', 'new_center', 'new_signup'])
                        .order('created_at', { ascending: false })
                        .limit(30);
                    if (rows) setCeoNotifs(rows);
                };

                await Promise.all([refreshData(false), loadCeoNotifs()]);
                logVisit('/admin', navigator.userAgent).catch(() => {});

                // Escucha en tiempo real de altas y pagos mientras Rival Command está abierto
                const channel = supabase
                    .channel(`notifications-live-${user.id}`)
                    .on('broadcast', { event: 'new_notification' }, (payload: any) => {
                        const row = payload?.payload;
                        if (row?.type === 'new_signup' || row?.type === 'new_center' || row?.type === 'center_payment') {
                            setCeoNotifs((prev) => [
                                {
                                    id: row.id || `live-${Date.now()}`,
                                    type: row.type,
                                    title: row.title || 'Nueva alerta en RivalFit',
                                    content: row.content || '',
                                    is_read: false,
                                    created_at: row.created_at || new Date().toISOString(),
                                },
                                ...prev.filter((n) => n.id !== row.id),
                            ].slice(0, 30));
                            showToast(row.content || row.title || 'Nueva actividad registrada en RivalFit');
                            refreshData(false);
                        }
                    })
                    .subscribe();

                return () => {
                    supabase.removeChannel(channel);
                };
            } catch (e) {
                console.error('Error loading admin data', e);
            } finally {
                setLoading(false);
            }
        }
        let cleanup: (() => void) | undefined;
        loadData().then((fn) => {
            if (typeof fn === 'function') cleanup = fn;
        });
        return () => {
            if (cleanup) cleanup();
        };
    }, [refreshData, showToast]);

    const unreadCeoNotifs = ceoNotifs.filter((n) => !n.is_read).length;

    const filteredCeoNotifs = ceoNotifs.filter((n) => {
        if (notifFilter === 'payments') return n.type === 'center_payment';
        if (notifFilter === 'centers') return n.type === 'new_center';
        if (notifFilter === 'athletes') return n.type === 'new_signup';
        return true;
    });

    const handleMarkAllNotifsRead = async () => {
        if (!adminUserId || unreadCeoNotifs === 0) return;
        setCeoNotifs((prev) => prev.map((n) => ({ ...n, is_read: true })));
        const supabase = createClient();
        await supabase
            .from('notifications')
            .update({ is_read: true })
            .eq('user_id', adminUserId)
            .in('type', ['center_payment', 'new_center', 'new_signup'])
            .eq('is_read', false);
    };

    const handleClickCeoNotif = async (notif: { id: string; type: string; is_read: boolean }) => {
        setShowNotifMenu(false);
        if (!notif.is_read) {
            setCeoNotifs((prev) => prev.map((n) => (n.id === notif.id ? { ...n, is_read: true } : n)));
            if (!notif.id.startsWith('live-')) {
                const supabase = createClient();
                supabase.from('notifications').update({ is_read: true }).eq('id', notif.id).then(() => {});
            }
        }
        if (notif.type === 'new_center' || notif.type === 'center_payment') {
            setActiveTab('centers');
        } else if (notif.type === 'new_signup') {
            setActiveTab('users');
        }
    };

    const formatRelativeTime = (iso: string) => {
        const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
        if (diffMin < 1) return 'ahora';
        if (diffMin < 60) return `hace ${diffMin}m`;
        const diffH = Math.floor(diffMin / 60);
        if (diffH < 24) return `hace ${diffH}h`;
        const diffD = Math.floor(diffH / 24);
        return `hace ${diffD}d`;
    };

    const handleExportCSV = async (type: 'users' | 'centers' | 'workouts') => {
        setShowExportMenu(false);
        try {
            const csv = await getExportData(type);
            if (!csv) {
                showToast('No hay registros para exportar');
                return;
            }
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `rival_${type}_${new Date().toISOString().split('T')[0]}.csv`;
            a.click();
            window.URL.revokeObjectURL(url);
            showToast(`Exportación CSV (${type}) descargada`);
        } catch (err: any) {
            showToast(`Error al exportar: ${err.message || 'inténtalo de nuevo'}`);
        }
    };

    const handleOpportunityAction = (opp: CEOOpportunity) => {
        if (opp.actionType === 'filter_trials') {
            setActiveTab('centers');
            setFilterPlan('trial');
            setSearchQuery('');
        } else if (opp.actionType === 'open_broadcast') {
            setIsBroadcasting(true);
        } else if (opp.actionType === 'open_reports') {
            setActiveTab('reports');
        } else if (opp.actionType === 'open_support') {
            const el = document.getElementById('ceo-support-inbox');
            el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else if (opp.actionType === 'ask_agent' && opp.agentPrompt) {
            setActiveTab('radar');
            setAgentPromptHandoff({
                agentId: opp.agent,
                text: opp.agentPrompt,
                nonce: Date.now(),
            });
            const el = document.getElementById('ceo-ai-board');
            setTimeout(() => el?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 100);
        }
    };

    // Filtering
    const filteredCenters = centers.filter(c => {
        const q = searchQuery.toLowerCase();
        const matchesSearch =
            (c.name || '').toLowerCase().includes(q) ||
            (c.city || '').toLowerCase().includes(q);
        if (filterPlan === 'all') return matchesSearch;
        if (filterPlan === 'trial') return matchesSearch && c.subscription_status === 'trial';
        if (filterPlan === 'active') return matchesSearch && c.subscription_status === 'active';
        return matchesSearch && (c.plan || 'free').toLowerCase() === filterPlan;
    });

    const filteredUsers = users.filter(u => {
        const q = searchQuery.toLowerCase();
        const matchesSearch =
            (u.full_name || '').toLowerCase().includes(q) ||
            (u.username || '').toLowerCase().includes(q) ||
            (u.email || '').toLowerCase().includes(q);
        const matchesPlan = filterPlan === 'all' || (u.subscription_tier || 'free').toLowerCase() === filterPlan;
        return matchesSearch && matchesPlan;
    });

    const rev = snapshot?.revenue;
    const gr = snapshot?.growth;
    const op = snapshot?.operations;
    const series = gr?.dailySeries14d || [];
    const maxDailyActivity = Math.max(...series.map(d => d.workouts + d.users), 1);

    const tabs: Array<{ id: AdminTab; label: string; count?: number }> = [
        { id: 'radar', label: 'Radar CEO & IA' },
        { id: 'content', label: 'Contenido oficial' },
        { id: 'emails', label: 'Correos' },
        { id: 'centers', label: 'Centros & Pros', count: centers.length },
        { id: 'users', label: 'Atletas', count: gr?.totalUsers ?? users.length },
        { id: 'analytics', label: 'Inteligencia' },
        { id: 'plans', label: 'Planes', count: Object.keys(CENTER_PLANS).length + Object.keys(ATHLETE_PLANS).length },
        { id: 'ads', label: 'Anuncios', count: ads.length },
        { id: 'reports', label: 'Moderación', count: op?.pendingReports || undefined },
        { id: 'system', label: 'Sistema' },
    ];

    if (loading) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3">
                <div className="w-8 h-8 border-2 border-brand-red border-t-transparent rounded-full animate-spin" />
                <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
                    Cargando Rival Command...
                </p>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background text-foreground pb-20">
            {/* Toast Notification */}
            {toast && (
                <div className="fixed bottom-6 right-6 z-50 bg-card border border-border border-l-2 border-l-brand-red text-foreground px-4 py-3 rounded-xl font-bold text-xs shadow-2xl flex items-center gap-2.5 animate-fade-in">
                    <CheckCircle2 className="w-4 h-4 text-brand-red shrink-0" />
                    <span>{toast}</span>
                </div>
            )}

            {/* ── EXECUTIVE HEADER ───────────────────────────────────────────── */}
            <header className="border-b border-border bg-card/80 backdrop-blur-md sticky top-0 z-30">
                <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-brand-red rounded-xl flex items-center justify-center shrink-0">
                            <Shield className="w-5 h-5 text-white" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="font-heading font-black italic text-lg sm:text-xl tracking-tight text-foreground leading-none">
                                    RIVAL <span className="text-brand-red">COMMAND</span>
                                </h1>
                                <span className="hidden sm:inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-muted border border-border text-[10px] font-mono font-bold text-muted-foreground uppercase">
                                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                    En vivo
                                </span>
                            </div>
                            <p className="text-[11px] text-muted-foreground mt-0.5">
                                Centro de control del CEO · Métricas reales, ingresos y Junta Directiva IA
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        {/* Executive Notifications Bell */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setShowNotifMenu((v) => !v)}
                                className="relative inline-flex items-center justify-center p-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-foreground transition-colors cursor-pointer"
                                title="Alertas de centros y pagos"
                                aria-label="Notificaciones de Rival Command"
                            >
                                <Bell className="w-4 h-4" />
                                {unreadCeoNotifs > 0 && (
                                    <span
                                        style={{ color: '#ffffff' }}
                                        className="dark-section absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-brand-red text-white text-[9px] font-mono font-bold flex items-center justify-center leading-none tabular-nums"
                                    >
                                        {unreadCeoNotifs > 99 ? '99+' : unreadCeoNotifs}
                                    </span>
                                )}
                            </button>

                            {showNotifMenu && (
                                <>
                                    <div className="fixed inset-0 z-40" onClick={() => setShowNotifMenu(false)} />
                                    <div className="absolute right-0 mt-1.5 w-80 sm:w-96 rounded-xl bg-card border border-border shadow-2xl z-50 overflow-hidden">
                                        <div className="px-4 py-3 border-b border-border flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <span className="text-[11px] font-mono font-bold uppercase tracking-widest text-foreground">
                                                    Alertas CEO
                                                </span>
                                                {unreadCeoNotifs > 0 && (
                                                    <span className="text-[10px] font-mono font-bold text-brand-red tabular-nums">
                                                        {unreadCeoNotifs} nuevas
                                                    </span>
                                                )}
                                            </div>
                                            {unreadCeoNotifs > 0 && (
                                                <button
                                                    type="button"
                                                    onClick={handleMarkAllNotifsRead}
                                                    className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                                                >
                                                    <Check className="w-3 h-3" />
                                                    Marcar leídas
                                                </button>
                                            )}
                                        </div>

                                        {/* Filter bar */}
                                        <div className="px-3 py-2 border-b border-border flex items-center gap-1 bg-muted/25">
                                            {([
                                                { id: 'all', label: 'Todas' },
                                                { id: 'payments', label: 'Pagos' },
                                                { id: 'centers', label: 'Centros' },
                                                { id: 'athletes', label: 'Atletas' },
                                            ] as const).map((tab) => (
                                                <button
                                                    key={tab.id}
                                                    type="button"
                                                    onClick={() => setNotifFilter(tab.id)}
                                                    style={notifFilter === tab.id ? { color: '#ffffff' } : undefined}
                                                    className={cn(
                                                        'px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider transition-colors cursor-pointer',
                                                        notifFilter === tab.id
                                                            ? 'dark-section bg-brand-red text-white'
                                                            : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                                                    )}
                                                >
                                                    {tab.label}
                                                </button>
                                            ))}
                                        </div>

                                        {/* Notifications list */}
                                        <div className="max-h-80 overflow-y-auto divide-y divide-border">
                                            {filteredCeoNotifs.length === 0 ? (
                                                <div className="px-4 py-8 text-center">
                                                    <p className="text-xs font-medium text-muted-foreground">
                                                        Sin alertas recientes en esta categoría.
                                                    </p>
                                                </div>
                                            ) : (
                                                filteredCeoNotifs.map((n) => {
                                                    const isPayment = n.type === 'center_payment';
                                                    const isCenter = n.type === 'new_center';
                                                    return (
                                                        <button
                                                            key={n.id}
                                                            type="button"
                                                            onClick={() => handleClickCeoNotif(n)}
                                                            className={cn(
                                                                'w-full text-left px-4 py-3 hover:bg-muted/60 transition-colors flex items-start gap-3 cursor-pointer',
                                                                !n.is_read && 'bg-brand-red/[0.04]'
                                                            )}
                                                        >
                                                            <div
                                                                className={cn(
                                                                    'w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5',
                                                                    isPayment
                                                                        ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-500'
                                                                        : isCenter
                                                                            ? 'bg-brand-red/10 border-brand-red/25 text-brand-red'
                                                                            : 'bg-muted border-border text-muted-foreground'
                                                                )}
                                                            >
                                                                {isPayment ? (
                                                                    <CreditCard className="w-4 h-4" />
                                                                ) : isCenter ? (
                                                                    <Building2 className="w-4 h-4" />
                                                                ) : (
                                                                    <Users className="w-4 h-4" />
                                                                )}
                                                            </div>
                                                            <div className="min-w-0 flex-1">
                                                                <div className="flex items-center justify-between gap-2">
                                                                    <p className="text-xs font-bold text-foreground truncate">
                                                                        {n.title}
                                                                    </p>
                                                                    <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                                                                        {formatRelativeTime(n.created_at)}
                                                                    </span>
                                                                </div>
                                                                <p className="text-[11px] text-muted-foreground mt-0.5 leading-snug">
                                                                    {n.content}
                                                                </p>
                                                            </div>
                                                            {!n.is_read && (
                                                                <span className="w-2 h-2 rounded-full bg-brand-red shrink-0 mt-2" />
                                                            )}
                                                        </button>
                                                    );
                                                })
                                            )}
                                        </div>
                                    </div>
                                </>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => refreshData(true)}
                            disabled={refreshing}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-xs font-bold text-foreground transition-colors disabled:opacity-50"
                        >
                            <RefreshCw className={cn('w-3.5 h-3.5', refreshing && 'animate-spin')} />
                            <span className="hidden sm:inline">Actualizar</span>
                        </button>

                        {/* Export CSV Dropdown */}
                        <div className="relative">
                            <button
                                type="button"
                                onClick={() => setShowExportMenu(v => !v)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-xs font-bold text-foreground transition-colors"
                            >
                                <Download className="w-3.5 h-3.5" />
                                <span>Exportar</span>
                                <ChevronDown className="w-3 h-3 text-muted-foreground" />
                            </button>
                            {showExportMenu && (
                                <>
                                    <div className="fixed inset-0 z-40" onClick={() => setShowExportMenu(false)} />
                                    <div className="absolute right-0 mt-1.5 w-44 rounded-xl bg-card border border-border shadow-xl py-1.5 z-50">
                                        <button
                                            type="button"
                                            onClick={() => handleExportCSV('centers')}
                                            className="w-full text-left px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                                        >
                                            Centros y Pros (CSV)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleExportCSV('users')}
                                            className="w-full text-left px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                                        >
                                            Atletas (CSV)
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleExportCSV('workouts')}
                                            className="w-full text-left px-3.5 py-2 text-xs font-semibold text-foreground hover:bg-muted transition-colors"
                                        >
                                            Entrenamientos (CSV)
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>

                        <button
                            type="button"
                            onClick={() => setIsBroadcasting(true)}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-xs font-bold text-foreground transition-colors"
                        >
                            <Megaphone className="w-3.5 h-3.5 text-brand-red" />
                            <span>Comunicado</span>
                        </button>

                        <Link
                            href="/dashboard/admin/ai-team"
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-red hover:bg-red-600 text-white text-xs font-bold transition-colors"
                        >
                            <Brain className="w-3.5 h-3.5" />
                            <span>Junta IA</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                    </div>
                </div>
            </header>

            <main className="max-w-[1600px] mx-auto px-4 sm:px-6 py-6 space-y-6">
                {/* ── 6 REAL EXECUTIVE KPIs ──────────────────────────────────── */}
                <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
                    <ExecutiveKpi
                        title="MRR Real"
                        value={`€${(rev?.mrr ?? 0).toLocaleString('es-ES', { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`}
                        sub={`ARR €${Math.round(rev?.arr ?? 0).toLocaleString('es-ES')} · ${rev?.payingOrgs ?? 0} pagando`}
                        icon={CreditCard}
                        accent
                    />
                    <ExecutiveKpi
                        title="Pipeline Pruebas"
                        value={`€${Math.round(rev?.pipelineTrialMrr ?? 0).toLocaleString('es-ES')}`}
                        sub={`${rev?.trialOrgs ?? 0} activas${(op?.expiringTrials.filter(t => t.daysLeft <= 7).length ?? 0) > 0 ? ` · ${op?.expiringTrials.filter(t => t.daysLeft <= 7).length} vencen pronto` : ''}`}
                        icon={Clock}
                        urgent={(op?.expiringTrials.filter(t => t.daysLeft <= 7).length ?? 0) > 0}
                        onClick={() => {
                            setActiveTab('centers');
                            setFilterPlan('trial');
                        }}
                    />
                    <ExecutiveKpi
                        title="Centros & Pros"
                        value={String(gr?.totalOrgs ?? centers.length)}
                        sub={`${gr?.centersCount ?? 0} centros · ${gr?.professionalsCount ?? 0} pros (+${gr?.newOrgs7d ?? 0} 7d)`}
                        icon={Building2}
                        onClick={() => {
                            setActiveTab('centers');
                            setFilterPlan('all');
                        }}
                    />
                    <ExecutiveKpi
                        title="Atletas"
                        value={String(gr?.totalUsers ?? users.length)}
                        sub={`${gr?.wau ?? 0} WAU · ${gr?.activationRatePct ?? 0}% activación (+${gr?.newUsers7d ?? 0} 7d)`}
                        icon={Users}
                        onClick={() => setActiveTab('users')}
                    />
                    <ExecutiveKpi
                        title="GMV Servicios"
                        value={`€${Math.round(rev?.servicesGmvTotal ?? 0).toLocaleString('es-ES')}`}
                        sub={`Comisión 10%: €${(rev?.platformCommissionTotal ?? 0).toFixed(2)}`}
                        icon={Wallet}
                    />
                    <ExecutiveKpi
                        title="Visitas (30d)"
                        value={(gr?.visits30d ?? 0).toLocaleString('es-ES')}
                        sub={`+${(gr?.visits7d ?? 0).toLocaleString('es-ES')} últimos 7d · ${(gr?.totalVisits ?? 0).toLocaleString('es-ES')} tot.`}
                        icon={Activity}
                    />
                </div>

                {/* ── NAVIGATION TABS ────────────────────────────────────────── */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                        {tabs.map(tab => {
                            const active = activeTab === tab.id;
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => {
                                        setActiveTab(tab.id);
                                        setConfirmDeleteKey(null);
                                    }}
                                    className={cn(
                                        'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition-colors border',
                                        active
                                            ? 'bg-brand-red text-white border-brand-red'
                                            : 'bg-card text-muted-foreground border-border hover:text-foreground hover:bg-muted/60'
                                    )}
                                >
                                    <span>{tab.label}</span>
                                    {typeof tab.count === 'number' && tab.count > 0 && (
                                        <span
                                            className={cn(
                                                'text-[10px] font-mono font-bold px-1.5 py-0.5 rounded',
                                                active
                                                    ? 'bg-white/20 text-white'
                                                    : tab.id === 'reports'
                                                    ? 'bg-brand-red/15 text-brand-red'
                                                    : 'bg-muted text-muted-foreground'
                                            )}
                                        >
                                            {tab.count}
                                        </span>
                                    )}
                                </button>
                            );
                        })}
                    </div>

                    {/* Contextual Search / Filter / Add */}
                    {(activeTab === 'centers' || activeTab === 'users') && (
                        <div className="flex items-center gap-2 w-full sm:w-auto">
                            <div className="relative flex-1 sm:w-56">
                                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                                <input
                                    type="text"
                                    placeholder={activeTab === 'centers' ? 'Buscar centro o ciudad...' : 'Buscar atleta o email...'}
                                    value={searchQuery}
                                    onChange={e => setSearchQuery(e.target.value)}
                                    className="w-full bg-card border border-border rounded-lg pl-8 pr-3 py-1.5 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-brand-red/50"
                                />
                            </div>
                            <select
                                value={filterPlan}
                                onChange={e => setFilterPlan(e.target.value)}
                                className="bg-card border border-border rounded-lg px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-brand-red/50"
                            >
                                <option value="all">Todos</option>
                                {activeTab === 'centers' ? (
                                    <>
                                        <option value="trial">En prueba</option>
                                        <option value="active">Pagando</option>
                                        <option value="free">Free</option>
                                        <option value="starter">Starter</option>
                                        <option value="pro">Pro</option>
                                        <option value="elite">Elite</option>
                                    </>
                                ) : (
                                    <>
                                        <option value="free">Free</option>
                                        <option value="premium">Premium</option>
                                        <option value="elite">Elite</option>
                                    </>
                                )}
                            </select>
                        </div>
                    )}

                    {activeTab === 'ads' && (
                        <button
                            type="button"
                            onClick={() => setIsCreatingAd(true)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-brand-red hover:bg-red-600 text-white text-xs font-bold transition-colors"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Nuevo anuncio</span>
                        </button>
                    )}
                </div>

                {/* ── MAIN WORKSPACE + RIGHT OPERATIONS RAIL ─────────────────── */}
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                    {/* LEFT MAIN COLUMN (8/12) */}
                    <div className="xl:col-span-8 space-y-6 min-w-0">
                        {/* TAB 1: RADAR CEO & JUNTA IA */}
                        {activeTab === 'radar' && (() => {
                            const nowMs = Date.now();
                            const dayMs = 24 * 60 * 60 * 1000;
                            const combinedSignups = [
                                ...users.map((u: any) => ({
                                    id: `u-${u.id}`,
                                    kind: 'athlete' as const,
                                    name: u.full_name || u.username || 'Atleta',
                                    subtitle: [u.username ? `@${u.username}` : null, u.email || null].filter(Boolean).join(' · '),
                                    meta: u.main_sport || 'Atleta',
                                    createdAt: u.created_at || '',
                                    href: u.username ? `/dashboard/profile/${u.username}` : null,
                                })),
                                ...centers.map((c: any) => ({
                                    id: `c-${c.id}`,
                                    kind: 'center' as const,
                                    name: c.name || 'Centro',
                                    subtitle: [[c.city, c.country].filter(Boolean).join(', ') || null, c.email || null].filter(Boolean).join(' · '),
                                    meta: `Plan ${(c.plan || 'free').toUpperCase()}`,
                                    createdAt: c.created_at || '',
                                    href: `/dashboard/gyms/${c.id}`,
                                })),
                            ]
                                .filter((item) => Boolean(item.createdAt))
                                .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

                            const last24hCount = combinedSignups.filter((i) => nowMs - new Date(i.createdAt).getTime() <= dayMs).length;
                            const last7dCount = combinedSignups.filter((i) => nowMs - new Date(i.createdAt).getTime() <= 7 * dayMs).length;
                            const visibleSignups = combinedSignups
                                .filter((i) => signupFilter === 'all' || i.kind === signupFilter)
                                .slice(0, 10);

                            return (
                            <>
                                {/* Altas Recientes en Tiempo Real (Atletas y Centros) */}
                                <section className="bg-card border border-border rounded-2xl p-5 space-y-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                        <div>
                                            <h2 className="text-xs font-heading font-black uppercase tracking-wider text-foreground flex items-center gap-2">
                                                <Users className="w-4 h-4 text-brand-red" />
                                                Altas Recientes (En Vivo)
                                            </h2>
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                {last24hCount} en las últimas 24h · {last7dCount} en los últimos 7 días · Alertas activas por email y campana.
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-1">
                                            {([
                                                { id: 'all', label: 'Todos' },
                                                { id: 'athlete', label: 'Atletas' },
                                                { id: 'center', label: 'Centros' },
                                            ] as const).map((f) => (
                                                <button
                                                    key={f.id}
                                                    type="button"
                                                    onClick={() => setSignupFilter(f.id)}
                                                    className={cn(
                                                        'px-2.5 py-1 rounded-md text-[10px] font-mono font-bold uppercase tracking-wider border transition-colors cursor-pointer',
                                                        signupFilter === f.id
                                                            ? 'bg-brand-red text-white border-brand-red'
                                                            : 'bg-muted/40 text-muted-foreground border-border hover:text-foreground'
                                                    )}
                                                >
                                                    {f.label}
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    {visibleSignups.length === 0 ? (
                                        <p className="text-xs text-muted-foreground py-6 text-center border border-dashed border-border rounded-xl">
                                            No hay altas registradas en esta categoría todavía.
                                        </p>
                                    ) : (
                                        <div className="divide-y divide-border border border-border rounded-xl overflow-hidden">
                                            {visibleSignups.map((item) => {
                                                const isNew24h = nowMs - new Date(item.createdAt).getTime() <= dayMs;
                                                const dateLabel = new Date(item.createdAt).toLocaleString('es-ES', {
                                                    day: '2-digit',
                                                    month: 'short',
                                                    hour: '2-digit',
                                                    minute: '2-digit',
                                                });
                                                return (
                                                    <div
                                                        key={item.id}
                                                        className={cn(
                                                            'px-4 py-3 bg-card hover:bg-muted/30 transition-colors flex items-center justify-between gap-3',
                                                            item.kind === 'center' && 'border-l-2 border-l-brand-red'
                                                        )}
                                                    >
                                                        <div className="min-w-0 flex items-center gap-3">
                                                            <div className="w-8 h-8 rounded-lg bg-muted border border-border flex items-center justify-center shrink-0">
                                                                {item.kind === 'center' ? (
                                                                    <Building2 className="w-4 h-4 text-brand-red" />
                                                                ) : (
                                                                    <Users className="w-4 h-4 text-muted-foreground" />
                                                                )}
                                                            </div>
                                                            <div className="min-w-0">
                                                                <div className="flex items-center gap-2 flex-wrap">
                                                                    <span className="text-sm font-bold text-foreground truncate">
                                                                        {item.name}
                                                                    </span>
                                                                    <span className={cn(
                                                                        'text-[9px] font-mono font-bold uppercase tracking-wider px-1.5 py-0.5 rounded border',
                                                                        item.kind === 'center'
                                                                            ? 'border-brand-red/40 text-brand-red bg-brand-red/5'
                                                                            : 'border-border text-muted-foreground bg-muted/40'
                                                                    )}>
                                                                        {item.kind === 'center' ? 'CENTRO' : 'ATLETA'}
                                                                    </span>
                                                                    {isNew24h && (
                                                                        <span className="text-[9px] font-mono font-bold uppercase tracking-wider text-brand-red">
                                                                            NUEVO
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <p className="text-[11px] text-muted-foreground truncate mt-0.5">
                                                                    {item.subtitle || item.meta}
                                                                </p>
                                                            </div>
                                                        </div>

                                                        <div className="flex items-center gap-3 shrink-0">
                                                            <div className="text-right hidden sm:block">
                                                                <div className="text-[10px] font-mono font-bold text-foreground">
                                                                    {item.meta}
                                                                </div>
                                                                <div className="text-[10px] font-mono text-muted-foreground">
                                                                    {dateLabel}
                                                                </div>
                                                            </div>
                                                            {item.href && (
                                                                <Link
                                                                    href={item.href}
                                                                    className="p-2 rounded-lg border border-border bg-muted/30 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
                                                                    title="Abrir ficha"
                                                                >
                                                                    <ExternalLink className="w-3.5 h-3.5" />
                                                                </Link>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}
                                </section>

                                {/* Real-Time Growth & Revenue Opportunities */}
                                <section className="bg-card border border-border rounded-2xl p-5 space-y-4">
                                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                        <div>
                                            <h2 className="text-xs font-heading font-black uppercase tracking-wider text-foreground flex items-center gap-2">
                                                <TrendingUp className="w-4 h-4 text-brand-red" />
                                                Palancas de Crecimiento Hoy
                                            </h2>
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                Priorizadas automáticamente sobre tus datos reales de ingresos, pruebas y retención.
                                            </p>
                                        </div>
                                        <span className="text-[10px] font-mono text-muted-foreground">
                                            {snapshot?.opportunities.length ?? 0} acciones clave
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                        {(snapshot?.opportunities ?? []).map(opp => (
                                            <div
                                                key={opp.id}
                                                className={cn(
                                                    'p-4 rounded-xl bg-muted/30 border border-border flex flex-col justify-between gap-3',
                                                    opp.priority === 'alta' && 'border-l-2 border-l-brand-red'
                                                )}
                                            >
                                                <div className="space-y-1.5">
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-card border border-border text-muted-foreground">
                                                            {AGENT_BADGE_LABELS[opp.agent]}
                                                        </span>
                                                        <span className="text-[10px] font-mono font-bold text-emerald-600 dark:text-emerald-400">
                                                            {opp.impactLabel}
                                                        </span>
                                                    </div>
                                                    <h3 className="text-sm font-bold text-foreground leading-snug">
                                                        {opp.title}
                                                    </h3>
                                                    <p className="text-xs text-muted-foreground leading-relaxed">
                                                        {opp.detail}
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-2 pt-1">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpportunityAction(opp)}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-foreground text-background hover:opacity-90 text-xs font-bold transition-opacity"
                                                    >
                                                        <span>{opp.actionLabel}</span>
                                                        <ArrowUpRight className="w-3.5 h-3.5" />
                                                    </button>
                                                    {opp.agentPrompt && opp.actionType !== 'ask_agent' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setAgentPromptHandoff({
                                                                    agentId: opp.agent,
                                                                    text: opp.agentPrompt!,
                                                                    nonce: Date.now(),
                                                                });
                                                                const el = document.getElementById('ceo-ai-board');
                                                                el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                                                            }}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-card border border-border hover:border-brand-red/40 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
                                                        >
                                                            <Brain className="w-3.5 h-3.5 text-brand-red" />
                                                            <span>Pedir guion</span>
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </section>

                                {/* Expiring Trials Pipeline (only when trials exist) */}
                                {(op?.expiringTrials.length ?? 0) > 0 && (
                                    <section className="bg-card border border-border border-l-2 border-l-brand-red rounded-2xl overflow-hidden">
                                        <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                                            <div className="flex items-center gap-2">
                                                <AlertTriangle className="w-4 h-4 text-brand-red" />
                                                <h2 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">
                                                    Pruebas por vencer (próximos 14 días)
                                                </h2>
                                            </div>
                                            <span className="text-[10px] font-mono font-bold text-brand-red">
                                                €{op!.expiringTrials.reduce((s, t) => s + t.potentialMrr, 0)}/mes en juego
                                            </span>
                                        </div>
                                        <div className="divide-y divide-border">
                                            {op!.expiringTrials.map(trial => {
                                                const fullOrg = centers.find(c => c.id === trial.id);
                                                return (
                                                    <div key={trial.id} className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-muted/30 transition-colors">
                                                        <div className="min-w-0">
                                                            <p className="text-sm font-bold text-foreground truncate">{trial.name}</p>
                                                            <p className="text-xs text-muted-foreground">
                                                                {trial.isPro ? 'Profesional' : 'Centro'} · Plan {trial.plan.toUpperCase()} · {trial.city || 'Sin ciudad'}
                                                            </p>
                                                        </div>
                                                        <div className="flex items-center gap-3 shrink-0">
                                                            <div className="text-right">
                                                                <p className={cn('text-xs font-mono font-bold', trial.daysLeft <= 3 ? 'text-brand-red' : 'text-amber-600 dark:text-amber-400')}>
                                                                    {trial.daysLeft <= 0 ? 'Vencida' : `${trial.daysLeft}d restantes`}
                                                                </p>
                                                                <p className="text-[11px] font-mono text-muted-foreground">€{trial.potentialMrr}/mes</p>
                                                            </div>
                                                            {fullOrg && (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setEditingCenter(fullOrg)}
                                                                    className="px-2.5 py-1.5 rounded-lg bg-muted hover:bg-brand-red hover:text-white text-xs font-bold text-foreground transition-colors"
                                                                >
                                                                    Gestionar
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </section>
                                )}

                                {/* Inline AI Board (5 C-Level Agents connected to real data) */}
                                <section id="ceo-ai-board" className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div>
                                            <h2 className="text-xs font-heading font-black uppercase tracking-wider text-foreground flex items-center gap-2">
                                                <Brain className="w-4 h-4 text-brand-red" />
                                                Junta Directiva IA en Tiempo Real
                                            </h2>
                                            <p className="text-xs text-muted-foreground mt-0.5">
                                                Consulta directamente a tu CEO, CFO, CMO, COO o CTO con el estado real de RivalFit.
                                            </p>
                                        </div>
                                    </div>
                                    <AITeamDashboard
                                        embedded
                                        externalPrompt={agentPromptHandoff}
                                    />
                                </section>
                            </>
                            );
                        })()}

                        {activeTab === 'content' && (
                            <OfficialContentHub onToast={showToast} onBroadcast={() => setIsBroadcasting(true)} />
                        )}

                        {/* TAB: CORREOS / EMAIL CAMPAIGNS */}
                        {activeTab === 'emails' && (
                            <EmailCampaignHub onToast={showToast} />
                        )}

                        {/* TAB 2: CENTERS & PROFESSIONALS */}
                        {activeTab === 'centers' && (
                            <div className="bg-card border border-border rounded-2xl overflow-hidden">
                                <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                                    <h2 className="text-xs font-heading font-black uppercase tracking-wider text-foreground flex items-center gap-2">
                                        <Building2 className="w-4 h-4 text-brand-red" />
                                        Centros y Profesionales
                                    </h2>
                                    <span className="text-[11px] font-mono text-muted-foreground">
                                        {filteredCenters.length} registros
                                    </span>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-border text-[10px] font-mono uppercase tracking-wider text-muted-foreground bg-muted/30">
                                                <th className="py-3 px-4">Organización</th>
                                                <th className="py-3 px-4">Plan / Estado</th>
                                                <th className="py-3 px-4 hidden sm:table-cell">Stripe</th>
                                                <th className="py-3 px-4 text-right">Acciones</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border text-sm">
                                            {filteredCenters.map(center => (
                                                <tr key={center.id} className="hover:bg-muted/30 transition-colors">
                                                    <td className="py-3.5 px-4">
                                                        <p className="font-bold text-foreground">{center.name}</p>
                                                        <p className="text-xs text-muted-foreground">
                                                            {[center.city, center.country].filter(Boolean).join(', ') || 'Sin ubicación'}
                                                        </p>
                                                    </td>
                                                    <td className="py-3.5 px-4">
                                                        <PlanBadge
                                                            plan={center.plan || 'free'}
                                                            type="center"
                                                            subscriptionStatus={center.subscription_status}
                                                            trialEndsAt={center.trial_ends_at}
                                                        />
                                                    </td>
                                                    <td className="py-3.5 px-4 hidden sm:table-cell">
                                                        <span className={cn(
                                                            'text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border',
                                                            center.stripe_onboarding_complete
                                                                ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                                                : 'bg-muted text-muted-foreground border-border'
                                                        )}>
                                                            {center.stripe_onboarding_complete ? 'Activo' : 'Pendiente'}
                                                        </span>
                                                    </td>
                                                    <td className="py-3.5 px-4 text-right">
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingCenter(center)}
                                                            aria-label={`Editar ${center.name}`}
                                                            className="p-2 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                                                        >
                                                            <MoreHorizontal className="w-4 h-4" />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                            {filteredCenters.length === 0 && (
                                                <tr>
                                                    <td colSpan={4} className="py-10 text-center text-xs text-muted-foreground">
                                                        No hay centros o profesionales que coincidan con el filtro.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* TAB 3: ATHLETES */}
                        {activeTab === 'users' && (
                            <div className="bg-card border border-border rounded-2xl overflow-hidden">
                                <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                                    <h2 className="text-xs font-heading font-black uppercase tracking-wider text-foreground flex items-center gap-2">
                                        <Users className="w-4 h-4 text-brand-red" />
                                        Atletas Registrados
                                    </h2>
                                    <span className="text-[11px] font-mono text-muted-foreground">
                                        {filteredUsers.length} mostrados
                                    </span>
                                </div>
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left border-collapse">
                                        <thead>
                                            <tr className="border-b border-border text-[10px] font-mono uppercase tracking-wider text-muted-foreground bg-muted/30">
                                                <th className="py-3 px-4">Atleta</th>
                                                <th className="py-3 px-4">Plan</th>
                                                <th className="py-3 px-4 hidden sm:table-cell">Nivel / XP</th>
                                                <th className="py-3 px-4 text-right">Acciones</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-border text-sm">
                                            {filteredUsers.map(u => {
                                                const delKey = `user-${u.id}`;
                                                return (
                                                    <tr key={u.id} className="hover:bg-muted/30 transition-colors">
                                                        <td className="py-3.5 px-4">
                                                            <div className="flex items-center gap-2.5">
                                                                {u.avatar_url ? (
                                                                    <img src={u.avatar_url} alt="" className="w-8 h-8 rounded-lg object-cover border border-border shrink-0" />
                                                                ) : (
                                                                    <div className="w-8 h-8 rounded-lg bg-muted border border-border flex items-center justify-center text-xs font-bold text-foreground shrink-0">
                                                                        {(u.full_name || u.username || 'A')[0]}
                                                                    </div>
                                                                )}
                                                                <div className="min-w-0">
                                                                    <p className="font-bold text-foreground truncate">{u.full_name || 'Sin nombre'}</p>
                                                                    <p className="text-xs text-muted-foreground truncate">@{u.username || 'sin-usuario'}</p>
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="py-3.5 px-4">
                                                            <PlanBadge plan={u.subscription_tier || 'free'} type="user" />
                                                        </td>
                                                        <td className="py-3.5 px-4 hidden sm:table-cell font-mono text-xs text-muted-foreground">
                                                            Nv. {u.level || 1} · {u.xp_points || 0} XP
                                                        </td>
                                                        <td className="py-3.5 px-4 text-right">
                                                            {confirmDeleteKey === delKey ? (
                                                                <div className="inline-flex items-center gap-1.5">
                                                                    <button
                                                                        type="button"
                                                                        disabled={deletingUserId !== null}
                                                                        onClick={async () => {
                                                                            setDeletingUserId(u.id);
                                                                            try {
                                                                                await deleteUser(u.id);
                                                                                // Quitar la fila ya: recargar todo el panel tarda varios segundos (RF-071)
                                                                                setUsers(prev => prev.filter(x => x.id !== u.id));
                                                                                setConfirmDeleteKey(null);
                                                                                showToast('Usuario eliminado');
                                                                                refreshData(false);
                                                                            } catch (err: any) {
                                                                                showToast(`Error: ${err.message}`);
                                                                            } finally {
                                                                                setDeletingUserId(null);
                                                                            }
                                                                        }}
                                                                        className="px-2 py-1 rounded bg-brand-red text-white text-[11px] font-bold disabled:opacity-60 disabled:cursor-wait"
                                                                    >
                                                                        {deletingUserId === u.id ? 'Eliminando…' : 'Eliminar'}
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        disabled={deletingUserId === u.id}
                                                                        onClick={() => setConfirmDeleteKey(null)}
                                                                        className="px-2 py-1 rounded bg-muted text-muted-foreground text-[11px] font-bold disabled:opacity-40"
                                                                    >
                                                                        Cancelar
                                                                    </button>
                                                                </div>
                                                            ) : (
                                                                <div className="inline-flex items-center gap-1">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setEditingUser(u)}
                                                                        aria-label="Editar atleta"
                                                                        className="p-2 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                                                                    >
                                                                        <Edit2 className="w-4 h-4" />
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setConfirmDeleteKey(delKey)}
                                                                        aria-label="Eliminar atleta"
                                                                        className="p-2 hover:bg-brand-red/10 rounded-lg text-muted-foreground hover:text-brand-red transition-colors"
                                                                    >
                                                                        <Trash2 className="w-4 h-4" />
                                                                    </button>
                                                                </div>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                            {filteredUsers.length === 0 && (
                                                <tr>
                                                    <td colSpan={4} className="py-10 text-center text-xs text-muted-foreground">
                                                        No hay atletas que coincidan con la búsqueda.
                                                    </td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}

                        {/* TAB 4: INTELLIGENCE & VIEW ANALYTICS */}
                        {activeTab === 'analytics' && (
                            <div className="space-y-4">
                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => setAnalyticsSubTab('intelligence')}
                                        className={cn(
                                            'px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors',
                                            analyticsSubTab === 'intelligence'
                                                ? 'bg-foreground text-background border-foreground'
                                                : 'bg-card text-muted-foreground border-border hover:text-foreground'
                                        )}
                                    >
                                        Actividad & Churn
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setAnalyticsSubTab('views')}
                                        className={cn(
                                            'px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors',
                                            analyticsSubTab === 'views'
                                                ? 'bg-foreground text-background border-foreground'
                                                : 'bg-card text-muted-foreground border-border hover:text-foreground'
                                        )}
                                    >
                                        Visitas & Contenido
                                    </button>
                                </div>
                                {analyticsSubTab === 'intelligence' ? (
                                    <ManagementIntelligence
                                        onSendIncentive={() => setIsBroadcasting(true)}
                                    />
                                ) : (
                                    <ViewAnalytics />
                                )}
                            </div>
                        )}

                        {/* TAB 5: PLANS (Single Source of Truth — synced with lib/pricing.ts + Stripe) */}
                        {activeTab === 'plans' && (() => {
                            const centerCatalog = Object.values(CENTER_PLANS);
                            const athleteCatalog = Object.values(ATHLETE_PLANS);
                            const countCentersOnPlan = (planId: string) =>
                                centers.filter((c: any) => {
                                    const p = String(c.plan || 'free').toLowerCase();
                                    if (planId === 'elite') return p === 'elite' || p === 'enterprise';
                                    if (planId === 'pro') return p === 'pro' || p === 'pt_pro';
                                    return p === planId;
                                }).length;
                            const countAthletesOnPlan = (planId: string) =>
                                users.filter((u: any) => String(u.subscription_tier || u.plan || 'free').toLowerCase() === planId).length;

                            return (
                                <div className="space-y-5">
                                    {/* Centros & Boxes */}
                                    <div className="bg-card border border-border rounded-2xl overflow-hidden">
                                        <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
                                            <div>
                                                <h2 className="text-xs font-heading font-black uppercase tracking-wider text-foreground flex items-center gap-2">
                                                    <Building2 className="w-4 h-4 text-brand-red" />
                                                    Planes de Centros &amp; Boxes (Stripe Live)
                                                </h2>
                                                <p className="text-[11px] text-muted-foreground mt-0.5">
                                                    Sincronizados con el checkout real de Stripe y la matriz de permisos.
                                                </p>
                                            </div>
                                            <a
                                                href="https://dashboard.stripe.com/products"
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-muted/40 hover:bg-muted text-[11px] font-mono font-bold text-foreground transition-colors"
                                            >
                                                <span>Stripe Products</span>
                                                <ExternalLink className="w-3 h-3" />
                                            </a>
                                        </div>
                                        <div className="divide-y divide-border">
                                            {centerCatalog.map((plan) => {
                                                const activeCount = countCentersOnPlan(plan.id);
                                                const annualPrice = 'annualUSD' in plan ? plan.annualUSD : 0;
                                                const priceId = plan.stripePriceId;
                                                return (
                                                    <div key={plan.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/30 transition-colors">
                                                        <div className="min-w-0 space-y-1">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <p className="font-bold text-foreground">{plan.name} (Centro)</p>
                                                                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-muted border border-border text-muted-foreground">
                                                                    {activeCount} {activeCount === 1 ? 'centro' : 'centros'}
                                                                </span>
                                                                {priceId ? (
                                                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-border text-foreground bg-card">
                                                                        Stripe: {priceId.slice(0, 14)}…
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-border text-muted-foreground">
                                                                        Sin cobro
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs text-muted-foreground">
                                                                {plan.features.slice(0, 4).join(' · ')}
                                                            </p>
                                                        </div>
                                                        <div className="text-left sm:text-right shrink-0">
                                                            <div className="font-mono font-black text-lg text-foreground tabular-nums">
                                                                {plan.monthlyUSD === 0 ? 'Gratis' : `$${plan.monthlyUSD}/mes`}
                                                            </div>
                                                            {annualPrice > 0 && (
                                                                <div className="text-[10px] font-mono text-muted-foreground tabular-nums">
                                                                    Anual: ${annualPrice}/año
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    {/* Atletas Individuales */}
                                    <div className="bg-card border border-border rounded-2xl overflow-hidden">
                                        <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                                            <h2 className="text-xs font-heading font-black uppercase tracking-wider text-foreground flex items-center gap-2">
                                                <Users className="w-4 h-4 text-brand-red" />
                                                Planes de Atletas (Stripe Live)
                                            </h2>
                                            <span className="text-[11px] font-mono text-muted-foreground">{athleteCatalog.length} niveles</span>
                                        </div>
                                        <div className="divide-y divide-border">
                                            {athleteCatalog.map((plan) => {
                                                const activeCount = countAthletesOnPlan(plan.id);
                                                const priceId = plan.stripePriceId;
                                                return (
                                                    <div key={plan.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/30 transition-colors">
                                                        <div className="min-w-0 space-y-1">
                                                            <div className="flex items-center gap-2 flex-wrap">
                                                                <p className="font-bold text-foreground">{plan.name} (Atleta)</p>
                                                                <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-muted border border-border text-muted-foreground">
                                                                    {activeCount} {activeCount === 1 ? 'atleta' : 'atletas'}
                                                                </span>
                                                                {priceId ? (
                                                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-border text-foreground bg-card">
                                                                        Stripe: {priceId.slice(0, 14)}…
                                                                    </span>
                                                                ) : (
                                                                    <span className="text-[10px] font-mono px-2 py-0.5 rounded border border-border text-muted-foreground">
                                                                        Sin cobro
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <p className="text-xs text-muted-foreground">
                                                                {plan.features.slice(0, 4).join(' · ')}
                                                            </p>
                                                        </div>
                                                        <div className="text-left sm:text-right shrink-0">
                                                            <div className="font-mono font-black text-lg text-foreground tabular-nums">
                                                                {plan.monthlyUSD === 0 ? 'Gratis' : `$${plan.monthlyUSD.toFixed(2)}/mes`}
                                                            </div>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            );
                        })()}

                        {/* TAB 6: ADS */}
                        {activeTab === 'ads' && (
                            <div className="space-y-5">
                                {/* Global metrics strip */}
                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                    {[
                                        {
                                            label: 'Impresiones',
                                            value: ads.reduce((s, a) => s + Number(a.views_count || 0), 0).toLocaleString(),
                                        },
                                        {
                                            label: 'Clics totales',
                                            value: ads.reduce((s, a) => s + Number(a.clicks_count || 0), 0).toLocaleString(),
                                        },
                                        {
                                            label: 'CTR Global',
                                            value: `${op?.adCtrPct ?? 0}%`,
                                        },
                                        {
                                            label: 'Activas / Total',
                                            value: `${ads.filter(a => a.is_active).length} / ${ads.length}`,
                                        },
                                    ].map(m => (
                                        <div key={m.label} className="bg-card border border-border rounded-xl p-4">
                                            <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">{m.label}</p>
                                            <p className="text-2xl font-heading font-black text-foreground mt-1">{m.value}</p>
                                        </div>
                                    ))}
                                </div>

                                {/* Campaign cards grid */}
                                {ads.length > 0 ? (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                                        {ads.map(ad => {
                                            const delKey = `ad-${ad.id}`;
                                            const views = Number(ad.views_count || 0);
                                            const clicks = Number(ad.clicks_count || 0);
                                            const ctr = views > 0 ? (clicks / views) * 100 : 0;
                                            const ctrDisplay = ctr.toFixed(1);
                                            const ctrBar = Math.min(ctr * 50, 100); // 2% CTR = full bar
                                            const daysLeft = ad.expires_at
                                                ? Math.max(0, Math.ceil((new Date(ad.expires_at).getTime() - Date.now()) / 86_400_000))
                                                : null;
                                            return (
                                                <div key={ad.id} className="bg-card border border-border rounded-2xl overflow-hidden flex flex-col hover:border-brand-red/30 transition-colors">
                                                    {/* Creative */}
                                                    <div className="relative aspect-video bg-muted overflow-hidden">
                                                        {ad.image_url ? (
                                                            // eslint-disable-next-line @next/next/no-img-element
                                                            <img src={ad.image_url} alt={ad.title} className="w-full h-full object-cover" />
                                                        ) : (
                                                            <div className="w-full h-full flex items-center justify-center">
                                                                <ImageIcon className="w-10 h-10 text-muted-foreground/25" />
                                                            </div>
                                                        )}
                                                        {/* Status pill */}
                                                        <div className={cn(
                                                            'absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold backdrop-blur-sm border',
                                                            ad.is_active
                                                                ? 'bg-zinc-950/85 border-emerald-500/40 text-emerald-400'
                                                                : 'bg-zinc-950/85 border-zinc-700/50 text-zinc-400'
                                                        )}>
                                                            <span className={cn('w-1.5 h-1.5 rounded-full', ad.is_active ? 'bg-emerald-400 animate-pulse' : 'bg-zinc-500')} />
                                                            {ad.is_active ? 'ACTIVO' : 'PAUSADO'}
                                                        </div>
                                                        {/* Days remaining */}
                                                        {daysLeft !== null && (
                                                            <div className={cn(
                                                                'absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold backdrop-blur-sm border',
                                                                daysLeft <= 3
                                                                    ? 'bg-zinc-950/85 border-brand-red/40 text-brand-red'
                                                                    : 'bg-zinc-950/60 border-zinc-700/50 text-zinc-400'
                                                            )}>
                                                                {daysLeft === 0 ? 'VENCE HOY' : `${daysLeft}d`}
                                                            </div>
                                                        )}
                                                    </div>

                                                    {/* Body */}
                                                    <div className="p-4 flex-1 flex flex-col gap-3">
                                                        <div>
                                                            <h3 className="font-heading font-black text-sm text-foreground uppercase tracking-tight leading-tight">{ad.title}</h3>
                                                            {ad.description && (
                                                                <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{ad.description}</p>
                                                            )}
                                                        </div>

                                                        {/* Metrics grid */}
                                                        <div className="grid grid-cols-3 gap-2 text-center">
                                                            {[
                                                                { label: 'Impresiones', val: views.toLocaleString() },
                                                                { label: 'Clics', val: clicks.toLocaleString() },
                                                                { label: 'CTR', val: `${ctrDisplay}%`, color: ctr >= 2 ? 'text-emerald-500' : ctr >= 1 ? 'text-amber-500' : '' },
                                                            ].map(m => (
                                                                <div key={m.label} className="bg-muted/40 rounded-lg p-2">
                                                                    <p className="text-[9px] font-mono uppercase text-muted-foreground">{m.label}</p>
                                                                    <p className={cn('text-sm font-black text-foreground mt-0.5', m.color)}>{m.val}</p>
                                                                </div>
                                                            ))}
                                                        </div>

                                                        {/* CTR bar */}
                                                        <div className="space-y-1">
                                                            <div className="flex items-center justify-between text-[9px] font-mono text-muted-foreground">
                                                                <span>Rendimiento</span>
                                                                <span>objetivo 2%</span>
                                                            </div>
                                                            <div className="h-1.5 bg-muted rounded-full overflow-hidden">
                                                                <div
                                                                    className={cn('h-full rounded-full transition-all duration-500', ctr >= 2 ? 'bg-emerald-500' : ctr >= 1 ? 'bg-amber-500' : 'bg-brand-red/60')}
                                                                    style={{ width: `${ctrBar}%` }}
                                                                />
                                                            </div>
                                                        </div>

                                                        {/* Destination */}
                                                        {ad.link_url && (
                                                            <p className="text-[10px] font-mono text-muted-foreground truncate bg-muted/30 border border-border rounded-lg px-2.5 py-1.5">
                                                                → {ad.link_url}
                                                            </p>
                                                        )}
                                                    </div>

                                                    {/* Actions footer */}
                                                    <div className="px-4 py-3 border-t border-border flex items-center justify-between gap-2 bg-muted/20">
                                                        <button
                                                            type="button"
                                                            onClick={async () => {
                                                                await toggleAd(ad.id, ad.is_active);
                                                                await refreshData(false);
                                                                showToast(ad.is_active ? 'Anuncio pausado' : 'Anuncio activado');
                                                            }}
                                                            className={cn(
                                                                'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-bold border transition-colors',
                                                                ad.is_active
                                                                    ? 'border-amber-500/30 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10'
                                                                    : 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10'
                                                            )}
                                                        >
                                                            {ad.is_active ? <><ZapOff className="w-3.5 h-3.5" /> Pausar</> : <><Zap className="w-3.5 h-3.5" /> Activar</>}
                                                        </button>
                                                        <div className="flex items-center gap-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => setEditingAd(ad)}
                                                                className="p-2 hover:bg-muted rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                                                                title="Editar"
                                                            >
                                                                <Edit2 className="w-3.5 h-3.5" />
                                                            </button>
                                                            {confirmDeleteKey === delKey ? (
                                                                <div className="flex items-center gap-1">
                                                                    <button
                                                                        type="button"
                                                                        onClick={async () => {
                                                                            await deleteAd(ad.id);
                                                                            setConfirmDeleteKey(null);
                                                                            await refreshData(false);
                                                                            showToast('Anuncio eliminado');
                                                                        }}
                                                                        className="px-2 py-1 rounded-lg bg-brand-red text-white text-[11px] font-bold"
                                                                    >
                                                                        Eliminar
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setConfirmDeleteKey(null)}
                                                                        className="px-2 py-1 rounded-lg bg-muted text-muted-foreground text-[11px] font-bold"
                                                                    >
                                                                        No
                                                                    </button>
                                                                </div>
                                                            ) : (
                                                                <button
                                                                    type="button"
                                                                    onClick={() => setConfirmDeleteKey(delKey)}
                                                                    className="p-2 hover:bg-brand-red/10 rounded-lg text-muted-foreground hover:text-brand-red transition-colors"
                                                                    title="Eliminar"
                                                                >
                                                                    <Trash2 className="w-3.5 h-3.5" />
                                                                </button>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                ) : (
                                    <div className="bg-card border border-dashed border-border rounded-2xl p-16 flex flex-col items-center gap-4 text-center">
                                        <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
                                            <Megaphone className="w-7 h-7 text-muted-foreground/40" />
                                        </div>
                                        <div>
                                            <p className="text-sm font-bold text-foreground">Sin campañas creadas</p>
                                            <p className="text-xs text-muted-foreground mt-1">Crea tu primera campaña para mostrarla a atletas con plan gratuito.</p>
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => setIsCreatingAd(true)}
                                            className="px-4 py-2 rounded-xl bg-brand-red text-white text-xs font-bold hover:bg-red-600 transition-colors"
                                        >
                                            + Nueva Campaña
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* TAB 7: MODERATION REPORTS (FIXED FIELD MAPPING) */}
                        {activeTab === 'reports' && (
                            <div className="bg-card border border-border rounded-2xl overflow-hidden">
                                <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                                    <h2 className="text-xs font-heading font-black uppercase tracking-wider text-foreground flex items-center gap-2">
                                        <Flag className="w-4 h-4 text-brand-red" />
                                        Reportes de Moderación
                                    </h2>
                                    <span className="text-[11px] font-mono text-muted-foreground">
                                        {reports.length} totales
                                    </span>
                                </div>
                                <div className="divide-y divide-border">
                                    {reports.map(report => {
                                        const delKey = `report-${report.id}`;
                                        const reporterName = report.user?.full_name || report.user?.username || 'Usuario';
                                        const targetLabel = report.target?.content || report.target?.full_name || report.target_type || 'Contenido';
                                        return (
                                            <div key={report.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/30 transition-colors">
                                                <div className="min-w-0 space-y-1">
                                                    <div className="flex items-center gap-2 flex-wrap">
                                                        <span className={cn(
                                                            'text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded border',
                                                            report.status === 'pending'
                                                                ? 'bg-brand-red/10 text-brand-red border-brand-red/25'
                                                                : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                                        )}>
                                                            {report.status === 'pending' ? 'Pendiente' : 'Revisado'}
                                                        </span>
                                                        <span className="text-xs font-bold text-foreground">{report.reason || 'Reporte de comunidad'}</span>
                                                    </div>
                                                    <p className="text-xs text-muted-foreground truncate">
                                                        Reportado por <strong className="text-foreground">{reporterName}</strong> · Objetivo: {String(targetLabel).slice(0, 70)}
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-2 shrink-0">
                                                    <button
                                                        type="button"
                                                        onClick={() => setReviewingReport(report)}
                                                        className="px-3 py-1.5 rounded-lg bg-foreground text-background text-xs font-bold hover:opacity-90 transition-opacity"
                                                    >
                                                        Revisar
                                                    </button>
                                                    {confirmDeleteKey === delKey ? (
                                                        <button
                                                            type="button"
                                                            onClick={async () => {
                                                                await deleteModerationReport(report.id);
                                                                setConfirmDeleteKey(null);
                                                                await refreshData(false);
                                                                showToast('Reporte eliminado');
                                                            }}
                                                            className="px-2 py-1.5 rounded-lg bg-brand-red text-white text-xs font-bold"
                                                        >
                                                            Confirmar
                                                        </button>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => setConfirmDeleteKey(delKey)}
                                                            aria-label="Eliminar reporte"
                                                            className="p-2 hover:bg-brand-red/10 rounded-lg text-muted-foreground hover:text-brand-red transition-colors"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        );
                                    })}
                                    {reports.length === 0 && (
                                        <p className="py-10 text-center text-xs text-muted-foreground">No hay reportes de moderación pendientes.</p>
                                    )}
                                </div>
                            </div>
                        )}

                        {/* TAB 8: SYSTEM & FINANCE */}
                        {activeTab === 'system' && (
                            <div className="space-y-4">
                                <div className="flex flex-wrap items-center gap-2">
                                    {[
                                        { id: 'terminal' as const, label: 'Actividad en vivo', icon: TerminalIcon },
                                        { id: 'audit' as const, label: 'Auditoría', icon: Shield },
                                        { id: 'finance' as const, label: 'Finanzas & Ventas', icon: BarChart3 },
                                    ].map(sub => {
                                        const Icon = sub.icon;
                                        return (
                                            <button
                                                key={sub.id}
                                                type="button"
                                                onClick={() => setSystemSubTab(sub.id)}
                                                className={cn(
                                                    'inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors',
                                                    systemSubTab === sub.id
                                                        ? 'bg-foreground text-background border-foreground'
                                                        : 'bg-card text-muted-foreground border-border hover:text-foreground'
                                                )}
                                            >
                                                <Icon className="w-3.5 h-3.5" />
                                                <span>{sub.label}</span>
                                            </button>
                                        );
                                    })}
                                </div>

                                {systemSubTab === 'terminal' && (
                                    <div className="bg-card border border-border rounded-2xl overflow-hidden">
                                        <TerminalActivity activities={systemActivity} />
                                    </div>
                                )}

                                {systemSubTab === 'audit' && (
                                    <div className="bg-card border border-border rounded-2xl overflow-hidden">
                                        <div className="px-5 py-3.5 border-b border-border">
                                            <h3 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">
                                                Registro de Auditoría Administrativa
                                            </h3>
                                        </div>
                                        <div className="divide-y divide-border text-xs">
                                            {auditLogs.map((log: any) => (
                                                <div key={log.id} className="px-5 py-3 flex items-center justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <p className="font-mono font-bold text-foreground">{log.action_type}</p>
                                                        <p className="text-muted-foreground truncate">
                                                            {log.target_type} · {log.target_id}
                                                        </p>
                                                    </div>
                                                    <span className="font-mono text-muted-foreground shrink-0">
                                                        {new Date(log.created_at).toLocaleString('es-ES', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                                    </span>
                                                </div>
                                            ))}
                                            {auditLogs.length === 0 && (
                                                <p className="py-10 text-center text-muted-foreground">Sin registros de auditoría.</p>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {systemSubTab === 'finance' && (
                                    <div className="bg-card border border-border rounded-2xl overflow-hidden">
                                        <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                                            <h3 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">
                                                Ventas Recientes & Movimientos
                                            </h3>
                                            <span className="text-[11px] font-mono text-muted-foreground">
                                                {(financeData.sales?.length || 0)} registros
                                            </span>
                                        </div>
                                        <div className="divide-y divide-border text-xs">
                                            {(financeData.sales || []).map((sale: any) => (
                                                <div key={sale.id} className="px-5 py-3 flex items-center justify-between gap-3">
                                                    <div className="min-w-0">
                                                        <p className="font-bold text-foreground truncate">{sale.description || sale.concept || 'Venta registrada'}</p>
                                                        <p className="text-muted-foreground font-mono">
                                                            {new Date(sale.created_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}
                                                        </p>
                                                    </div>
                                                    <span className="font-mono font-black text-emerald-600 dark:text-emerald-400 shrink-0">
                                                        €{Number(sale.total_amount || sale.amount || 0).toFixed(2)}
                                                    </span>
                                                </div>
                                            ))}
                                            {(financeData.sales || []).length === 0 && (
                                                <p className="py-10 text-center text-muted-foreground">Sin ventas registradas todavía.</p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* RIGHT OPERATIONS RAIL (4/12) */}
                    <div className="xl:col-span-4 space-y-5">
                        {/* REAL 14-DAY ACTIVITY & GROWTH CHART */}
                        <div className="bg-card border border-border rounded-2xl p-5 space-y-4">
                            <div className="flex items-start justify-between gap-2">
                                <div>
                                    <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                                        Crecimiento real (30d)
                                    </p>
                                    <div className="flex items-baseline gap-2 mt-1">
                                        <span className="text-2xl font-heading font-black text-foreground">
                                            +{gr?.userGrowthMoMPct ?? 0}%
                                        </span>
                                        <span className="text-xs text-muted-foreground">
                                            +{gr?.newUsers30d ?? 0} atletas
                                        </span>
                                    </div>
                                </div>
                                <span className="text-[10px] font-mono text-muted-foreground px-2 py-0.5 rounded bg-muted border border-border">
                                    Últimos 14d
                                </span>
                            </div>

                            <div className="h-28 flex items-end gap-1.5 pt-2">
                                {series.map(point => {
                                    const total = point.workouts + point.users;
                                    const heightPct = total > 0 ? Math.max(12, Math.round((total / maxDailyActivity) * 100)) : 6;
                                    return (
                                        <div
                                            key={point.date}
                                            title={`${point.label}: ${point.users} altas · ${point.workouts} workouts`}
                                            className="flex-1 h-full flex items-end group"
                                        >
                                            <div
                                                className={cn(
                                                    'w-full rounded-t-md transition-all',
                                                    total > 0
                                                        ? 'bg-brand-red/75 group-hover:bg-brand-red'
                                                        : 'bg-muted'
                                                )}
                                                style={{ height: `${heightPct}%` }}
                                            />
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border text-center">
                                <div>
                                    <p className="text-[10px] font-mono uppercase text-muted-foreground">DAU</p>
                                    <p className="text-sm font-heading font-black text-foreground">{gr?.dau ?? 0}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-mono uppercase text-muted-foreground">WAU</p>
                                    <p className="text-sm font-heading font-black text-foreground">{gr?.wau ?? 0}</p>
                                </div>
                                <div>
                                    <p className="text-[10px] font-mono uppercase text-muted-foreground">MAU</p>
                                    <p className="text-sm font-heading font-black text-foreground">{gr?.mau ?? 0}</p>
                                </div>
                            </div>
                        </div>

                        {/* OPERATIONAL HEALTH SUMMARY */}
                        <div className="bg-card border border-border rounded-2xl p-4 grid grid-cols-2 gap-2.5">
                            <div className="p-3 rounded-xl bg-muted/35 border border-border">
                                <p className="text-[10px] font-mono uppercase text-muted-foreground">Stripe Connect</p>
                                <p className="text-base font-heading font-black text-foreground mt-0.5">
                                    {rev?.stripeConnectedOrgs ?? 0}/{gr?.totalOrgs ?? 0}
                                </p>
                            </div>
                            <div className="p-3 rounded-xl bg-muted/35 border border-border">
                                <p className="text-[10px] font-mono uppercase text-muted-foreground">Bajas (30d)</p>
                                <p className="text-base font-heading font-black text-foreground mt-0.5">
                                    {op?.churnEvents30d ?? 0}
                                </p>
                            </div>
                            <div className="p-3 rounded-xl bg-muted/35 border border-border">
                                <p className="text-[10px] font-mono uppercase text-muted-foreground">Reservas activas</p>
                                <p className="text-base font-heading font-black text-foreground mt-0.5">
                                    {op?.activeBookings ?? 0}
                                </p>
                            </div>
                            <div className="p-3 rounded-xl bg-muted/35 border border-border">
                                <p className="text-[10px] font-mono uppercase text-muted-foreground">Atletas Pro</p>
                                <p className="text-base font-heading font-black text-foreground mt-0.5">
                                    {gr?.premiumAthletes ?? 0}
                                </p>
                            </div>
                        </div>

                        {/* SUPPORT INBOX (PROPER HEIGHT, ZERO OVERFLOW) */}
                        <div id="ceo-support-inbox" className="h-[460px]">
                            <SupportInbox tickets={tickets} onUpdate={() => refreshData(false)} />
                        </div>
                    </div>
                </div>
            </main>

            {/* ── MODALS ─────────────────────────────────────────────────────── */}
            <EditCenterModal
                open={!!editingCenter}
                onClose={() => setEditingCenter(null)}
                center={editingCenter}
                onUpdate={() => refreshData(false)}
            />

            <EditUserModal
                open={!!editingUser}
                onClose={() => setEditingUser(null)}
                user={editingUser}
                onUpdate={() => refreshData(false)}
            />

            <EditPlanModal
                open={!!editingPlan}
                onClose={() => setEditingPlan(null)}
                plan={editingPlan}
                onUpdate={() => refreshData(false)}
            />

            <ReviewReportModal
                open={!!reviewingReport}
                onClose={() => setReviewingReport(null)}
                report={reviewingReport}
                onUpdate={() => refreshData(false)}
                onAction={async (id, action, type, target) => {
                    await takeModerationAction(id, action, type, target);
                    await refreshData(false);
                }}
            />

            <CreateAdModal
                open={isCreatingAd}
                onClose={() => setIsCreatingAd(false)}
                onUpdate={() => refreshData(false)}
            />

            <EditAdModal
                open={!!editingAd}
                onClose={() => setEditingAd(null)}
                onUpdate={() => refreshData(false)}
                ad={editingAd}
            />

            <BroadcastModal
                open={isBroadcasting}
                onClose={() => setIsBroadcasting(false)}
                onSuccess={() => showToast('Comunicado global enviado con éxito')}
            />
        </div>
    );
}

function ExecutiveKpi({
    title,
    value,
    sub,
    icon: Icon,
    accent,
    urgent,
    onClick,
}: {
    title: string;
    value: string;
    sub: string;
    icon: any;
    accent?: boolean;
    urgent?: boolean;
    onClick?: () => void;
}) {
    const Wrapper: any = onClick ? 'button' : 'div';
    return (
        <Wrapper
            type={onClick ? 'button' : undefined}
            onClick={onClick}
            className={cn(
                'text-left bg-card border rounded-xl p-4 flex flex-col justify-between gap-2.5 transition-colors',
                urgent
                    ? 'border-border border-l-2 border-l-brand-red'
                    : accent
                    ? 'border-border border-l-2 border-l-emerald-500'
                    : 'border-border',
                onClick && 'hover:bg-muted/35 cursor-pointer'
            )}
        >
            <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground truncate">
                    {title}
                </span>
                <Icon className={cn('w-4 h-4 shrink-0', urgent ? 'text-brand-red' : 'text-muted-foreground/60')} />
            </div>
            <div>
                <p className="text-xl sm:text-2xl font-heading font-black text-foreground leading-none">{value}</p>
                <p className={cn('text-[11px] mt-1.5 truncate', urgent ? 'text-brand-red font-semibold' : 'text-muted-foreground')}>
                    {sub}
                </p>
            </div>
        </Wrapper>
    );
}

function PlanBadge({
    plan,
    type,
    subscriptionStatus,
    trialEndsAt,
}: {
    plan: string;
    type: 'center' | 'user';
    subscriptionStatus?: string;
    trialEndsAt?: string | null;
}) {
    const normalized = (plan || 'free').toLowerCase();
    const isTrial = type === 'center' && subscriptionStatus === 'trial';
    const isActive = type === 'center' && subscriptionStatus === 'active';

    const trialStats = isTrial && trialEndsAt ? (() => {
        const msPerDay = 24 * 60 * 60 * 1000;
        const daysLeft = Math.max(0, Math.round((new Date(trialEndsAt).getTime() - Date.now()) / msPerDay));
        const daysOn = Math.max(0, 60 - daysLeft);
        return { daysLeft, daysOn };
    })() : null;

    return (
        <div className="flex flex-col items-start gap-1">
            <span
                className={cn(
                    'text-[10px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border',
                    normalized === 'elite' || normalized === 'enterprise'
                        ? 'bg-brand-red/10 text-brand-red border-brand-red/25'
                        : normalized === 'pro' || normalized === 'premium'
                        ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border-purple-500/25'
                        : normalized === 'starter'
                        ? 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/25'
                        : 'bg-muted text-muted-foreground border-border'
                )}
            >
                {normalized}
            </span>
            {isTrial && trialStats && (
                <span className="text-[9px] font-mono font-bold uppercase text-amber-600 dark:text-amber-400">
                    Día {trialStats.daysOn} · vence en {trialStats.daysLeft}d
                </span>
            )}
            {isTrial && !trialStats && (
                <span className="text-[9px] font-mono font-bold uppercase text-amber-600 dark:text-amber-400">
                    En prueba
                </span>
            )}
            {isActive && normalized !== 'free' && (
                <span className="text-[9px] font-mono font-bold uppercase text-emerald-600 dark:text-emerald-400">
                    Pago activo
                </span>
            )}
        </div>
    );
}
