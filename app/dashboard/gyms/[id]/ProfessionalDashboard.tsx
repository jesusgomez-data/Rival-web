'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { createClient } from '@/utils/supabase/client'
import {
    Calendar, Clock, Euro, MessageSquare, Star, Check, X,
    Briefcase, ChevronRight, ArrowUpRight, Edit, BanknoteIcon,
    AlertCircle, CheckCircle2, Loader2, TrendingUp, Users,
    MapPin, Share2, Plus, Wallet
} from 'lucide-react'
import { acceptServiceBooking, rejectServiceBooking } from '@/app/dashboard/gyms/professional-service-actions'
import { getProfessionalBalance, requestPayout } from '@/app/dashboard/gyms/payout-actions'
import { getTypeLabel, SERVICE_MODALITIES, BOOKING_STATUS_LABELS } from '@/lib/professional-types'
import CenterOnboardingChecklist from './CenterOnboardingChecklist'

interface Props {
    id: string
    centerDetails: any
    userRole: string | null
}

export default function ProfessionalDashboard({ id, centerDetails, userRole }: Props) {
    const supabase = createClient()
    const [loading, setLoading] = useState(true)
    const [pending, setPending] = useState<any[]>([])
    const [todayBookings, setTodayBookings] = useState<any[]>([])
    const [services, setServices] = useState<any[]>([])
    const [avgRating, setAvgRating] = useState<number | null>(null)
    const [reviewCount, setReviewCount] = useState(0)
    const [monthRevenue, setMonthRevenue] = useState(0)
    const [activeChats, setActiveChats] = useState<any[]>([])
    const [stripeReady, setStripeReady] = useState(false)
    const [processing, setProcessing] = useState<string | null>(null)
    const [rejectModal, setRejectModal] = useState<any | null>(null)
    const [rejectReason, setRejectReason] = useState('')
    const [toast, setToast] = useState<string | null>(null)
    const [copiedLink, setCopiedLink] = useState(false)
    const [stripeBalance, setStripeBalance] = useState<{ available: number; pending: number } | null>(null)
    const [showPayoutModal, setShowPayoutModal] = useState(false)
    const [payoutAmount, setPayoutAmount] = useState<string>('')
    const [payoutLoading, setPayoutLoading] = useState(false)

    const typeLabel = getTypeLabel(centerDetails?.center_type)
    const isOwner   = userRole === 'owner' || userRole === 'head_coach'
    const todayLabel = new Date().toLocaleDateString('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    })

    function showToast(msg: string) {
        setToast(msg)
        setTimeout(() => setToast(null), 3200)
    }

    async function handleShareProfile() {
        try {
            const url = `${window.location.origin}/trainer/${id}`
            await navigator.clipboard.writeText(url)
            setCopiedLink(true)
            showToast('Enlace de perfil copiado')
            setTimeout(() => setCopiedLink(false), 2000)
        } catch {
            showToast('No se pudo copiar el enlace')
        }
    }

    useEffect(() => { loadAll() }, [id])

    async function loadAll() {
        setLoading(true)
        const todayStart = new Date(); todayStart.setHours(0, 0, 0, 0)
        const todayEnd   = new Date(); todayEnd.setHours(23, 59, 59, 999)
        const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0)

        const [
            pendingRes, todayRes, servicesRes,
            reviewsRes, revenueRes, chatsRes, orgRes
        ] = await Promise.all([
            supabase.from('service_bookings')
                .select('*, client:client_id(full_name, avatar_url, username)')
                .eq('professional_id', id).eq('status', 'pending')
                .order('created_at', { ascending: false }).limit(10),

            supabase.from('service_bookings')
                .select('*, client:client_id(full_name, avatar_url)')
                .eq('professional_id', id)
                .in('status', ['accepted', 'paid', 'in_progress'])
                .gte('scheduled_at', todayStart.toISOString())
                .lte('scheduled_at', todayEnd.toISOString())
                .order('scheduled_at', { ascending: true }),

            supabase.from('professional_services')
                .select('*').eq('organization_id', id)
                .eq('is_active', true).order('created_at'),

            supabase.from('service_reviews')
                .select('rating').eq('professional_id', id),

            supabase.from('service_bookings')
                .select('professional_payout_amount')
                .eq('professional_id', id)
                .in('status', ['completed', 'paid_out'])
                .gte('completed_at', monthStart.toISOString()),

            supabase.from('service_conversations')
                .select('*, booking:booking_id(service_name, client_id, status, client:client_id(full_name, avatar_url))')
                .eq('professional_id', id)
                .order('last_message_at', { ascending: false }).limit(5),

            supabase.from('organizations')
                .select('stripe_onboarding_complete').eq('id', id).single(),
        ])

        setPending(pendingRes.data ?? [])
        setTodayBookings(todayRes.data ?? [])
        setServices(servicesRes.data ?? [])

        const reviews = reviewsRes.data ?? []
        setReviewCount(reviews.length)
        setAvgRating(reviews.length > 0
            ? reviews.reduce((s: number, r: any) => s + r.rating, 0) / reviews.length
            : null)

        const rev = (revenueRes.data ?? []).reduce((s: number, b: any) => s + Number(b.professional_payout_amount || 0), 0)
        setMonthRevenue(rev)

        setActiveChats(chatsRes.data ?? [])
        setStripeReady(orgRes.data?.stripe_onboarding_complete ?? false)
        setLoading(false)

        if (orgRes.data?.stripe_onboarding_complete) {
            getProfessionalBalance(id).then((balanceRes) => {
                if (!balanceRes.error) {
                    setStripeBalance(balanceRes as any)
                }
            })
        }
    }

    async function handleAccept(booking: any) {
        setProcessing(booking.id)
        const res = await acceptServiceBooking(booking.id, id)
        if (res.error) showToast(res.error)
        else {
            setPending(p => p.filter(b => b.id !== booking.id))
            showToast('Reserva aceptada')
        }
        setProcessing(null)
    }

    async function handleReject() {
        if (!rejectModal || !rejectReason.trim()) return
        setProcessing(rejectModal.id)
        const res = await rejectServiceBooking(rejectModal.id, id, rejectReason.trim())
        if (res.error) showToast(res.error)
        else {
            setPending(p => p.filter(b => b.id !== rejectModal.id))
            showToast('Solicitud rechazada')
            setRejectModal(null)
            setRejectReason('')
        }
        setProcessing(null)
    }

    async function handlePayout() {
        const amt = parseFloat(payoutAmount)
        if (isNaN(amt) || amt <= 0 || !stripeBalance || amt > stripeBalance.available) {
            return showToast('Cantidad inválida')
        }
        setPayoutLoading(true)
        const res = await requestPayout(id, amt)
        if (res.error) {
            showToast(res.error)
        } else {
            showToast('Retiro solicitado con éxito')
            setShowPayoutModal(false)
            setPayoutAmount('')
            loadAll()
        }
        setPayoutLoading(false)
    }

    function fmtTime(iso: string) {
        try { return new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }) } catch { return '' }
    }
    function fmtDate(iso: string) {
        try { return new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) } catch { return '' }
    }

    const availableBalance = stripeBalance?.available ?? 0

    return (
        <div className="px-4 sm:px-6 py-6 max-w-7xl mx-auto space-y-6 animate-fade-in">

            {toast && (
                <div className="fixed bottom-6 right-6 z-50 bg-card border border-border border-l-2 border-l-brand-red text-foreground px-4 py-3 rounded-xl font-bold text-xs shadow-2xl flex items-center gap-2.5 animate-fade-in">
                    <CheckCircle2 className="w-4 h-4 text-brand-red shrink-0" />
                    <span>{toast}</span>
                </div>
            )}

            {/* Quick-Start Onboarding Checklist (Owners) */}
            {isOwner && !loading && (
                <CenterOnboardingChecklist
                    id={id}
                    centerName={centerDetails?.name}
                    logoUrl={centerDetails?.logo_url}
                    bio={centerDetails?.bio}
                    address={centerDetails?.address}
                    isProfessional={true}
                    totalServices={services.length}
                    stripeOnboardingComplete={stripeReady}
                    subscriptionStatus={centerDetails?.subscription_status}
                    trialEndsAt={centerDetails?.trial_ends_at}
                />
            )}

            {/* ── EXECUTIVE HERO HEADER ──────────────────────────────────────── */}
            <div className="dark-section relative rounded-2xl overflow-hidden border border-border bg-zinc-950">
                {centerDetails.cover_photo_url
                    ? <img src={centerDetails.cover_photo_url} className="absolute inset-0 w-full h-full object-cover opacity-25" alt="" />
                    : <div className="absolute inset-0 bg-gradient-to-br from-brand-red/15 via-zinc-950 to-zinc-900" />
                }
                <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/60 to-black/30" />

                <div className="relative z-10 p-5 sm:p-6 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
                    <div className="flex items-center gap-4 min-w-0">
                        {centerDetails.logo_url
                            ? <img src={centerDetails.logo_url} className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover border border-white/15 shadow-lg shrink-0" alt={centerDetails.name} />
                            : <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-brand-red/15 border border-brand-red/30 flex items-center justify-center text-brand-red font-heading font-black text-xl shrink-0">
                                {(centerDetails.name || 'P').slice(0, 2).toUpperCase()}
                              </div>
                        }
                        <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest px-2.5 py-0.5 rounded-md bg-brand-red/15 text-brand-red border border-brand-red/30">
                                    {typeLabel}
                                </span>
                                {stripeReady
                                    ? <span className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-black/50 backdrop-blur-sm border border-white/15 border-l-2 border-l-emerald-500 text-white/90">
                                        Cobros activos
                                      </span>
                                    : <Link href={`/dashboard/gyms/${id}/settings/billing`} className="inline-flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-md bg-black/50 backdrop-blur-sm border border-white/15 border-l-2 border-l-brand-red text-white hover:bg-black/70 transition-colors">
                                        Configurar cobros
                                      </Link>
                                }
                                <span className="hidden sm:inline text-[10px] font-mono uppercase tracking-wider text-white/45 capitalize">
                                    · {todayLabel}
                                </span>
                            </div>
                            <h1 className="text-xl sm:text-2xl md:text-3xl font-heading font-black italic uppercase text-white leading-tight truncate">
                                {centerDetails.name}
                            </h1>
                            {(centerDetails.city || centerDetails.country) && (
                                <p className="text-white/60 text-xs sm:text-sm mt-1 flex items-center gap-1.5">
                                    <MapPin className="w-3.5 h-3.5 text-brand-red shrink-0" />
                                    <span>{[centerDetails.city, centerDetails.country].filter(Boolean).join(', ')}</span>
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap w-full lg:w-auto">
                        <button
                            type="button"
                            onClick={handleShareProfile}
                            className="bg-white/10 border border-white/15 text-white px-3.5 py-2 rounded-lg font-bold text-xs hover:bg-white/15 transition-colors flex items-center gap-1.5"
                        >
                            {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Share2 className="w-3.5 h-3.5" />}
                            <span>{copiedLink ? 'Copiado' : 'Compartir'}</span>
                        </button>
                        <Link href={`/trainer/${id}`}
                            className="bg-white/10 border border-white/15 text-white px-3.5 py-2 rounded-lg font-bold text-xs hover:bg-white/15 transition-colors flex items-center gap-1.5">
                            <ArrowUpRight className="w-3.5 h-3.5" /> Perfil público
                        </Link>
                        {isOwner && (
                            <Link href={`/trainer/${id}/edit`}
                                className="bg-white/10 border border-white/15 text-white px-3.5 py-2 rounded-lg font-bold text-xs hover:bg-white/15 transition-colors flex items-center gap-1.5">
                                <Edit className="w-3.5 h-3.5" /> Editar
                            </Link>
                        )}
                        <Link href={`/dashboard/gyms/${id}/bookings`}
                            className="bg-brand-red text-white px-4 py-2 rounded-lg font-bold text-xs hover:bg-red-600 transition-colors flex items-center gap-1.5 ml-auto lg:ml-0">
                            <Calendar className="w-3.5 h-3.5" /> Reservas
                        </Link>
                    </div>
                </div>
            </div>

            {/* ── QUICK OPERATIONS BAR ───────────────────────────────────────── */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {[
                    { label: 'Agenda',      sub: 'Sesiones y huecos',   href: `/dashboard/gyms/${id}/schedule`,         icon: Calendar },
                    { label: 'Servicios',   sub: 'Tarifas y duración',  href: `/dashboard/gyms/${id}/services`,         icon: Briefcase },
                    { label: 'Clientes',    sub: 'Historial y fichas',  href: `/dashboard/gyms/${id}/members`,          icon: Users },
                    { label: 'Facturación', sub: 'Stripe y retiros',    href: `/dashboard/gyms/${id}/settings/billing`, icon: BanknoteIcon },
                ].map(({ label, sub, href, icon: Icon }) => (
                    <Link
                        key={href}
                        href={href}
                        className="group flex items-center gap-3 p-3 rounded-xl bg-card border border-border hover:border-brand-red/40 hover:bg-muted/30 transition-all"
                    >
                        <div className="w-9 h-9 rounded-lg bg-muted/60 border border-border group-hover:border-brand-red/30 group-hover:bg-brand-red/10 flex items-center justify-center shrink-0 transition-colors">
                            <Icon className="w-4 h-4 text-muted-foreground group-hover:text-brand-red transition-colors" />
                        </div>
                        <div className="min-w-0">
                            <p className="text-foreground font-bold text-xs sm:text-sm truncate">{label}</p>
                            <p className="text-muted-foreground text-[11px] truncate">{sub}</p>
                        </div>
                    </Link>
                ))}
            </div>

            {/* ── KPIs (4 EXECUTIVE METRICS) ─────────────────────────────────── */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {/* 1. Solicitudes */}
                <Link
                    href={`/dashboard/gyms/${id}/bookings`}
                    className={`group bg-card border rounded-xl p-4 flex flex-col justify-between gap-3 hover:bg-muted/30 transition-colors ${pending.length > 0 ? 'border-border border-l-2 border-l-brand-red' : 'border-border'}`}
                >
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">Solicitudes</span>
                        <AlertCircle className={`w-4 h-4 ${pending.length > 0 ? 'text-brand-red' : 'text-muted-foreground/60'}`} />
                    </div>
                    <div>
                        <p className="text-2xl sm:text-3xl font-heading font-black text-foreground leading-none">
                            {loading ? '…' : pending.length}
                        </p>
                        <p className={`text-xs mt-1.5 ${pending.length > 0 ? 'text-brand-red font-semibold' : 'text-muted-foreground'}`}>
                            {pending.length > 0 ? 'Requieren respuesta' : 'Todo al día'}
                        </p>
                    </div>
                </Link>

                {/* 2. Agenda hoy */}
                <Link
                    href={`/dashboard/gyms/${id}/schedule`}
                    className="group bg-card border border-border rounded-xl p-4 flex flex-col justify-between gap-3 hover:bg-muted/30 transition-colors"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">Agenda hoy</span>
                        <Calendar className="w-4 h-4 text-muted-foreground/60 group-hover:text-brand-red transition-colors" />
                    </div>
                    <div>
                        <p className="text-2xl sm:text-3xl font-heading font-black text-foreground leading-none">
                            {loading ? '…' : todayBookings.length}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1.5">
                            {todayBookings.length === 1 ? 'sesión confirmada' : 'sesiones confirmadas'}
                        </p>
                    </div>
                </Link>

                {/* 3. Ingresos del mes */}
                <Link
                    href={`/dashboard/gyms/${id}/analytics`}
                    className="group bg-card border border-border rounded-xl p-4 flex flex-col justify-between gap-3 hover:bg-muted/30 transition-colors"
                >
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">Ingresos mes</span>
                        <TrendingUp className="w-4 h-4 text-muted-foreground/60 group-hover:text-brand-red transition-colors" />
                    </div>
                    <div>
                        <p className="text-2xl sm:text-3xl font-heading font-black text-foreground leading-none">
                            {loading ? '…' : `€${monthRevenue.toFixed(0)}`}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1.5">neto completado</p>
                    </div>
                </Link>

                {/* 4. Saldo disponible + Retirar */}
                <div className="bg-card border border-border rounded-xl p-4 flex flex-col justify-between gap-3">
                    <div className="flex items-center justify-between gap-2">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">Saldo</span>
                        {stripeReady ? (
                            <button
                                type="button"
                                onClick={() => {
                                    setPayoutAmount(availableBalance > 0 ? availableBalance.toFixed(2) : '')
                                    setShowPayoutModal(true)
                                }}
                                disabled={availableBalance <= 0}
                                className={`text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md border transition-colors ${
                                    availableBalance > 0
                                        ? 'bg-brand-red text-white border-brand-red hover:bg-red-600'
                                        : 'bg-muted/50 text-muted-foreground border-border cursor-not-allowed'
                                }`}
                            >
                                Retirar
                            </button>
                        ) : (
                            <Wallet className="w-4 h-4 text-muted-foreground/60" />
                        )}
                    </div>
                    <div>
                        <p className="text-2xl sm:text-3xl font-heading font-black text-foreground leading-none">
                            {loading ? '…' : `€${availableBalance.toFixed(2)}`}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1.5">
                            {stripeBalance?.pending
                                ? `€${stripeBalance.pending.toFixed(2)} en proceso`
                                : stripeReady ? 'disponible para retirar' : 'conecta Stripe para cobrar'}
                        </p>
                    </div>
                </div>
            </div>

            {/* ── MAIN GRID ──────────────────────────────────────────────────── */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                {/* ── LEFT (2/3) ──────────────────────────────────────────── */}
                <div className="lg:col-span-2 space-y-6">

                    {/* SOLICITUDES PENDIENTES */}
                    <Section
                        title={`Solicitudes pendientes${pending.length > 0 ? ` (${pending.length})` : ''}`}
                        icon={AlertCircle}
                        action={{ label: 'Ver todas', href: `/dashboard/gyms/${id}/bookings` }}
                        urgent={pending.length > 0}
                    >
                        {loading ? <Spinner /> : pending.length === 0
                            ? <EmptyState icon={CheckCircle2} text="Sin solicitudes pendientes — todo al día" />
                            : <div className="space-y-2.5">
                                {pending.slice(0, 5).map(booking => {
                                    const client = booking.client || {}
                                    const isProc = processing === booking.id
                                    const modality = SERVICE_MODALITIES.find(m => m.key === booking.modality)
                                    return (
                                        <div key={booking.id} className="flex flex-col sm:flex-row sm:items-center gap-3 p-3.5 bg-muted/30 border border-border border-l-2 border-l-brand-red rounded-xl">
                                            <div className="flex items-center gap-3 flex-1 min-w-0">
                                                {client.avatar_url
                                                    ? <img src={client.avatar_url} className="w-9 h-9 rounded-lg object-cover shrink-0 border border-border" alt={client.full_name} />
                                                    : <div className="w-9 h-9 rounded-lg bg-muted border border-border flex items-center justify-center font-black text-sm text-foreground shrink-0">{(client.full_name || '?')[0]}</div>
                                                }
                                                <div className="min-w-0">
                                                    <p className="text-foreground font-bold text-sm truncate">{client.full_name || client.username || 'Cliente'}</p>
                                                    <p className="text-muted-foreground text-xs truncate">
                                                        {booking.service_name} · €{Number(booking.service_price).toFixed(2)}
                                                        {modality && <> · {modality.label}</>}
                                                        {booking.scheduled_at && <> · {fmtDate(booking.scheduled_at)} {fmtTime(booking.scheduled_at)}</>}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex gap-2 shrink-0">
                                                <button
                                                    type="button"
                                                    onClick={() => handleAccept(booking)}
                                                    disabled={!!isProc}
                                                    className="flex items-center gap-1.5 px-3.5 py-2 bg-foreground text-background rounded-lg text-xs font-bold hover:opacity-90 transition-opacity disabled:opacity-50"
                                                >
                                                    {isProc ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                                    Aceptar
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => { setRejectModal(booking); setRejectReason('') }}
                                                    aria-label="Rechazar solicitud"
                                                    className="flex items-center justify-center px-3 py-2 bg-muted/60 border border-border text-muted-foreground hover:text-brand-red hover:border-brand-red/30 rounded-lg text-xs font-bold transition-colors"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>
                                    )
                                })}
                            </div>
                        }
                    </Section>

                    {/* AGENDA HOY */}
                    <Section title="Agenda de hoy" icon={Calendar} action={{ label: 'Abrir agenda', href: `/dashboard/gyms/${id}/schedule` }}>
                        {loading ? <Spinner /> : todayBookings.length === 0
                            ? <EmptyState icon={Calendar} text="Sin sesiones confirmadas para hoy" />
                            : <div className="space-y-2">
                                {todayBookings.map(booking => {
                                    const client = booking.client || {}
                                    const status = BOOKING_STATUS_LABELS[booking.status]
                                    const modality = SERVICE_MODALITIES.find(m => m.key === booking.modality)
                                    return (
                                        <Link key={booking.id} href={`/dashboard/bookings/${booking.id}`}
                                            className="flex items-center gap-3 p-3.5 bg-muted/25 border border-border rounded-xl hover:border-brand-red/30 hover:bg-muted/45 transition-all group">
                                            <div className="w-14 shrink-0 text-center">
                                                <p className="text-brand-red font-mono font-black text-sm leading-none">{fmtTime(booking.scheduled_at)}</p>
                                                <p className="text-muted-foreground font-mono text-[10px] mt-1">{booking.duration_minutes}m</p>
                                            </div>
                                            <div className="w-px h-8 bg-border shrink-0" />
                                            <div className="flex items-center gap-2.5 flex-1 min-w-0">
                                                {client.avatar_url
                                                    ? <img src={client.avatar_url} className="w-8 h-8 rounded-lg object-cover shrink-0 border border-border" alt={client.full_name} />
                                                    : <div className="w-8 h-8 rounded-lg bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red font-black text-xs shrink-0">{(client.full_name || '?')[0]}</div>
                                                }
                                                <div className="min-w-0">
                                                    <p className="text-foreground font-bold text-sm truncate">{client.full_name || 'Cliente'}</p>
                                                    <p className="text-muted-foreground text-xs truncate">{booking.service_name}{modality ? ` · ${modality.label}` : ''}</p>
                                                </div>
                                            </div>
                                            <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded-md bg-muted border border-border text-foreground/80 shrink-0">
                                                {status?.label}
                                            </span>
                                            <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground shrink-0 transition-colors" />
                                        </Link>
                                    )
                                })}
                            </div>
                        }
                    </Section>

                    {/* CONVERSACIONES ACTIVAS */}
                    <Section title="Mensajes recientes" icon={MessageSquare} action={{ label: 'Ver reservas', href: `/dashboard/gyms/${id}/bookings` }}>
                        {loading ? <Spinner /> : activeChats.length === 0
                            ? <EmptyState icon={MessageSquare} text="Sin conversaciones activas con clientes" />
                            : <div className="space-y-1">
                                {activeChats.map((conv: any) => {
                                    const booking = conv.booking || {}
                                    const client  = booking.client || {}
                                    return (
                                        <Link key={conv.id} href={`/dashboard/bookings/${conv.booking_id}`}
                                            className="flex items-center gap-3 p-3 rounded-xl hover:bg-muted/40 transition-colors group">
                                            {client.avatar_url
                                                ? <img src={client.avatar_url} className="w-9 h-9 rounded-lg object-cover shrink-0 border border-border" alt={client.full_name} />
                                                : <div className="w-9 h-9 rounded-lg bg-brand-red/10 border border-brand-red/20 flex items-center justify-center text-brand-red font-black text-sm shrink-0">{(client.full_name || '?')[0]}</div>
                                            }
                                            <div className="flex-1 min-w-0">
                                                <p className="text-foreground font-bold text-sm truncate">{client.full_name || 'Cliente'}</p>
                                                <p className="text-muted-foreground text-xs truncate">{booking.service_name}</p>
                                            </div>
                                            {conv.last_message_at && (
                                                <p className="text-muted-foreground font-mono text-[10px] shrink-0">{fmtDate(conv.last_message_at)}</p>
                                            )}
                                            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground shrink-0 transition-colors" />
                                        </Link>
                                    )
                                })}
                            </div>
                        }
                    </Section>
                </div>

                {/* ── RIGHT (1/3) ─────────────────────────────────────────── */}
                <div className="space-y-5">

                    {/* Stripe Connect status */}
                    {!stripeReady && (
                        <div className="p-5 rounded-xl bg-card border border-border border-l-2 border-l-brand-red space-y-3">
                            <div className="flex items-center gap-2.5">
                                <div className="w-8 h-8 rounded-lg bg-brand-red/10 border border-brand-red/20 flex items-center justify-center shrink-0">
                                    <BanknoteIcon className="w-4 h-4 text-brand-red" />
                                </div>
                                <p className="text-foreground font-heading font-black text-xs uppercase tracking-wider">Activa los cobros</p>
                            </div>
                            <p className="text-muted-foreground text-xs leading-relaxed">Conecta tu cuenta bancaria con Stripe para recibir el 90% de cada servicio directamente.</p>
                            <Link href={`/dashboard/gyms/${id}/settings/billing`}
                                className="w-full bg-brand-red text-white py-2.5 rounded-lg font-bold text-xs uppercase tracking-wider flex items-center justify-center gap-2 hover:bg-red-600 transition-colors">
                                <BanknoteIcon className="w-4 h-4" /> Configurar pagos
                            </Link>
                        </div>
                    )}

                    {stripeReady && (
                        <Link
                            href={`/dashboard/gyms/${id}/settings/billing`}
                            className="group p-4 rounded-xl bg-card border border-border border-l-2 border-l-emerald-500 hover:bg-muted/40 transition-colors flex items-center gap-3.5"
                        >
                            <div className="w-9 h-9 rounded-lg bg-muted/60 border border-border flex items-center justify-center shrink-0">
                                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                            </div>
                            <div className="min-w-0">
                                <p className="text-foreground font-heading font-black text-xs uppercase tracking-wider">Cobros activos</p>
                                <p className="text-muted-foreground text-xs mt-0.5">Recibes el 90% de cada servicio</p>
                            </div>
                            <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-foreground group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all ml-auto shrink-0" />
                        </Link>
                    )}

                    {/* Mis servicios */}
                    <div className="bg-card border border-border rounded-xl overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-3.5 border-b border-border">
                            <div className="flex items-center gap-2">
                                <Briefcase className="w-4 h-4 text-brand-red" />
                                <h3 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">Mis Servicios</h3>
                            </div>
                            <Link href={`/dashboard/gyms/${id}/services`} className="text-xs font-bold text-brand-red hover:underline flex items-center gap-0.5">
                                Gestionar <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>
                        <div className="p-2.5 space-y-1">
                            {loading ? <Spinner /> : services.length === 0
                                ? <div className="py-6 text-center px-3">
                                    <p className="text-muted-foreground text-xs mb-3">Aún no tienes servicios publicados</p>
                                    <Link href={`/dashboard/gyms/${id}/services`}
                                        className="inline-flex items-center gap-1 text-xs font-bold text-brand-red hover:underline">
                                        <Plus className="w-3.5 h-3.5" /> Crear primer servicio
                                    </Link>
                                  </div>
                                : services.slice(0, 5).map((s: any) => (
                                    <Link
                                        key={s.id}
                                        href={`/dashboard/gyms/${id}/services`}
                                        className="flex items-center justify-between px-3 py-2.5 rounded-lg hover:bg-muted/40 transition-colors"
                                    >
                                        <div className="min-w-0">
                                            <p className="text-foreground text-sm font-bold truncate">{s.name}</p>
                                            <p className="text-muted-foreground text-xs">{s.duration_minutes} min</p>
                                        </div>
                                        <span className="text-foreground font-mono font-bold text-sm ml-4 shrink-0">€{Number(s.price).toFixed(0)}</span>
                                    </Link>
                                ))
                            }
                        </div>
                    </div>

                    {/* Disponibilidad */}
                    <Link href={`/dashboard/gyms/${id}/services`}
                        className="flex items-center gap-3 p-4 bg-card border border-border rounded-xl hover:border-brand-red/40 hover:bg-muted/30 transition-all group">
                        <div className="w-9 h-9 rounded-lg bg-muted/60 border border-border group-hover:border-brand-red/30 group-hover:bg-brand-red/10 flex items-center justify-center shrink-0 transition-colors">
                            <Clock className="w-4 h-4 text-muted-foreground group-hover:text-brand-red transition-colors" />
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-foreground font-bold text-sm">Disponibilidad</p>
                            <p className="text-muted-foreground text-xs">Configura tus horarios de atención</p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-brand-red transition-colors" />
                    </Link>

                    {/* Reputación / Valoraciones */}
                    <div className="p-4 bg-card border border-border rounded-xl space-y-2.5">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Star className="w-4 h-4 text-brand-red" />
                                <p className="text-xs font-heading font-black uppercase tracking-wider text-foreground">Reputación</p>
                            </div>
                            <Link href={`/trainer/${id}`} className="text-[11px] font-bold text-muted-foreground hover:text-foreground transition-colors">
                                Ver perfil
                            </Link>
                        </div>
                        {reviewCount > 0 ? (
                            <div className="flex items-end gap-3 pt-1">
                                <span className="text-3xl font-heading font-black text-foreground leading-none">{avgRating?.toFixed(1)}</span>
                                <div className="pb-0.5">
                                    <div className="flex gap-0.5 mb-1">
                                        {[1, 2, 3, 4, 5].map(i => (
                                            <Star key={i} className={`w-3.5 h-3.5 ${(avgRating || 0) >= i ? 'text-amber-500 fill-amber-500' : 'text-muted-foreground/30'}`} />
                                        ))}
                                    </div>
                                    <p className="text-muted-foreground text-xs">{reviewCount} reseña{reviewCount !== 1 ? 's' : ''} verificada{reviewCount !== 1 ? 's' : ''}</p>
                                </div>
                            </div>
                        ) : (
                            <p className="text-muted-foreground text-xs leading-relaxed">
                                Todavía no tienes reseñas. Comparte tu perfil público al terminar tus sesiones.
                            </p>
                        )}
                    </div>
                </div>
            </div>

            {/* ── REJECT MODAL ───────────────────────────────────────────────── */}
            {rejectModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
                    <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm space-y-4 shadow-2xl">
                        <div>
                            <h3 className="text-foreground font-heading font-black uppercase text-base">Rechazar solicitud</h3>
                            <p className="text-muted-foreground text-xs mt-1">Indica brevemente el motivo para notificar al cliente.</p>
                        </div>
                        <textarea
                            value={rejectReason}
                            onChange={e => setRejectReason(e.target.value)}
                            placeholder="Ej. Horario no disponible, te propongo otro día..."
                            rows={3}
                            className="w-full bg-muted/40 border border-border rounded-xl px-3.5 py-2.5 text-foreground placeholder:text-muted-foreground text-sm outline-none focus:border-brand-red/50 resize-none"
                        />
                        <div className="flex gap-2.5">
                            <button
                                type="button"
                                onClick={() => setRejectModal(null)}
                                className="flex-1 py-2.5 rounded-xl border border-border text-muted-foreground font-bold text-xs uppercase tracking-wider hover:bg-muted/50 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={handleReject}
                                disabled={!rejectReason.trim() || !!processing}
                                className="flex-1 py-2.5 rounded-xl bg-brand-red text-white font-bold text-xs uppercase tracking-wider hover:bg-red-600 transition-colors disabled:opacity-50"
                            >
                                {processing ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Rechazar'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* ── PAYOUT MODAL ───────────────────────────────────────────────── */}
            {showPayoutModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm">
                    <div className="bg-card border border-border rounded-2xl p-6 w-full max-w-sm space-y-4 shadow-2xl">
                        <div className="flex items-start justify-between gap-2">
                            <div>
                                <h3 className="text-foreground font-heading font-black uppercase text-base">Retirar saldo</h3>
                                <p className="text-muted-foreground text-xs mt-1">
                                    Disponible: <span className="font-mono font-bold text-foreground">€{availableBalance.toFixed(2)}</span>
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowPayoutModal(false)}
                                className="p-1 text-muted-foreground hover:text-foreground transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="space-y-2">
                            <label className="text-[11px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                                Importe a retirar (EUR)
                            </label>
                            <div className="relative">
                                <Euro className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                                <input
                                    type="number"
                                    min="1"
                                    max={availableBalance}
                                    step="0.01"
                                    value={payoutAmount}
                                    onChange={e => setPayoutAmount(e.target.value)}
                                    placeholder="0.00"
                                    className="w-full bg-muted/40 border border-border rounded-xl pl-9 pr-16 py-2.5 text-foreground font-mono font-bold text-sm outline-none focus:border-brand-red/50"
                                />
                                <button
                                    type="button"
                                    onClick={() => setPayoutAmount(availableBalance.toFixed(2))}
                                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono font-bold uppercase text-brand-red hover:underline"
                                >
                                    Máx
                                </button>
                            </div>
                        </div>

                        <div className="flex gap-2.5 pt-1">
                            <button
                                type="button"
                                onClick={() => setShowPayoutModal(false)}
                                className="flex-1 py-2.5 rounded-xl border border-border text-muted-foreground font-bold text-xs uppercase tracking-wider hover:bg-muted/50 transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={handlePayout}
                                disabled={payoutLoading || !payoutAmount || parseFloat(payoutAmount) <= 0 || parseFloat(payoutAmount) > availableBalance}
                                className="flex-1 py-2.5 rounded-xl bg-brand-red text-white font-bold text-xs uppercase tracking-wider hover:bg-red-600 transition-colors disabled:opacity-50"
                            >
                                {payoutLoading ? <Loader2 className="w-4 h-4 animate-spin mx-auto" /> : 'Confirmar retiro'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}

function Section({ title, icon: Icon, children, action, urgent }: any) {
    return (
        <div className={`bg-card border rounded-xl overflow-hidden ${urgent ? 'border-border border-l-2 border-l-brand-red' : 'border-border'}`}>
            <div className="flex items-center justify-between px-4 sm:px-5 py-3.5 border-b border-border">
                <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-brand-red shrink-0" />
                    <h3 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">{title}</h3>
                </div>
                {action && (
                    <Link href={action.href} className="text-xs font-bold text-brand-red hover:underline flex items-center gap-0.5 shrink-0">
                        {action.label} <ChevronRight className="w-3.5 h-3.5" />
                    </Link>
                )}
            </div>
            <div className="p-4">{children}</div>
        </div>
    )
}

function Spinner() {
    return (
        <div className="flex items-center justify-center py-8">
            <div className="w-5 h-5 border-2 border-brand-red border-t-transparent rounded-full animate-spin" />
        </div>
    )
}

function EmptyState({ icon: Icon, text }: any) {
    return (
        <div className="flex flex-col items-center justify-center py-8 gap-2 text-center">
            <Icon className="w-6 h-6 text-muted-foreground/40" />
            <p className="text-muted-foreground text-sm">{text}</p>
        </div>
    )
}
