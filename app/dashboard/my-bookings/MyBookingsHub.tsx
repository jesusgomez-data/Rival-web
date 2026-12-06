'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import {
    Calendar, Clock, MapPin, Loader2, X, Hourglass, Dumbbell,
    ChevronRight, Euro, MessageSquare, Star, Check, CreditCard,
    Receipt, Download, ExternalLink, User, Building2
} from 'lucide-react'
import clsx from 'clsx'
import { unenrollFromClass, leaveWaitlist } from '@/app/dashboard/gyms/schedule-actions'
import { confirmServiceCompletedByClient, createServiceReview, verifyBookingPayment } from '@/app/dashboard/gyms/professional-service-actions'
import { BOOKING_STATUS_LABELS, SERVICE_MODALITIES } from '@/lib/professional-types'
import { showToast } from '@/components/GlobalToast'

export interface UpcomingClass {
    id: string
    class_id: string
    name: string
    scheduled_time: string
    duration_minutes: number
    center_id: string
    center_name: string
    center_logo: string | null
    coach_name: string | null
}

export interface MembershipPayment {
    id: string
    plan_name: string | null
    amount: number
    currency: string
    invoice_url: string | null
    invoice_pdf: string | null
    receipt_url: string | null
    paid_at: string
    center_name: string
}

interface Props {
    initialEnrollments: UpcomingClass[]
    initialWaitlist: UpcomingClass[]
    initialBookings: any[]
    initialPayments: MembershipPayment[]
}

type MainSection = 'classes' | 'professionals' | 'payments'

function formatWhen(iso: string) {
    const d = new Date(iso)
    const today = new Date()
    const tomorrow = new Date(today)
    tomorrow.setDate(today.getDate() + 1)
    const isToday = d.toDateString() === today.toDateString()
    const isTomorrow = d.toDateString() === tomorrow.toDateString()
    const time = d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })
    if (isToday) return `Hoy · ${time}`
    if (isTomorrow) return `Mañana · ${time}`
    return `${d.toLocaleDateString('es-ES', { weekday: 'short', day: '2-digit', month: 'short' })} · ${time}`
}

export default function MyBookingsHub({
    initialEnrollments,
    initialWaitlist,
    initialBookings,
    initialPayments,
}: Props) {
    const searchParams = useSearchParams()
    const paymentParam = searchParams.get('payment')

    // Selección inicial inteligente: si viene de Stripe o solo tiene sesiones Pro, abrir Profesionales
    const defaultSection: MainSection =
        paymentParam || (initialEnrollments.length === 0 && initialWaitlist.length === 0 && initialBookings.length > 0)
            ? 'professionals'
            : 'classes'

    const [section, setSection] = useState<MainSection>(defaultSection)

    // ── Estado: Clases ──────────────────────────────────────────
    const [enrollments, setEnrollments] = useState<UpcomingClass[]>(initialEnrollments)
    const [waitlist, setWaitlist] = useState<UpcomingClass[]>(initialWaitlist)
    const [busyClassId, setBusyClassId] = useState<string | null>(null)
    const [confirmClassId, setConfirmClassId] = useState<string | null>(null)

    // ── Estado: Sesiones con Profesionales ──────────────────────
    const [bookings, setBookings] = useState<any[]>(initialBookings)
    const [proFilter, setProFilter] = useState<string>('all')
    const [processingBookingId, setProcessingBookingId] = useState<string | null>(null)
    const [reviewModal, setReviewModal] = useState<any | null>(null)
    const [reviewForm, setReviewForm] = useState({ rating: 5, text: '' })

    useEffect(() => {
        const payment = searchParams.get('payment')
        const bookingId = searchParams.get('booking')
        if (payment === 'success') {
            setSection('professionals')
            showToast('Pago completado — tu reserva está confirmada', 'success')
            if (bookingId) {
                verifyBookingPayment(bookingId).then((res) => {
                    if (res.success && res.status === 'paid') {
                        setBookings((bs) => bs.map((b) => (b.id === bookingId ? { ...b, status: 'paid' } : b)))
                    }
                })
            }
        }
        if (payment === 'cancelled') {
            setSection('professionals')
            showToast('Pago cancelado', 'error')
        }
    }, [searchParams])

    // ── Handlers: Clases ────────────────────────────────────────
    async function handleCancelClass(cls: UpcomingClass) {
        setBusyClassId(cls.id)
        const res = await unenrollFromClass(cls.center_id, cls.class_id)
        setBusyClassId(null)
        setConfirmClassId(null)
        if (res.error) {
            showToast(res.error, 'error')
        } else {
            setEnrollments((prev) => prev.filter((e) => e.id !== cls.id))
            showToast('Reserva de clase cancelada', 'info')
        }
    }

    async function handleLeaveWaitlist(cls: UpcomingClass) {
        setBusyClassId(cls.id)
        const res = await leaveWaitlist(cls.center_id, cls.class_id)
        setBusyClassId(null)
        setConfirmClassId(null)
        if (res.error) {
            showToast(res.error, 'error')
        } else {
            setWaitlist((prev) => prev.filter((e) => e.id !== cls.id))
            showToast('Has salido de la lista de espera', 'info')
        }
    }

    // ── Handlers: Profesionales ─────────────────────────────────
    async function handlePay(booking: any) {
        setProcessingBookingId(booking.id)
        try {
            const res = await fetch('/api/stripe/service-checkout', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ bookingId: booking.id }),
            })
            const data = await res.json()
            if (data.error) {
                showToast(data.error, 'error')
            } else if (data.url) {
                window.location.href = data.url
            }
        } catch {
            showToast('Error al procesar el pago', 'error')
        }
        setProcessingBookingId(null)
    }

    async function handleConfirmCompleted(booking: any) {
        setProcessingBookingId(booking.id)
        const res = await confirmServiceCompletedByClient(booking.id)
        if (res.error) {
            showToast(res.error, 'error')
        } else {
            setBookings((bs) => bs.map((b) => (b.id === booking.id ? { ...b, status: res.newStatus } : b)))
            showToast('Servicio confirmado — ¡gracias!', 'success')
            if (res.newStatus === 'completed') {
                setReviewModal(booking)
                setReviewForm({ rating: 5, text: '' })
            }
        }
        setProcessingBookingId(null)
    }

    async function handleReview() {
        if (!reviewModal) return
        const res = await createServiceReview(reviewModal.id, reviewForm.rating, reviewForm.text)
        if (res.error) {
            showToast(res.error, 'error')
        } else {
            setBookings((bs) => bs.map((b) => (b.id === reviewModal.id ? { ...b, review_left: true } : b)))
            showToast('Reseña publicada — ¡gracias!', 'success')
            setReviewModal(null)
        }
    }

    const totalClasses = enrollments.length + waitlist.length
    const toPayCount = bookings.filter((b) => b.status === 'accepted').length

    const PRO_TABS = [
        { key: 'all', label: 'Todas' },
        { key: 'pending', label: 'Pendientes' },
        { key: 'accepted', label: 'Por pagar' },
        { key: 'paid', label: 'Pagadas' },
        { key: 'completed', label: 'Completadas' },
    ]

    const filteredBookings = bookings.filter((b) => {
        if (proFilter === 'all') return true
        if (proFilter === 'completed') return ['completed', 'paid_out', 'completed_by_pro', 'completed_by_client'].includes(b.status)
        if (proFilter === 'paid') return ['paid', 'in_progress'].includes(b.status)
        return b.status === proFilter
    })

    return (
        <div className="max-w-5xl mx-auto px-3 sm:px-6 py-5 sm:py-6 space-y-6 animate-in fade-in duration-300">
            {/* ── Header único ── */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                    <h1 className="font-heading text-3xl sm:text-4xl font-black italic uppercase tracking-tight text-foreground leading-none">
                        MIS <span className="text-brand-red">RESERVAS</span>
                    </h1>
                    <p className="text-xs sm:text-sm text-muted-foreground mt-1.5">
                        Gestiona tus clases de box, sesiones con profesionales y recibos en un solo lugar.
                    </p>
                </div>

                <div className="flex items-center gap-2 w-full sm:w-auto">
                    <Link
                        href="/dashboard/gyms"
                        className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-brand-red hover:bg-red-600 text-white text-xs font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all shadow-md"
                    >
                        <Building2 className="w-3.5 h-3.5" />
                        <span>Reservar Clase</span>
                    </Link>
                    <Link
                        href="/dashboard/gyms?type=personal_trainer"
                        className="flex-1 sm:flex-none px-4 py-2.5 rounded-xl bg-card border border-border hover:border-brand-red/40 text-foreground text-xs font-black uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all"
                    >
                        <User className="w-3.5 h-3.5 text-brand-red" />
                        <span>Profesionales</span>
                    </Link>
                </div>
            </div>

            {/* ── KPI Strip (3 métricas limpias) ── */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <button
                    type="button"
                    onClick={() => setSection('classes')}
                    className={clsx(
                        'text-left bg-card border rounded-2xl p-3.5 sm:p-4 transition-all',
                        section === 'classes' ? 'border-brand-red/50 shadow-sm' : 'border-border hover:border-brand-red/25'
                    )}
                >
                    <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                            Clases Box
                        </span>
                        <Calendar className="w-3.5 h-3.5 text-brand-red shrink-0" />
                    </div>
                    <p className="font-heading text-2xl sm:text-3xl font-black italic text-foreground mt-1 tabular-nums">
                        {totalClasses}
                    </p>
                    <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                        {waitlist.length > 0 ? `${enrollments.length} confirmadas · ${waitlist.length} espera` : 'Próximas sesiones'}
                    </p>
                </button>

                <button
                    type="button"
                    onClick={() => setSection('professionals')}
                    className={clsx(
                        'text-left bg-card border rounded-2xl p-3.5 sm:p-4 transition-all',
                        section === 'professionals' ? 'border-brand-red/50 shadow-sm' : 'border-border hover:border-brand-red/25'
                    )}
                >
                    <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                            Sesiones Pro
                        </span>
                        <User className="w-3.5 h-3.5 text-brand-red shrink-0" />
                    </div>
                    <p className="font-heading text-2xl sm:text-3xl font-black italic text-foreground mt-1 tabular-nums">
                        {bookings.length}
                    </p>
                    <p className="text-[10px] truncate mt-0.5">
                        {toPayCount > 0 ? (
                            <span className="text-brand-red font-bold">{toPayCount} pendiente{toPayCount !== 1 ? 's' : ''} de pago</span>
                        ) : (
                            <span className="text-muted-foreground">Entrenadores y fisios</span>
                        )}
                    </p>
                </button>

                <button
                    type="button"
                    onClick={() => setSection('payments')}
                    className={clsx(
                        'text-left bg-card border rounded-2xl p-3.5 sm:p-4 transition-all',
                        section === 'payments' ? 'border-brand-red/50 shadow-sm' : 'border-border hover:border-brand-red/25'
                    )}
                >
                    <div className="flex items-center justify-between gap-1">
                        <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                            Recibos
                        </span>
                        <Receipt className="w-3.5 h-3.5 text-brand-red shrink-0" />
                    </div>
                    <p className="font-heading text-2xl sm:text-3xl font-black italic text-foreground mt-1 tabular-nums">
                        {initialPayments.length}
                    </p>
                    <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                        Cuotas y facturas
                    </p>
                </button>
            </div>

            {/* ── Navegación principal por pestañas ── */}
            <div className="grid grid-cols-3 sm:inline-flex bg-card border border-border p-1 rounded-2xl gap-1">
                <button
                    type="button"
                    onClick={() => setSection('classes')}
                    className={clsx(
                        'px-3 sm:px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5',
                        section === 'classes' ? 'bg-brand-red text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    )}
                >
                    <Dumbbell className="w-3.5 h-3.5 hidden sm:inline" />
                    <span>Clases</span>
                    <span className={clsx('font-mono text-[10px] px-1.5 py-0.5 rounded-md', section === 'classes' ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground')}>
                        {totalClasses}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => setSection('professionals')}
                    className={clsx(
                        'px-3 sm:px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5',
                        section === 'professionals' ? 'bg-brand-red text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    )}
                >
                    <User className="w-3.5 h-3.5 hidden sm:inline" />
                    <span>Profesionales</span>
                    <span className={clsx('font-mono text-[10px] px-1.5 py-0.5 rounded-md', section === 'professionals' ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground')}>
                        {bookings.length}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => setSection('payments')}
                    className={clsx(
                        'px-3 sm:px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider transition-all flex items-center justify-center gap-1.5',
                        section === 'payments' ? 'bg-brand-red text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'
                    )}
                >
                    <Receipt className="w-3.5 h-3.5 hidden sm:inline" />
                    <span>Pagos</span>
                    <span className={clsx('font-mono text-[10px] px-1.5 py-0.5 rounded-md', section === 'payments' ? 'bg-white/20 text-white' : 'bg-muted text-muted-foreground')}>
                        {initialPayments.length}
                    </span>
                </button>
            </div>

            {/* ══════════════════════════════════════════════════════════ */}
            {/* TAB 1: CLASES DE BOX                                      */}
            {/* ══════════════════════════════════════════════════════════ */}
            {section === 'classes' && (
                <div className="space-y-3">
                    {totalClasses === 0 ? (
                        <div className="text-center py-14 px-6 rounded-3xl border border-dashed border-border bg-card/40">
                            <div className="w-12 h-12 rounded-2xl bg-brand-red/10 text-brand-red flex items-center justify-center mx-auto mb-3">
                                <Calendar className="w-6 h-6" />
                            </div>
                            <h3 className="font-heading text-base font-black uppercase italic text-foreground">
                                No tienes clases reservadas
                            </h3>
                            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto leading-relaxed">
                                Entra en tu box o centro afiliado para reservar tu próxima clase y verla aquí al instante.
                            </p>
                            <Link
                                href="/dashboard/gyms"
                                className="inline-flex items-center gap-1.5 mt-5 px-5 py-2.5 rounded-xl bg-brand-red hover:bg-red-600 text-white text-xs font-black uppercase tracking-widest transition-all shadow-md"
                            >
                                Ir a mis centros <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>
                    ) : (
                        [
                            ...enrollments.map((cls) => ({ cls, isWaitlist: false })),
                            ...waitlist.map((cls) => ({ cls, isWaitlist: true })),
                        ].map(({ cls, isWaitlist }) => {
                            const isConfirming = confirmClassId === cls.id
                            const isBusy = busyClassId === cls.id
                            return (
                                <div
                                    key={cls.id}
                                    className={clsx(
                                        'bg-card border rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 transition-all',
                                        isWaitlist ? 'border-amber-500/30' : 'border-border hover:border-brand-red/30'
                                    )}
                                >
                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                        <Link
                                            href={`/gym/${cls.center_id}`}
                                            className="w-12 h-12 rounded-xl overflow-hidden bg-muted border border-border shrink-0 flex items-center justify-center"
                                        >
                                            {cls.center_logo ? (
                                                <img src={cls.center_logo} alt={cls.center_name} className="w-full h-full object-cover" />
                                            ) : (
                                                <Dumbbell className="w-5 h-5 text-brand-red" />
                                            )}
                                        </Link>
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2 flex-wrap">
                                                <p className="font-heading font-black italic uppercase text-sm sm:text-base text-foreground truncate">
                                                    {cls.name}
                                                </p>
                                                {isWaitlist ? (
                                                    <span className="bg-amber-500/10 text-amber-500 border border-amber-500/25 text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                                                        <Hourglass className="w-2.5 h-2.5" /> Lista de espera
                                                    </span>
                                                ) : (
                                                    <span className="bg-emerald-500/10 text-emerald-500 border border-emerald-500/25 text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-md">
                                                        Confirmada
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-x-3 gap-y-1 mt-1 flex-wrap text-[11px]">
                                                <span className="inline-flex items-center gap-1 font-mono font-bold text-brand-red uppercase">
                                                    <Clock className="w-3 h-3" /> {formatWhen(cls.scheduled_time)}
                                                </span>
                                                <Link
                                                    href={`/gym/${cls.center_id}`}
                                                    className="inline-flex items-center gap-1 font-bold text-muted-foreground hover:text-foreground transition-colors truncate"
                                                >
                                                    <MapPin className="w-3 h-3" /> {cls.center_name}
                                                </Link>
                                                {cls.coach_name && (
                                                    <span className="text-muted-foreground font-medium">Coach {cls.coach_name}</span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center justify-end shrink-0">
                                        {isConfirming ? (
                                            <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/25 rounded-xl px-3 py-1.5">
                                                <span className="text-[10px] font-black uppercase text-red-500">
                                                    {isWaitlist ? '¿Salir?' : '¿Cancelar?'}
                                                </span>
                                                <button
                                                    type="button"
                                                    onClick={() => (isWaitlist ? handleLeaveWaitlist(cls) : handleCancelClass(cls))}
                                                    disabled={isBusy}
                                                    className="p-1 text-red-500 hover:text-red-400"
                                                    aria-label="Confirmar"
                                                >
                                                    {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setConfirmClassId(null)}
                                                    className="p-1 text-muted-foreground hover:text-foreground"
                                                    aria-label="No cancelar"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => setConfirmClassId(cls.id)}
                                                className="inline-flex items-center gap-1.5 text-[10px] font-black uppercase tracking-widest text-muted-foreground hover:text-red-500 border border-border hover:border-red-500/30 rounded-xl px-3.5 py-2 transition-all"
                                            >
                                                <X className="w-3.5 h-3.5" />
                                                <span>{isWaitlist ? 'Salir' : 'Cancelar'}</span>
                                            </button>
                                        )}
                                    </div>
                                </div>
                            )
                        })
                    )}
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════ */}
            {/* TAB 2: SESIONES CON PROFESIONALES                         */}
            {/* ══════════════════════════════════════════════════════════ */}
            {section === 'professionals' && (
                <div className="space-y-4">
                    {/* Sub-filtros por estado */}
                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-1">
                        {PRO_TABS.map((t) => (
                            <button
                                key={t.key}
                                type="button"
                                onClick={() => setProFilter(t.key)}
                                className={clsx(
                                    'px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all shrink-0 flex items-center gap-1.5',
                                    proFilter === t.key
                                        ? 'bg-foreground text-background border-foreground'
                                        : 'bg-card border-border text-muted-foreground hover:text-foreground'
                                )}
                            >
                                <span>{t.label}</span>
                                {t.key === 'accepted' && toPayCount > 0 && (
                                    <span className="bg-brand-red text-white text-[9px] px-1.5 py-0.5 rounded-full font-black">
                                        {toPayCount}
                                    </span>
                                )}
                            </button>
                        ))}
                    </div>

                    {filteredBookings.length === 0 ? (
                        <div className="text-center py-14 px-6 rounded-3xl border border-dashed border-border bg-card/40">
                            <div className="w-12 h-12 rounded-2xl bg-brand-red/10 text-brand-red flex items-center justify-center mx-auto mb-3">
                                <User className="w-6 h-6" />
                            </div>
                            <h3 className="font-heading text-base font-black uppercase italic text-foreground">
                                {proFilter === 'all' ? 'Sin sesiones con profesionales' : 'Sin reservas en este estado'}
                            </h3>
                            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto leading-relaxed">
                                {proFilter === 'all'
                                    ? 'Encuentra entrenadores personales, fisioterapeutas o nutricionistas y gestiona aquí tus citas y pagos.'
                                    : 'Prueba con otro filtro o explora profesionales disponibles.'}
                            </p>
                            <Link
                                href="/dashboard/gyms?type=personal_trainer"
                                className="inline-flex items-center gap-1.5 mt-5 px-5 py-2.5 rounded-xl bg-brand-red hover:bg-red-600 text-white text-xs font-black uppercase tracking-widest transition-all shadow-md"
                            >
                                Explorar Profesionales <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {filteredBookings.map((booking) => {
                                const pro = booking.professional || {}
                                const statusInfo = BOOKING_STATUS_LABELS[booking.status] || { label: booking.status, color: 'gray' }
                                const modality = SERVICE_MODALITIES.find((m) => m.key === booking.modality)
                                const isProc = processingBookingId === booking.id

                                return (
                                    <div
                                        key={booking.id}
                                        className="p-4 sm:p-5 bg-card border border-border rounded-2xl hover:border-brand-red/30 transition-all space-y-3"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-center gap-3 min-w-0">
                                                {pro.logo_url ? (
                                                    <img src={pro.logo_url} className="w-11 h-11 rounded-xl object-cover border border-border shrink-0" alt={pro.name} />
                                                ) : (
                                                    <div className="w-11 h-11 rounded-xl bg-brand-red/15 flex items-center justify-center text-brand-red font-heading font-black shrink-0">
                                                        {(pro.name || '?')[0]}
                                                    </div>
                                                )}
                                                <div className="min-w-0">
                                                    <Link href={`/trainer/${pro.id}`} className="font-heading font-black italic uppercase text-sm sm:text-base text-foreground hover:text-brand-red transition-colors block truncate">
                                                        {pro.name || 'Profesional'}
                                                    </Link>
                                                    <p className="text-muted-foreground text-xs truncate">{booking.service_name}</p>
                                                </div>
                                            </div>
                                            <span
                                                className={clsx(
                                                    'text-[9px] font-mono font-bold uppercase px-2.5 py-1 rounded-md shrink-0 border',
                                                    statusInfo.color === 'yellow' && 'bg-amber-500/10 text-amber-500 border-amber-500/25',
                                                    statusInfo.color === 'green' && 'bg-emerald-500/10 text-emerald-500 border-emerald-500/25',
                                                    statusInfo.color === 'red' && 'bg-red-500/10 text-red-500 border-red-500/25',
                                                    statusInfo.color === 'blue' && 'bg-blue-500/10 text-blue-500 border-blue-500/25',
                                                    statusInfo.color === 'purple' && 'bg-purple-500/10 text-purple-500 border-purple-500/25',
                                                    !['yellow', 'green', 'red', 'blue', 'purple'].includes(statusInfo.color) && 'bg-muted text-muted-foreground border-border'
                                                )}
                                            >
                                                {statusInfo.label}
                                            </span>
                                        </div>

                                        <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
                                            <span className="inline-flex items-center gap-1 font-mono font-bold text-foreground">
                                                <Euro className="w-3.5 h-3.5 text-brand-red" /> {Number(booking.service_price).toFixed(2)} €
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <Clock className="w-3.5 h-3.5" /> {booking.duration_minutes} min
                                            </span>
                                            {modality && (
                                                <span>
                                                    {modality.icon} {modality.label}
                                                </span>
                                            )}
                                            {booking.scheduled_at && (
                                                <span className="inline-flex items-center gap-1">
                                                    <Calendar className="w-3.5 h-3.5" />
                                                    {new Date(booking.scheduled_at).toLocaleString('es-ES', {
                                                        day: 'numeric',
                                                        month: 'short',
                                                        hour: '2-digit',
                                                        minute: '2-digit',
                                                    })}
                                                </span>
                                            )}
                                        </div>

                                        {booking.rejection_reason && (
                                            <p className="text-red-500 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
                                                Motivo: {booking.rejection_reason}
                                            </p>
                                        )}

                                        <div className="flex gap-2 pt-1 flex-wrap">
                                            {booking.status === 'accepted' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handlePay(booking)}
                                                    disabled={isProc}
                                                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-brand-red hover:bg-red-600 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-colors disabled:opacity-50 shadow-sm"
                                                >
                                                    {isProc ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CreditCard className="w-3.5 h-3.5" />}
                                                    Pagar {Number(booking.service_price).toFixed(2)} €
                                                </button>
                                            )}

                                            {['paid', 'in_progress', 'completed_by_pro'].includes(booking.status) && (
                                                <Link
                                                    href={`/dashboard/bookings/${booking.id}`}
                                                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-500/10 border border-blue-500/25 text-blue-500 rounded-xl text-xs font-bold hover:bg-blue-500/20 transition-colors"
                                                >
                                                    <MessageSquare className="w-3.5 h-3.5" /> Abrir Chat
                                                </Link>
                                            )}

                                            {booking.status === 'completed_by_pro' && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleConfirmCompleted(booking)}
                                                    disabled={isProc}
                                                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 rounded-xl text-xs font-bold hover:bg-emerald-500/20 transition-colors disabled:opacity-50"
                                                >
                                                    {isProc ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                                    Confirmar servicio
                                                </button>
                                            )}

                                            {booking.status === 'completed' && !booking.review_left && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setReviewModal(booking)
                                                        setReviewForm({ rating: 5, text: '' })
                                                    }}
                                                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-amber-500/10 border border-amber-500/25 text-amber-500 rounded-xl text-xs font-bold hover:bg-amber-500/20 transition-colors"
                                                >
                                                    <Star className="w-3.5 h-3.5" /> Dejar reseña
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    )}
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════ */}
            {/* TAB 3: PAGOS Y FACTURAS                                   */}
            {/* ══════════════════════════════════════════════════════════ */}
            {section === 'payments' && (
                <div className="space-y-2.5">
                    {initialPayments.length === 0 ? (
                        <div className="text-center py-14 px-6 rounded-3xl border border-dashed border-border bg-card/40">
                            <div className="w-12 h-12 rounded-2xl bg-brand-red/10 text-brand-red flex items-center justify-center mx-auto mb-3">
                                <Receipt className="w-6 h-6" />
                            </div>
                            <h3 className="font-heading text-base font-black uppercase italic text-foreground">
                                Sin recibos ni facturas aún
                            </h3>
                            <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto leading-relaxed">
                                Cuando abones una cuota de centro o un servicio profesional en RivalFit, tus comprobantes y facturas PDF aparecerán aquí.
                            </p>
                        </div>
                    ) : (
                        initialPayments.map((p) => (
                            <div
                                key={p.id}
                                className="bg-card border border-border rounded-2xl p-4 flex items-center gap-3 sm:gap-4"
                            >
                                <div className="w-10 h-10 rounded-xl bg-brand-red/10 text-brand-red flex items-center justify-center shrink-0">
                                    <Receipt className="w-4 h-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                    <p className="font-bold text-sm text-foreground truncate">
                                        {p.plan_name || 'Cuota de membresía'}
                                    </p>
                                    <p className="text-[11px] font-mono text-muted-foreground mt-0.5 truncate">
                                        {p.center_name} ·{' '}
                                        {new Date(p.paid_at).toLocaleDateString('es-ES', {
                                            day: '2-digit',
                                            month: 'short',
                                            year: 'numeric',
                                        })}
                                    </p>
                                </div>
                                <span className="font-heading font-black italic text-foreground text-base shrink-0 tabular-nums">
                                    {Number(p.amount).toFixed(2)}{' '}
                                    {(p.currency || 'eur').toUpperCase() === 'EUR' ? '€' : (p.currency || '').toUpperCase()}
                                </span>
                                <div className="flex gap-1.5 shrink-0">
                                    {p.invoice_pdf && (
                                        <a
                                            href={p.invoice_pdf}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            title="Descargar factura PDF"
                                            className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-brand-red border border-brand-red/30 hover:bg-brand-red/10 rounded-xl px-3 py-2 transition-all"
                                        >
                                            <Download className="w-3.5 h-3.5" />
                                            <span className="hidden sm:inline">PDF</span>
                                        </a>
                                    )}
                                    {(p.invoice_url || p.receipt_url) && (
                                        <a
                                            href={p.invoice_url || p.receipt_url || '#'}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            title={p.invoice_url ? 'Ver factura' : 'Ver recibo'}
                                            className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-muted-foreground border border-border hover:text-foreground rounded-xl px-3 py-2 transition-all"
                                        >
                                            <ExternalLink className="w-3.5 h-3.5" />
                                            <span className="hidden sm:inline">{p.invoice_url ? 'Factura' : 'Recibo'}</span>
                                        </a>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* ── Modal de reseña (Light & Dark mode) ── */}
            {reviewModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
                    <div className="bg-card border border-border rounded-3xl p-6 w-full max-w-sm space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
                        <div className="flex items-center justify-between">
                            <h3 className="font-heading text-foreground font-black italic uppercase text-lg">
                                ¿Cómo fue el servicio?
                            </h3>
                            <button
                                type="button"
                                onClick={() => setReviewModal(null)}
                                className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground"
                                aria-label="Cerrar"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                        <div className="flex gap-2 justify-center py-1">
                            {[1, 2, 3, 4, 5].map((i) => (
                                <button
                                    key={i}
                                    type="button"
                                    onClick={() => setReviewForm((f) => ({ ...f, rating: i }))}
                                    className="transition-transform hover:scale-110"
                                    aria-label={`${i} estrellas`}
                                >
                                    <Star
                                        className={clsx(
                                            'w-8 h-8',
                                            reviewForm.rating >= i ? 'text-amber-400 fill-amber-400' : 'text-muted-foreground/40'
                                        )}
                                    />
                                </button>
                            ))}
                        </div>
                        <textarea
                            value={reviewForm.text}
                            onChange={(e) => setReviewForm((f) => ({ ...f, text: e.target.value }))}
                            placeholder="Comparte tu experiencia (opcional)..."
                            rows={3}
                            className="w-full bg-background border border-border rounded-xl px-4 py-2.5 text-foreground placeholder:text-muted-foreground text-sm outline-none focus:border-brand-red resize-none"
                        />
                        <div className="flex gap-2.5">
                            <button
                                type="button"
                                onClick={() => setReviewModal(null)}
                                className="flex-1 py-2.5 rounded-xl border border-border text-muted-foreground font-black uppercase text-xs tracking-wider hover:text-foreground transition-colors"
                            >
                                Omitir
                            </button>
                            <button
                                type="button"
                                onClick={handleReview}
                                className="flex-1 py-2.5 rounded-xl bg-brand-red text-white font-black uppercase text-xs tracking-wider hover:bg-red-600 transition-colors"
                            >
                                Publicar
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
