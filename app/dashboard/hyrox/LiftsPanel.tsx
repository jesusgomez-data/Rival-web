"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
    Search, Calculator, Dumbbell, TrendingUp, Pencil, Trash2,
    Loader2, Check, X, Plus, Trophy, Calendar, ArrowUpDown, Sparkles
} from "lucide-react";
import type { MyLift } from "../training/actions";
import { updateLiftRecord, deleteLiftRecord, addManualLiftRecord } from "../training/actions";
import { showToast } from "@/components/GlobalToast";

const QUICK_PERCENTAGES = [50, 60, 70, 75, 80, 85, 90, 95];

const SUGGESTED_LIFTS = [
    "Back Squat",
    "Front Squat",
    "Deadlift",
    "Snatch",
    "Clean & Jerk",
    "Bench Press",
    "Strict Press",
    "Overhead Squat",
    "Weighted Pull Up",
];

type SortMode = "weight" | "recent" | "alpha";

function formatDate(iso: string) {
    if (!iso) return null;
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return null;
    return d.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" });
}

/** Estimación de 1RM (fórmula de Epley) cuando el PR registrado es a más de 1 rep */
function estimate1RM(weightKg: number, reps: number): number | null {
    if (reps <= 1 || reps > 15) return null;
    return Math.round(weightKg * (1 + reps / 30) * 10) / 10;
}

function formatWeight(kg: number, unit: "kg" | "lb"): string {
    const val = unit === "lb" ? Math.round(kg * 2.20462 * 10) / 10 : Math.round(kg * 10) / 10;
    return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

export default function LiftsPanel({
    lifts: initialLifts,
    showNewForm,
    onCloseNewForm,
    onCountChange,
}: {
    lifts: MyLift[];
    showNewForm?: boolean;
    onCloseNewForm?: () => void;
    onCountChange?: (count: number) => void;
}) {
    const [lifts, setLifts] = useState<MyLift[]>(initialLifts);
    const [query, setQuery] = useState("");
    const [sortBy, setSortBy] = useState<SortMode>("weight");
    const [unit, setUnit] = useState<"kg" | "lb">("kg");
    const [openExercise, setOpenExercise] = useState<string | null>(null);
    const [pctInputs, setPctInputs] = useState<Record<string, string>>({});
    const [editingId, setEditingId] = useState<string | null>(null);
    const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
    const [editWeight, setEditWeight] = useState("");
    const [editReps, setEditReps] = useState("");
    const [busyId, setBusyId] = useState<string | null>(null);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);

    // ── Nuevo PR manual ─────────────────────────────────────────
    const [newName, setNewName] = useState("");
    const [newWeight, setNewWeight] = useState("");
    const [newReps, setNewReps] = useState("1");
    const [newDate, setNewDate] = useState(new Date().toISOString().split("T")[0]);
    const [isAdding, setIsAdding] = useState(false);

    // ── KPIs de resumen ─────────────────────────────────────────
    const heaviestLift = useMemo(() => {
        if (lifts.length === 0) return null;
        return lifts.reduce((best, l) => (l.weight_kg > best.weight_kg ? l : best), lifts[0]);
    }, [lifts]);

    const latestLift = useMemo(() => {
        const dated = lifts.filter((l) => l.achieved_at);
        if (dated.length === 0) return null;
        return dated.reduce((latest, l) =>
            new Date(l.achieved_at).getTime() > new Date(latest.achieved_at).getTime() ? l : latest
        );
    }, [lifts]);

    const filtered = useMemo(() => {
        const q = query.trim().toLowerCase();
        const base = q ? lifts.filter((l) => l.exercise_name.toLowerCase().includes(q)) : [...lifts];

        if (sortBy === "weight") {
            return base.sort((a, b) => b.weight_kg - a.weight_kg);
        }
        if (sortBy === "recent") {
            return base.sort(
                (a, b) => new Date(b.achieved_at || 0).getTime() - new Date(a.achieved_at || 0).getTime()
            );
        }
        return base.sort((a, b) => a.exercise_name.localeCompare(b.exercise_name));
    }, [lifts, query, sortBy]);

    function updateLiftsState(updater: (prev: MyLift[]) => MyLift[]) {
        setLifts((prev) => {
            const next = updater(prev);
            onCountChange?.(next.length);
            return next;
        });
    }

    async function handleAddLift(e: React.FormEvent) {
        e.preventDefault();
        setErrorMsg(null);
        const rawWeight = parseFloat(newWeight);
        const weightKg = unit === "lb" ? Math.round((rawWeight / 2.20462) * 10) / 10 : rawWeight;
        const reps = parseInt(newReps, 10) || 1;

        if (!newName.trim() || !(weightKg > 0)) {
            setErrorMsg("Indica el ejercicio y un peso válido mayor que 0.");
            return;
        }

        setIsAdding(true);
        const res = await addManualLiftRecord({
            exerciseName: newName.trim(),
            weightKg,
            reps,
            achievedAt: newDate,
        });
        setIsAdding(false);

        if (res.error || !res.lift) {
            setErrorMsg(res.error || "No se pudo guardar la marca.");
            return;
        }

        const saved = res.lift;
        updateLiftsState((prev) => {
            const existsIdx = prev.findIndex(
                (l) => l.exercise_name.toLowerCase() === saved.exercise_name.toLowerCase()
            );
            if (existsIdx >= 0) {
                const copy = [...prev];
                if (saved.weight_kg >= copy[existsIdx].weight_kg) {
                    copy[existsIdx] = saved;
                }
                return copy;
            }
            return [saved, ...prev];
        });

        setNewName("");
        setNewWeight("");
        setNewReps("1");
        setOpenExercise(saved.exercise_name);
        onCloseNewForm?.();
        showToast(`🏆 Marca guardada: ${saved.exercise_name} · ${saved.weight_kg} kg`, "success");
    }

    function startEdit(lift: MyLift) {
        setEditingId(lift.set_id);
        setConfirmDeleteId(null);
        setEditWeight(String(lift.weight_kg));
        setEditReps(String(lift.reps));
        setErrorMsg(null);
    }

    async function handleSaveEdit(lift: MyLift) {
        const weight = parseFloat(editWeight);
        const reps = parseInt(editReps, 10);
        if (!(weight > 0) || !(reps > 0)) {
            setErrorMsg("Peso y repeticiones deben ser mayores que 0.");
            return;
        }
        setBusyId(lift.set_id);
        const res = await updateLiftRecord(lift.set_id, weight, reps);
        setBusyId(null);
        if (res.error) {
            setErrorMsg(res.error);
            return;
        }
        updateLiftsState((prev) =>
            prev.map((l) => (l.set_id === lift.set_id ? { ...l, weight_kg: weight, reps } : l))
        );
        setEditingId(null);
        showToast("Marca actualizada correctamente", "success");
    }

    async function handleDelete(lift: MyLift) {
        setBusyId(lift.set_id);
        const res = await deleteLiftRecord(lift.set_id);
        setBusyId(null);
        if (res.error) {
            setErrorMsg(res.error);
            return;
        }
        updateLiftsState((prev) => prev.filter((l) => l.set_id !== lift.set_id));
        setConfirmDeleteId(null);
        setOpenExercise(null);
        showToast(`Marca de ${lift.exercise_name} eliminada`, "info");
    }

    return (
        <div className="space-y-5">
            {/* KPI Summary Strip */}
            {lifts.length > 0 && (
                <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                    <div className="bg-card border border-border rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between">
                        <div className="flex items-center justify-between gap-1">
                            <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                                Total PRs
                            </span>
                            <Dumbbell className="w-3.5 h-3.5 text-brand-red shrink-0" />
                        </div>
                        <p className="font-heading text-2xl sm:text-3xl font-black italic text-foreground mt-1.5 tabular-nums">
                            {lifts.length}
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                            Ejercicios registrados
                        </p>
                    </div>

                    <div className="bg-card border border-border rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between">
                        <div className="flex items-center justify-between gap-1">
                            <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                                Top Carga
                            </span>
                            <Trophy className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                        </div>
                        <p className="font-heading text-2xl sm:text-3xl font-black italic text-foreground mt-1.5 tabular-nums">
                            {heaviestLift ? formatWeight(heaviestLift.weight_kg, unit) : "—"}
                            <span className="text-xs font-mono not-italic text-brand-red ml-1">{unit}</span>
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate mt-0.5 uppercase font-bold">
                            {heaviestLift?.exercise_name || "Sin datos"}
                        </p>
                    </div>

                    <div className="bg-card border border-border rounded-2xl p-3.5 sm:p-4 flex flex-col justify-between">
                        <div className="flex items-center justify-between gap-1">
                            <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground">
                                Último PR
                            </span>
                            <Calendar className="w-3.5 h-3.5 text-brand-red shrink-0" />
                        </div>
                        <p className="font-heading text-base sm:text-xl font-black italic text-foreground mt-1.5 truncate uppercase">
                            {latestLift?.exercise_name || "—"}
                        </p>
                        <p className="text-[10px] text-muted-foreground truncate mt-0.5">
                            {latestLift?.achieved_at ? formatDate(latestLift.achieved_at) : "Sin fecha"}
                        </p>
                    </div>
                </div>
            )}

            {/* Formulario rápido: Registrar nuevo PR */}
            {showNewForm && (
                <form
                    onSubmit={handleAddLift}
                    className="bg-card border border-brand-red/30 rounded-2xl p-4 sm:p-6 space-y-4 shadow-lg animate-in fade-in slide-in-from-top-2"
                >
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 border-l-2 border-brand-red pl-2.5">
                            <h3 className="font-heading text-sm sm:text-base font-black uppercase italic text-foreground">
                                Registrar Nueva Marca (PR)
                            </h3>
                        </div>
                        <button
                            type="button"
                            onClick={onCloseNewForm}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                            aria-label="Cerrar formulario"
                        >
                            <X className="w-4 h-4" />
                        </button>
                    </div>

                    {/* Chips de ejercicios frecuentes */}
                    <div className="flex gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                        {SUGGESTED_LIFTS.map((name) => (
                            <button
                                key={name}
                                type="button"
                                onClick={() => setNewName(name)}
                                className={`shrink-0 px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-all ${
                                    newName.toLowerCase() === name.toLowerCase()
                                        ? "bg-brand-red border-brand-red text-white"
                                        : "bg-muted/50 border-border text-muted-foreground hover:text-foreground"
                                }`}
                            >
                                {name}
                            </button>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                        <div className="sm:col-span-5">
                            <label className="block text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground mb-1">
                                Ejercicio
                            </label>
                            <input
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                placeholder="Ej: Back Squat, Snatch..."
                                required
                                className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm text-foreground outline-none focus:border-brand-red"
                            />
                        </div>
                        <div className="grid grid-cols-2 sm:col-span-4 gap-2.5">
                            <div>
                                <label className="block text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground mb-1">
                                    Peso ({unit})
                                </label>
                                <input
                                    type="number"
                                    step="0.5"
                                    min="0.5"
                                    value={newWeight}
                                    onChange={(e) => setNewWeight(e.target.value)}
                                    placeholder="100"
                                    required
                                    className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm font-mono font-bold text-foreground outline-none focus:border-brand-red"
                                />
                            </div>
                            <div>
                                <label className="block text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground mb-1">
                                    Reps
                                </label>
                                <input
                                    type="number"
                                    min="1"
                                    max="100"
                                    value={newReps}
                                    onChange={(e) => setNewReps(e.target.value)}
                                    required
                                    className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm font-mono font-bold text-foreground outline-none focus:border-brand-red"
                                />
                            </div>
                        </div>
                        <div className="sm:col-span-3">
                            <label className="block text-[9px] font-mono font-bold uppercase tracking-widest text-muted-foreground mb-1">
                                Fecha
                            </label>
                            <input
                                type="date"
                                value={newDate}
                                onChange={(e) => setNewDate(e.target.value)}
                                className="w-full bg-background border border-border rounded-xl px-3 py-2.5 text-sm text-foreground outline-none focus:border-brand-red"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                        <button
                            type="button"
                            onClick={onCloseNewForm}
                            className="px-4 py-2.5 rounded-xl bg-muted text-muted-foreground hover:text-foreground text-[11px] font-black uppercase tracking-widest transition-colors"
                        >
                            Cancelar
                        </button>
                        <button
                            type="submit"
                            disabled={isAdding}
                            className="px-5 py-2.5 rounded-xl bg-brand-red hover:bg-red-600 disabled:opacity-50 text-white text-[11px] font-black uppercase tracking-widest flex items-center gap-2 transition-all shadow-md"
                        >
                            {isAdding ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
                            Guardar PR
                        </button>
                    </div>
                </form>
            )}

            {/* Barra de herramientas: Buscador + Ordenación + Unidad */}
            {lifts.length > 0 && (
                <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="relative flex-1">
                        <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                            value={query}
                            onChange={(e) => setQuery(e.target.value)}
                            placeholder="Buscar ejercicio... (ej: Back Squat, Snatch)"
                            className="w-full bg-card border border-border rounded-xl pl-10 pr-9 py-2.5 text-sm text-foreground outline-none focus:border-brand-red placeholder:text-muted-foreground transition-colors"
                        />
                        {query && (
                            <button
                                onClick={() => setQuery("")}
                                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                                aria-label="Limpiar búsqueda"
                            >
                                <X className="w-3.5 h-3.5" />
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center bg-card border border-border rounded-xl p-1 gap-0.5 flex-1 sm:flex-none">
                            <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground mx-1.5 hidden sm:block shrink-0" />
                            {(
                                [
                                    { id: "weight", label: "Peso" },
                                    { id: "recent", label: "Reciente" },
                                    { id: "alpha", label: "A–Z" },
                                ] as const
                            ).map((opt) => (
                                <button
                                    key={opt.id}
                                    onClick={() => setSortBy(opt.id)}
                                    className={`flex-1 sm:flex-none px-2.5 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                                        sortBy === opt.id
                                            ? "bg-brand-red text-white shadow-sm"
                                            : "text-muted-foreground hover:text-foreground"
                                    }`}
                                >
                                    {opt.label}
                                </button>
                            ))}
                        </div>

                        <div className="flex items-center bg-card border border-border rounded-xl p-1 shrink-0">
                            {(["kg", "lb"] as const).map((u) => (
                                <button
                                    key={u}
                                    onClick={() => setUnit(u)}
                                    className={`px-2.5 py-1.5 rounded-lg text-[10px] font-mono font-black uppercase transition-all ${
                                        unit === u
                                            ? "bg-foreground text-background"
                                            : "text-muted-foreground hover:text-foreground"
                                    }`}
                                >
                                    {u}
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            )}

            {errorMsg && (
                <div className="text-xs font-bold rounded-xl p-3 border bg-red-500/10 border-red-500/30 text-red-500 flex items-center justify-between gap-2">
                    <span>{errorMsg}</span>
                    <button onClick={() => setErrorMsg(null)} aria-label="Cerrar error">
                        <X className="w-3.5 h-3.5" />
                    </button>
                </div>
            )}

            {/* Estado vacío o Grid de tarjetas */}
            {lifts.length === 0 ? (
                <div className="text-center py-14 px-6 rounded-3xl border border-dashed border-border bg-card/40">
                    <div className="w-12 h-12 rounded-2xl bg-brand-red/10 text-brand-red flex items-center justify-center mx-auto mb-3">
                        <Dumbbell className="w-6 h-6" />
                    </div>
                    <p className="font-heading text-base font-black uppercase italic text-foreground">
                        Aún no tienes PRs registrados
                    </p>
                    <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto leading-relaxed">
                        Registra tu primera marca con el botón <strong className="text-foreground">Nueva Marca</strong> o publica un WOD con pesos para que aparezcan aquí automáticamente.
                    </p>
                    <Link
                        href="/dashboard"
                        className="inline-flex items-center gap-1.5 text-brand-red text-xs font-black uppercase tracking-widest mt-4 hover:underline"
                    >
                        Ir a publicar un WOD
                    </Link>
                </div>
            ) : filtered.length === 0 ? (
                <div className="text-center py-10 rounded-3xl border border-dashed border-border bg-card/40">
                    <p className="text-sm font-bold text-muted-foreground">
                        No hay ningún ejercicio que coincida con &ldquo;{query}&rdquo;.
                    </p>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
                    {filtered.map((lift) => {
                        const isOpen = openExercise === lift.exercise_name;
                        const isEditing = editingId === lift.set_id;
                        const isConfirmingDelete = confirmDeleteId === lift.set_id;
                        const isBusy = busyId === lift.set_id;
                        const pctRaw = pctInputs[lift.exercise_name] ?? "80";
                        const pct = parseFloat(pctRaw);
                        const calcKg = !Number.isNaN(pct) ? lift.weight_kg * (pct / 100) : null;
                        const date = formatDate(lift.achieved_at);
                        const est1Rm = estimate1RM(lift.weight_kg, lift.reps);

                        return (
                            <div
                                key={lift.exercise_name}
                                className={`bg-card border rounded-2xl overflow-hidden transition-all ${
                                    isOpen
                                        ? "border-brand-red/40 shadow-[0_6px_24px_rgba(220,38,38,0.08)]"
                                        : "border-border hover:border-brand-red/25"
                                }`}
                            >
                                <button
                                    onClick={() => {
                                        setOpenExercise(isOpen ? null : lift.exercise_name);
                                        setConfirmDeleteId(null);
                                    }}
                                    className="w-full flex items-center justify-between gap-3 p-4 text-left group"
                                >
                                    <div className="flex items-center gap-3 min-w-0">
                                        <div
                                            className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                                                isOpen
                                                    ? "bg-brand-red text-white"
                                                    : "bg-brand-red/10 text-brand-red group-hover:bg-brand-red/20"
                                            }`}
                                        >
                                            <TrendingUp className="w-4 h-4" />
                                        </div>
                                        <div className="min-w-0">
                                            <p className="font-heading text-sm sm:text-[15px] font-black uppercase tracking-tight text-foreground truncate">
                                                {lift.exercise_name}
                                            </p>
                                            <div className="flex items-center gap-2 mt-0.5 flex-wrap">
                                                {date && (
                                                    <span className="text-[10px] font-mono text-muted-foreground uppercase">
                                                        {date}
                                                    </span>
                                                )}
                                                {est1Rm && (
                                                    <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                                                        1RM est. ~{formatWeight(est1Rm, unit)} {unit}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-3 shrink-0">
                                        <div className="text-right">
                                            <p className="font-heading text-xl sm:text-2xl font-black italic text-foreground leading-none tabular-nums">
                                                {formatWeight(lift.weight_kg, unit)}
                                                <span className="text-[11px] font-mono not-italic text-brand-red ml-0.5">
                                                    {unit}
                                                </span>
                                            </p>
                                            <p className="text-[9px] font-mono text-muted-foreground font-bold uppercase tracking-widest mt-1">
                                                {lift.reps} rep{lift.reps !== 1 ? "s" : ""}
                                            </p>
                                        </div>
                                        <div
                                            className={`p-1.5 rounded-lg transition-colors ${
                                                isOpen
                                                    ? "bg-brand-red/10 text-brand-red"
                                                    : "text-muted-foreground group-hover:text-foreground"
                                            }`}
                                            title="Abrir calculadora de porcentajes"
                                        >
                                            <Calculator className="w-4 h-4" />
                                        </div>
                                    </div>
                                </button>

                                {isOpen && (
                                    <div className="px-4 pb-4 space-y-4 border-t border-border pt-4 bg-muted/20 animate-in fade-in">
                                        {/* Tabla visual de porcentajes */}
                                        <div className="space-y-2.5">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-1.5">
                                                    <Sparkles className="w-3 h-3 text-brand-red" />
                                                    Tabla de porcentajes
                                                </span>
                                                <div className="flex items-center gap-1.5">
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        max="150"
                                                        value={pctRaw}
                                                        onChange={(e) =>
                                                            setPctInputs((prev) => ({
                                                                ...prev,
                                                                [lift.exercise_name]: e.target.value,
                                                            }))
                                                        }
                                                        aria-label="Porcentaje personalizado"
                                                        className="w-14 bg-background border border-border rounded-lg px-2 py-1 text-foreground outline-none focus:border-brand-red text-xs text-center font-mono font-bold"
                                                    />
                                                    <span className="text-xs font-mono font-bold text-muted-foreground">% =</span>
                                                    <span className="font-heading text-base font-black italic text-brand-red tabular-nums">
                                                        {calcKg != null ? `${formatWeight(calcKg, unit)} ${unit}` : "—"}
                                                    </span>
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-4 gap-1.5">
                                                {QUICK_PERCENTAGES.map((p) => {
                                                    const w = formatWeight(lift.weight_kg * (p / 100), unit);
                                                    const active = pctRaw === String(p);
                                                    return (
                                                        <button
                                                            key={p}
                                                            type="button"
                                                            onClick={() =>
                                                                setPctInputs((prev) => ({
                                                                    ...prev,
                                                                    [lift.exercise_name]: String(p),
                                                                }))
                                                            }
                                                            className={`flex flex-col items-center py-2 px-1.5 rounded-xl border transition-all ${
                                                                active
                                                                    ? "bg-brand-red border-brand-red text-white shadow-sm"
                                                                    : "bg-background border-border text-foreground hover:border-brand-red/40"
                                                            }`}
                                                        >
                                                            <span
                                                                className={`text-[9px] font-mono font-bold ${
                                                                    active ? "text-white/80" : "text-muted-foreground"
                                                                }`}
                                                            >
                                                                {p}%
                                                            </span>
                                                            <span className="text-xs font-mono font-black tabular-nums mt-0.5">
                                                                {w}
                                                                <span className="text-[9px] ml-0.5 opacity-75">{unit}</span>
                                                            </span>
                                                        </button>
                                                    );
                                                })}
                                            </div>
                                        </div>

                                        {/* Acciones: Editar / Borrar / Origen */}
                                        <div className="border-t border-border pt-3">
                                            {isEditing ? (
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <input
                                                        type="number"
                                                        step="0.5"
                                                        value={editWeight}
                                                        onChange={(e) => setEditWeight(e.target.value)}
                                                        placeholder="kg"
                                                        className="w-24 bg-background border border-border rounded-lg p-2 text-foreground outline-none focus:border-brand-red text-sm text-center font-mono font-bold"
                                                    />
                                                    <span className="text-xs text-muted-foreground font-bold">kg ×</span>
                                                    <input
                                                        type="number"
                                                        value={editReps}
                                                        onChange={(e) => setEditReps(e.target.value)}
                                                        placeholder="reps"
                                                        className="w-16 bg-background border border-border rounded-lg p-2 text-foreground outline-none focus:border-brand-red text-sm text-center font-mono font-bold"
                                                    />
                                                    <span className="text-xs text-muted-foreground font-bold">reps</span>
                                                    <div className="ml-auto flex items-center gap-1.5">
                                                        <button
                                                            onClick={() => handleSaveEdit(lift)}
                                                            disabled={isBusy}
                                                            className="p-2 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/25 transition-all disabled:opacity-50"
                                                            aria-label="Guardar cambios"
                                                        >
                                                            {isBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
                                                        </button>
                                                        <button
                                                            onClick={() => setEditingId(null)}
                                                            className="p-2 rounded-lg bg-background border border-border text-muted-foreground hover:text-foreground transition-all"
                                                            aria-label="Cancelar edición"
                                                        >
                                                            <X className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                </div>
                                            ) : lift.source === "set" ? (
                                                <div className="flex items-center justify-between gap-2">
                                                    <button
                                                        onClick={() => startEdit(lift)}
                                                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background border border-border text-muted-foreground hover:text-foreground hover:border-brand-red/40 transition-all text-[10px] font-black uppercase tracking-widest"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" /> Editar
                                                    </button>

                                                    {isConfirmingDelete ? (
                                                        <div className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/25 rounded-lg px-2.5 py-1">
                                                            <span className="text-[10px] font-black uppercase text-red-500">¿Borrar?</span>
                                                            <button
                                                                onClick={() => handleDelete(lift)}
                                                                disabled={isBusy}
                                                                className="p-1 text-red-500 hover:text-red-400"
                                                                aria-label="Confirmar borrado"
                                                            >
                                                                {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
                                                            </button>
                                                            <button
                                                                onClick={() => setConfirmDeleteId(null)}
                                                                className="p-1 text-muted-foreground hover:text-foreground"
                                                                aria-label="Cancelar borrado"
                                                            >
                                                                <X className="w-3.5 h-3.5" />
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            onClick={() => setConfirmDeleteId(lift.set_id)}
                                                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-background border border-border text-muted-foreground hover:text-red-500 hover:border-red-500/40 transition-all text-[10px] font-black uppercase tracking-widest"
                                                        >
                                                            <Trash2 className="w-3.5 h-3.5" /> Borrar
                                                        </button>
                                                    )}
                                                </div>
                                            ) : (
                                                <p className="text-[10px] text-muted-foreground font-medium">
                                                    Detectado automáticamente en un WOD publicado. Para modificarlo, edita esa publicación o registra un PR superior.
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )}
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
