"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import {
    BookOpen,
    Search,
    ArrowUpRight,
    LayoutDashboard,
    Calendar,
    Users,
    ScanLine,
    Dumbbell,
    MessageSquareText,
    Tv,
    Zap,
    Megaphone,
    Star,
    ShoppingBag,
    Shield,
    BarChart2,
    CreditCard,
    Edit,
    Briefcase,
    ChevronDown,
    CheckCircle2,
    Compass,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface GuideModule {
    id: string;
    category: "operacion" | "comunidad" | "negocio";
    title: string;
    tier: "Incluido" | "Starter+" | "Pro+";
    summary: string;
    href: string;
    icon: any;
    steps: string[];
    proTip: string;
}

interface QuickStartStep {
    number: string;
    title: string;
    detail: string;
    href: string;
    cta: string;
}

interface FaqItem {
    q: string;
    a: string;
}

export default function CenterDocsClient({
    orgId,
    orgName,
    isProfessional,
}: {
    orgId: string;
    orgName: string;
    isProfessional: boolean;
}) {
    const [search, setSearch] = useState("");
    const [activeCategory, setActiveCategory] = useState<"all" | "operacion" | "comunidad" | "negocio">("all");
    const [openFaq, setOpenFaq] = useState<number | null>(0);

    const base = `/dashboard/gyms/${orgId}`;

    const quickStart: QuickStartStep[] = isProfessional
        ? [
              {
                  number: "01",
                  title: "Completa tu perfil público",
                  detail: "Añade foto profesional, especialidad, ciudad y una biografía clara para generar confianza.",
                  href: `/trainer/${orgId}/edit`,
                  cta: "Editar perfil",
              },
              {
                  number: "02",
                  title: "Publica tus servicios y tarifas",
                  detail: "Crea tus sesiones (presencial u online), duración y precio por sesión o bono.",
                  href: `${base}/services`,
                  cta: "Crear servicios",
              },
              {
                  number: "03",
                  title: "Activa los cobros con Stripe",
                  detail: "Conecta tu cuenta bancaria en Facturación para recibir automáticamente el 90% de cada reserva.",
                  href: `${base}/settings/billing`,
                  cta: "Configurar pagos",
              },
              {
                  number: "04",
                  title: "Comparte tu enlace de reservas",
                  detail: "Desde el Resumen pulsa «Compartir» y pega tu link en Instagram o WhatsApp para recibir citas.",
                  href: `${base}`,
                  cta: "Ir al Resumen",
              },
          ]
        : [
              {
                  number: "01",
                  title: "Configura el Perfil del Centro",
                  detail: "Sube logo, portada, dirección, horarios de apertura y servicios para que los atletas te encuentren.",
                  href: `${base}/settings/profile`,
                  cta: "Perfil del centro",
              },
              {
                  number: "02",
                  title: "Crea tus Membresías y Tarifas",
                  detail: "Define tus cuotas mensuales, bonos o pases de prueba para asignar a tus socios.",
                  href: `${base}/memberships`,
                  cta: "Crear tarifas",
              },
              {
                  number: "03",
                  title: "Publica el Horario y el primer WOD",
                  detail: "Programa tus clases semanales con aforo y sube el WOD del día para activar a tu comunidad.",
                  href: `${base}/schedule`,
                  cta: "Abrir horario",
              },
              {
                  number: "04",
                  title: "Activa Cobros Online (Stripe)",
                  detail: "Conecta Stripe Connect en Facturación para cobrar cuotas y ventas de tienda sin fricción.",
                  href: `${base}/settings/billing`,
                  cta: "Configurar cobros",
              },
          ];

    const modules: GuideModule[] = isProfessional
        ? [
              {
                  id: "resumen",
                  category: "operacion",
                  title: "Resumen Ejecutivo",
                  tier: "Incluido",
                  summary: "Tu panel diario con solicitudes pendientes, sesiones de hoy, ingresos del mes y saldo disponible.",
                  href: `${base}`,
                  icon: LayoutDashboard,
                  steps: [
                      "Revisa las solicitudes pendientes y acepta o rechaza indicando motivo en un clic.",
                      "Consulta tus sesiones confirmadas del día y abre el chat directo con el cliente.",
                      "Pulsa «Compartir» en la cabecera para copiar tu enlace público de reservas.",
                      "Cuando tengas saldo disponible, pulsa «Retirar» para transferir a tu cuenta bancaria.",
                  ],
                  proTip: "Responder las solicitudes en menos de 2 horas aumenta drásticamente la conversión de nuevos clientes.",
              },
              {
                  id: "agenda",
                  category: "operacion",
                  title: "Agenda de Citas",
                  tier: "Incluido",
                  summary: "Calendario visual con todas tus sesiones confirmadas y huecos disponibles.",
                  href: `${base}/schedule`,
                  icon: Calendar,
                  steps: [
                      "Visualiza tus citas confirmadas por día o semana.",
                      "Haz clic en cualquier sesión para ver datos del cliente y notas de la reserva.",
                      "Mantén tu disponibilidad actualizada desde Mis Servicios para evitar solapamientos.",
                  ],
                  proTip: "Bloquea tus franjas de descanso desde Disponibilidad para que nadie reserve fuera de horario.",
              },
              {
                  id: "reservas",
                  category: "operacion",
                  title: "Gestión de Reservas",
                  tier: "Incluido",
                  summary: "Historial completo de solicitudes pendientes, pagadas, en curso y completadas.",
                  href: `${base}/bookings`,
                  icon: Briefcase,
                  steps: [
                      "Filtra por estado (Pendientes, Pagadas, Completadas) para priorizar tu día.",
                      "Acepta la reserva para enviar el enlace de pago automático al cliente.",
                      "Marca la sesión como completada al finalizar para liberar tu pago en saldo.",
                  ],
                  proTip: "Al terminar cada sesión, anima al cliente a dejar una valoración para subir tu puntuación pública.",
              },
              {
                  id: "clientes",
                  category: "comunidad",
                  title: "Clientes y Programación",
                  tier: "Incluido",
                  summary: "Base de clientes activos, historial de sesiones y seguimiento individual.",
                  href: `${base}/members`,
                  icon: Users,
                  steps: [
                      "Consulta la ficha de cada cliente, su plan y su historial de actividad.",
                      "Asigna entrenamientos personalizados desde la vista de programación 1:1.",
                      "Lleva el control de renovaciones y bajas sin perder datos.",
                  ],
                  proTip: "Un seguimiento semanal estructurado multiplica la retención de clientes de entrenamiento personal.",
              },
              {
                  id: "servicios",
                  category: "negocio",
                  title: "Mis Servicios y Disponibilidad",
                  tier: "Incluido",
                  summary: "Catálogo público de sesiones, precios, duración y horarios de atención.",
                  href: `${base}/services`,
                  icon: Star,
                  steps: [
                      "Pulsa «Nuevo servicio» e indica título, descripción clara, modalidad (presencial/online), duración y precio.",
                      "Configura tus días y horas disponibles de atención semanal.",
                      "Activa o pausa servicios en cualquier momento sin perder el historial.",
                  ],
                  proTip: "Ofrecer una «Sesión de valoración inicial» a precio accesible facilita captar clientes nuevos.",
              },
              {
                  id: "facturacion",
                  category: "negocio",
                  title: "Facturación y Cobros Stripe",
                  tier: "Incluido",
                  summary: "Conexión bancaria con Stripe Connect, retiros y gestión de tu plan RivalFit.",
                  href: `${base}/settings/billing`,
                  icon: CreditCard,
                  steps: [
                      "Pulsa «Conectar con Stripe» y completa la verificación de identidad bancaria (toma 3 minutos).",
                      "Recibe automáticamente el 90% de cada servicio pagado en RivalFit.",
                      "Accede al Portal de Facturación de Stripe para descargar facturas o cambiar de plan.",
                  ],
                  proTip: "Completa Stripe Connect antes de compartir tu perfil para que tus primeros clientes puedan pagar al instante.",
              },
          ]
        : [
              {
                  id: "resumen",
                  category: "operacion",
                  title: "Resumen del Centro",
                  tier: "Incluido",
                  summary: "Centro de mando diario con KPIs reales (socios activos, ingresos, asistencia, altas/bajas) y accesos rápidos.",
                  href: `${base}`,
                  icon: LayoutDashboard,
                  steps: [
                      "Consulta de un vistazo los 5 indicadores clave del mes en la franja superior.",
                      "Usa los 6 accesos de «Operación Diaria» para saltar directo a Horario, WODs, Atletas, Check-in, Tarifas o Configuración.",
                      "Lee y deja notas rápidas en el panel lateral de «Notas del Equipo» para coordinar cambios de turno.",
                      "Si gestionas varias sedes, créalas o accede a cada una desde la sección «Sedes».",
                  ],
                  proTip: "Revisa el Resumen cada mañana antes de la primera clase para ver pruebas pendientes y avisos del staff.",
              },
              {
                  id: "horario",
                  category: "operacion",
                  title: "Horario de Clases",
                  tier: "Incluido",
                  summary: "Calendario semanal para programar clases, asignar coaches y controlar cupos en tiempo real.",
                  href: `${base}/schedule`,
                  icon: Calendar,
                  steps: [
                      "Pulsa «Crear clase» y define nombre, fecha, hora, coach responsable y aforo máximo.",
                      "Alterna entre vista Semanal y Lista para revisar la agenda completa.",
                      "Haz clic en cualquier clase para ver los atletas inscritos, pasar lista o editar detalles.",
                  ],
                  proTip: "Publica el horario con al menos una semana de antelación para maximizar las reservas desde la app.",
              },
              {
                  id: "miembros",
                  category: "operacion",
                  title: "Miembros y Altas",
                  tier: "Incluido",
                  summary: "Base de datos completa de socios, estado de cuotas, solicitudes de prueba y bajas.",
                  href: `${base}/members`,
                  icon: Users,
                  steps: [
                      "Añade socios manualmente o importa tu base actual en CSV.",
                      "Asigna un plan de membresía y controla si el socio está Activo, Pausado o en Prueba.",
                      "Aprueba o gestiona solicitudes de clases de prueba y solicitudes de baja desde la misma pantalla.",
                  ],
                  proTip: "Revisa semanalmente las solicitudes de prueba: contactar el mismo día duplica la tasa de alta.",
              },
              {
                  id: "checkin",
                  category: "operacion",
                  title: "Check-in y QR de Recepción",
                  tier: "Incluido",
                  summary: "Control de asistencia por clase, check-in rápido por nombre y código QR imprimible para la entrada.",
                  href: `${base}/checkin`,
                  icon: ScanLine,
                  steps: [
                      "Selecciona la clase activa del día para ver la lista de atletas reservados y marcar asistencia con un toque.",
                      "Usa el modo «Check-in Rápido» para buscar a un socio por nombre si llegó sin reserva previa.",
                      "Abre «Mostrar QR» para proyectar o imprimir el código de acceso rápido en recepción.",
                  ],
                  proTip: "Un check-in constante alimenta las métricas de retención y te avisa cuando un socio deja de venir.",
              },
              {
                  id: "wods",
                  category: "operacion",
                  title: "Entrenamientos (WODs y Programación 1:1)",
                  tier: "Incluido",
                  summary: "Constructor profesional de WODs diarios (Warm-up, Strength, Metcon, Benchmarks) y programación individual 1:1.",
                  href: `${base}/wods`,
                  icon: Dumbbell,
                  steps: [
                      "En «WODs del Box», elige la fecha y añade bloques (Fuerza, Metcon, AMRAP, EMOM, For Time) o carga un Benchmark clásico.",
                      "Define pesos RX / Intermedio / Escalado y adjunta fotos o vídeos de técnica si lo necesitas.",
                      "Al publicar, el WOD aparece automáticamente en el muro del centro y en Pantalla Box TV.",
                      "Usa la pestaña superior «Programación 1:1» para asignar bloques individuales a atletas específicos.",
                  ],
                  proTip: "Publica el WOD la noche anterior a las 20:00 para generar conversación y aumentar reservas del día siguiente.",
              },
              {
                  id: "chat",
                  category: "operacion",
                  title: "Chat Staff",
                  tier: "Incluido",
                  summary: "Canal interno privado exclusivo para propietarios y coaches del centro.",
                  href: `${base}/chat`,
                  icon: MessageSquareText,
                  steps: [
                      "Comunica incidencias de material, atletas nuevos de prueba o sustituciones de clase.",
                      "Menciona a otros coaches con @nombre para avisarles directamente.",
                      "Activa el modo «Oficial» (si eres propietario) para destacar comunicados importantes del centro.",
                  ],
                  proTip: "Centralizar los avisos internos aquí evita que se pierdan mensajes críticos en grupos personales de WhatsApp.",
              },
              {
                  id: "tv",
                  category: "comunidad",
                  title: "Pantalla Box TV",
                  tier: "Pro+",
                  summary: "Pizarra digital a pantalla completa con WOD del día, cronómetro (AMRAP/EMOM/Tabata) y ranking en vivo.",
                  href: `${base}/tv`,
                  icon: Tv,
                  steps: [
                      "Abre Box TV desde el navegador de la TV o tablet conectada en tu sala.",
                      "El sistema carga automáticamente el WOD publicado hoy y las clases programadas.",
                      "Usa el cronómetro integrado con avisos sonoros para dirigir la clase sin cambiar de app.",
                  ],
                  proTip: "Pulsa F11 (pantalla completa) en el ordenador de sala para una visualización limpia tipo estadio.",
              },
              {
                  id: "feed",
                  category: "comunidad",
                  title: "Muro Social",
                  tier: "Incluido",
                  summary: "Publica fotos, vídeos, eventos y logros visibles en el perfil público de tu centro.",
                  href: `${base}/feed`,
                  icon: Zap,
                  steps: [
                      "Escribe un mensaje y/o adjunta una imagen o vídeo desde la columna izquierda.",
                      "Marca «Publicar como cuenta oficial del centro» para que salga con el logo de tu box.",
                      "Pulsa «Ver perfil público» para comprobar cómo lo ven los atletas y visitantes.",
                  ],
                  proTip: "Publicar 2–3 fotos reales de clases a la semana mejora el posicionamiento de tu centro en el directorio.",
              },
              {
                  id: "comunicados",
                  category: "comunidad",
                  title: "Comunicados Masivos",
                  tier: "Starter+",
                  summary: "Envía notificaciones in-app y correos electrónicos segmentados a tus socios.",
                  href: `${base}/communications`,
                  icon: Megaphone,
                  steps: [
                      "Elige el segmento: Todos los socios, Solo activos, Inactivos/cancelados o En periodo de prueba.",
                      "Escribe el asunto y el mensaje (o carga una de las plantillas rápidas).",
                      "Revisa la vista previa y confirma el envío; consulta el historial completo en la pestaña «Historial».",
                  ],
                  proTip: "Usa el filtro «Inactivos» una vez al mes con una invitación especial para recuperar antiguos socios.",
              },
              {
                  id: "membresias",
                  category: "negocio",
                  title: "Membresías y Tarifas",
                  tier: "Incluido",
                  summary: "Crea y administra cuotas mensuales, planes ilimitados, bonos de sesiones y precios.",
                  href: `${base}/memberships`,
                  icon: Star,
                  steps: [
                      "Pulsa «Nuevo Plan» y configura nombre, precio en EUR, duración y beneficios incluidos.",
                      "Edita tarifas o pausa planes antiguos en cualquier momento.",
                      "Las tarifas activas estarán disponibles para asignar a socios y cobrar online.",
                  ],
                  proTip: "Mantén 3 opciones claras (ej. 3 días/sem, Ilimitado y Bono 10 sesiones) para facilitar la decisión del atleta.",
              },
              {
                  id: "tienda",
                  category: "negocio",
                  title: "Tienda del Centro (POS)",
                  tier: "Starter+",
                  summary: "Control de inventario y punto de venta presencial para suplementos, ropa y accesorios.",
                  href: `${base}/store`,
                  icon: ShoppingBag,
                  steps: [
                      "Añade tus productos con foto, categoría, precio y stock inicial.",
                      "Cuando un atleta compre en recepción, pulsa «Vender», elige cantidad y registra la venta al instante.",
                      "El stock se descuenta automáticamente y la venta se suma a tus métricas de ingresos.",
                  ],
                  proTip: "Revisa los productos con poco stock cada viernes para no quedarte sin bebidas o calleras los lunes.",
              },
              {
                  id: "equipo",
                  category: "negocio",
                  title: "Equipo y Turnos",
                  tier: "Incluido",
                  summary: "Control de roles (Propietario, Head Coach, Coach) y cuadrante semanal de turnos.",
                  href: `${base}/team`,
                  icon: Shield,
                  steps: [
                      "Añade miembros del staff buscando su cuenta de RivalFit o invitándolos por correo.",
                      "Asigna el rol adecuado: los Coaches gestionan clases y WODs; Head Coach/Owner gestionan tarifas y facturación.",
                      "Organiza los horarios semanales de cada coach en la pestaña de turnos.",
                  ],
                  proTip: "Limita los permisos de Facturación y Tarifas solo a responsables para proteger la gestión financiera.",
              },
              {
                  id: "analytics",
                  category: "negocio",
                  title: "Radar & Métricas",
                  tier: "Pro+",
                  summary: "Análisis avanzado de retención, evolución de ingresos a 12 meses, socios y asistencia por clase.",
                  href: `${base}/analytics`,
                  icon: BarChart2,
                  steps: [
                      "Explora las 4 pestañas: Resumen, Miembros, Ingresos y Clases.",
                      "Identifica qué horarios tienen mayor ocupación y qué meses requieren campañas de captación.",
                      "Pulsa «Descargar Informe» para exportar una captura ejecutiva del panel actual.",
                  ],
                  proTip: "Revisa la pestaña de Clases cada mes para reforzar franjas saturadas y ajustar horarios con poca demanda.",
              },
              {
                  id: "facturacion",
                  category: "negocio",
                  title: "Facturación y Stripe Connect",
                  tier: "Incluido",
                  summary: "Activa cobros online a tus alumnos y gestiona tu suscripción de RivalFit.",
                  href: `${base}/settings/billing`,
                  icon: CreditCard,
                  steps: [
                      "En «Cobros a Alumnos», conecta tu cuenta bancaria con Stripe Connect.",
                      "En «Plan de Plataforma», compara Free, Starter, Pro y Elite y actualiza cuando tu centro crezca.",
                      "Usa el botón «Abrir Portal de Facturación Stripe» para descargar facturas o actualizar tu tarjeta.",
                  ],
                  proTip: "El Plan Starter desbloquea hasta 80 socios, Tienda POS y Comunicados; Pro añade Box TV y Radar de Métricas.",
              },
              {
                  id: "perfil",
                  category: "negocio",
                  title: "Perfil del Centro",
                  tier: "Incluido",
                  summary: "Imagen pública de tu centro: logo, portada, ubicación, galería, redes y horarios.",
                  href: `${base}/settings/profile`,
                  icon: Edit,
                  steps: [
                      "Sube tu logo y foto de portada (puedes arrastrar la portada para centrar el encuadre).",
                      "Completa dirección, ciudad, teléfono, redes sociales y horarios de apertura.",
                      "Añade fotos reales de tus instalaciones en la galería y guarda los cambios.",
                  ],
                  proTip: "Los centros con portada, logo y al menos 4 fotos de sala reciben muchas más solicitudes de clase de prueba.",
              },
          ];

    const faqs: FaqItem[] = isProfessional
        ? [
              {
                  q: "¿Qué porcentaje recibo por cada servicio cobrado en RivalFit?",
                  a: "Recibes el 90% neto de cada servicio pagado a través de Stripe Connect. El 10% cubre la infraestructura de pagos, reservas, chat y posicionamiento en el directorio.",
              },
              {
                  q: "¿Cuándo puedo retirar mi saldo disponible?",
                  a: "En cuanto una sesión se completa y Stripe libera los fondos en tu saldo disponible, puedes pulsar «Retirar» directamente desde tu Resumen.",
              },
              {
                  q: "¿Cómo cambio mi plan o descargo facturas?",
                  a: "Entra en Facturación desde el menú lateral. Si tienes un plan de pago activo, verás el botón «Abrir Portal de Facturación Stripe» para gestionar tu tarjeta, plan y facturas.",
              },
          ]
        : [
              {
                  q: "¿Cuál es la diferencia entre los roles Owner, Head Coach y Coach?",
                  a: "Un Coach puede gestionar Horarios, Check-in, WODs, Muro Social y Chat Staff. Un Head Coach u Owner tiene además acceso a Membresías, Comunicados, Equipo, Radar & Métricas, Facturación y Perfil del Centro.",
              },
              {
                  q: "¿Por qué algunas secciones muestran un candado (Starter / Pro)?",
                  a: "Cada plan desbloquea herramientas avanzadas según el tamaño de tu centro: Starter añade hasta 80 socios, Tienda y Comunicados; Pro añade hasta 200 socios, Pantalla Box TV y Radar & Métricas; Elite ofrece socios ilimitados y multi-sede.",
              },
              {
                  q: "¿Cómo ven mis atletas el WOD del día?",
                  a: "Al publicar un WOD en la sección Entrenamientos, se muestra automáticamente en el perfil del centro, en la app de tus socios y en la Pantalla Box TV.",
              },
              {
                  q: "¿Necesito soporte técnico personalizado?",
                  a: "Haz clic en «Ayuda / Soporte» justo encima de Documentación en el menú lateral para abrir un ticket directo con el equipo técnico de RivalFit.",
              },
          ];

    const filteredModules = useMemo(() => {
        const q = search.trim().toLowerCase();
        return modules.filter((m) => {
            const matchesCat = activeCategory === "all" || m.category === activeCategory;
            if (!matchesCat) return false;
            if (!q) return true;
            return (
                m.title.toLowerCase().includes(q) ||
                m.summary.toLowerCase().includes(q) ||
                m.steps.some((s) => s.toLowerCase().includes(q)) ||
                m.proTip.toLowerCase().includes(q)
            );
        });
    }, [modules, search, activeCategory]);

    return (
        <div className="px-2 py-4 sm:p-6 max-w-6xl mx-auto space-y-8 animate-fade-in">
            {/* ── HERO HEADER ─────────────────────────────────────────────────── */}
            <header className="bg-card border border-border border-l-2 border-l-brand-red rounded-2xl p-6 sm:p-8 space-y-5">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-2 max-w-2xl">
                        <div className="inline-flex items-center gap-2 text-[10px] font-mono font-bold uppercase tracking-widest text-brand-red bg-brand-red/10 border border-brand-red/25 px-2.5 py-1 rounded-md">
                            <BookOpen className="w-3.5 h-3.5" />
                            <span>Manual Operativo · {isProfessional ? "Profesionales" : "Centros & Boxes"}</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-heading font-black italic uppercase tracking-tight text-foreground">
                            Documentación del <span className="text-brand-red">Dashboard</span>
                        </h1>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                            Guía paso a paso para dominar cada herramienta de <strong className="text-foreground">{orgName}</strong> en RivalFit, desde la configuración inicial hasta la operativa diaria y facturación.
                        </p>
                    </div>
                    <Link
                        href={base}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-muted/60 hover:bg-muted border border-border text-xs font-bold text-foreground transition-colors self-start shrink-0"
                    >
                        <span>Volver al Resumen</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                </div>

                {/* Search + Category Filter */}
                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Buscar guía: horarios, check-in, stripe, wods, tienda, roles..."
                            className="w-full bg-muted/40 border border-border rounded-xl pl-10 pr-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-brand-red/50"
                        />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                        {[
                            { id: "all" as const, label: "Todo" },
                            { id: "operacion" as const, label: "Operación" },
                            { id: "comunidad" as const, label: "Comunidad" },
                            { id: "negocio" as const, label: "Negocio" },
                        ].map((cat) => (
                            <button
                                key={cat.id}
                                type="button"
                                onClick={() => setActiveCategory(cat.id)}
                                className={cn(
                                    "px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors",
                                    activeCategory === cat.id
                                        ? "bg-brand-red text-white border-brand-red"
                                        : "bg-muted/40 text-muted-foreground border-border hover:text-foreground hover:bg-muted"
                                )}
                            >
                                {cat.label}
                            </button>
                        ))}
                    </div>
                </div>
            </header>

            {/* ── QUICK START IN 5 MINUTES ────────────────────────────────────── */}
            {!search.trim() && activeCategory === "all" && (
                <section className="space-y-3">
                    <div className="flex items-center gap-2">
                        <Compass className="w-4 h-4 text-brand-red" />
                        <h2 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">
                            Puesta en marcha en 4 pasos
                        </h2>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                        {quickStart.map((item) => (
                            <Link
                                key={item.number}
                                href={item.href}
                                className="group bg-card border border-border hover:border-brand-red/40 rounded-2xl p-4 flex flex-col justify-between gap-3 transition-all"
                            >
                                <div className="space-y-2">
                                    <span className="inline-block text-[11px] font-mono font-black text-brand-red bg-brand-red/10 border border-brand-red/20 px-2 py-0.5 rounded-md">
                                        PASO {item.number}
                                    </span>
                                    <h3 className="text-sm font-bold text-foreground group-hover:text-brand-red transition-colors">
                                        {item.title}
                                    </h3>
                                    <p className="text-xs text-muted-foreground leading-relaxed">{item.detail}</p>
                                </div>
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-foreground group-hover:text-brand-red pt-1">
                                    {item.cta}
                                    <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                                </span>
                            </Link>
                        ))}
                    </div>
                </section>
            )}

            {/* ── MODULE-BY-MODULE STEP-BY-STEP GUIDES ───────────────────────── */}
            <section className="space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">
                        Guía detallada por sección
                    </h2>
                    <span className="text-[11px] font-mono text-muted-foreground">
                        {filteredModules.length} {filteredModules.length === 1 ? "guía" : "guías"}
                    </span>
                </div>

                {filteredModules.length === 0 ? (
                    <div className="bg-card border border-border rounded-2xl p-10 text-center space-y-2">
                        <p className="text-sm font-bold text-foreground">No encontramos guías para «{search}»</p>
                        <p className="text-xs text-muted-foreground">
                            Prueba con otras palabras clave como horario, pagos, check-in, wods o miembros.
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {filteredModules.map((mod) => {
                            const Icon = mod.icon;
                            return (
                                <article
                                    key={mod.id}
                                    className="bg-card border border-border rounded-2xl p-5 flex flex-col justify-between gap-4 hover:border-brand-red/30 transition-colors"
                                >
                                    <div className="space-y-4">
                                        {/* Module Header */}
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="flex items-start gap-3 min-w-0">
                                                <div className="w-10 h-10 rounded-xl bg-muted/60 border border-border flex items-center justify-center text-brand-red shrink-0">
                                                    <Icon className="w-5 h-5" />
                                                </div>
                                                <div className="min-w-0">
                                                    <h3 className="text-base font-heading font-black uppercase tracking-tight text-foreground">
                                                        {mod.title}
                                                    </h3>
                                                    <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                                                        {mod.summary}
                                                    </p>
                                                </div>
                                            </div>
                                            <span
                                                className={cn(
                                                    "text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded-md border shrink-0",
                                                    mod.tier === "Incluido"
                                                        ? "bg-muted text-muted-foreground border-border"
                                                        : "bg-brand-red/10 text-brand-red border-brand-red/25"
                                                )}
                                            >
                                                {mod.tier}
                                            </span>
                                        </div>

                                        {/* Numbered Steps */}
                                        <ol className="space-y-2">
                                            {mod.steps.map((step, i) => (
                                                <li key={i} className="flex items-start gap-2.5 text-xs text-foreground/90 leading-relaxed">
                                                    <span className="font-mono font-bold text-[10px] text-brand-red bg-brand-red/10 border border-brand-red/20 rounded px-1.5 py-0.5 shrink-0 mt-0.5">
                                                        0{i + 1}
                                                    </span>
                                                    <span>{step}</span>
                                                </li>
                                            ))}
                                        </ol>

                                        {/* Pro Tip */}
                                        <div className="p-3 rounded-xl bg-muted/35 border border-border border-l-2 border-l-brand-red">
                                            <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-brand-red mb-0.5">
                                                Consejo RivalFit
                                            </p>
                                            <p className="text-xs text-muted-foreground leading-relaxed">{mod.proTip}</p>
                                        </div>
                                    </div>

                                    <div className="pt-2 border-t border-border/60 flex justify-end">
                                        <Link
                                            href={mod.href}
                                            className="inline-flex items-center gap-1.5 text-xs font-bold text-foreground hover:text-brand-red transition-colors"
                                        >
                                            <span>Abrir {mod.title}</span>
                                            <ArrowUpRight className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* ── FAQ ACCORDION ───────────────────────────────────────────────── */}
            <section className="bg-card border border-border rounded-2xl overflow-hidden">
                <div className="px-5 py-4 border-b border-border flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-brand-red" />
                    <h2 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">
                        Preguntas Frecuentes
                    </h2>
                </div>
                <div className="divide-y divide-border">
                    {faqs.map((item, idx) => {
                        const isOpen = openFaq === idx;
                        return (
                            <div key={idx}>
                                <button
                                    type="button"
                                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 hover:bg-muted/30 transition-colors"
                                >
                                    <span className="text-sm font-bold text-foreground">{item.q}</span>
                                    <ChevronDown
                                        className={cn(
                                            "w-4 h-4 text-muted-foreground shrink-0 transition-transform",
                                            isOpen && "rotate-180 text-brand-red"
                                        )}
                                    />
                                </button>
                                {isOpen && (
                                    <div className="px-5 pb-4 text-xs sm:text-sm text-muted-foreground leading-relaxed">
                                        {item.a}
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            </section>
        </div>
    );
}
