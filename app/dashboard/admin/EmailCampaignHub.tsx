'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import {
    Mail,
    Send,
    Users,
    Building2,
    CheckCircle2,
    AlertTriangle,
    Loader2,
    Search,
    History,
    FileText,
    Eye,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import {
    getAdminEmailDirectory,
    sendAdminEmailCampaign,
    type EmailAudienceDirectory,
    type EmailAudienceSegment,
} from './email-campaign-actions';

interface EmailTemplate {
    id: string;
    label: string;
    recommendedSegment: EmailAudienceSegment;
    subject: string;
    eyebrow: string;
    headline: string;
    bodyText: string;
    ctaLabel: string;
    ctaUrl: string;
}

const OFFICIAL_TEMPLATES: EmailTemplate[] = [
    {
        id: 'relaunch-athletes',
        label: 'Relanzamiento Usuarios (Nuevas funciones)',
        recommendedSegment: 'users_all',
        subject: 'RivalFit está activo con nuevas herramientas para tu entrenamiento',
        eyebrow: 'NUEVA ETAPA · RIVALFIT 2026',
        headline: 'Hola {{nombre}}, hemos renovado RivalFit por completo',
        bodyText: `RivalFit vuelve con una versión completamente renovada. Durante las últimas semanas hemos reconstruido y pulido toda la experiencia para que lleves tu rendimiento al siguiente nivel.\n\nQué tienes disponible desde hoy en tu cuenta:\n• Coach Online Virtual con IA entrenado para resolver dudas de programación, técnica, nutrición y recuperación.\n• Mis Marcas renovada con cálculo automático de 1RM y tabla de porcentajes.\n• Calendario de próximas competiciones multideporte (CrossFit, HYROX, Running, Triatlón, Pádel y más).\n• Directorio actualizado de Centros y Profesionales verificados.\n\nEntra ahora con tu cuenta habitual, registra tus marcas y descubre todo lo nuevo.`,
        ctaLabel: 'Entrar a RivalFit',
        ctaUrl: 'https://rivalfit.app/dashboard',
    },
    {
        id: 'relaunch-centers',
        label: 'Relanzamiento Centros & Profesionales',
        recommendedSegment: 'orgs_all',
        subject: 'Nuevo Panel Ejecutivo de RivalFit para tu centro',
        eyebrow: 'RIVALFIT B2B · ACTUALIZACIÓN',
        headline: 'Hola {{nombre}}, tu panel de gestión en RivalFit ha subido de nivel',
        bodyText: `Hemos actualizado por completo el Dashboard de Centros y Profesionales en RivalFit con herramientas más rápidas, intuitivas y listas para tu operativa diaria.\n\nNovedades activas en tu panel:\n• Nuevo Resumen ejecutivo con métricas reales, accesos diarios y documentación paso a paso integrada.\n• Horarios, Check-in QR, WODs del día y Pantalla Box TV sincronizados.\n• Gestión directa de cobros, tarifas y retiros con Stripe Connect.\n\nAccede a tu panel para revisar tu perfil público, actualizar tus horarios o activar tus cobros online.`,
        ctaLabel: 'Abrir mi Panel',
        ctaUrl: 'https://rivalfit.app/dashboard/gyms',
    },
    {
        id: 'close-trials',
        label: 'Seguimiento Centros en Prueba (Trial)',
        recommendedSegment: 'orgs_trial',
        subject: 'Aprovecha al máximo tu prueba en RivalFit',
        eyebrow: 'SOPORTE DIRECTO · CENTROS',
        headline: '{{nombre}}, ¿te ayudamos a dejar tu centro listo en 10 minutos?',
        bodyText: `Vemos que tienes activa tu cuenta de prueba en RivalFit y queremos asegurarnos de que le saques todo el partido con tus atletas.\n\nSi quieres que te ayudemos personalmente a importar tus socios, configurar tus tarifas o activar Stripe Connect, responde directamente a este correo o entra a la nueva guía paso a paso dentro de tu panel.`,
        ctaLabel: 'Ir a mi Centro',
        ctaUrl: 'https://rivalfit.app/dashboard/gyms',
    },
    {
        id: 'reactivate-inactive',
        label: 'Reactivación de Atletas (+30d sin actividad)',
        recommendedSegment: 'users_inactive',
        subject: 'Tu próxima marca personal te espera en RivalFit',
        eyebrow: 'ENTRENA · COMPITE · DOMINA',
        headline: '{{nombre}}, vuelve a registrar tus entrenamientos esta semana',
        bodyText: `Hace tiempo que no vemos un entrenamiento tuyo en RivalFit y hemos preparado nuevas funciones pensadas para ti.\n\nRegistra hoy tu último PR en Mis Marcas, consulta el calendario de competiciones o pídele una sesión a medida al nuevo Coach Online.`,
        ctaLabel: 'Registrar mi entrenamiento',
        ctaUrl: 'https://rivalfit.app/dashboard/hyrox',
    },
    {
        id: 'founding-boxes',
        label: '🏆 Founding Boxes — Captación Centros Piloto',
        recommendedSegment: 'custom',
        subject: 'Seleccionamos solo 5 boxes fundadores para RivalFit — ¿es el tuyo?',
        eyebrow: 'PROGRAMA EXCLUSIVO · FOUNDING BOXES',
        headline: 'Hola {{nombre}}, te seleccionamos para los 5 centros fundadores de RivalFit',
        bodyText: `Estamos seleccionando solo 5 centros fundadores para lanzar RivalFit: la plataforma todo-en-uno que tus atletas llevan en el bolsillo.

¿Qué te ofrecemos como centro fundador?

• Acceso Pro completo gratis durante 2 meses (valor real: 118 €).
• Configuración hecha por nosotros en 15 minutos: horarios, check-in QR para recepción y la pantalla Box TV Arena para proyectar el WOD y el ranking en vivo durante las clases.
• Soporte directo por WhatsApp durante todo el piloto.
• Precio bloqueado de por vida al plan Starter si decides quedarte (29 $/mes), sin subidas futuras.

Solo te pedimos feedback real por WhatsApp durante 3 semanas — qué funciona, qué mejorarías — para perfeccionar la plataforma antes de abrirla al mercado general.

Lo que verás en tu box desde el día 1:
✅ Tus atletas reservan clase desde el móvil en 10 segundos.
✅ Check-in con QR en la puerta — sin papel, sin errores.
✅ El WOD del día y el ranking en tiempo real en la TV del box.
✅ Métricas de asistencia, retención y actividad en un panel limpio.

Solo quedan 5 plazas y ya estamos hablando con otros boxes de la zona. Si te interesa, responde a este correo o escríbeme directamente.`,
        ctaLabel: 'Quiero ser centro fundador',
        ctaUrl: 'https://rivalfit.app/center-signup',
    },
    {
        id: 'invite-boxes-venezuela',
        label: '🇻🇪 Invitación Boxes Venezuela — 2 meses gratis',
        recommendedSegment: 'custom',
        subject: '{{nombre}}, te regalamos 2 meses completos en RivalFit — sin costo, sin compromiso',
        eyebrow: 'RIVALFIT · LANZAMIENTO VENEZUELA',
        headline: 'La app que tu box necesitaba ya existe — y la pruebas gratis',
        bodyText: `Hola {{nombre}},

Somos el equipo de RivalFit y te escribimos porque estamos lanzando la plataforma en Venezuela y tu box fue de los primeros en llamarnos la atención.

RivalFit es la app todo-en-uno para boxes y gimnasios funcionales: tus atletas la llevan en el bolsillo, tú la gestionas todo desde el panel.

Lo que activa desde el primer día:

🖥️ Box TV Arena — proyecta el WOD del día y el ranking en tiempo real en la TV de tu box. Nada de pizarras, nada de listas en papel. Tus atletas compiten en vivo durante cada clase.

📱 App para tus atletas — reservan clase, registran sus marcas y siguen su progreso desde el móvil. Tú ves quién viene, quién falta y quién está mejorando.

✅ Check-in con QR — un código en la puerta. Tus socios escanean al entrar. Fin del papel y los errores.

📊 Panel de gestión — asistencia diaria, membresías activas, ingresos y retención en una sola pantalla.

🤖 Programación mensual con IA — genera el programa completo del mes para tu box en segundos, con periodización real y 3 niveles de atleta.

¿Qué te ofrecemos?

2 meses de acceso Pro completo sin costo y sin tarjeta. Solo te pedimos que lo uses con tus atletas y nos cuentes cómo va.

No hay letra pequeña. Si al final de los 2 meses decides quedarte, hablamos de un precio especial. Si no, no pasa nada — te quedas con todo lo que configuramos.

¿Te interesa? Responde a este correo o escríbenos directamente y lo activamos esta semana.`,
        ctaLabel: 'Activar mi box gratis',
        ctaUrl: 'https://rivalfit.app/center-signup',
    },
];

const SEGMENT_META: Array<{
    id: EmailAudienceSegment;
    label: string;
    group: 'usuarios' | 'centros' | 'otros';
    desc: string;
}> = [
    { id: 'users_all', label: 'Todos los usuarios', group: 'usuarios', desc: 'Atletas registrados con correo válido' },
    { id: 'users_inactive', label: 'Usuarios inactivos (30d)', group: 'usuarios', desc: 'Sin entrenamientos en los últimos 30 días' },
    { id: 'users_pro', label: 'Atletas Premium / Elite', group: 'usuarios', desc: 'Suscriptores de pago B2C' },
    { id: 'orgs_all', label: 'Todos los centros y pros', group: 'centros', desc: 'Boxes, gimnasios y profesionales afiliados' },
    { id: 'orgs_trial', label: 'Centros en prueba', group: 'centros', desc: 'Cuentas B2B en periodo trial' },
    { id: 'orgs_active', label: 'Centros pagando', group: 'centros', desc: 'Suscripción B2B activa' },
    { id: 'orgs_professionals', label: 'Solo profesionales', group: 'centros', desc: 'Entrenadores, fisios y especialistas' },
    { id: 'ecosystem_all', label: 'Todo el ecosistema', group: 'otros', desc: 'Usuarios + Centros (sin duplicados)' },
    { id: 'custom', label: 'Selección manual', group: 'otros', desc: 'Elige destinatarios concretos o pega correos' },
];

export default function EmailCampaignHub({ onToast }: { onToast?: (msg: string) => void }) {
    const [directory, setDirectory] = useState<EmailAudienceDirectory | null>(null);
    const [loading, setLoading] = useState(true);
    const [subTab, setSubTab] = useState<'compose' | 'history'>('compose');

    // Campaign Form State
    const [segment, setSegment] = useState<EmailAudienceSegment>('users_all');
    const [selectedIds, setSelectedIds] = useState<string[]>([]);
    const [extraEmails, setExtraEmails] = useState('');
    const [recipientSearch, setRecipientSearch] = useState('');

    const [subject, setSubject] = useState(OFFICIAL_TEMPLATES[0].subject);
    const [eyebrow, setEyebrow] = useState(OFFICIAL_TEMPLATES[0].eyebrow);
    const [headline, setHeadline] = useState(OFFICIAL_TEMPLATES[0].headline);
    const [bodyText, setBodyText] = useState(OFFICIAL_TEMPLATES[0].bodyText);
    const [ctaLabel, setCtaLabel] = useState(OFFICIAL_TEMPLATES[0].ctaLabel);
    const [ctaUrl, setCtaUrl] = useState(OFFICIAL_TEMPLATES[0].ctaUrl);
    const [alsoInApp, setAlsoInApp] = useState(true);

    // Test & Send State
    const [testEmail, setTestEmail] = useState('');
    const [sendingTest, setSendingTest] = useState(false);
    const [sendingCampaign, setSendingCampaign] = useState(false);
    const [confirmingSend, setConfirmingSend] = useState(false);
    const [statusBanner, setStatusBanner] = useState<{ ok: boolean; text: string } | null>(null);

    const loadDirectory = useCallback(async () => {
        setLoading(true);
        try {
            const data = await getAdminEmailDirectory();
            setDirectory(data);
            setTestEmail((prev) => prev || data.adminEmail || '');
        } catch (err) {
            console.error('Error loading email directory:', err);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        loadDirectory();
    }, [loadDirectory]);

    const applyTemplate = (tpl: EmailTemplate) => {
        setSegment(tpl.recommendedSegment);
        setSubject(tpl.subject);
        setEyebrow(tpl.eyebrow);
        setHeadline(tpl.headline);
        setBodyText(tpl.bodyText);
        setCtaLabel(tpl.ctaLabel);
        setCtaUrl(tpl.ctaUrl);
        setConfirmingSend(false);
        setStatusBanner(null);
    };

    const manualExtraCount = useMemo(() => {
        if (!extraEmails.trim()) return 0;
        return extraEmails
            .split(/[,;\s]+/)
            .map((s) => s.trim())
            .filter((s) => s.includes('@')).length;
    }, [extraEmails]);

    const targetCount = useMemo(() => {
        if (!directory) return 0;
        if (segment === 'custom') {
            return selectedIds.length + manualExtraCount;
        }
        return directory.counts[segment] ?? 0;
    }, [directory, segment, selectedIds.length, manualExtraCount]);

    const filteredCustomRecipients = useMemo(() => {
        if (!directory) return [];
        const q = recipientSearch.trim().toLowerCase();
        if (!q) return directory.recipients.slice(0, 60);
        return directory.recipients
            .filter(
                (r) =>
                    r.name.toLowerCase().includes(q) ||
                    r.email.toLowerCase().includes(q) ||
                    r.meta.toLowerCase().includes(q)
            )
            .slice(0, 60);
    }, [directory, recipientSearch]);

    const handleSendTest = async () => {
        setSendingTest(true);
        setStatusBanner(null);
        try {
            const res = await sendAdminEmailCampaign({
                mode: 'test',
                testEmail,
                segment,
                subject,
                eyebrow,
                headline,
                bodyText,
                ctaLabel,
                ctaUrl,
            });
            if ('error' in res && res.error) {
                setStatusBanner({ ok: false, text: res.error });
            } else {
                const msg = `Correo de prueba enviado a ${testEmail}`;
                setStatusBanner({ ok: true, text: msg });
                onToast?.(msg);
            }
        } catch (err: any) {
            setStatusBanner({ ok: false, text: err.message || 'Error al enviar prueba' });
        } finally {
            setSendingTest(false);
        }
    };

    const handleSendCampaign = async () => {
        setConfirmingSend(false);
        setSendingCampaign(true);
        setStatusBanner(null);
        try {
            const res = await sendAdminEmailCampaign({
                mode: 'campaign',
                segment,
                selectedIds,
                extraEmails,
                subject,
                eyebrow,
                headline,
                bodyText,
                ctaLabel,
                ctaUrl,
                alsoSendInAppNotification: alsoInApp,
            });

            if ('error' in res && res.error) {
                setStatusBanner({ ok: false, text: res.error });
            } else {
                const summary = `Campaña enviada: ${res.sentCount} correos entregados${res.inAppSent ? ` · ${res.inAppSent} notificaciones in-app` : ''}${res.failedCount ? ` (${res.failedCount} fallidos)` : ''}.`;
                setStatusBanner({ ok: true, text: summary });
                onToast?.('Campaña de correo enviada con éxito');
                await loadDirectory();
            }
        } catch (err: any) {
            setStatusBanner({ ok: false, text: err.message || 'Error al enviar la campaña' });
        } finally {
            setSendingCampaign(false);
        }
    };

    if (loading) {
        return (
            <div className="bg-card border border-border rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
                <Loader2 className="w-6 h-6 animate-spin text-brand-red" />
                <p className="text-xs font-mono uppercase tracking-widest text-muted-foreground">
                    Cargando directorio de correos de usuarios y centros...
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-5">
            {/* Top Summary Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-card border border-border rounded-xl p-4">
                    <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                        Usuarios con Email
                    </p>
                    <p className="text-2xl font-heading font-black text-foreground mt-1">
                        {directory?.counts.users_all ?? 0}
                    </p>
                </div>
                <div className="bg-card border border-border rounded-xl p-4">
                    <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                        Centros &amp; Pros Afiliados
                    </p>
                    <p className="text-2xl font-heading font-black text-foreground mt-1">
                        {directory?.counts.orgs_all ?? 0}
                    </p>
                </div>
                <div className="bg-card border border-border rounded-xl p-4">
                    <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                        Centros en Prueba
                    </p>
                    <p className="text-2xl font-heading font-black text-foreground mt-1">
                        {directory?.counts.orgs_trial ?? 0}
                    </p>
                </div>
                <div className="bg-card border border-border rounded-xl p-4">
                    <p className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                        Motor de Envío
                    </p>
                    <p className={cn(
                        'text-sm font-mono font-bold uppercase mt-2',
                        directory?.resendConfigured ? 'text-emerald-600 dark:text-emerald-400' : 'text-brand-red'
                    )}>
                        {directory?.resendConfigured ? 'Resend Activo' : 'Falta RESEND_API_KEY'}
                    </p>
                </div>
            </div>

            {/* Sub-tabs: Redactar vs Historial */}
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        onClick={() => setSubTab('compose')}
                        className={cn(
                            'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors',
                            subTab === 'compose'
                                ? 'bg-foreground text-background border-foreground'
                                : 'bg-card text-muted-foreground border-border hover:text-foreground'
                        )}
                    >
                        <Mail className="w-3.5 h-3.5" />
                        <span>Redactar Campaña</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setSubTab('history')}
                        className={cn(
                            'inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors',
                            subTab === 'history'
                                ? 'bg-foreground text-background border-foreground'
                                : 'bg-card text-muted-foreground border-border hover:text-foreground'
                        )}
                    >
                        <History className="w-3.5 h-3.5" />
                        <span>Historial ({directory?.history.length ?? 0})</span>
                    </button>
                </div>
            </div>

            {subTab === 'compose' ? (
                <div className="space-y-5">
                    {/* Quick Official Templates */}
                    <div className="bg-card border border-border rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                                <FileText className="w-3.5 h-3.5 text-brand-red" />
                                Plantillas ejecutivas listas (1 clic)
                            </span>
                            <span className="text-[10px] font-mono text-muted-foreground">
                                Usa {'{{nombre}}'} para personalizar el saludo
                            </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {OFFICIAL_TEMPLATES.map((tpl) => (
                                <button
                                    key={tpl.id}
                                    type="button"
                                    onClick={() => applyTemplate(tpl)}
                                    className="text-left p-3 rounded-xl bg-muted/35 hover:bg-muted/70 border border-border hover:border-brand-red/35 transition-colors"
                                >
                                    <p className="text-xs font-bold text-foreground">{tpl.label}</p>
                                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">{tpl.subject}</p>
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Composer + Live Email Preview */}
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                        {/* Left (7 cols): Audience & Editor */}
                        <div className="lg:col-span-7 bg-card border border-border rounded-2xl p-5 space-y-5">
                            {/* Audience Selector */}
                            <div className="space-y-2.5">
                                <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground block">
                                    1. Selecciona la Audiencia
                                </label>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                    {SEGMENT_META.map((seg) => {
                                        const active = segment === seg.id;
                                        const count =
                                            seg.id === 'custom'
                                                ? selectedIds.length + manualExtraCount
                                                : directory?.counts[seg.id] ?? 0;
                                        return (
                                            <button
                                                key={seg.id}
                                                type="button"
                                                onClick={() => {
                                                    setSegment(seg.id);
                                                    setConfirmingSend(false);
                                                }}
                                                className={cn(
                                                    'text-left p-3 rounded-xl border transition-colors flex items-start justify-between gap-2',
                                                    active
                                                        ? 'bg-brand-red/10 border-brand-red/40 border-l-2 border-l-brand-red'
                                                        : 'bg-muted/25 border-border hover:bg-muted/50'
                                                )}
                                            >
                                                <div className="min-w-0">
                                                    <p className={cn('text-xs font-bold truncate', active ? 'text-brand-red' : 'text-foreground')}>
                                                        {seg.label}
                                                    </p>
                                                    <p className="text-[11px] text-muted-foreground truncate mt-0.5">{seg.desc}</p>
                                                </div>
                                                <span className="text-xs font-mono font-bold text-foreground shrink-0">
                                                    {count}
                                                </span>
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>

                            {/* Custom Recipient Picker */}
                            {segment === 'custom' && (
                                <div className="p-4 rounded-xl bg-muted/30 border border-border space-y-3">
                                    <div className="relative">
                                        <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                                        <input
                                            type="text"
                                            value={recipientSearch}
                                            onChange={(e) => setRecipientSearch(e.target.value)}
                                            placeholder="Buscar usuario o centro por nombre o email..."
                                            className="w-full bg-card border border-border rounded-lg pl-8 pr-3 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-brand-red/50"
                                        />
                                    </div>
                                    <div className="max-h-44 overflow-y-auto divide-y divide-border border border-border rounded-lg bg-card custom-scrollbar">
                                        {filteredCustomRecipients.map((r) => {
                                            const checked = selectedIds.includes(r.id);
                                            return (
                                                <label
                                                    key={r.id}
                                                    className="flex items-center justify-between gap-2 px-3 py-2 text-xs cursor-pointer hover:bg-muted/40"
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <input
                                                            type="checkbox"
                                                            checked={checked}
                                                            onChange={(e) => {
                                                                if (e.target.checked) setSelectedIds((p) => [...p, r.id]);
                                                                else setSelectedIds((p) => p.filter((x) => x !== r.id));
                                                            }}
                                                            className="accent-brand-red rounded"
                                                        />
                                                        <div className="min-w-0">
                                                            <p className="font-semibold text-foreground truncate">{r.name}</p>
                                                            <p className="text-[11px] font-mono text-muted-foreground truncate">{r.email}</p>
                                                        </div>
                                                    </div>
                                                    <span className="text-[10px] font-mono text-muted-foreground shrink-0">
                                                        {r.kind === 'athlete' ? 'Atleta' : r.kind === 'center' ? 'Centro' : 'Pro'}
                                                    </span>
                                                </label>
                                            );
                                        })}
                                    </div>
                                    <div>
                                        <label className="text-[10px] font-mono uppercase text-muted-foreground block mb-1">
                                            Correos adicionales (separados por coma)
                                        </label>
                                        <input
                                            type="text"
                                            value={extraEmails}
                                            onChange={(e) => setExtraEmails(e.target.value)}
                                            placeholder="ejemplo@box.com, socio@correo.com"
                                            className="w-full bg-card border border-border rounded-lg px-3 py-2 text-xs text-foreground placeholder:text-muted-foreground outline-none focus:border-brand-red/50"
                                        />
                                    </div>
                                </div>
                            )}

                            {/* Subject & Eyebrow */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div className="sm:col-span-2">
                                    <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground block mb-1.5">
                                        Asunto del correo
                                    </label>
                                    <input
                                        type="text"
                                        value={subject}
                                        onChange={(e) => setSubject(e.target.value)}
                                        className="w-full bg-muted/35 border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-brand-red/50"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground block mb-1.5">
                                        Etiqueta superior
                                    </label>
                                    <input
                                        type="text"
                                        value={eyebrow}
                                        onChange={(e) => setEyebrow(e.target.value)}
                                        className="w-full bg-muted/35 border border-border rounded-xl px-3 py-2.5 text-xs font-mono text-foreground outline-none focus:border-brand-red/50"
                                    />
                                </div>
                            </div>

                            {/* Headline */}
                            <div>
                                <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground block mb-1.5">
                                    Titular principal (soporta {'{{nombre}}'})
                                </label>
                                <input
                                    type="text"
                                    value={headline}
                                    onChange={(e) => setHeadline(e.target.value)}
                                    className="w-full bg-muted/35 border border-border rounded-xl px-3.5 py-2.5 text-sm font-bold text-foreground outline-none focus:border-brand-red/50"
                                />
                            </div>

                            {/* Body */}
                            <div>
                                <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground block mb-1.5">
                                    Cuerpo del mensaje
                                </label>
                                <textarea
                                    rows={8}
                                    value={bodyText}
                                    onChange={(e) => setBodyText(e.target.value)}
                                    className="w-full bg-muted/35 border border-border rounded-xl p-3.5 text-sm text-foreground outline-none focus:border-brand-red/50 resize-y leading-relaxed"
                                />
                            </div>

                            {/* CTA Button Config */}
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground block mb-1.5">
                                        Texto del botón (opcional)
                                    </label>
                                    <input
                                        type="text"
                                        value={ctaLabel}
                                        onChange={(e) => setCtaLabel(e.target.value)}
                                        placeholder="Entrar a RivalFit"
                                        className="w-full bg-muted/35 border border-border rounded-xl px-3.5 py-2 text-xs text-foreground outline-none focus:border-brand-red/50"
                                    />
                                </div>
                                <div>
                                    <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground block mb-1.5">
                                        Enlace del botón (URL)
                                    </label>
                                    <input
                                        type="url"
                                        value={ctaUrl}
                                        onChange={(e) => setCtaUrl(e.target.value)}
                                        placeholder="https://rivalfit.app/dashboard"
                                        className="w-full bg-muted/35 border border-border rounded-xl px-3.5 py-2 text-xs font-mono text-foreground outline-none focus:border-brand-red/50"
                                    />
                                </div>
                            </div>

                            {/* Optional In-App Notification */}
                            <label className="flex items-center gap-2.5 pt-1 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={alsoInApp}
                                    onChange={(e) => setAlsoInApp(e.target.checked)}
                                    className="w-4 h-4 accent-brand-red rounded"
                                />
                                <span className="text-xs text-foreground">
                                    Enviar también como <strong>notificación dentro de la app</strong> a los destinatarios
                                </span>
                            </label>

                            {/* Status Feedback Banner */}
                            {statusBanner && (
                                <div
                                    className={cn(
                                        'p-3.5 rounded-xl border text-xs font-semibold flex items-start gap-2.5',
                                        statusBanner.ok
                                            ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-700 dark:text-emerald-400'
                                            : 'bg-brand-red/10 border-brand-red/25 text-brand-red'
                                    )}
                                >
                                    {statusBanner.ok ? (
                                        <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                                    ) : (
                                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                                    )}
                                    <span>{statusBanner.text}</span>
                                </div>
                            )}

                            {/* Send Campaign Action (with Inline Confirmation) */}
                            {confirmingSend ? (
                                <div className="p-4 rounded-xl bg-muted/50 border border-brand-red/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="text-xs">
                                        <p className="font-bold text-foreground">
                                            ¿Confirmas enviar este correo a {targetCount} {targetCount === 1 ? 'destinatario' : 'destinatarios'}?
                                        </p>
                                        <p className="text-muted-foreground mt-0.5">
                                            Asunto: «{subject}»
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => setConfirmingSend(false)}
                                            className="px-3 py-2 rounded-lg border border-border text-xs font-bold text-muted-foreground hover:text-foreground"
                                        >
                                            Cancelar
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleSendCampaign}
                                            disabled={sendingCampaign}
                                            className="px-4 py-2 rounded-lg bg-brand-red hover:bg-red-600 text-white text-xs font-bold inline-flex items-center gap-1.5"
                                        >
                                            {sendingCampaign ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
                                            <span>Sí, enviar ahora</span>
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setConfirmingSend(true)}
                                    disabled={
                                        sendingCampaign ||
                                        targetCount === 0 ||
                                        !subject.trim() ||
                                        !headline.trim() ||
                                        !bodyText.trim() ||
                                        !directory?.resendConfigured
                                    }
                                    className="w-full py-3.5 rounded-xl bg-brand-red hover:bg-red-600 text-white text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-40 flex items-center justify-center gap-2"
                                >
                                    {sendingCampaign ? (
                                        <>
                                            <Loader2 className="w-4 h-4 animate-spin" />
                                            <span>Enviando correos...</span>
                                        </>
                                    ) : (
                                        <>
                                            <Send className="w-4 h-4" />
                                            <span>
                                                Lanzar campaña a {targetCount} {targetCount === 1 ? 'destinatario' : 'destinatarios'}
                                            </span>
                                        </>
                                    )}
                                </button>
                            )}
                        </div>

                        {/* Right (5 cols): Test Send + Live Visual Email Preview */}
                        <div className="lg:col-span-5 space-y-4">
                            {/* Step-0 Safety: Send Test to Self */}
                            <div className="bg-card border border-border border-l-2 border-l-brand-red rounded-2xl p-4 space-y-3">
                                <div>
                                    <h3 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">
                                        Enviar prueba antes de lanzar
                                    </h3>
                                    <p className="text-[11px] text-muted-foreground mt-0.5">
                                        Recibe una copia real en tu correo para revisar el diseño antes del envío general.
                                    </p>
                                </div>
                                <div className="flex gap-2">
                                    <input
                                        type="email"
                                        value={testEmail}
                                        onChange={(e) => setTestEmail(e.target.value)}
                                        placeholder="tu-correo@dominio.com"
                                        className="flex-1 bg-muted/40 border border-border rounded-lg px-3 py-2 text-xs font-mono text-foreground outline-none focus:border-brand-red/50"
                                    />
                                    <button
                                        type="button"
                                        onClick={handleSendTest}
                                        disabled={sendingTest || !testEmail.trim() || !directory?.resendConfigured}
                                        className="px-3.5 py-2 rounded-lg bg-foreground text-background hover:opacity-90 text-xs font-bold shrink-0 disabled:opacity-40 inline-flex items-center gap-1.5"
                                    >
                                        {sendingTest ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Mail className="w-3.5 h-3.5" />}
                                        <span>Probar</span>
                                    </button>
                                </div>
                            </div>

                            {/* Live Email Preview */}
                            <div className="bg-card border border-border rounded-2xl overflow-hidden">
                                <div className="px-4 py-3 border-b border-border bg-muted/30 flex items-center justify-between">
                                    <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                                        <Eye className="w-3.5 h-3.5 text-brand-red" />
                                        Vista previa del correo
                                    </span>
                                    <span className="text-[10px] font-mono text-muted-foreground truncate max-w-[180px]">
                                        notifications@rivalfit.app
                                    </span>
                                </div>

                                <div className="p-4 bg-slate-100 dark:bg-zinc-950">
                                    <div className="bg-white rounded-xl overflow-hidden border border-slate-200 shadow-sm text-slate-900">
                                        {/* Email Dark Header */}
                                        <div className="bg-zinc-950 px-5 py-3 border-b-2 border-brand-red flex items-center justify-between gap-2">
                                            {/* eslint-disable-next-line @next/next/no-img-element */}
                                            <img src="/logo_transparent.svg" alt="RivalFit" className="h-14 w-14 object-contain" />
                                            <span className="font-mono text-[9px] font-bold uppercase tracking-widest text-zinc-400 truncate">
                                                {eyebrow || 'COMUNICADO OFICIAL'}
                                            </span>
                                        </div>

                                        {/* Email Body */}
                                        <div className="p-5 space-y-3">
                                            <h4 className="text-base font-extrabold text-slate-900 leading-snug">
                                                {(headline || 'Titular del correo').replace(/\{\{\s*nombre\s*\}\}/gi, 'Jesus')}
                                            </h4>
                                            <div className="text-xs text-slate-600 space-y-2.5 leading-relaxed whitespace-pre-line">
                                                {(bodyText || 'Escribe el contenido del correo...').replace(/\{\{\s*nombre\s*\}\}/gi, 'Jesus')}
                                            </div>
                                            {ctaLabel.trim() && ctaUrl.trim() && (
                                                <div className="pt-2">
                                                    <span className="inline-block bg-red-600 text-white text-[11px] font-extrabold uppercase tracking-wider px-4 py-2.5 rounded-lg">
                                                        {ctaLabel} →
                                                    </span>
                                                </div>
                                            )}
                                        </div>

                                        {/* Email Footer */}
                                        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 space-y-1">
                                            <p className="text-[10px] text-slate-500 m-0">Enviado por el equipo de <strong>RivalFit</strong> · rivalfit.app</p>
                                            <p className="text-[9px] text-slate-400 m-0">Si no quieres recibir estos avisos, responde a este correo con el asunto «Baja».</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            ) : (
                /* Campaign History Table */
                <div className="bg-card border border-border rounded-2xl overflow-hidden">
                    <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                        <h3 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">
                            Historial de Campañas Enviadas
                        </h3>
                        <span className="text-[11px] font-mono text-muted-foreground">
                            {directory?.history.length ?? 0} envíos
                        </span>
                    </div>
                    <div className="divide-y divide-border text-xs">
                        {(directory?.history || []).map((h) => (
                            <div key={h.id} className="px-5 py-3.5 flex items-center justify-between gap-4">
                                <div className="min-w-0">
                                    <p className="font-bold text-foreground truncate">{h.subject}</p>
                                    <p className="text-muted-foreground font-mono mt-0.5">
                                        Segmento: {h.segment} ·{' '}
                                        {new Date(h.createdAt).toLocaleString('es-ES', {
                                            day: '2-digit',
                                            month: 'short',
                                            hour: '2-digit',
                                            minute: '2-digit',
                                        })}
                                    </p>
                                </div>
                                <div className="text-right font-mono shrink-0">
                                    <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                        {h.sentCount} enviados
                                    </span>
                                    {h.failedCount > 0 && (
                                        <p className="text-[10px] text-brand-red">{h.failedCount} fallidos</p>
                                    )}
                                </div>
                            </div>
                        ))}
                        {(directory?.history.length ?? 0) === 0 && (
                            <p className="py-12 text-center text-muted-foreground">
                                Aún no se han enviado campañas desde Rival Command.
                            </p>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
