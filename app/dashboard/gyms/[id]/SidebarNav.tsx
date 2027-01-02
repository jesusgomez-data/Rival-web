"use client";

import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import {
    LayoutDashboard, Calendar, Users, Shield, Dumbbell,
    Zap, ShoppingBag, Edit, CreditCard, BarChart2,
    ScanLine, Megaphone, Star, HelpCircle, ChevronRight,
    Briefcase, BookOpen, MessageSquareText, Lock,
    Tv, Activity, Building2
} from "lucide-react";
import SupportModal from "../SupportModal";
import clsx from "clsx";
import { getCenterPlanConfig, hasPlanFeature, CenterPlanId } from "@/lib/plan-permissions";

interface NavItem {
    name: string;
    href: string;
    icon: any;
    adminOnly?: boolean;
    badge?: number | null;
    requiredTier?: 'starter' | 'pro' | 'elite';
}

interface NavSection { label: string; items: NavItem[] }

export default function SidebarNav({
    id, isAdmin, centerType, pendingTrials, plan = 'free'
}: {
    id: string;
    isAdmin: boolean;
    centerType?: string;
    pendingTrials?: number;
    plan?: string;
}) {
    const params   = useParams();
    const pathname = usePathname();
    const sedeId   = params.sedeId as string;
    const query    = sedeId ? `?centerId=${sedeId}` : "";
    
    const planConfig = getCenterPlanConfig(plan);

    const INDIVIDUAL_PRO_TYPES = [
        'personal_trainer','physiotherapist','nutritionist','psychologist',
        'doctor','osteopath','massage_therapist','yoga_instructor','pilates_instructor',
        'coach','dietitian','chiropractor','swimming_coach','boxing_coach',
        'running_coach','cycling_coach','personal_shopper',
    ];
    const isProfessional = centerType ? INDIVIDUAL_PRO_TYPES.includes(centerType) : false;

    const sections: NavSection[] = isProfessional ? [
        {
            label: 'Profesional',
            items: [
                { name: 'Resumen',       href: `/dashboard/gyms/${id}`,                icon: LayoutDashboard },
                { name: 'Agenda',        href: `/dashboard/gyms/${id}/schedule`,        icon: Calendar },
                { name: 'Clientes',      href: `/dashboard/gyms/${id}/members`,         icon: Users, badge: pendingTrials || null },
                { name: 'Mis Servicios', href: `/dashboard/gyms/${id}/services`,        icon: Briefcase,  adminOnly: true },
                { name: 'Reservas',      href: `/dashboard/gyms/${id}/bookings`,        icon: BookOpen,   adminOnly: true },
            ]
        },
        {
            label: 'Perfil',
            items: [
                { name: 'Analytics',     href: `/dashboard/gyms/${id}/analytics`,       icon: BarChart2,  adminOnly: true },
                { name: 'Facturación',   href: `/dashboard/gyms/${id}/settings/billing`,icon: CreditCard, adminOnly: true },
                { name: 'Editar Perfil', href: `/trainer/${id}/edit`,                   icon: Edit,       adminOnly: true },
            ]
        }
    ] : [
        {
            label: 'Principal',
            items: [
                { name: 'Resumen',       href: `/dashboard/gyms/${id}${sedeId ? `/sedes/${sedeId}` : ''}`, icon: LayoutDashboard },
                { name: 'Chat Staff',     href: `/dashboard/gyms/${id}/chat`,                      icon: MessageSquareText },
                { name: 'Horario',       href: `/dashboard/gyms/${id}/schedule${query}`,       icon: Calendar },
                { name: 'Miembros',      href: `/dashboard/gyms/${id}/members${query}`,        icon: Users, badge: pendingTrials || null },
                { name: 'Check-in',      href: `/dashboard/gyms/${id}/checkin${query}`,        icon: ScanLine },
                { name: 'Entrenamientos',href: `/dashboard/gyms/${id}/wods${query}`,           icon: Dumbbell },
            ]
        },
        {
            label: 'Comunidad & Sala',
            items: [
                { name: 'Pantalla Box TV', href: `/dashboard/gyms/${id}/tv`,                    icon: Tv,          requiredTier: 'pro' },
                { name: 'Muro Social',   href: `/dashboard/gyms/${id}/feed${query}`,           icon: Zap },
                { name: 'Comunicados',   href: `/dashboard/gyms/${id}/communications${query}`, icon: Megaphone,  adminOnly: true, requiredTier: 'starter' },
            ]
        },
        {
            label: 'Negocio & Gestión',
            items: [
                { name: 'Membresías',    href: `/dashboard/gyms/${id}/memberships${query}`,    icon: Star,       adminOnly: true },
                { name: 'Tienda',        href: `/dashboard/gyms/${id}/store${query}`,          icon: ShoppingBag, requiredTier: 'starter' },
                { name: 'Equipo',        href: `/dashboard/gyms/${id}/team${query}`,           icon: Shield,     adminOnly: true },
                { name: 'Radar & Métricas', href: `/dashboard/gyms/${id}/analytics`,           icon: BarChart2,  adminOnly: true, requiredTier: 'pro' },
                { name: 'Facturación',   href: `/dashboard/gyms/${id}/settings/billing`,       icon: CreditCard, adminOnly: true },
                { name: 'Perfil Centro', href: `/dashboard/gyms/${id}/settings/profile`,       icon: Edit,       adminOnly: true },
            ]
        }
    ];

    function isActive(href: string) {
        const base = href.split('?')[0];
        if (base === `/dashboard/gyms/${id}`) return pathname === base;
        return !!pathname?.startsWith(base);
    }

    function isTierLocked(requiredTier?: 'starter' | 'pro' | 'elite') {
        if (!requiredTier) return false;
        const currentTier = planConfig.id;
        const tierHierarchy: Record<CenterPlanId, number> = {
            free: 1,
            starter: 2,
            pro: 3,
            elite: 4
        };
        return tierHierarchy[currentTier] < tierHierarchy[requiredTier];
    }

    return (
        <>
            {/* Compact Plan Status Row (Top of Sidebar) */}
            <div className="px-3 pt-2.5 pb-2.5 mb-1 border-b border-border/60 hidden lg:block">
                <Link
                    href={`/dashboard/gyms/${id}/settings/billing`}
                    onClick={(e) => {
                        // Ya en facturación el enlace no haría nada visible: baja a los planes.
                        if (pathname !== `/dashboard/gyms/${id}/settings/billing`) return;
                        e.preventDefault();
                        document.getElementById('plan-plataforma')?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className="group flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md bg-muted/30 dark:bg-white/[0.025] hover:bg-muted/60 dark:hover:bg-white/[0.06] border border-border/70 transition-colors"
                >
                    <div className="flex items-center gap-1.5 min-w-0 truncate">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand-red shrink-0" />
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-foreground shrink-0">
                            Plan {planConfig.name}
                        </span>
                        <span className="text-[10px] font-mono text-muted-foreground truncate">
                            · {planConfig.id === 'free'
                                ? 'Mejorar'
                                : planConfig.maxMembers < Infinity
                                    ? `${planConfig.maxMembers} ${isProfessional ? 'clientes' : 'socios'}`
                                    : 'Ilimitado'}
                        </span>
                    </div>
                    <ChevronRight className="w-3 h-3 text-muted-foreground/70 group-hover:text-brand-red group-hover:translate-x-0.5 transition-all shrink-0" />
                </Link>
            </div>

            <nav className="flex-1 px-2.5 py-2 overflow-y-auto custom-scrollbar hidden lg:block space-y-3 min-h-0">
                {sections.map(section => {
                    const visible = section.items.filter(i => !i.adminOnly || isAdmin);
                    if (!visible.length) return null;
                    return (
                        <div key={section.label}>
                            <p className="text-[9px] font-black uppercase tracking-[0.25em] text-gray-400 dark:text-white/20 px-2.5 mb-1">
                                {section.label}
                            </p>
                            <div className="space-y-px">
                                {visible.map(item => {
                                    const active = isActive(item.href);
                                    const locked = isTierLocked(item.requiredTier);

                                    return (
                                        <Link key={item.name} href={locked ? `/dashboard/gyms/${id}/settings/billing` : item.href}
                                            className={clsx(
                                                "flex items-center gap-2.5 px-2.5 py-2 text-[13px] font-semibold rounded-lg transition-all group relative",
                                                active
                                                    ? "text-gray-900 dark:text-white bg-brand-red/10 border border-brand-red/20"
                                                    : locked
                                                    ? "text-gray-400 dark:text-white/20 hover:text-gray-600 dark:hover:text-white/50 hover:bg-white/[0.02]"
                                                    : "text-gray-500 dark:text-white/40 hover:text-gray-800 dark:hover:text-white/80 hover:bg-gray-100 dark:hover:bg-white/[0.04] border border-transparent"
                                            )}
                                        >
                                            {active && <div className="absolute left-0 top-1.5 bottom-1.5 w-0.5 bg-brand-red rounded-full" />}
                                            <item.icon className={clsx(
                                                "w-3.5 h-3.5 shrink-0 transition-colors",
                                                active ? "text-brand-red" : locked ? "text-gray-500/40 dark:text-white/20" : "text-gray-400 dark:text-white/25 group-hover:text-gray-600 dark:group-hover:text-white/60"
                                            )} />
                                            <span className="flex-1 truncate leading-none">{item.name}</span>
                                            
                                            {/* Locked Badge */}
                                            {locked ? (
                                                <span className="shrink-0 inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase tracking-wider text-muted-foreground bg-muted/60 dark:bg-white/[0.04] px-1.5 py-0.5 rounded-[4px] border border-border">
                                                    <Lock className="w-2.5 h-2.5 opacity-60" />
                                                    {item.requiredTier}
                                                </span>
                                            ) : item.badge && item.badge > 0 ? (
                                                <span className="shrink-0 min-w-[16px] h-4 bg-brand-red text-white text-[8px] font-black rounded-full flex items-center justify-center px-1 shadow-[0_0_6px_rgba(220,38,38,0.5)]">
                                                    {item.badge > 9 ? '9+' : item.badge}
                                                </span>
                                            ) : active ? (
                                                <ChevronRight className="w-3 h-3 text-brand-red/40 shrink-0" />
                                            ) : null}
                                        </Link>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </nav>

            {/* Support & Documentation (Desktop) */}
            <div className="hidden lg:flex flex-col items-center px-2.5 pb-2 gap-1.5 shrink-0">
                <SupportModal compact />
                <Link
                    href={`/dashboard/gyms/${id}/docs`}
                    className={clsx(
                        "flex items-center gap-1.5 text-[8px] font-black uppercase tracking-widest transition-colors group",
                        isActive(`/dashboard/gyms/${id}/docs`)
                            ? "text-brand-red"
                            : "text-gray-500 hover:text-gray-900 dark:hover:text-white"
                    )}
                >
                    <BookOpen className={clsx(
                        "w-2.5 h-2.5 transition-colors flex-shrink-0",
                        isActive(`/dashboard/gyms/${id}/docs`) ? "text-brand-red" : "group-hover:text-brand-red"
                    )} />
                    <span>Documentación</span>
                </Link>
            </div>

            {/* ── Mobile Nav ───────────────────────────────────────────────── */}
            <div className="lg:hidden overflow-x-auto no-scrollbar">
                <div className="flex px-2 py-1.5 gap-1 min-w-max">
                    {sections.flatMap(s => s.items).filter(i => !i.adminOnly || isAdmin).map(item => {
                        const active = isActive(item.href);
                        const locked = isTierLocked(item.requiredTier);

                        return (
                            <Link key={item.name} href={locked ? `/dashboard/gyms/${id}/settings/billing` : item.href}
                                className={clsx(
                                    "relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all border whitespace-nowrap",
                                    active
                                        ? "text-white bg-brand-red border-brand-red"
                                        : locked
                                        ? "text-gray-400 dark:text-white/20 border-transparent"
                                        : "text-gray-500 dark:text-white/35 border-transparent hover:text-gray-900 dark:hover:text-white hover:border-gray-200 dark:hover:border-white/10"
                                )}
                            >
                                <item.icon className="w-3.5 h-3.5 shrink-0" />
                                <span>{item.name}</span>
                                {locked && (
                                    <Lock className="w-2.5 h-2.5 text-muted-foreground/70 shrink-0" />
                                )}
                                {item.badge && item.badge > 0 && !locked && (
                                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 bg-white text-brand-red text-[7px] font-black rounded-full flex items-center justify-center">
                                        {item.badge > 9 ? '9+' : item.badge}
                                    </span>
                                )}
                            </Link>
                        );
                    })}
                    <Link
                        href={`/dashboard/gyms/${id}/docs`}
                        className={clsx(
                            "relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all border whitespace-nowrap",
                            isActive(`/dashboard/gyms/${id}/docs`)
                                ? "text-white bg-brand-red border-brand-red"
                                : "text-gray-500 dark:text-white/35 border-transparent hover:text-gray-900 dark:hover:text-white hover:border-gray-200 dark:hover:border-white/10"
                        )}
                    >
                        <BookOpen className="w-3.5 h-3.5 shrink-0" />
                        <span>Guía</span>
                    </Link>
                </div>
            </div>
        </>
    );
}
