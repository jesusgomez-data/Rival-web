"use client";

import { useState, useTransition, useEffect } from "react";
import { ScanLine, Users, CheckCircle2, Clock, Search, Check, X, ChevronRight, QrCode, UserCheck, RefreshCcw } from "lucide-react";
import { getClassWithEnrollments, markMemberAttended, quickEnrollAndCheckin } from "../../management-actions";

interface ClassItem { id: string; name: string; scheduled_time: string; capacity: number | null; }
interface MemberItem { id: string; full_name: string; plan: string; status: string; }

function formatTime(iso: string) {
    return new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
}

const STAT_COLORS: Record<string, { wrap: string; icon: string; iconBg: string; val: string }> = {
    red:   { wrap: 'border-brand-red/20',   icon: 'text-brand-red',                        iconBg: 'bg-brand-red/10 border-brand-red/20',   val: 'text-brand-red' },
    green: { wrap: 'border-emerald-500/20', icon: 'text-emerald-600 dark:text-emerald-400', iconBg: 'bg-emerald-500/10 border-emerald-500/20', val: 'text-emerald-600 dark:text-emerald-400' },
    blue:  { wrap: 'border-blue-500/20',    icon: 'text-blue-500 dark:text-blue-400',       iconBg: 'bg-blue-500/10 border-blue-500/20',      val: 'text-blue-500 dark:text-blue-400' },
};

function StatBadge({ icon: Icon, label, value, color }: any) {
    const c = STAT_COLORS[color] || STAT_COLORS.red;
    return (
        <div className={`bg-card border ${c.wrap} rounded-xl p-4 flex items-center gap-3`}>
            <div className={`${c.iconBg} border rounded-lg p-2 shrink-0`}>
                <Icon className={`w-4 h-4 ${c.icon}`} />
            </div>
            <div className="min-w-0">
                <p className={`text-2xl font-heading font-black ${c.val} leading-none tabular-nums`}>{value}</p>
                <p className="text-[10px] font-mono font-bold text-muted-foreground uppercase tracking-wider mt-0.5 truncate">{label}</p>
            </div>
        </div>
    );
}

export default function CheckinManager({ centerId, initialClasses, stats, members }: {
    centerId: string;
    initialClasses: ClassItem[];
    stats: { todayAttended: number; weekUniqueAttendees: number; todayClassCount: number };
    members: MemberItem[];
}) {
    const [selectedClass, setSelectedClass] = useState<ClassItem | null>(null);
    const [classData, setClassData] = useState<any>(null);
    const [loadingClass, setLoadingClass] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [quickSearchQuery, setQuickSearchQuery] = useState('');
    const [mode, setMode] = useState<'classes' | 'quick'>('classes');
    const [isPending, startTransition] = useTransition();
    const [successIds, setSuccessIds] = useState<Set<string>>(new Set());
    const [localStats, setLocalStats] = useState(stats);
    const [showQrModal, setShowQrModal] = useState(false);
    const [origin, setOrigin] = useState('');

    useEffect(() => {
        setOrigin(window.location.origin);
    }, []);

    async function loadClassData(cls: ClassItem) {
        setLoadingClass(true);
        setSelectedClass(cls);
        const data = await getClassWithEnrollments(cls.id, centerId);
        setClassData(data);
        setLoadingClass(false);
    }

    async function handleToggleAttendance(enrollmentId: string, currentAttended: boolean) {
        startTransition(async () => {
            const newVal = !currentAttended;
            const res = await markMemberAttended(enrollmentId, newVal, centerId);
            if (res?.error) {
                window.dispatchEvent(new CustomEvent('center-toast', { detail: { message: res.error, type: 'error' } }));
                return;
            }
            setClassData((prev: any) => ({
                ...prev,
                enrollments: prev.enrollments.map((e: any) =>
                    e.id === enrollmentId ? { ...e, attended: newVal } : e
                )
            }));
            if (newVal) {
                setSuccessIds(prev => new Set([...prev, enrollmentId]));
                setLocalStats(s => ({ ...s, todayAttended: s.todayAttended + 1 }));
                setTimeout(() => setSuccessIds(prev => { const n = new Set(prev); n.delete(enrollmentId); return n; }), 2000);
            } else {
                setLocalStats(s => ({ ...s, todayAttended: Math.max(0, s.todayAttended - 1) }));
            }
        });
    }

    async function handleQuickCheckin(member: MemberItem) {
        if (!selectedClass) return;
        startTransition(async () => {
            const res = await quickEnrollAndCheckin(centerId, member.id, selectedClass.id);
            if (res?.error) {
                window.dispatchEvent(new CustomEvent('center-toast', { detail: { message: res.error, type: 'error' } }));
                return;
            }
            await loadClassData(selectedClass);
            setSuccessIds(prev => new Set([...prev, member.id]));
            setLocalStats(s => ({ ...s, todayAttended: s.todayAttended + 1 }));
            setTimeout(() => setSuccessIds(prev => { const n = new Set(prev); n.delete(member.id); return n; }), 2000);
        });
    }

    const filteredMembers = members.filter(m =>
        m.full_name.toLowerCase().includes(quickSearchQuery.toLowerCase())
    );

    const enrolledIds = new Set((classData?.enrollments || []).map((e: any) => e.member_id));
    const notEnrolled = filteredMembers.filter(m => !enrolledIds.has(m.id));
    const filteredEnrollments = (classData?.enrollments || []).filter((e: any) =>
        !searchQuery || e.member?.full_name?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-6">
            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
                <StatBadge icon={UserCheck} label="Hoy" value={localStats.todayAttended} color="red" />
                <StatBadge icon={Users} label="Esta semana" value={localStats.weekUniqueAttendees} color="green" />
                <StatBadge icon={Clock} label="Clases hoy" value={localStats.todayClassCount} color="blue" />
            </div>

            {/* Mode Toggle */}
            <div className="flex gap-1 p-1 bg-muted/40 rounded-xl border border-border">
                <button
                    onClick={() => setMode('classes')}
                    className={`flex-1 py-2 px-4 rounded-lg text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${mode === 'classes' ? 'bg-brand-red text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                >
                    <ScanLine className="w-3.5 h-3.5" /> Por Clase
                </button>
                <button
                    onClick={() => setMode('quick')}
                    className={`flex-1 py-2 px-4 rounded-lg text-xs font-black uppercase tracking-widest transition-all flex items-center justify-center gap-2 ${mode === 'quick' ? 'bg-brand-red text-white shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                >
                    <UserCheck className="w-3.5 h-3.5" /> Check-in Rápido
                </button>
            </div>

            {/* ── BY CLASS MODE ──────────────────────────────────────────── */}
            {mode === 'classes' && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {/* Classes list */}
                    <div className="bg-card border border-border rounded-2xl overflow-hidden">
                        <div className="p-4 border-b border-border">
                            <p className="text-xs font-heading font-black text-foreground uppercase tracking-widest">Clases de Hoy</p>
                        </div>
                        <div className="divide-y divide-border">
                            {initialClasses.length === 0 ? (
                                <div className="flex flex-col items-center gap-3 py-10 px-4 text-center">
                                    <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                                        <Clock className="w-5 h-5 text-muted-foreground" />
                                    </div>
                                    <div>
                                        <p className="font-heading font-black italic uppercase text-sm text-foreground">Sin clases hoy</p>
                                        <p className="text-xs text-muted-foreground mt-0.5">Programa clases en Horario.</p>
                                    </div>
                                </div>
                            ) : (
                                initialClasses.map(cls => (
                                    <button
                                        key={cls.id}
                                        onClick={() => loadClassData(cls)}
                                        className={`w-full text-left p-4 hover:bg-muted/40 transition-all flex items-center justify-between gap-2 ${selectedClass?.id === cls.id ? 'bg-brand-red/8 border-l-2 border-brand-red' : ''}`}
                                    >
                                        <div>
                                            <p className="text-sm font-bold text-foreground">{cls.name}</p>
                                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                                                <Clock className="w-3 h-3" /> {formatTime(cls.scheduled_time)}
                                                {cls.capacity && <span className="ml-2">· Cap. {cls.capacity}</span>}
                                            </p>
                                        </div>
                                        <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
                                    </button>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Enrollment + attendance */}
                    <div className="lg:col-span-2 bg-card border border-border rounded-2xl overflow-hidden">
                        {!selectedClass ? (
                            <div className="flex flex-col items-center justify-center p-16 text-center gap-4">
                                <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
                                    <ScanLine className="w-7 h-7 text-muted-foreground" />
                                </div>
                                <div>
                                    <p className="font-heading font-black italic uppercase text-base text-foreground">Selecciona una clase</p>
                                    <p className="text-sm text-muted-foreground mt-1">Elige una clase a la izquierda para gestionar la asistencia.</p>
                                </div>
                            </div>
                        ) : loadingClass ? (
                            <div className="flex items-center justify-center p-16">
                                <div className="w-8 h-8 border-2 border-brand-red border-t-transparent rounded-full animate-spin" />
                            </div>
                        ) : (
                            <>
                                <div className="p-4 border-b border-border flex items-center justify-between gap-3">
                                    <div>
                                        <p className="font-black text-foreground">{selectedClass.name}</p>
                                        <p className="text-xs text-muted-foreground">{formatTime(selectedClass.scheduled_time)} · {classData?.enrollments?.length || 0} inscritos</p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            onClick={() => setShowQrModal(true)}
                                            className="flex items-center gap-1.5 px-3 py-1.5 bg-white/5 hover:bg-brand-red/20 border border-white/10 hover:border-brand-red/30 rounded-xl text-xs font-black uppercase text-gray-300 hover:text-white transition-all shadow-sm"
                                        >
                                            <QrCode className="w-3.5 h-3.5" /> Mostrar QR
                                        </button>
                                        <span className="text-xs font-black text-brand-red bg-brand-red/10 px-3 py-1 rounded-full">
                                            {classData?.enrollments?.filter((e: any) => e.attended).length || 0} presentes
                                        </span>
                                    </div>
                                </div>

                                {/* Search */}
                                <div className="p-3 border-b border-border">
                                    <div className="relative">
                                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                        <input
                                            value={searchQuery}
                                            onChange={e => setSearchQuery(e.target.value)}
                                            placeholder="Buscar miembro inscrito..."
                                            className="w-full bg-muted/35 border border-border rounded-xl pl-9 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-red/50"
                                        />
                                    </div>
                                </div>

                                {/* Enrolled members */}
                                <div className="divide-y divide-border max-h-72 overflow-y-auto custom-scrollbar">
                                    {filteredEnrollments.length === 0 ? (
                                        <p className="text-muted-foreground text-sm text-center py-8">Sin inscritos en esta clase.</p>
                                    ) : filteredEnrollments.map((enrollment: any) => (
                                        <div key={enrollment.id} className={`flex items-center justify-between p-4 transition-all ${enrollment.attended ? 'bg-emerald-500/5' : ''}`}>
                                            <div>
                                                <p className="text-sm font-bold text-foreground">{enrollment.member?.full_name || 'Miembro'}</p>
                                                <p className="text-xs text-muted-foreground">{enrollment.member?.plan || '—'}</p>
                                            </div>
                                            <button
                                                onClick={() => handleToggleAttendance(enrollment.id, enrollment.attended)}
                                                disabled={isPending}
                                                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase transition-all ${enrollment.attended
                                                    ? 'bg-green-500/20 text-green-400 hover:bg-red-500/20 hover:text-red-400'
                                                    : 'bg-white/5 text-gray-400 hover:bg-green-500/20 hover:text-green-400'
                                                    }`}
                                            >
                                                {successIds.has(enrollment.id) ? <CheckCircle2 className="w-4 h-4" /> : enrollment.attended ? <Check className="w-4 h-4" /> : null}
                                                {enrollment.attended ? 'Presente' : 'Registrar'}
                                            </button>
                                        </div>
                                    ))}
                                </div>

                                {/* Add member not enrolled */}
                                {notEnrolled.length > 0 && (
                                    <div className="border-t border-border p-4">
                                        <p className="text-xs font-heading font-black text-muted-foreground uppercase tracking-widest mb-3">Añadir al vuelo</p>
                                        <div className="relative mb-3">
                                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                            <input
                                                value={quickSearchQuery}
                                                onChange={e => setQuickSearchQuery(e.target.value)}
                                                placeholder="Buscar miembro..."
                                                className="w-full bg-muted/35 border border-border rounded-xl pl-9 pr-4 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-brand-red/50"
                                            />
                                        </div>
                                        <div className="space-y-1 max-h-32 overflow-y-auto custom-scrollbar">
                                            {notEnrolled.slice(0, 8).map(m => (
                                                <button
                                                    key={m.id}
                                                    onClick={() => handleQuickCheckin(m)}
                                                    disabled={isPending}
                                                    className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-brand-red/8 transition-all group"
                                                >
                                                    <span className="text-sm text-muted-foreground group-hover:text-foreground font-semibold">{m.full_name}</span>
                                                    <span className="text-xs text-brand-red font-black opacity-0 group-hover:opacity-100 transition-opacity">+ Check-in</span>
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                )}
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* ── QUICK CHECK-IN MODE ────────────────────────────────────── */}
            {mode === 'quick' && (
                <div className="space-y-4">
                    {initialClasses.length > 0 && (
                        <div>
                            <p className="text-xs font-black text-gray-500 uppercase tracking-widest mb-2">Clase activa</p>
                            <div className="flex gap-2 overflow-x-auto pb-1">
                                {initialClasses.map(cls => (
                                    <button
                                        key={cls.id}
                                        type="button"
                                        onClick={() => loadClassData(cls)}
                                        className={`flex-shrink-0 px-4 py-2 rounded-xl text-xs font-bold border transition-colors ${selectedClass?.id === cls.id
                                            ? 'bg-brand-red border-brand-red text-white'
                                            : 'bg-card border-border text-muted-foreground hover:text-foreground hover:border-brand-red/30'
                                            }`}
                                    >
                                        {cls.name} · {formatTime(cls.scheduled_time)}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {!selectedClass && (
                        <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 text-center">
                            <p className="text-amber-400 text-sm font-bold">Selecciona una clase arriba para activar el check-in</p>
                        </div>
                    )}

                    {/* Search bar */}
                    <div className="relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-500" />
                        <input
                            value={quickSearchQuery}
                            onChange={e => setQuickSearchQuery(e.target.value)}
                            placeholder="Buscar miembro por nombre..."
                            className="w-full bg-brand-gray border border-white/10 rounded-2xl pl-12 pr-4 py-4 text-white placeholder-gray-600 focus:outline-none focus:border-brand-red/50 text-base"
                        />
                    </div>

                    {/* Member list */}
                    <div className="bg-card border border-border rounded-2xl divide-y divide-border overflow-hidden">
                        {filteredMembers.length === 0 ? (
                            <p className="text-muted-foreground text-sm text-center py-10">No se encontraron miembros.</p>
                        ) : filteredMembers.slice(0, 20).map(member => {
                            const isSuccess = successIds.has(member.id);
                            return (
                                <div key={member.id} className={`flex items-center justify-between p-4 transition-all ${isSuccess ? 'bg-emerald-500/8' : ''}`}>
                                    <div>
                                        <p className="font-bold text-foreground text-sm">{member.full_name}</p>
                                        <p className="text-xs text-muted-foreground">{member.plan || '—'}</p>
                                    </div>
                                    <button
                                        onClick={() => selectedClass && handleQuickCheckin(member)}
                                        disabled={!selectedClass || isPending || isSuccess}
                                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black uppercase transition-all ${isSuccess
                                            ? 'bg-green-500/20 text-green-400'
                                            : selectedClass
                                                ? 'bg-brand-red/10 text-brand-red hover:bg-brand-red hover:text-white'
                                                : 'bg-white/5 text-gray-600 cursor-not-allowed'
                                            }`}
                                    >
                                        {isSuccess ? <><CheckCircle2 className="w-4 h-4" /> Registrado</> : <><UserCheck className="w-4 h-4" /> Check-in</>}
                                    </button>
                                </div>
                            );
                        })}
                    </div>

                    {filteredMembers.length > 20 && (
                        <p className="text-xs text-gray-600 text-center">Mostrando 20 de {filteredMembers.length}. Busca por nombre para filtrar.</p>
                    )}
                </div>
            )}

            {/* QR Code Modal */}
            {showQrModal && selectedClass && (
                <div className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
                    <div className="relative w-full max-w-md bg-brand-gray border border-white/10 rounded-3xl p-6 shadow-[0_0_50px_rgba(239,68,68,0.15)] overflow-hidden">
                        {/* Red glow decorative top border */}
                        <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-brand-red to-transparent"></div>
                        
                        {/* Header */}
                        <div className="flex items-start justify-between mb-6">
                            <div>
                                <p className="text-[10px] font-black uppercase tracking-[0.2em] text-brand-red mb-1">Control de Acceso</p>
                                <h3 className="text-lg font-heading font-black text-white italic uppercase tracking-tight">Código QR de la Clase</h3>
                            </div>
                            <button
                                onClick={() => setShowQrModal(false)}
                                className="p-2 text-gray-500 hover:text-white bg-white/5 hover:bg-white/10 rounded-full transition-colors"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        {/* Class Details Card */}
                        <div className="bg-black/30 border border-white/5 rounded-2xl p-4 mb-6 text-center">
                            <p className="font-bold text-white text-base leading-tight">{selectedClass.name}</p>
                            <p className="text-xs text-gray-500 mt-1 uppercase font-bold tracking-wider">
                                ⏰ {formatTime(selectedClass.scheduled_time)}
                            </p>
                        </div>

                        {/* QR Image Container */}
                        <div className="flex flex-col items-center justify-center bg-white p-6 rounded-3xl border border-white/10 shadow-inner max-w-[250px] mx-auto mb-6">
                            <img
                                src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(
                                    `${origin}/dashboard/checkin?classId=${selectedClass.id}`
                                )}&color=000000&bgcolor=ffffff`}
                                alt={`QR para ${selectedClass.name}`}
                                className="w-full h-auto object-contain"
                            />
                        </div>

                        {/* Instructions + Print */}
                        <div className="text-center space-y-3">
                            <p className="text-xs text-gray-400 leading-relaxed font-semibold">
                                Pide a los atletas que escaneen este código con la cámara de su móvil para registrar su asistencia al instante.
                            </p>
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="w-full py-3 rounded-xl bg-brand-red hover:bg-red-600 text-white keep-white font-black text-xs uppercase tracking-widest transition-all"
                            >
                                Imprimir Cartel QR
                            </button>
                            <p className="text-[10px] text-gray-600 font-bold uppercase tracking-widest">
                                RIVAL FIT · SISTEMA B2B
                            </p>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
