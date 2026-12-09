"use client";

import {
    Activity, Users, DollarSign, Calendar, Settings, CreditCard,
    Building2, MapPin, UserPlus, UserMinus, Trash2, Dumbbell,
    QrCode, Tv, ExternalLink, X, Check, Plus, Loader2
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import clsx from "clsx";
import { getCenterAnalytics, getDashboardMetrics } from "../management-actions";
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from "recharts";

import dynamic from "next/dynamic";
const ActivityFeed = dynamic(() => import("./ActivityFeed"), { ssr: false });
const TeamChat = dynamic(() => import("./TeamChat"), { ssr: false });
const ProfessionalDashboard = dynamic(() => import("./ProfessionalDashboard"), { ssr: false });
import CenterOnboardingChecklist from "./CenterOnboardingChecklist";
import { checkStaffRole } from "../team-actions";
import { getCenterDetails, getOrganizationCenters, createCenter, deleteCenter } from "../actions";
import { isProfessional } from "@/lib/professional-types";

export default function CenterDashboardHome() {
    const params = useParams();
    const router = useRouter();
    const id = params.id as string;

    const [analytics, setAnalytics] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [metricsLoading, setMetricsLoading] = useState(true);
    const [userRole, setUserRole] = useState<string | null>(null);
    const [isMounted, setIsMounted] = useState(false);

    const [centerDetails, setCenterDetails] = useState<any>(null);
    const [centers, setCenters] = useState<any[]>([]);
    const [showAddCenter, setShowAddCenter] = useState(false);
    const [isCreatingCenter, setIsCreatingCenter] = useState(false);
    const [confirmDeleteSedeId, setConfirmDeleteSedeId] = useState<string | null>(null);
    const [deletingSedeId, setDeletingSedeId] = useState<string | null>(null);
    const [metrics, setMetrics] = useState<any>(null);

    useEffect(() => {
        setIsMounted(true);
        async function load() {
            try {
                // Phase 1: Structural center data
                const [details, roleRes, centerList] = await Promise.all([
                    getCenterDetails(id),
                    checkStaffRole(id),
                    getOrganizationCenters(id),
                ]);

                setCenterDetails(details);
                setUserRole(roleRes?.role || null);
                setCenters(centerList || []);
                setLoading(false);

                // Phase 2: Historical metrics & analytics
                Promise.all([getCenterAnalytics(id), getDashboardMetrics(id)])
                    .then(([analyticalData, metricData]) => {
                        setAnalytics(analyticalData || []);
                        setMetrics(metricData || null);
                        setMetricsLoading(false);
                    })
                    .catch((err) => {
                        console.error("Error loading metrics:", err);
                        setMetricsLoading(false);
                    });
            } catch (err) {
                console.error("Error loading center:", err);
                setLoading(false);
                setMetricsLoading(false);
            }
        }
        load();
    }, [id]);

    async function handleAddCenter(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        setIsCreatingCenter(true);
        const formData = new FormData(e.currentTarget);
        const res = await createCenter(id, formData);
        setIsCreatingCenter(false);

        if (res.error) {
            window.dispatchEvent(new CustomEvent("center-toast", { detail: { message: res.error, type: "error" } }));
        } else {
            setShowAddCenter(false);
            window.dispatchEvent(new CustomEvent("center-toast", { detail: { message: "Sede añadida correctamente", type: "success" } }));
            const updatedCenters = await getOrganizationCenters(id);
            setCenters(updatedCenters);
        }
    }

    async function handleDeleteCenter(centerId: string) {
        setDeletingSedeId(centerId);
        const res = await deleteCenter(id, centerId);
        setDeletingSedeId(null);
        setConfirmDeleteSedeId(null);
        if (res.error) {
            window.dispatchEvent(new CustomEvent("center-toast", { detail: { message: res.error, type: "error" } }));
        } else {
            window.dispatchEvent(new CustomEvent("center-toast", { detail: { message: "Sede eliminada", type: "info" } }));
            const updatedCenters = await getOrganizationCenters(id);
            setCenters(updatedCenters);
        }
    }

    const currentMonth = analytics.length > 0 ? analytics[analytics.length - 1] : { members: 0, revenue: 0 };
    const prevMonth = analytics.length > 1 ? analytics[analytics.length - 2] : { members: 0, revenue: 0 };

    const memberGrowth =
        prevMonth.members > 0 ? (((currentMonth.members - prevMonth.members) / prevMonth.members) * 100).toFixed(0) : "0";
    const revenueGrowth =
        prevMonth.revenue > 0 ? (((currentMonth.revenue - prevMonth.revenue) / prevMonth.revenue) * 100).toFixed(0) : "0";

    const canViewKPIs = userRole === "owner" || userRole === "head_coach";
    const planLabel = (centerDetails?.plan || "free").toUpperCase();
    const todayFormatted = new Date().toLocaleDateString("es-ES", {
        weekday: "long",
        day: "numeric",
        month: "long",
    });

    if (loading && !centerDetails) {
        return (
            <div className="min-h-[60vh] flex items-center justify-center">
                <div className="w-8 h-8 border-2 border-brand-red border-t-transparent rounded-full animate-spin" />
            </div>
        );
    }

    if (isProfessional(centerDetails?.center_type)) {
        return <ProfessionalDashboard id={id} centerDetails={centerDetails} userRole={userRole} />;
    }

    return (
        <div className="space-y-6 sm:space-y-8 animate-in fade-in duration-300 max-w-7xl mx-auto pb-12">
            {/* ── Cabecera Ejecutiva del Centro ── */}
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-2 border-b border-border">
                <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground capitalize">
                            {todayFormatted}
                        </span>
                        <span className="text-border">·</span>
                        <Link
                            href={`/dashboard/gyms/${id}/settings/billing`}
                            className="inline-flex items-center overflow-hidden rounded-full border border-brand-red/20 text-[9px] font-black uppercase tracking-widest hover:border-brand-red/50 transition-colors"
                        >
                            <span className="px-2 py-0.5 text-brand-red bg-brand-red/8">Plan</span>
                            <span className="px-2 py-0.5 bg-brand-red text-white">{planLabel}</span>
                        </Link>
                    </div>
                    <h1 className="font-heading text-2xl sm:text-3xl font-black italic uppercase tracking-tight text-foreground truncate">
                        {centerDetails?.name || "Panel del Centro"}
                    </h1>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Link
                        href={`/dashboard/gyms/${id}/tv`}
                        className="px-3.5 py-2 rounded-xl bg-brand-red hover:bg-red-600 text-white text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm"
                    >
                        <Tv className="w-3.5 h-3.5" />
                        <span>Box TV</span>
                    </Link>
                    <Link
                        href={`/dashboard/gyms/${id}/checkin`}
                        className="px-3.5 py-2 rounded-xl bg-card border border-border hover:border-brand-red/40 text-foreground text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all"
                    >
                        <QrCode className="w-3.5 h-3.5 text-brand-red" />
                        <span>Check-in QR</span>
                    </Link>
                    <Link
                        href={`/gym/${id}`}
                        target="_blank"
                        className="px-3.5 py-2 rounded-xl bg-card border border-border hover:border-brand-red/40 text-muted-foreground hover:text-foreground text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all"
                        title="Abrir página pública del centro"
                    >
                        <span className="hidden sm:inline">Perfil Público</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                </div>
            </div>

            {/* ── Checklist de Onboarding (Owners & Head Coaches) ── */}
            {canViewKPIs && !metricsLoading && (
                <CenterOnboardingChecklist
                    id={id}
                    centerName={centerDetails?.name}
                    logoUrl={centerDetails?.logo_url}
                    bio={centerDetails?.bio}
                    address={centerDetails?.address}
                    isProfessional={false}
                    totalClasses={metrics?.totalClasses ?? 0}
                    totalActiveMembers={metrics?.totalActive ?? currentMonth.members ?? 0}
                    subscriptionStatus={centerDetails?.subscription_status}
                    trialEndsAt={centerDetails?.trial_ends_at}
                />
            )}

            {/* ── KPIs siempre visibles (Web y Móvil) ── */}
            {canViewKPIs && (
                <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
                    <StatCard
                        loading={metricsLoading}
                        title="Miembros Activos"
                        value={metrics?.totalActive ?? currentMonth.members}
                        subtext={`${Number(memberGrowth) > 0 ? "+" : ""}${memberGrowth}% vs mes ant.`}
                        trend={Number(memberGrowth) > 0 ? "up" : Number(memberGrowth) < 0 ? "down" : "neutral"}
                        icon={Users}
                    />
                    <StatCard
                        loading={metricsLoading}
                        title="Ingresos (Mes)"
                        value={`€${(currentMonth.revenue || 0).toLocaleString("es-ES")}`}
                        subtext={`${Number(revenueGrowth) > 0 ? "+" : ""}${revenueGrowth}% vs mes ant.`}
                        trend={Number(revenueGrowth) > 0 ? "up" : Number(revenueGrowth) < 0 ? "down" : "neutral"}
                        icon={DollarSign}
                    />
                    <StatCard
                        loading={metricsLoading}
                        title="Asistencia (7d)"
                        value={metrics?.weeklyAttendance ?? 0}
                        subtext="Atletas esta semana"
                        trend={metrics?.weeklyAttendance > 0 ? "up" : "neutral"}
                        icon={Activity}
                    />
                    <StatCard
                        loading={metricsLoading}
                        title="Nuevas Altas"
                        value={metrics?.newMembersMonth ?? 0}
                        subtext={`${metrics?.newMembersWeek ?? 0} esta semana`}
                        trend={metrics?.newMembersMonth > 0 ? "up" : "neutral"}
                        icon={UserPlus}
                    />
                    <StatCard
                        loading={metricsLoading}
                        title="Bajas (Mes)"
                        value={metrics?.cancelledMonth ?? 0}
                        subtext={`${metrics?.cancelledWeek ?? 0} esta semana`}
                        trend={metrics?.cancelledMonth > 0 ? "down" : "neutral"}
                        icon={UserMinus}
                        className="col-span-2 sm:col-span-1"
                    />
                </div>
            )}

            {/* ── Layout Principal ── */}
            <div className={clsx("grid gap-6 items-start", canViewKPIs ? "lg:grid-cols-3" : "grid-cols-1 md:grid-cols-3")}>
                {/* Columna Izquierda (2/3) */}
                <div className={clsx("flex flex-col gap-6", canViewKPIs ? "lg:col-span-2" : "md:col-span-2")}>
                    {/* Operación Diaria */}
                    <section className="space-y-3.5">
                        <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                            <h2 className="font-heading text-xs font-black text-foreground uppercase tracking-widest">
                                Operación Diaria
                            </h2>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
                            <QuickAction
                                href={`/dashboard/gyms/${id}/schedule`}
                                icon={Calendar}
                                label="Agenda de Clases"
                                description="Horarios y cupos"
                            />
                            <QuickAction
                                href={`/dashboard/gyms/${id}/wods`}
                                icon={Dumbbell}
                                label="WODs del Día"
                                description="Programación y pizarra"
                            />
                            <QuickAction
                                href={`/dashboard/gyms/${id}/members`}
                                icon={Users}
                                label="Base de Atletas"
                                description="Socios, altas y fichas"
                            />
                            <QuickAction
                                href={`/dashboard/gyms/${id}/checkin`}
                                icon={QrCode}
                                label="Check-in QR"
                                description="Control de asistencia"
                            />
                            <QuickAction
                                href={`/dashboard/gyms/${id}/memberships`}
                                icon={CreditCard}
                                label="Tarifas y Planes"
                                description="Cuotas y suscripciones"
                            />
                            <QuickAction
                                href={`/dashboard/gyms/${id}/settings/profile`}
                                icon={Settings}
                                label="Configuración"
                                description="Perfil, horarios y pagos"
                            />
                        </div>
                    </section>

                    {/* Sedes de la Empresa */}
                    {canViewKPIs && (
                        <section className="space-y-3.5">
                            <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2 border-l-2 border-purple-500 pl-2.5">
                                    <h2 className="font-heading text-xs font-black text-foreground uppercase tracking-widest">
                                        Sedes ({centers.length})
                                    </h2>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => {
                                        if (centerDetails?.plan !== "elite") {
                                            window.dispatchEvent(
                                                new CustomEvent("center-toast", {
                                                    detail: {
                                                        message: "La gestión multi-sede requiere el Plan Elite.",
                                                        type: "info",
                                                    },
                                                })
                                            );
                                            router.push(`/dashboard/gyms/${id}/settings/billing`);
                                        } else {
                                            setShowAddCenter(true);
                                        }
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-card border border-border hover:border-purple-500/40 text-[10px] font-black uppercase tracking-wider text-foreground transition-all"
                                >
                                    <Plus className="w-3.5 h-3.5 text-purple-500" />
                                    <span>Añadir Sede</span>
                                </button>
                            </div>

                            {centers.length > 0 && (
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {centers.map((center) => (
                                        <div
                                            key={center.id}
                                            className="bg-card border border-border p-4 rounded-2xl flex items-center justify-between gap-3 hover:border-purple-500/35 transition-all"
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className="w-10 h-10 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500 shrink-0 overflow-hidden">
                                                    {center.logo_url ? (
                                                        <img src={center.logo_url} alt="" className="w-full h-full object-cover" />
                                                    ) : (
                                                        <MapPin className="w-4 h-4" />
                                                    )}
                                                </div>
                                                <div className="min-w-0">
                                                    <h4 className="font-heading text-sm font-black uppercase italic text-foreground truncate">
                                                        {center.name}
                                                    </h4>
                                                    <p className="text-[10px] font-mono text-muted-foreground uppercase flex items-center gap-1 truncate">
                                                        <MapPin className="w-3 h-3 shrink-0" /> {center.city}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-1 shrink-0">
                                                <Link
                                                    href={`/dashboard/gyms/${id}/sedes/${center.id}`}
                                                    className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1.5 rounded-lg text-purple-500 hover:bg-purple-500/10 transition-colors"
                                                >
                                                    Gestionar
                                                </Link>
                                                {userRole === "owner" &&
                                                    (confirmDeleteSedeId === center.id ? (
                                                        <div className="flex items-center gap-1 bg-red-500/10 border border-red-500/25 rounded-lg px-2 py-1">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeleteCenter(center.id)}
                                                                disabled={deletingSedeId === center.id}
                                                                className="p-0.5 text-red-500"
                                                                aria-label="Confirmar borrado de sede"
                                                            >
                                                                {deletingSedeId === center.id ? (
                                                                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                                                ) : (
                                                                    <Check className="w-3.5 h-3.5" />
                                                                )}
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => setConfirmDeleteSedeId(null)}
                                                                className="p-0.5 text-muted-foreground hover:text-foreground"
                                                                aria-label="Cancelar"
                                                            >
                                                                <X className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            type="button"
                                                            onClick={() => setConfirmDeleteSedeId(center.id)}
                                                            className="p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors"
                                                            title="Eliminar Sede"
                                                            aria-label={`Eliminar sede ${center.name}`}
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" />
                                                        </button>
                                                    ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>
                    )}

                    {/* Gráfica de Rendimiento del Negocio */}
                    {canViewKPIs && (
                        <div className="bg-card border border-border rounded-2xl p-5 flex flex-col min-h-[380px] relative overflow-hidden">
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-5 relative z-10">
                                <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                                    <h3 className="font-heading text-sm font-black uppercase tracking-wider text-foreground">
                                        Rendimiento del Negocio
                                    </h3>
                                </div>
                                <div className="flex items-center gap-4 text-[10px] font-mono font-bold uppercase text-muted-foreground">
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="w-2.5 h-2.5 rounded-full bg-brand-red" /> Ingresos (€)
                                    </span>
                                    <span className="inline-flex items-center gap-1.5">
                                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500" /> Miembros
                                    </span>
                                </div>
                            </div>

                            {(centerDetails?.plan || "free") === "free" && (
                                <div className="absolute inset-0 z-20 bg-background/70 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
                                    <div className="w-14 h-14 rounded-2xl bg-brand-red/10 flex items-center justify-center mb-3 border border-brand-red/20">
                                        <Activity className="w-7 h-7 text-brand-red" />
                                    </div>
                                    <h3 className="text-lg font-heading font-black text-foreground italic uppercase mb-1.5">
                                        Métricas Avanzadas
                                    </h3>
                                    <p className="text-xs text-muted-foreground max-w-sm mb-5">
                                        Desbloquea la evolución mensual de ingresos y crecimiento de socios con <span className="text-brand-red font-bold">Starter</span> o <span className="text-brand-red font-bold">Pro</span>.
                                    </p>
                                    <Link
                                        href={`/dashboard/gyms/${id}/settings/billing`}
                                        className="bg-brand-red hover:bg-red-600 text-white px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-md"
                                    >
                                        Ver Planes
                                    </Link>
                                </div>
                            )}

                            <div className={clsx("flex-1 w-full relative min-h-[260px]", (centerDetails?.plan || "free") === "free" && "opacity-20 pointer-events-none")}>
                                {metricsLoading ? (
                                    <div className="w-full h-full flex items-center justify-center text-muted-foreground text-xs">
                                        Cargando analíticas...
                                    </div>
                                ) : analytics.length === 0 ? (
                                    <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground text-xs gap-1">
                                        <Activity className="w-6 h-6 opacity-30" />
                                        <span>Aún no hay histórico suficiente para graficar.</span>
                                    </div>
                                ) : (
                                    <div className="absolute inset-0">
                                        {isMounted && (
                                            <ResponsiveContainer width="100%" height="100%">
                                                <LineChart data={analytics} margin={{ top: 10, right: 10, left: -16, bottom: 0 }}>
                                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" opacity={0.5} />
                                                    <XAxis dataKey="name" stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} />
                                                    <YAxis stroke="var(--muted-foreground)" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(value) => `€${value}`} />
                                                    <Tooltip
                                                        contentStyle={{
                                                            backgroundColor: "var(--card)",
                                                            borderColor: "var(--border)",
                                                            color: "var(--foreground)",
                                                            borderRadius: "12px",
                                                            fontSize: "12px",
                                                        }}
                                                    />
                                                    <Line type="monotone" dataKey="revenue" name="Ingresos (€)" stroke="#DC2626" strokeWidth={2.5} dot={{ r: 3.5, fill: "#DC2626" }} activeDot={{ r: 5 }} />
                                                    <Line type="monotone" dataKey="members" name="Miembros" stroke="#2563EB" strokeWidth={2} dot={false} />
                                                </LineChart>
                                            </ResponsiveContainer>
                                        )}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Actividad Reciente para Coaches */}
                    {!canViewKPIs && (
                        <section className="space-y-3.5">
                            <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                                <h3 className="font-heading text-xs font-black text-foreground uppercase tracking-widest">
                                    Actividad Reciente
                                </h3>
                            </div>
                            <div className="bg-card border border-border rounded-2xl p-1 min-h-[360px]">
                                <ActivityFeed centerId={id} />
                            </div>
                        </section>
                    )}
                </div>

                {/* Columna Derecha (1/3): Chat de Equipo + Actividad */}
                <div className="lg:col-span-1 space-y-6 flex flex-col">
                    {userRole && ["owner", "head_coach", "coach"].includes(userRole) && <TeamChat centerId={id} />}

                    {canViewKPIs && (
                        <section className="space-y-3.5">
                            <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                                <h3 className="font-heading text-xs font-black text-foreground uppercase tracking-widest">
                                    Actividad Reciente
                                </h3>
                            </div>
                            <div className="bg-card border border-border rounded-2xl p-1 min-h-[360px]">
                                <ActivityFeed centerId={id} />
                            </div>
                        </section>
                    )}
                </div>
            </div>

            {/* ── Modal: Añadir Sede ── */}
            {showAddCenter && (
                <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-[100] flex items-center justify-center p-4">
                    <div className="bg-card border border-border rounded-3xl max-w-lg w-full p-6 sm:p-7 relative shadow-2xl animate-in zoom-in-95 duration-200">
                        <button
                            type="button"
                            onClick={() => setShowAddCenter(false)}
                            className="absolute top-5 right-5 p-2 rounded-xl bg-muted/60 text-muted-foreground hover:text-foreground transition-colors"
                            aria-label="Cerrar modal"
                        >
                            <X className="w-4 h-4" />
                        </button>

                        <div className="mb-6 pr-8">
                            <h2 className="font-heading text-2xl font-black italic uppercase tracking-tight text-foreground">
                                Nueva Sede
                            </h2>
                            <p className="text-muted-foreground text-xs mt-1">
                                Añade una nueva ubicación a tu red de centros.
                            </p>
                        </div>

                        <form onSubmit={handleAddCenter} className="space-y-4">
                            <div>
                                <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">
                                    Nombre de la Sede
                                </label>
                                <input
                                    name="name"
                                    required
                                    placeholder="Ej: Rival Norte"
                                    className="w-full mt-1 bg-background border border-border rounded-xl p-3 text-sm text-foreground outline-none focus:border-brand-red transition-colors"
                                />
                            </div>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">
                                        Ciudad
                                    </label>
                                    <input
                                        name="city"
                                        required
                                        placeholder="Madrid"
                                        className="w-full mt-1 bg-background border border-border rounded-xl p-3 text-sm text-foreground outline-none focus:border-brand-red transition-colors"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">
                                        País
                                    </label>
                                    <input
                                        name="country"
                                        required
                                        placeholder="España"
                                        className="w-full mt-1 bg-background border border-border rounded-xl p-3 text-sm text-foreground outline-none focus:border-brand-red transition-colors"
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">
                                    Dirección
                                </label>
                                <input
                                    name="address"
                                    required
                                    placeholder="Calle Ejemplo 123"
                                    className="w-full mt-1 bg-background border border-border rounded-xl p-3 text-sm text-foreground outline-none focus:border-brand-red transition-colors"
                                />
                            </div>
                            <div className="pt-2">
                                <button
                                    disabled={isCreatingCenter}
                                    type="submit"
                                    className="w-full bg-brand-red hover:bg-red-600 disabled:opacity-50 text-white font-black text-xs uppercase tracking-widest py-3.5 rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                                >
                                    {isCreatingCenter ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" /> Creando...
                                        </>
                                    ) : (
                                        "Añadir Sede"
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

function StatCard({ title, value, subtext, icon: Icon, trend, loading, className }: any) {
    if (loading) {
        return (
            <div className={clsx("bg-card border border-border rounded-2xl p-4 animate-pulse", className)}>
                <div className="flex items-center justify-between mb-3">
                    <div className="h-3 w-20 bg-muted rounded-full" />
                    <div className="w-8 h-8 rounded-lg bg-muted" />
                </div>
                <div className="h-7 w-16 bg-muted rounded-lg mb-2" />
                <div className="h-2.5 w-24 bg-muted/60 rounded-full" />
            </div>
        );
    }
    return (
        <div
            className={clsx(
                "bg-card border border-border rounded-2xl p-4 relative hover:border-brand-red/35 transition-all shadow-sm flex flex-col justify-between",
                className
            )}
        >
            <div className="flex items-center justify-between gap-2 mb-2.5">
                <span className="text-muted-foreground text-[9px] sm:text-[10px] font-mono font-bold uppercase tracking-widest truncate">
                    {title}
                </span>
                <div className="w-8 h-8 rounded-lg bg-brand-red/10 flex items-center justify-center text-brand-red shrink-0">
                    <Icon className="w-4 h-4" />
                </div>
            </div>
            <h3 className="font-heading text-2xl sm:text-3xl font-black text-foreground italic tracking-tight leading-none tabular-nums">
                {value}
            </h3>
            <p
                className={clsx(
                    "text-[10px] font-mono font-bold mt-2 truncate",
                    trend === "up" ? "text-emerald-500" : trend === "down" ? "text-red-500" : "text-muted-foreground"
                )}
            >
                {subtext}
            </p>
        </div>
    );
}

function QuickAction({ href, icon: Icon, label, description }: any) {
    return (
        <Link
            href={href}
            className="bg-card border border-border rounded-2xl p-4 sm:p-5 flex flex-col items-start gap-3 hover:border-brand-red/40 hover:-translate-y-0.5 transition-all group shadow-sm"
        >
            <div className="w-10 h-10 rounded-xl bg-brand-red/10 group-hover:bg-brand-red group-hover:text-white text-brand-red flex items-center justify-center transition-colors shrink-0">
                <Icon className="w-5 h-5" />
            </div>
            <div className="min-w-0 w-full">
                <span className="font-heading font-black uppercase italic text-foreground text-sm block truncate group-hover:text-brand-red transition-colors">
                    {label}
                </span>
                {description && (
                    <span className="text-[11px] text-muted-foreground block truncate mt-0.5">{description}</span>
                )}
            </div>
        </Link>
    );
}
