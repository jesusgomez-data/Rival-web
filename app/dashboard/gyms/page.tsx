"use client";

import { useEffect, useState, Suspense, useMemo } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
    Plus, Building2, MapPin, Users, User, ArrowRight, Loader2,
    Search, Check, Rocket, Zap, Shield, Globe, Instagram, Phone,
    Trash2, LogOut, Megaphone, X, ChevronDown, AlertTriangle
} from "lucide-react";
import clsx from "clsx";
import {
    getUserOrganizations, createOrganization, searchOrganizations,
    deleteOrganization, getNearbyOrganizations, checkIsAdmin, getAllProfessionals
} from "./actions";
import B2BShareCard from "./B2BShareCard";
import CancellationRequestModal from "./CancellationRequestModal";
import { isProfessional, PROFESSIONAL_TYPES, CENTER_TYPES, getTypeLabel, getTypeIcon } from "@/lib/professional-types";
import { showToast } from "@/components/GlobalToast";

export default function CenterListPage() {
    return (
        <Suspense
            fallback={
                <div className="flex items-center justify-center min-h-[50vh]">
                    <Loader2 className="w-8 h-8 text-brand-red animate-spin" />
                </div>
            }
        >
            <CenterListPageContent />
        </Suspense>
    );
}

function TypeFilterBar({
    typesMap,
    activeFilter,
    onChange,
    label,
}: {
    typesMap: Record<string, { label: string; icon: string }>;
    activeFilter: string | null;
    onChange: (v: string | null) => void;
    label: string;
}) {
    const [open, setOpen] = useState(false);
    const selected = activeFilter ? typesMap[activeFilter] : null;

    return (
        <div className="space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
                <button
                    type="button"
                    onClick={() => {
                        onChange(null);
                        setOpen(false);
                    }}
                    className={clsx(
                        "px-3.5 py-1.5 rounded-xl text-[10px] font-black uppercase tracking-wider border transition-all",
                        !activeFilter
                            ? "bg-brand-red border-brand-red text-white shadow-sm"
                            : "bg-card border-border text-muted-foreground hover:text-foreground"
                    )}
                >
                    Todos
                </button>

                {selected && (
                    <button
                        type="button"
                        onClick={() => onChange(null)}
                        className="px-3 py-1.5 rounded-xl text-[10px] font-bold bg-brand-red/15 border border-brand-red/30 text-brand-red flex items-center gap-1.5"
                    >
                        <span>{selected.icon}</span>
                        <span>{selected.label}</span>
                        <X className="w-3 h-3 ml-0.5" />
                    </button>
                )}

                <button
                    type="button"
                    onClick={() => setOpen((o) => !o)}
                    className={clsx(
                        "px-3.5 py-1.5 rounded-xl text-[10px] font-bold uppercase tracking-wider flex items-center gap-1.5 transition-all border",
                        open
                            ? "bg-muted border-brand-red/40 text-foreground"
                            : "bg-card border-border text-muted-foreground hover:text-foreground"
                    )}
                >
                    <span>{open ? "Ocultar" : label}</span>
                    <ChevronDown className={clsx("w-3.5 h-3.5 transition-transform duration-200", open && "rotate-180")} />
                </button>
            </div>

            {open && (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-1.5 p-2.5 rounded-2xl bg-card border border-border animate-in fade-in slide-in-from-top-1 duration-200">
                    {Object.entries(typesMap).map(([key, { label: itemLabel, icon }]) => (
                        <button
                            key={key}
                            type="button"
                            onClick={() => {
                                onChange(activeFilter === key ? null : key);
                                setOpen(false);
                            }}
                            className={clsx(
                                "px-3 py-2 rounded-xl text-[11px] font-bold transition-all flex items-center gap-2 text-left border",
                                activeFilter === key
                                    ? "bg-brand-red border-brand-red text-white"
                                    : "bg-background border-border/60 text-foreground/80 hover:border-brand-red/40 hover:text-foreground"
                            )}
                        >
                            <span className="text-sm leading-none shrink-0">{icon}</span>
                            <span className="truncate">{itemLabel}</span>
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
}

function CenterListPageContent() {
    const [orgs, setOrgs] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [step, setStep] = useState(1);
    const [selectedPlan, setSelectedPlan] = useState("free");
    const [showCreate, setShowCreate] = useState(false);
    const [showMarketing, setShowMarketing] = useState(false);
    const [isCreating, setIsCreating] = useState(false);
    const [isAdmin, setIsAdmin] = useState(false);
    const [cancellationTarget, setCancellationTarget] = useState<{ id: string; name: string; type: "gym" | "professional" } | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
    const [isDeleting, setIsDeleting] = useState(false);

    const searchParams = useSearchParams();
    const filterType = searchParams.get("type");
    const isProTab = filterType === "personal_trainer";

    // Sub-filters
    const [proTypeFilter, setProTypeFilter] = useState<string | null>(null);
    const [centerTypeFilter, setCenterTypeFilter] = useState<string | null>(null);

    // Search State
    const [searchTerm, setSearchTerm] = useState("");
    const [searchResults, setSearchResults] = useState<any[]>([]);
    const [isSearching, setIsSearching] = useState(false);

    // All professionals directory
    const [allProfessionals, setAllProfessionals] = useState<any[]>([]);

    // Geolocation & Nearby Orgs
    const [nearbyOrgs, setNearbyOrgs] = useState<any[]>([]);
    const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
    const [isLocating, setIsLocating] = useState(false);
    const [newOrgLat, setNewOrgLat] = useState<number | null>(null);
    const [newOrgLng, setNewOrgLng] = useState<number | null>(null);
    const [isCapturingLoc, setIsCapturingLoc] = useState(false);
    const [fieldValues, setFieldValues] = useState({
        name: "",
        city: "",
        country: "",
        address: "",
        zip_code: "",
        type: isProTab ? "personal_trainer" : "cross_training",
    });

    const PLANS = [
        {
            id: "free",
            name: "Rival Free",
            price: "Gratis",
            description: "Para centros que inician su digitalización.",
            icon: <Zap className="w-5 h-5 text-amber-500" />,
            features: ["Perfil público", "Hasta 5 clases/semana", "Hasta 20 miembros", "Feed de comunidad", "Check-in manual"],
        },
        {
            id: "starter",
            name: "Rival Starter",
            price: "29€/mes",
            badge: "2 meses gratis",
            description: "Para boxes y gimnasios en crecimiento.",
            icon: <Rocket className="w-5 h-5 text-brand-red" />,
            features: ["Hasta 80 miembros", "Clases ilimitadas", "Pagos y facturación", "WOD con IA", "Tienda básica"],
        },
        {
            id: "pro",
            name: "Rival Pro",
            price: "59€/mes",
            badge: "Popular",
            description: "Para centros con alto volumen y automatización.",
            icon: <Shield className="w-5 h-5 text-purple-500" />,
            features: ["Hasta 200 miembros", "WOD Generator completo", "Predicción de bajas", "Analytics avanzados", "Tienda avanzada"],
        },
        {
            id: "elite",
            name: "Rival Elite",
            price: "99€/mes",
            description: "Para cadenas y operaciones multi-sede.",
            icon: <Shield className="w-5 h-5 text-amber-400" />,
            features: ["Miembros ilimitados", "Multi-sede", "Todo en Pro", "Integraciones dedicadas", "Soporte prioritario"],
        },
    ];

    const PT_PLANS = [
        {
            id: "pt_free",
            name: "Profesional Basic",
            price: "Gratis",
            description: "Gestiona tus primeros alumnos sin coste.",
            features: ["Perfil público", "Hasta 3 alumnos", "Programación manual", "Agenda básica", "Pagos manuales"],
        },
        {
            id: "pt_pro",
            name: "Profesional Pro",
            price: "19.99€/mes",
            badge: "Recomendado",
            description: "Para entrenadores y especialistas en crecimiento.",
            features: ["Alumnos ilimitados", "Programación con IA", "Pagos integrados (Stripe)", "Agenda avanzada", "Chat directo"],
        },
        {
            id: "pt_elite",
            name: "Profesional Elite",
            price: "39.99€/mes",
            description: "Automatiza tu negocio al 100%.",
            features: ["Todo en Pro", "App personalizada (PWA)", "Análisis de retención", "Soporte prioritario", "Web personalizada"],
        },
    ];

    useEffect(() => {
        loadOrgs();
    }, []);

    useEffect(() => {
        setFieldValues((prev) => ({
            ...prev,
            type: isProTab ? "personal_trainer" : "cross_training",
        }));
        setSelectedPlan(isProTab ? "pt_free" : "free");
    }, [isProTab]);

    // Search Effect
    useEffect(() => {
        const timer = setTimeout(async () => {
            if (searchTerm.trim().length >= 2) {
                setIsSearching(true);
                const results = await searchOrganizations(searchTerm.trim());
                const filtered = results.filter((o) =>
                    isProTab
                        ? isProfessional(o.center_type) && (!proTypeFilter || o.center_type === proTypeFilter)
                        : !isProfessional(o.center_type) && (!centerTypeFilter || o.center_type === centerTypeFilter)
                );
                setSearchResults(filtered);
                setIsSearching(false);
            } else {
                setSearchResults([]);
            }
        }, 400);

        return () => clearTimeout(timer);
    }, [searchTerm, isProTab, proTypeFilter, centerTypeFilter]);

    async function loadOrgs() {
        const [data, adminStatus] = await Promise.all([
            getUserOrganizations(),
            checkIsAdmin(),
        ]);
        setOrgs(data);
        setIsAdmin(adminStatus);
        setLoading(false);
    }

    // Load all professionals when on pro tab
    useEffect(() => {
        if (isProTab) {
            getAllProfessionals(proTypeFilter).then(setAllProfessionals);
        }
    }, [isProTab, proTypeFilter]);

    const requestLocation = (showErrorToast: boolean = true) => {
        if (!navigator.geolocation) {
            if (showErrorToast) showToast("La geolocalización no está soportada por tu navegador.", "error");
            return;
        }

        setIsLocating(true);
        navigator.geolocation.getCurrentPosition(
            async (position) => {
                const { latitude, longitude } = position.coords;
                setUserLocation({ lat: latitude, lng: longitude });
                const nearby = await getNearbyOrganizations(latitude, longitude);
                setNearbyOrgs(nearby);
                setIsLocating(false);
            },
            (error) => {
                setIsLocating(false);
                if (showErrorToast) {
                    if (error.code === error.PERMISSION_DENIED) {
                        showToast("Permiso de ubicación denegado. Actívalo en tu navegador o sistema.", "error");
                    } else if (error.code === error.TIMEOUT) {
                        showToast("Tiempo de espera agotado al obtener tu ubicación.", "error");
                    } else {
                        showToast("No pudimos obtener tu ubicación actual.", "error");
                    }
                }
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
        );
    };

    useEffect(() => {
        if ("geolocation" in navigator) {
            requestLocation(false);
        }
    }, []);

    const captureCurrentLocation = () => {
        if (!navigator.geolocation) return;
        setIsCapturingLoc(true);
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setNewOrgLat(position.coords.latitude);
                setNewOrgLng(position.coords.longitude);
                setIsCapturingLoc(false);
                showToast("Ubicación GPS capturada correctamente", "success");
            },
            () => {
                setIsCapturingLoc(false);
                showToast("No se pudo capturar la ubicación. Comprueba el permiso GPS.", "error");
            },
            { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
        );
    };

    async function handleCreate(formData: FormData) {
        setIsCreating(true);
        formData.append("plan", selectedPlan);
        const res = await createOrganization(formData);
        setIsCreating(false);
        if (res.error) {
            showToast(res.error, "error");
        } else {
            setShowCreate(false);
            setStep(1);
            showToast(isProTab ? "Perfil profesional creado con éxito" : "Centro afiliado con éxito", "success");
            loadOrgs();
        }
    }

    async function confirmDeleteCenter() {
        if (!deleteTarget) return;
        setIsDeleting(true);
        const res = await deleteOrganization(deleteTarget.id);
        setIsDeleting(false);
        if (res.error) {
            showToast(res.error, "error");
        } else {
            showToast(`"${deleteTarget.name}" eliminado correctamente`, "info");
            setDeleteTarget(null);
            loadOrgs();
        }
    }

    const myFilteredOrgs = useMemo(
        () =>
            orgs.filter((o) =>
                isProTab
                    ? isProfessional(o.center_type) && (!proTypeFilter || o.center_type === proTypeFilter)
                    : !isProfessional(o.center_type) && (!centerTypeFilter || o.center_type === centerTypeFilter)
            ),
        [orgs, isProTab, proTypeFilter, centerTypeFilter]
    );

    const nearbyFiltered = useMemo(
        () =>
            nearbyOrgs.filter((o) =>
                isProTab
                    ? isProfessional(o.center_type) && (!proTypeFilter || o.center_type === proTypeFilter)
                    : !isProfessional(o.center_type) && (!centerTypeFilter || o.center_type === centerTypeFilter)
            ),
        [nearbyOrgs, isProTab, proTypeFilter, centerTypeFilter]
    );

    const inputCls =
        "w-full rounded-xl p-3 bg-background border border-border text-foreground placeholder:text-muted-foreground outline-none focus:border-brand-red text-sm transition-colors";

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-[50vh]">
                <Loader2 className="w-8 h-8 text-brand-red animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background text-foreground px-3 sm:px-6 py-5 sm:py-6 transition-colors duration-300">
            <div className="max-w-6xl mx-auto space-y-6 sm:space-y-8 animate-in fade-in duration-300">
                {/* ── Header Nivel 1: Título + Acciones principales ── */}
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                        <h1 className="font-heading text-3xl sm:text-4xl font-black italic uppercase tracking-tight text-foreground leading-none">
                            {isProTab ? (proTypeFilter ? getTypeLabel(proTypeFilter) : "PROFESIONALES") : "CENTROS"}
                        </h1>
                        <p className="text-xs sm:text-sm text-muted-foreground mt-1.5">
                            {isProTab
                                ? "Gestiona tu cartera de alumnos o conecta con entrenadores y especialistas verificados."
                                : "Administra tus centros afiliados o descubre boxes y gimnasios cerca de ti."}
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 w-full sm:w-auto">
                        {isAdmin && (
                            <button
                                onClick={() => setShowMarketing(true)}
                                className="px-3.5 py-2.5 rounded-xl bg-card border border-border text-muted-foreground hover:text-foreground hover:border-brand-red/40 transition-all text-xs font-black uppercase tracking-wider flex items-center gap-2 shrink-0"
                                title="Generar tarjeta B2B de marketing"
                            >
                                <Megaphone className="w-4 h-4 text-brand-red" />
                                <span className="hidden md:inline">B2B Card</span>
                            </button>
                        )}

                        <button
                            onClick={() => {
                                setShowCreate(true);
                                setStep(1);
                            }}
                            className="flex-1 sm:flex-none bg-brand-red hover:bg-red-600 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest flex items-center justify-center gap-2 transition-all shadow-md active:scale-95 whitespace-nowrap"
                        >
                            <Plus className="w-4 h-4" />
                            <span>{isProTab ? "Crear Perfil Pro" : "Afiliar Centro"}</span>
                        </button>
                    </div>
                </div>

                {/* ── Header Nivel 2: Buscador + Filtros (secciones independientes) ── */}
                <div className="space-y-3">
                    <div className="relative w-full">
                        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                        <input
                            type="text"
                            placeholder={
                                isProTab
                                    ? "Buscar profesional por nombre, especialidad o ciudad..."
                                    : "Buscar centro o box por nombre o ciudad..."
                            }
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-10 py-2.5 rounded-2xl bg-card border border-border text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-brand-red transition-colors"
                        />
                        {isSearching ? (
                            <Loader2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-brand-red" />
                        ) : searchTerm ? (
                            <button
                                onClick={() => setSearchTerm("")}
                                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                aria-label="Limpiar búsqueda"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        ) : null}
                    </div>

                    {isProTab ? (
                        <TypeFilterBar
                            typesMap={PROFESSIONAL_TYPES}
                            activeFilter={proTypeFilter}
                            onChange={setProTypeFilter}
                            label="Especialidades"
                        />
                    ) : (
                        <TypeFilterBar
                            typesMap={CENTER_TYPES}
                            activeFilter={centerTypeFilter}
                            onChange={setCenterTypeFilter}
                            label="Disciplinas"
                        />
                    )}
                </div>

                {showMarketing && isAdmin && <B2BShareCard onClose={() => setShowMarketing(false)} isAdmin={isAdmin} />}

                {/* ── Resultados de búsqueda ── */}
                {searchTerm.trim().length >= 2 && (
                    <section className="space-y-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                                <h2 className="font-heading text-xs font-black uppercase tracking-widest text-foreground">
                                    Resultados para &ldquo;{searchTerm.trim()}&rdquo;
                                </h2>
                            </div>
                            <span className="text-[10px] font-mono text-muted-foreground uppercase">
                                {searchResults.length} encontrado{searchResults.length !== 1 ? "s" : ""}
                            </span>
                        </div>

                        {searchResults.length === 0 && !isSearching ? (
                            <div className="text-center py-10 border border-dashed border-border rounded-2xl bg-card/40">
                                <p className="text-sm text-muted-foreground">
                                    No se encontraron {isProTab ? "profesionales" : "centros"} que coincidan con{" "}
                                    <span className="text-brand-red font-bold">&ldquo;{searchTerm.trim()}&rdquo;</span>.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                                {searchResults.map((org) => (
                                    <Link
                                        key={org.id}
                                        href={isProfessional(org.center_type) ? `/trainer/${org.id}` : `/gym/${org.id}`}
                                        className="group relative rounded-2xl overflow-hidden bg-card border border-border hover:border-brand-red/40 transition-all shadow-sm hover:shadow-xl flex flex-col"
                                    >
                                        <div className="h-28 bg-gradient-to-br from-zinc-900 to-black relative overflow-hidden">
                                            {org.cover_photo_url ? (
                                                <img src={org.cover_photo_url} alt={org.name} className="w-full h-full object-cover opacity-65 group-hover:scale-105 transition-transform duration-500" />
                                            ) : (
                                                <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=2070&auto=format&fit=crop')] bg-cover opacity-25 grayscale" />
                                            )}
                                            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                                            <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase text-white border border-white/10">
                                                {getTypeIcon(org.center_type)} {getTypeLabel(org.center_type)}
                                            </div>
                                        </div>

                                        <div className="p-5 flex-1 flex flex-col">
                                            <div className="w-14 h-14 rounded-2xl flex items-center justify-center -mt-12 mb-3 relative z-10 overflow-hidden border-2 border-card bg-card shadow-md">
                                                {org.logo_url ? (
                                                    <img src={org.logo_url} alt={org.name} className="w-full h-full object-cover" />
                                                ) : isProfessional(org.center_type) ? (
                                                    <User className="w-6 h-6 text-muted-foreground" />
                                                ) : (
                                                    <Building2 className="w-6 h-6 text-muted-foreground" />
                                                )}
                                            </div>

                                            <h3 className="font-heading text-lg font-black italic uppercase text-foreground group-hover:text-brand-red transition-colors truncate">
                                                {org.name}
                                            </h3>
                                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1 mb-4">
                                                <MapPin className="w-3.5 h-3.5 shrink-0" />
                                                <span className="truncate">
                                                    {[org.city, org.country].filter(Boolean).join(", ") || "Ubicación disponible"}
                                                </span>
                                            </div>

                                            <div className="mt-auto pt-3 border-t border-border flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-brand-red">
                                                <span>Ver Perfil</span>
                                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {/* ── Mis Centros / Mis Perfiles Profesionales ── */}
                <section className={clsx("space-y-4", searchTerm.trim().length >= 2 && "opacity-60 hover:opacity-100 transition-opacity")}>
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                            <h2 className="font-heading text-xs sm:text-sm font-black uppercase tracking-widest text-foreground">
                                {isProTab ? "Mis Perfiles Profesionales" : "Mis Centros"}
                            </h2>
                        </div>
                        <span className="text-[10px] font-mono font-bold text-muted-foreground uppercase">
                            {myFilteredOrgs.length} activo{myFilteredOrgs.length !== 1 ? "s" : ""}
                        </span>
                    </div>

                    {myFilteredOrgs.length === 0 ? (
                        <div className="text-center py-14 px-6 border border-dashed border-border rounded-3xl bg-card/40">
                            <div className="w-12 h-12 rounded-2xl bg-brand-red/10 text-brand-red flex items-center justify-center mx-auto mb-3">
                                {isProTab ? <User className="w-6 h-6" /> : <Building2 className="w-6 h-6" />}
                            </div>
                            <h3 className="font-heading text-lg font-black uppercase italic text-foreground">
                                {isProTab ? "¿Eres entrenador o especialista?" : "¿Gestionas un box o gimnasio?"}
                            </h3>
                            <p className="text-xs sm:text-sm text-muted-foreground mt-1.5 max-w-md mx-auto">
                                {isProTab
                                    ? "Crea tu perfil profesional para gestionar alumnos, programar sesiones y recibir reservas en RivalFit."
                                    : "Afilia tu centro para gestionar clases, programación de WODs, check-in QR y facturación desde un solo panel."}
                            </p>
                            <button
                                onClick={() => {
                                    setShowCreate(true);
                                    setStep(1);
                                }}
                                className="mt-5 inline-flex items-center gap-2 bg-brand-red hover:bg-red-600 text-white px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-widest transition-all shadow-md"
                            >
                                <Plus className="w-4 h-4" />
                                {isProTab ? "Crear Perfil Pro" : "Afiliar Centro"}
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                            {myFilteredOrgs.map((org) => {
                                const isOwner = org.user_role === "owner";
                                const isStaff = isOwner || org.user_role === "head_coach" || org.user_role === "coach" || org.user_role === "admin";
                                return (
                                    <div
                                        key={org.id}
                                        className="group relative rounded-2xl overflow-hidden bg-card border border-border hover:border-brand-red/40 transition-all shadow-sm hover:shadow-xl flex flex-col"
                                    >
                                        <Link href={`/dashboard/gyms/${org.id}`} className="flex-1 flex flex-col">
                                            <div className="h-32 bg-gradient-to-br from-zinc-900 to-black relative overflow-hidden">
                                                {org.cover_photo_url ? (
                                                    <img
                                                        src={org.cover_photo_url}
                                                        alt={org.name}
                                                        className="w-full h-full object-cover opacity-65 group-hover:scale-105 transition-transform duration-500"
                                                    />
                                                ) : (
                                                    <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=2070&auto=format&fit=crop')] bg-cover opacity-25 grayscale" />
                                                )}
                                                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />

                                                <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-lg border border-white/10 text-[9px] font-mono font-bold uppercase text-white/90">
                                                    {getTypeIcon(org.center_type)} {getTypeLabel(org.center_type)}
                                                </div>

                                                <div className="absolute top-3 right-3 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-lg border border-brand-red/30">
                                                    <span className="text-[9px] font-mono font-black uppercase text-brand-red tracking-wider">
                                                        {isOwner ? "Propietario" : String(org.user_role || "Miembro").replace("_", " ")}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="p-5 pb-4 flex-1 flex flex-col">
                                                <div className="w-14 h-14 rounded-2xl flex items-center justify-center -mt-12 mb-3 relative z-10 overflow-hidden border-2 border-card bg-card shadow-md">
                                                    {org.logo_url ? (
                                                        <img src={org.logo_url} alt={org.name} className="w-full h-full object-cover" />
                                                    ) : (
                                                        <Building2 className="w-6 h-6 text-muted-foreground" />
                                                    )}
                                                </div>

                                                <h3 className="font-heading text-lg font-black italic uppercase text-foreground group-hover:text-brand-red transition-colors truncate">
                                                    {org.name}
                                                </h3>

                                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 mt-2 text-xs text-muted-foreground">
                                                    <span className="inline-flex items-center gap-1.5 min-w-0">
                                                        <MapPin className="w-3.5 h-3.5 text-brand-red/80 shrink-0" />
                                                        <span className="truncate">
                                                            {[org.city, org.country].filter(Boolean).join(", ") || "Sin ciudad"}
                                                        </span>
                                                    </span>
                                                    <span className="inline-flex items-center gap-1.5 font-mono text-[11px] shrink-0">
                                                        <Users className="w-3.5 h-3.5 shrink-0" />
                                                        {org.member_count || 0} {isProfessional(org.center_type) ? "alumnos" : "miembros"}
                                                    </span>
                                                </div>
                                            </div>
                                        </Link>

                                        <div className="px-5 py-3 border-t border-border bg-muted/20 flex items-center justify-between gap-2">
                                            <Link
                                                href={`/dashboard/gyms/${org.id}`}
                                                className="flex-1 inline-flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-foreground hover:text-brand-red transition-colors"
                                            >
                                                <span>{isStaff ? "Gestionar Panel" : "Entrar al Centro"}</span>
                                                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                                            </Link>

                                            {isOwner ? (
                                                <button
                                                    type="button"
                                                    onClick={() => setDeleteTarget({ id: org.id, name: org.name })}
                                                    className="p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors"
                                                    title="Eliminar centro"
                                                    aria-label={`Eliminar ${org.name}`}
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setCancellationTarget({
                                                            id: org.id,
                                                            name: org.name,
                                                            type: isProfessional(org.center_type) ? "professional" : "gym",
                                                        })
                                                    }
                                                    className="p-1.5 rounded-lg text-muted-foreground hover:text-red-500 hover:bg-red-500/10 transition-colors"
                                                    title="Solicitar baja"
                                                    aria-label={`Solicitar baja de ${org.name}`}
                                                >
                                                    <LogOut className="w-3.5 h-3.5" />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* ── Directorio de Profesionales (siempre visible en tab Profesionales) ── */}
                {isProTab && searchTerm.trim().length < 2 && (
                    <section className="space-y-4 pt-2">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                                <h2 className="font-heading text-xs sm:text-sm font-black uppercase tracking-widest text-foreground">
                                    Directorio de Profesionales
                                </h2>
                            </div>
                            <span className="text-[10px] font-mono font-bold text-muted-foreground uppercase">
                                {allProfessionals.length} disponible{allProfessionals.length !== 1 ? "s" : ""}
                            </span>
                        </div>

                        {allProfessionals.length === 0 ? (
                            <div className="text-center py-12 border border-dashed border-border rounded-2xl bg-card/40">
                                <p className="text-sm text-muted-foreground">
                                    No hay profesionales registrados en esta especialidad todavía.
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                                {allProfessionals.map((org) => (
                                    <Link
                                        key={org.id}
                                        href={`/trainer/${org.id}`}
                                        className="group relative rounded-2xl overflow-hidden bg-card border border-border hover:border-brand-red/40 transition-all shadow-sm hover:shadow-xl flex flex-col"
                                    >
                                        <div className="h-28 bg-gradient-to-br from-zinc-900 to-black relative overflow-hidden">
                                            {org.cover_photo_url ? (
                                                <img src={org.cover_photo_url} alt={org.name} className="w-full h-full object-cover opacity-65 group-hover:scale-105 transition-transform duration-500" />
                                            ) : (
                                                <div className="absolute inset-0 bg-gradient-to-br from-brand-red/20 to-black opacity-70" />
                                            )}
                                            <div className="absolute top-3 left-3 bg-black/70 backdrop-blur-md px-2.5 py-1 rounded-lg text-[9px] font-mono font-bold uppercase text-white border border-white/10">
                                                {getTypeIcon(org.center_type)} {getTypeLabel(org.center_type)}
                                            </div>
                                        </div>
                                        <div className="p-5 flex-1 flex flex-col">
                                            <div className="w-14 h-14 rounded-2xl flex items-center justify-center -mt-12 mb-3 relative z-10 overflow-hidden border-2 border-card bg-card shadow-md">
                                                {org.logo_url ? (
                                                    <img src={org.logo_url} alt={org.name} className="w-full h-full object-cover" />
                                                ) : (
                                                    <User className="w-6 h-6 text-muted-foreground" />
                                                )}
                                            </div>
                                            <h3 className="font-heading text-lg font-black italic uppercase text-foreground group-hover:text-brand-red transition-colors truncate">
                                                {org.name}
                                            </h3>
                                            {org.bio && <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{org.bio}</p>}
                                            <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-2 mb-4">
                                                <MapPin className="w-3.5 h-3.5 text-brand-red/80 shrink-0" />
                                                <span className="truncate">{[org.city, org.country].filter(Boolean).join(", ")}</span>
                                            </div>
                                            <div className="mt-auto pt-3 border-t border-border flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-brand-red">
                                                <span>Ver Perfil</span>
                                                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                            </div>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </section>
                )}

                {/* ── Centros / Profesionales Cercanos ── */}
                <section className="space-y-4 pt-2">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                            <h2 className="font-heading text-xs sm:text-sm font-black uppercase tracking-widest text-foreground">
                                {isProTab ? "Profesionales Cercanos" : "Centros Cercanos"}
                            </h2>
                        </div>
                        {!userLocation && (
                            <button
                                onClick={() => requestLocation(true)}
                                disabled={isLocating}
                                className="text-[10px] font-black uppercase tracking-widest px-3.5 py-2 rounded-xl bg-card border border-border text-foreground hover:border-brand-red/50 transition-all flex items-center gap-1.5 disabled:opacity-50"
                            >
                                {isLocating ? <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-red" /> : <MapPin className="w-3.5 h-3.5 text-brand-red" />}
                                Activar ubicación
                            </button>
                        )}
                    </div>

                    {!userLocation && !isLocating ? (
                        <div className="text-center py-10 px-6 border border-dashed border-border rounded-2xl bg-card/40">
                            <MapPin className="w-8 h-8 mx-auto mb-2.5 text-muted-foreground opacity-40" />
                            <p className="text-xs sm:text-sm text-muted-foreground mb-4">
                                Activa tu ubicación para descubrir {isProTab ? "profesionales" : "centros"} cerca de ti.
                            </p>
                            <button
                                onClick={() => requestLocation(true)}
                                className="bg-brand-red/10 text-brand-red border border-brand-red/25 px-5 py-2 rounded-xl font-black uppercase text-[11px] tracking-widest hover:bg-brand-red hover:text-white transition-all"
                            >
                                Descubrir Cercanos
                            </button>
                        </div>
                    ) : isLocating ? (
                        <div className="flex flex-col items-center justify-center py-12">
                            <Loader2 className="w-7 h-7 text-brand-red animate-spin mb-3" />
                            <p className="text-xs text-muted-foreground font-medium">Buscando ubicaciones cercanas...</p>
                        </div>
                    ) : nearbyFiltered.length === 0 ? (
                        <div className="text-center py-10 px-6 border border-dashed border-border rounded-2xl bg-card/40">
                            <p className="text-sm text-muted-foreground">
                                No encontramos {isProTab ? "profesionales" : "centros"} registrados cerca de tu ubicación actual.
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
                            {nearbyFiltered.map((org) => (
                                <Link
                                    key={org.id}
                                    href={isProfessional(org.center_type) ? `/trainer/${org.id}` : `/gym/${org.id}`}
                                    className="group relative rounded-2xl overflow-hidden bg-card border border-border hover:border-brand-red/40 transition-all shadow-sm hover:shadow-xl flex flex-col"
                                >
                                    <div className="h-28 bg-gradient-to-br from-zinc-900 to-black relative overflow-hidden">
                                        {org.cover_photo_url ? (
                                            <img src={org.cover_photo_url} alt={org.name} className="w-full h-full object-cover opacity-65 group-hover:scale-105 transition-transform duration-500" />
                                        ) : (
                                            <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=2070&auto=format&fit=crop')] bg-cover opacity-25 grayscale" />
                                        )}
                                        <div className="absolute top-3 right-3 bg-brand-red px-2.5 py-1 rounded-lg text-[10px] font-mono font-black text-white shadow-sm flex items-center gap-1">
                                            <MapPin className="w-3 h-3" />
                                            {org.distance < 1 ? `${(org.distance * 1000).toFixed(0)} m` : `${org.distance.toFixed(1)} km`}
                                        </div>
                                    </div>

                                    <div className="p-5 flex-1 flex flex-col">
                                        <div className="w-14 h-14 rounded-2xl flex items-center justify-center -mt-12 mb-3 relative z-10 overflow-hidden border-2 border-card bg-card shadow-md">
                                            {org.logo_url ? (
                                                <img src={org.logo_url} alt={org.name} className="w-full h-full object-cover" />
                                            ) : (
                                                <Building2 className="w-6 h-6 text-muted-foreground" />
                                            )}
                                        </div>

                                        <h3 className="font-heading text-lg font-black italic uppercase text-foreground group-hover:text-brand-red transition-colors truncate">
                                            {org.name}
                                        </h3>

                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 mb-4 text-xs text-muted-foreground">
                                            <span className="inline-flex items-center gap-1.5">
                                                <MapPin className="w-3.5 h-3.5 text-brand-red/80 shrink-0" />
                                                {[org.city, org.country].filter(Boolean).join(", ")}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5 font-mono text-[11px]">
                                                <Users className="w-3.5 h-3.5 shrink-0" />
                                                {org.member_count || 0} {isProfessional(org.center_type) ? "alumnos" : "miembros"}
                                            </span>
                                        </div>

                                        <div className="mt-auto pt-3 border-t border-border flex items-center justify-between text-[11px] font-black uppercase tracking-wider text-brand-red">
                                            <span>{isProTab ? "Ver Perfil" : "Entrenar Aquí"}</span>
                                            <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                                        </div>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            {/* ── Modal: Afiliar Centro / Crear Perfil Profesional ── */}
            {showCreate && (
                <div className="fixed inset-0 bg-black/75 backdrop-blur-md z-[60] flex items-center justify-center p-4">
                    <div className="bg-card border border-border rounded-3xl max-w-xl w-full relative overflow-y-auto max-h-[90vh] shadow-2xl animate-in zoom-in-95 duration-200">
                        <div className="h-1.5 bg-muted w-full">
                            <div
                                className="h-full bg-brand-red transition-all duration-300"
                                style={{ width: `${(step / 3) * 100}%` }}
                            />
                        </div>

                        <button
                            type="button"
                            onClick={() => {
                                setShowCreate(false);
                                setStep(1);
                            }}
                            className="absolute top-5 right-5 p-2 rounded-xl bg-muted/60 text-muted-foreground hover:text-foreground transition-colors z-10"
                            aria-label="Cerrar modal"
                        >
                            <X className="w-4 h-4" />
                        </button>

                        <div className="p-6 sm:p-7">
                            <div className="mb-6 pr-10">
                                <span className="inline-block bg-brand-red/15 text-brand-red border border-brand-red/25 px-2.5 py-0.5 rounded-md text-[10px] font-mono font-black uppercase tracking-widest mb-2">
                                    Paso {step} de 3
                                </span>
                                <h2 className="font-heading text-2xl font-black italic uppercase tracking-tight text-foreground">
                                    {step === 1 && (isProTab ? "Identidad Profesional" : "Identidad del Centro")}
                                    {step === 2 && (isProTab ? "Ubicación y Contacto" : "Ubicación y Contacto")}
                                    {step === 3 && (isProTab ? "Tu Plan Profesional" : "Selecciona tu Plan")}
                                </h2>
                                <p className="text-xs text-muted-foreground mt-1">
                                    {step === 1 && (isProTab ? "Define tu marca personal y especialidad." : "Configura el nombre, disciplina e imagen de tu centro.")}
                                    {step === 2 && (isProTab ? "Indica dónde entrenas a tus alumnos." : "Indica dónde te encontrarán tus atletas.")}
                                    {step === 3 && "Elige el plan que mejor se adapte a tu volumen actual."}
                                </p>
                            </div>

                            <form action={handleCreate} className="space-y-5">
                                {step === 1 && (
                                    <div className="space-y-4 animate-in fade-in duration-200">
                                        <div>
                                            <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">
                                                {isProTab ? "Nombre profesional o marca" : "Nombre del centro"}
                                            </label>
                                            <input
                                                name="name"
                                                required
                                                defaultValue={fieldValues.name}
                                                placeholder={isProTab ? "Ej: Coach David Elite" : "Ej: Rival Box Madrid"}
                                                className={`${inputCls} mt-1`}
                                                onChange={(e) => setFieldValues((p) => ({ ...p, name: e.target.value }))}
                                            />
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">
                                                {isProTab ? "Especialidad / Bio" : "Descripción"}
                                            </label>
                                            <textarea
                                                name="bio"
                                                placeholder={isProTab ? "Cuéntanos en qué te especializas..." : "Describe la filosofía y servicios de tu centro..."}
                                                className={`${inputCls} mt-1 h-20 resize-none`}
                                            />
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                            <div>
                                                <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">
                                                    Categoría
                                                </label>
                                                <select
                                                    name="type"
                                                    defaultValue={fieldValues.type}
                                                    className={`${inputCls} mt-1`}
                                                    onChange={(e) => setFieldValues((p) => ({ ...p, type: e.target.value }))}
                                                >
                                                    {Object.entries(isProTab ? PROFESSIONAL_TYPES : CENTER_TYPES).map(([key, { label, icon }]) => (
                                                        <option key={key} value={key}>
                                                            {icon} {label}
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="grid grid-cols-2 gap-2">
                                                <div>
                                                    <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">
                                                        {isProTab ? "Foto" : "Logo"}
                                                    </label>
                                                    <div className="relative group w-full h-[46px] mt-1 border border-dashed border-border bg-background rounded-xl flex items-center justify-center cursor-pointer hover:border-brand-red transition-colors">
                                                        <Plus className="w-4 h-4 text-muted-foreground group-hover:text-brand-red" />
                                                        <input type="file" name="logo" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">
                                                        Portada
                                                    </label>
                                                    <div className="relative group w-full h-[46px] mt-1 border border-dashed border-border bg-background rounded-xl flex items-center justify-center cursor-pointer hover:border-brand-red transition-colors">
                                                        <Plus className="w-4 h-4 text-muted-foreground group-hover:text-brand-red" />
                                                        <input type="file" name="cover" accept="image/*" className="absolute inset-0 opacity-0 cursor-pointer" />
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="pt-2">
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    if (!fieldValues.name.trim()) {
                                                        showToast("Introduce un nombre para continuar.", "error");
                                                        return;
                                                    }
                                                    setStep(2);
                                                }}
                                                className="w-full bg-brand-red hover:bg-red-600 text-white font-black text-xs uppercase tracking-widest py-3.5 rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                                            >
                                                Siguiente paso <ArrowRight className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {step === 2 && (
                                    <div className="space-y-4 animate-in fade-in duration-200">
                                        <div>
                                            <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">
                                                {isProTab ? "Gimnasio base / Dirección" : "Dirección física"}
                                            </label>
                                            <input
                                                name="address"
                                                required
                                                defaultValue={fieldValues.address}
                                                placeholder="Calle Principal 123"
                                                className={`${inputCls} mt-1`}
                                                onChange={(e) => setFieldValues((p) => ({ ...p, address: e.target.value }))}
                                            />
                                        </div>
                                        <div className="grid grid-cols-3 gap-3">
                                            <div>
                                                <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">C. Postal</label>
                                                <input
                                                    name="zip_code"
                                                    required
                                                    defaultValue={fieldValues.zip_code}
                                                    placeholder="28001"
                                                    className={`${inputCls} mt-1`}
                                                    onChange={(e) => setFieldValues((p) => ({ ...p, zip_code: e.target.value }))}
                                                />
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">Ciudad</label>
                                                <input
                                                    name="city"
                                                    required
                                                    defaultValue={fieldValues.city}
                                                    placeholder="Madrid"
                                                    className={`${inputCls} mt-1`}
                                                    onChange={(e) => setFieldValues((p) => ({ ...p, city: e.target.value }))}
                                                />
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">País</label>
                                                <input
                                                    name="country"
                                                    required
                                                    defaultValue={fieldValues.country}
                                                    placeholder="España"
                                                    className={`${inputCls} mt-1`}
                                                    onChange={(e) => setFieldValues((p) => ({ ...p, country: e.target.value }))}
                                                />
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            <div>
                                                <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">Teléfono / WhatsApp</label>
                                                <div className="relative mt-1">
                                                    <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                                    <input name="phone" placeholder="+34 600..." className={`${inputCls} pl-10`} />
                                                </div>
                                            </div>
                                            <div>
                                                <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">Instagram</label>
                                                <div className="relative mt-1">
                                                    <Instagram className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                                    <input name="instagram" placeholder="@tu_cuenta" className={`${inputCls} pl-10`} />
                                                </div>
                                            </div>
                                        </div>
                                        <div>
                                            <label className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground ml-1">Sitio Web</label>
                                            <div className="relative mt-1">
                                                <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                                                <input name="website" placeholder="https://tucentro.com" className={`${inputCls} pl-10`} />
                                            </div>
                                        </div>

                                        <div>
                                            <button
                                                type="button"
                                                onClick={captureCurrentLocation}
                                                disabled={isCapturingLoc}
                                                className={clsx(
                                                    "w-full py-2.5 rounded-xl border border-dashed text-xs font-bold flex items-center justify-center gap-2 transition-all",
                                                    newOrgLat
                                                        ? "border-brand-red text-brand-red bg-brand-red/5"
                                                        : "border-border text-muted-foreground hover:border-brand-red/40 hover:text-foreground"
                                                )}
                                            >
                                                {isCapturingLoc ? <Loader2 className="w-4 h-4 animate-spin" /> : <MapPin className="w-4 h-4" />}
                                                {newOrgLat
                                                    ? `GPS guardado: ${newOrgLat.toFixed(4)}, ${newOrgLng?.toFixed(4)}`
                                                    : "Capturar ubicación GPS (opcional)"}
                                            </button>
                                            <input type="hidden" name="latitude" value={newOrgLat || ""} />
                                            <input type="hidden" name="longitude" value={newOrgLng || ""} />
                                        </div>

                                        {!isProTab && (
                                            <div className="p-3.5 rounded-2xl border border-border bg-muted/20 flex items-center justify-between gap-3">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-xl bg-purple-500/10 flex items-center justify-center text-purple-500 shrink-0">
                                                        <Building2 className="w-4 h-4" />
                                                    </div>
                                                    <div>
                                                        <p className="text-xs font-black uppercase text-foreground">Empresa Multi-sede</p>
                                                        <p className="text-[10px] text-muted-foreground">Gestiona varias ubicaciones desde una cuenta</p>
                                                    </div>
                                                </div>
                                                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                                                    <input type="checkbox" name="is_multi_center" value="true" className="sr-only peer" />
                                                    <div className="w-10 h-5 bg-muted rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-red" />
                                                </label>
                                            </div>
                                        )}

                                        <div className="pt-2 flex gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setStep(1)}
                                                className="flex-1 py-3 rounded-xl border border-border text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
                                            >
                                                Atrás
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setStep(3)}
                                                className="flex-[2] bg-brand-red hover:bg-red-600 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                                            >
                                                Ver planes <ArrowRight className="w-4 h-4" />
                                            </button>
                                        </div>
                                    </div>
                                )}

                                {step === 3 && (
                                    <div className="space-y-5 animate-in fade-in duration-200">
                                        <input type="hidden" name="name" value={fieldValues.name} />
                                        <input type="hidden" name="type" value={fieldValues.type} />
                                        <input type="hidden" name="city" value={fieldValues.city} />
                                        <input type="hidden" name="country" value={fieldValues.country} />
                                        <input type="hidden" name="address" value={fieldValues.address} />
                                        <input type="hidden" name="zip_code" value={fieldValues.zip_code} />

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                            {(isProTab ? PT_PLANS : PLANS).map((p: any) => (
                                                <div
                                                    key={p.id}
                                                    onClick={() => setSelectedPlan(p.id)}
                                                    className={clsx(
                                                        "relative p-4 rounded-2xl border transition-all cursor-pointer",
                                                        selectedPlan === p.id
                                                            ? "border-brand-red bg-brand-red/5 shadow-sm"
                                                            : "border-border bg-background hover:border-brand-red/30"
                                                    )}
                                                >
                                                    {selectedPlan === p.id && (
                                                        <div className="absolute -top-2 -right-2 bg-brand-red text-white p-1 rounded-full shadow-sm">
                                                            <Check className="w-3.5 h-3.5" />
                                                        </div>
                                                    )}
                                                    <div className="flex items-center justify-between gap-2 mb-1.5">
                                                        <h4 className="font-heading font-black italic uppercase text-sm text-foreground">{p.name}</h4>
                                                        {p.badge && (
                                                            <span className="text-[9px] font-mono font-bold uppercase px-2 py-0.5 rounded bg-brand-red/10 text-brand-red">
                                                                {p.badge}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <p className="font-heading text-xl font-black text-foreground mb-2">{p.price}</p>
                                                    <ul className="space-y-1.5">
                                                        {p.features.map((f: string) => (
                                                            <li key={f} className="flex items-start gap-1.5 text-[11px] text-muted-foreground leading-tight">
                                                                <Check className="w-3 h-3 text-brand-red shrink-0 mt-0.5" />
                                                                <span>{f}</span>
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            ))}
                                        </div>

                                        <div className="pt-2 flex gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setStep(2)}
                                                className="flex-1 py-3 rounded-xl border border-border text-xs font-black uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
                                            >
                                                Atrás
                                            </button>
                                            <button
                                                disabled={isCreating}
                                                type="submit"
                                                className="flex-[2] bg-brand-red hover:bg-red-600 disabled:opacity-50 text-white font-black text-xs uppercase tracking-widest py-3 rounded-xl shadow-md transition-all flex items-center justify-center gap-2"
                                            >
                                                {isCreating ? (
                                                    <>
                                                        <Loader2 className="w-4 h-4 animate-spin" /> Creando...
                                                    </>
                                                ) : (
                                                    <>
                                                        {isProTab ? "Lanzar Perfil" : "Lanzar Centro"} <Zap className="w-4 h-4 fill-current" />
                                                    </>
                                                )}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* ── Modal seguro de confirmación de borrado ── */}
            {deleteTarget && (
                <div className="fixed inset-0 bg-black/75 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
                    <div className="bg-card border border-border rounded-2xl p-6 max-w-md w-full space-y-4 shadow-2xl animate-in zoom-in-95 duration-150">
                        <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-500 flex items-center justify-center shrink-0">
                                <AlertTriangle className="w-5 h-5" />
                            </div>
                            <div>
                                <h3 className="font-heading text-base font-black uppercase italic text-foreground">
                                    Eliminar centro
                                </h3>
                                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                                    ¿Seguro que quieres eliminar <strong className="text-foreground">{deleteTarget.name}</strong>? Esta acción eliminará sus datos asociados y no se puede deshacer.
                                </p>
                            </div>
                        </div>
                        <div className="flex justify-end gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setDeleteTarget(null)}
                                disabled={isDeleting}
                                className="px-4 py-2 rounded-xl bg-muted text-muted-foreground hover:text-foreground text-xs font-black uppercase tracking-wider transition-colors"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={confirmDeleteCenter}
                                disabled={isDeleting}
                                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-black uppercase tracking-wider flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                            >
                                {isDeleting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Trash2 className="w-3.5 h-3.5" />}
                                Eliminar definitivamente
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {cancellationTarget && (
                <CancellationRequestModal
                    orgId={cancellationTarget.id}
                    orgName={cancellationTarget.name}
                    orgType={cancellationTarget.type}
                    onClose={() => setCancellationTarget(null)}
                    onSuccess={() => {
                        loadOrgs();
                        setCancellationTarget(null);
                    }}
                />
            )}
        </div>
    );
}
