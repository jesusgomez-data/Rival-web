"use client";

import { getMissions, getRecentPRs, getUserProfile, getScheduledWorkouts, getWorkoutHistory, getPublishedResults, deleteScheduledWorkout } from "./actions";
import { type TrainingPlan } from "./types";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Calendar, ChevronRight, Play, Clock, Dumbbell, Zap, Target, Trophy, X, Activity } from "lucide-react";

export default function TrainingPage() {
    const router = useRouter();
    const [missions, setMissions] = useState<any[]>([]);
    const [prs, setPrs] = useState<any[]>([]);
    const [profile, setProfile] = useState<any>(null);
    const [scheduled, setScheduled] = useState<any[]>([]);
    const [workouts, setWorkouts] = useState<any[]>([]);
    const [publishedResults, setPublishedResults] = useState<any[]>([]);
    const [isWodExpanded, setIsWodExpanded] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        async function fetchData() {
            const [missionsData, prsData, profileData, scheduledData, workoutsData, publishedData] = await Promise.all([
                getMissions(),
                getRecentPRs(),
                getUserProfile(),
                getScheduledWorkouts(),
                getWorkoutHistory(30),
                getPublishedResults(1)
            ]);
            setMissions(missionsData);
            setPrs(prsData);
            setProfile(profileData);
            setScheduled(scheduledData);
            setWorkouts(workoutsData);
            setPublishedResults(publishedData);
            setIsLoading(false);
        }
        fetchData();

        // Refetch workouts when the tab regains focus (e.g. after deleting from logs)
        const handleFocus = () => {
            getWorkoutHistory(30).then(data => setWorkouts(data));
        };
        window.addEventListener('focus', handleFocus);
        return () => window.removeEventListener('focus', handleFocus);
    }, []);

    const getLevelCategory = (level: number): 'beginner' | 'intermediate' | 'elite' => {
        if (level >= 15) return 'elite';
        if (level >= 7) return 'intermediate';
        return 'beginner';
    };

    // Detect user sport from profile fields
    const detectSport = (main?: string, discipline?: string): string => {
        const raw = ((main || discipline || '')).toLowerCase();
        if (/run|trail|marat|fondo|atletis/.test(raw)) return 'running';
        if (/ciclis|cycl|bici|spinning|triath/.test(raw)) return 'cycling';
        if (/fút|futb|foot|soccer/.test(raw)) return 'football';
        if (/basket|balon/.test(raw)) return 'basketball';
        if (/swim|nata|piscin|acuá/.test(raw)) return 'swimming';
        if (/pádel|padel|tenis|tennis|squash|racket/.test(raw)) return 'racket';
        if (/yoga|pilat|stretc|flexib/.test(raw)) return 'yoga';
        if (/box|mma|judo|karat|marcial|lucha|bjj|wrest|muay/.test(raw)) return 'martial';
        if (/hyrox|hybrid|cross|functional|wod|calis/.test(raw)) return 'hybrid';
        if (/gym|fuerza|muscu|fitness|strength/.test(raw)) return 'gym';
        return '';
    };

    const userSport = detectSport(profile?.main_sport, profile?.primary_discipline);

    const sportLabel: Record<string, string> = {
        running: 'Running', cycling: 'Ciclismo', football: 'Fútbol',
        basketball: 'Baloncesto', swimming: 'Natación', racket: 'Pádel / Tenis',
        yoga: 'Yoga / Pilates', martial: 'Artes Marciales', hybrid: 'Híbrido',
        gym: 'Gimnasio', '': 'Fitness'
    };

    // Routines keyed by sport → difficulty
    const routinePool: Record<string, Record<string, TrainingPlan>> = {
        gym: {
            beginner:     { id: 'g-b', title: "Constructor de Base", description: "Fuerza básica y técnica de ejecución.", sport: 'gym', difficulty: 'beginner', duration_min: 45, is_premium: false, exercises: [{ id:'g-b1', name:"Sentadilla Goblet", target:"3×12", sets:[] }, { id:'g-b2', name:"Flexiones", target:"3×max", sets:[] }, { id:'g-b3', name:"Remo con Mancuerna", target:"3×12", sets:[] }, { id:'g-b4', name:"Plancha", target:"3×45s", sets:[] }] },
            intermediate: { id: 'g-i', title: "Empuje de Hipertrofia", description: "Push day: pecho, hombros y tríceps.", sport: 'gym', difficulty: 'intermediate', duration_min: 75, is_premium: false, exercises: [{ id:'g-i1', name:"Press de Banca", target:"4×8", sets:[] }, { id:'g-i2', name:"Press Militar", target:"3×10", sets:[] }, { id:'g-i3', name:"Aperturas Inclinadas", target:"3×12", sets:[] }, { id:'g-i4', name:"Elevaciones Laterales", target:"4×15", sets:[] }] },
            elite:        { id: 'g-e', title: "Bloque de Poder Élite", description: "Alta intensidad para picos de fuerza máxima.", sport: 'gym', difficulty: 'elite', duration_min: 90, is_premium: true, exercises: [{ id:'g-e1', name:"Sentadilla Trasera", target:"5×3 — pesado", sets:[] }, { id:'g-e2', name:"Peso Muerto con Pausa", target:"3×5", sets:[] }, { id:'g-e3', name:"Dominadas Lastradas", target:"4×6", sets:[] }, { id:'g-e4', name:"Paseo del Granjero", target:"3×40m", sets:[] }] },
        },
        running: {
            beginner:     { id: 'r-b', title: "Primera Zancada", description: "Carrera suave con bloques de caminata. Construye base aeróbica.", sport: 'running', difficulty: 'beginner', duration_min: 35, is_premium: false, exercises: [{ id:'r-b1', name:"Calentamiento caminata", target:"5 min", sets:[] }, { id:'r-b2', name:"Run / Walk (1min run + 2min walk)", target:"×8 rondas", sets:[] }, { id:'r-b3', name:"Vuelta a la calma", target:"5 min caminata", sets:[] }] },
            intermediate: { id: 'r-i', title: "Intervalo 5K", description: "Series de velocidad para mejorar tu ritmo en 5K.", sport: 'running', difficulty: 'intermediate', duration_min: 50, is_premium: false, exercises: [{ id:'r-i1', name:"Calentamiento", target:"10 min Z2", sets:[] }, { id:'r-i2', name:"Intervalos 400m", target:"6×400m — 90s descanso", sets:[] }, { id:'r-i3', name:"Vuelta a la calma", target:"10 min Z1", sets:[] }] },
            elite:        { id: 'r-e', title: "Sesión VO2Max", description: "Estímulo máximo para elevar el techo aeróbico.", sport: 'running', difficulty: 'elite', duration_min: 65, is_premium: true, exercises: [{ id:'r-e1', name:"Calentamiento", target:"15 min progresivo", sets:[] }, { id:'r-e2', name:"Series 1km", target:"5×1km — 2min descanso", sets:[] }, { id:'r-e3', name:"Cool-down + estiramiento", target:"10 min", sets:[] }] },
        },
        cycling: {
            beginner:     { id: 'c-b', title: "Rueda Base", description: "Pedaleo a baja intensidad para construir resistencia.", sport: 'cycling', difficulty: 'beginner', duration_min: 45, is_premium: false, exercises: [{ id:'c-b1', name:"Calentamiento", target:"10 min cadencia libre", sets:[] }, { id:'c-b2', name:"Bloque Z2", target:"30 min ritmo conversacional", sets:[] }, { id:'c-b3', name:"Vuelta a la calma", target:"5 min", sets:[] }] },
            intermediate: { id: 'c-i', title: "Bloque Tempo", description: "60 minutos a ritmo sostenido para elevar el umbral.", sport: 'cycling', difficulty: 'intermediate', duration_min: 60, is_premium: false, exercises: [{ id:'c-i1', name:"Calentamiento", target:"10 min", sets:[] }, { id:'c-i2', name:"Tempo continuo", target:"40 min Z3-Z4", sets:[] }, { id:'c-i3', name:"Cool-down", target:"10 min Z1", sets:[] }] },
            elite:        { id: 'c-e', title: "FTP Intervals", description: "Series sobre umbral para maximizar potencia funcional.", sport: 'cycling', difficulty: 'elite', duration_min: 75, is_premium: true, exercises: [{ id:'c-e1', name:"Calentamiento", target:"15 min + rampas", sets:[] }, { id:'c-e2', name:"Intervalos FTP", target:"4×8min — 4min descanso", sets:[] }, { id:'c-e3', name:"Cool-down", target:"10 min", sets:[] }] },
        },
        football: {
            beginner:     { id: 'f-b', title: "Fondo para Fútbol", description: "Cardio y movilidad para jugadores que empiezan.", sport: 'football', difficulty: 'beginner', duration_min: 40, is_premium: false, exercises: [{ id:'f-b1', name:"Rondo / pase (con compañeros)", target:"10 min", sets:[] }, { id:'f-b2', name:"Carrera continua", target:"20 min Z2", sets:[] }, { id:'f-b3', name:"Sprints cortos", target:"6×20m", sets:[] }, { id:'f-b4', name:"Estiramiento", target:"10 min", sets:[] }] },
            intermediate: { id: 'f-i', title: "Circuito de Campo", description: "Combinación de sprints, cambios de dirección y fuerza.", sport: 'football', difficulty: 'intermediate', duration_min: 55, is_premium: false, exercises: [{ id:'f-i1', name:"Sprints 30m", target:"8×30m — 1min descanso", sets:[] }, { id:'f-i2', name:"Cambios de dirección (cono)", target:"3×10 repeticiones", sets:[] }, { id:'f-i3', name:"Sentadilla Búlgara", target:"3×10 cada pierna", sets:[] }, { id:'f-i4', name:"Core anti-rotación", target:"3×30s", sets:[] }] },
            elite:        { id: 'f-e', title: "Pretemporada Pro", description: "Acondicionamiento de alta demanda para competición.", sport: 'football', difficulty: 'elite', duration_min: 80, is_premium: true, exercises: [{ id:'f-e1', name:"Sprints 40m máximos", target:"10×40m — 2min descanso", sets:[] }, { id:'f-e2', name:"Pliometría (drop jump)", target:"4×6", sets:[] }, { id:'f-e3', name:"Fuerza (peso muerto)", target:"4×5 — 85% 1RM", sets:[] }, { id:'f-e4', name:"HIIT en campo", target:"6×1min — 1min descanso", sets:[] }] },
        },
        basketball: {
            beginner:     { id: 'bk-b', title: "Acondicionamiento Base", description: "Cardio, coordinación y movilidad para el basket.", sport: 'basketball', difficulty: 'beginner', duration_min: 40, is_premium: false, exercises: [{ id:'bk-b1', name:"Carrera suave", target:"15 min", sets:[] }, { id:'bk-b2', name:"Sprints de lado (defensive slide)", target:"5×15m", sets:[] }, { id:'bk-b3', name:"Saltos verticales", target:"3×10", sets:[] }, { id:'bk-b4', name:"Core", target:"3×30s plancha", sets:[] }] },
            intermediate: { id: 'bk-i', title: "Box Out & Sprint", description: "Potencia, agilidad y resistencia específica para basket.", sport: 'basketball', difficulty: 'intermediate', duration_min: 55, is_premium: false, exercises: [{ id:'bk-i1', name:"Suicidas (sprint)", target:"6 rondas", sets:[] }, { id:'bk-i2', name:"Salto en cajón", target:"4×8", sets:[] }, { id:'bk-i3', name:"Sentadilla Jump", target:"3×12", sets:[] }, { id:'bk-i4', name:"Plank lateral", target:"3×30s por lado", sets:[] }] },
            elite:        { id: 'bk-e', title: "Protocolo Élite", description: "Acondicionamiento de competición: potencia y lactato.", sport: 'basketball', difficulty: 'elite', duration_min: 70, is_premium: true, exercises: [{ id:'bk-e1', name:"Sprints reactivos (señal visual)", target:"10×15m", sets:[] }, { id:'bk-e2', name:"Pliometría compleja", target:"4×6", sets:[] }, { id:'bk-e3', name:"Sentadilla pesada", target:"5×3 — 90% 1RM", sets:[] }, { id:'bk-e4', name:"Circuito HIIT", target:"8×30s — 15s descanso", sets:[] }] },
        },
        swimming: {
            beginner:     { id: 'sw-b', title: "Técnica en Agua", description: "Drills de técnica y resistencia inicial en piscina.", sport: 'swimming', difficulty: 'beginner', duration_min: 40, is_premium: false, exercises: [{ id:'sw-b1', name:"Calentamiento crol suave", target:"4×50m descanso 20s", sets:[] }, { id:'sw-b2', name:"Drill patada tabla", target:"4×25m", sets:[] }, { id:'sw-b3', name:"Fondo crol continuo", target:"400m Z2", sets:[] }] },
            intermediate: { id: 'sw-i', title: "Distancia con Ritmo", description: "Volumen y control de ritmo por 100m.", sport: 'swimming', difficulty: 'intermediate', duration_min: 55, is_premium: false, exercises: [{ id:'sw-i1', name:"Calentamiento", target:"200m mixto", sets:[] }, { id:'sw-i2', name:"Series 100m", target:"8×100m — 20s descanso", sets:[] }, { id:'sw-i3', name:"Vuelta a la calma", target:"100m espalda suave", sets:[] }] },
            elite:        { id: 'sw-e', title: "Preparación Open Water", description: "Volumen, virajes y ritmo de competición.", sport: 'swimming', difficulty: 'elite', duration_min: 75, is_premium: true, exercises: [{ id:'sw-e1', name:"Calentamiento", target:"400m progresivo", sets:[] }, { id:'sw-e2', name:"Series 200m", target:"6×200m — ritmo competición", sets:[] }, { id:'sw-e3', name:"Sprint final", target:"4×50m máximos", sets:[] }] },
        },
        racket: {
            beginner:     { id: 'pk-b', title: "Fondo para Pádel", description: "Cardio y movimientos de pista para empezar.", sport: 'racket', difficulty: 'beginner', duration_min: 40, is_premium: false, exercises: [{ id:'pk-b1', name:"Carrera continua", target:"15 min", sets:[] }, { id:'pk-b2', name:"Desplazamientos laterales", target:"5×15m cada lado", sets:[] }, { id:'pk-b3', name:"Saltos en cruz", target:"3×20", sets:[] }, { id:'pk-b4', name:"Core", target:"3×30s plancha", sets:[] }] },
            intermediate: { id: 'pk-i', title: "Potencia en Pista", description: "Explosividad y resistencia específica para raqueta.", sport: 'racket', difficulty: 'intermediate', duration_min: 55, is_premium: false, exercises: [{ id:'pk-i1', name:"Sprints cortos (5-10-5)", target:"8 repeticiones", sets:[] }, { id:'pk-i2', name:"Sentadilla Jump", target:"4×10", sets:[] }, { id:'pk-i3', name:"Rotaciones con banda", target:"3×15 por lado", sets:[] }, { id:'pk-i4', name:"HIIT escalera", target:"5×30s — 30s descanso", sets:[] }] },
            elite:        { id: 'pk-e', title: "Circuito de Élite", description: "Preparación física de competición en raqueta.", sport: 'racket', difficulty: 'elite', duration_min: 65, is_premium: true, exercises: [{ id:'pk-e1', name:"Sprints reactivos", target:"10×10m", sets:[] }, { id:'pk-e2', name:"Pliometría lateral", target:"4×6 por lado", sets:[] }, { id:'pk-e3', name:"Fuerza rotatoria pesada", target:"4×8", sets:[] }, { id:'pk-e4', name:"Intermitente 15/15", target:"16 rondas", sets:[] }] },
        },
        yoga: {
            beginner:     { id: 'y-b', title: "Yoga de Iniciación", description: "Posturas básicas, respiración y movilidad general.", sport: 'yoga', difficulty: 'beginner', duration_min: 35, is_premium: false, exercises: [{ id:'y-b1', name:"Respiración consciente", target:"5 min", sets:[] }, { id:'y-b2', name:"Saludo al Sol A", target:"5 rondas lentas", sets:[] }, { id:'y-b3', name:"Posturas de apertura de cadera", target:"10 min", sets:[] }, { id:'y-b4', name:"Shavasana", target:"5 min", sets:[] }] },
            intermediate: { id: 'y-i', title: "Vinyasa de Fuerza", description: "Flujo dinámico para construir fuerza y equilibrio.", sport: 'yoga', difficulty: 'intermediate', duration_min: 50, is_premium: false, exercises: [{ id:'y-i1', name:"Saludo al Sol B", target:"6 rondas", sets:[] }, { id:'y-i2', name:"Guerreros I, II, III", target:"3 min por postura", sets:[] }, { id:'y-i3', name:"Balance (árbol, águila)", target:"2 min por lado", sets:[] }, { id:'y-i4', name:"Relajación final", target:"5 min", sets:[] }] },
            elite:        { id: 'y-e', title: "Ashtanga Avanzado", description: "Serie primaria de Ashtanga para practitioners experimentados.", sport: 'yoga', difficulty: 'elite', duration_min: 75, is_premium: true, exercises: [{ id:'y-e1', name:"Serie de apertura", target:"10 min", sets:[] }, { id:'y-e2', name:"Serie primaria completa", target:"50 min", sets:[] }, { id:'y-e3', name:"Pranayama", target:"10 min", sets:[] }, { id:'y-e4', name:"Meditación", target:"5 min", sets:[] }] },
        },
        martial: {
            beginner:     { id: 'm-b', title: "Base Marcial", description: "Fundamentos de movimiento y acondicionamiento básico.", sport: 'martial', difficulty: 'beginner', duration_min: 40, is_premium: false, exercises: [{ id:'m-b1', name:"Sombra (shadow boxing)", target:"3×3min — 1min descanso", sets:[] }, { id:'m-b2', name:"Saltar comba", target:"5 min continuo", sets:[] }, { id:'m-b3', name:"Flexiones + sentadillas", target:"3×15", sets:[] }, { id:'m-b4', name:"Stretching", target:"10 min", sets:[] }] },
            intermediate: { id: 'm-i', title: "Circuito Marcial", description: "Golpeo, resistencia y fuerza específica.", sport: 'martial', difficulty: 'intermediate', duration_min: 55, is_premium: false, exercises: [{ id:'m-i1', name:"Comba", target:"3×3min", sets:[] }, { id:'m-i2', name:"Combinaciones en saco", target:"5×3min — 1min descanso", sets:[] }, { id:'m-i3', name:"Sentadillas explosivas", target:"4×10", sets:[] }, { id:'m-i4', name:"Core anti-rotación", target:"3×45s", sets:[] }] },
            elite:        { id: 'm-e', title: "Campamento de Lucha", description: "Volumen e intensidad de fight camp para competición.", sport: 'martial', difficulty: 'elite', duration_min: 80, is_premium: true, exercises: [{ id:'m-e1', name:"Comba", target:"5×3min", sets:[] }, { id:'m-e2', name:"Sparring técnico", target:"6×3min", sets:[] }, { id:'m-e3', name:"Fuerza explosiva (clean)", target:"4×5", sets:[] }, { id:'m-e4', name:"Circuito final", target:"3×1min máximo", sets:[] }] },
        },
        hybrid: {
            beginner:     { id: 'h-b', title: "Hybrid Starter", description: "Carrera suave y calistenia básica para empezar.", sport: 'hybrid', difficulty: 'beginner', duration_min: 40, is_premium: false, exercises: [{ id:'h-b1', name:"Run 2km", target:"Z2 Pace", sets:[] }, { id:'h-b2', name:"Air Squats", target:"3×20", sets:[] }, { id:'h-b3', name:"Push Ups", target:"3×10", sets:[] }, { id:'h-b4', name:"Plank", target:"3×30s", sets:[] }] },
            intermediate: { id: 'h-i', title: "WOD Híbrido: RIVAL 500", description: "Reto metabólico combinando remo y peso corporal.", sport: 'hybrid', difficulty: 'intermediate', duration_min: 35, is_premium: false, exercises: [{ id:'h-i1', name:"Row 500m", target:"Max Effort", sets:[] }, { id:'h-i2', name:"Burpees", target:"50 reps", sets:[] }, { id:'h-i3', name:"Kettlebell Swings", target:"50 reps", sets:[] }, { id:'h-i4', name:"Row 500m", target:"Finish strong", sets:[] }] },
            elite:        { id: 'h-e', title: "Hyrox Simulation: Elite", description: "Simulacro Hyrox completo para atletas avanzados.", sport: 'hybrid', difficulty: 'elite', duration_min: 80, is_premium: true, exercises: [{ id:'h-e1', name:"Run 1km", target:"4:00/km", sets:[] }, { id:'h-e2', name:"Sled Push 50m", target:"Pesado", sets:[] }, { id:'h-e3', name:"Run 1km", target:"4:15/km", sets:[] }, { id:'h-e4', name:"Burpee Broad Jumps", target:"80 metros", sets:[] }] },
        },
    };

    const userDifficulty = getLevelCategory(profile?.level || 1);
    const sportKey = userSport || 'gym';
    const sportRoutines = routinePool[sportKey] ?? routinePool['gym'];
    const activeRoutine = sportRoutines[userDifficulty];

    // Generate current week days
    const today = new Date();
    const currentDay = today.getDay(); // 0 is Sun, 1 is Mon...
    const mondayDiff = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(today);
    monday.setDate(today.getDate() + mondayDiff);

    const weekDays = Array.from({ length: 7 }, (_, i) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        const dateStr = d.getDate().toString();
        const fullDateISO = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
        const isToday = d.toDateString() === today.toDateString();

        // Check if a workout was completed on this day (using unified display_date)
        const wasDone = workouts.some(w => new Date(w.display_date).toDateString() === d.toDateString());

        let status = 'future';
        if (isToday) status = 'active';
        else if (wasDone) status = 'done';
        else if (d < today) status = 'rest';

        return {
            day: d.toLocaleDateString('es-ES', { weekday: 'short' }),
            date: dateStr,
            fullDate: fullDateISO,
            status: status
        };
    });

    // Today's scheduled workout (if any)
    const todayStr = (() => {
        const t = new Date();
        return `${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`;
    })();
    const todayScheduled = scheduled.filter(s => {
        const d = new Date(s.scheduled_date);
        return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}` === todayStr;
    });
    const hasTodayScheduled = todayScheduled.length > 0;
    const todayWorkout = todayScheduled[0] ?? null;

    const todayHref = todayWorkout
        ? `/dashboard/training/session?mode=scheduled&scheduledId=${todayWorkout.id}&workout=${encodeURIComponent(JSON.stringify({ title: todayWorkout.title, exercises: todayWorkout.exercises, sportType: todayWorkout.sport_type }))}`
        : `/dashboard/training/session?mode=recommendation&plan=${encodeURIComponent(JSON.stringify(activeRoutine))}`;

    const displayTitle    = todayWorkout?.title      ?? activeRoutine.title;
    const displayExs      = todayWorkout?.exercises  ?? activeRoutine.exercises;
    const displayDuration = todayWorkout             ? null : activeRoutine.duration_min;
    const displaySport    = todayWorkout?.sport_type ?? activeRoutine.sport;

    return (
        <div className="space-y-6 pb-20">

            {/* â”€â”€ HOY: Entrenamiento del día â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
            {isLoading ? (
                <div className="h-64 bg-white/5 rounded-3xl animate-pulse" />
            ) : (
                <div className="bg-gradient-to-br from-brand-gray to-black border border-white/10 rounded-3xl overflow-hidden relative group shadow-2xl hover:border-brand-red/40 transition-all duration-300">
                    <div className="absolute -right-20 -bottom-20 w-80 h-80 bg-brand-red/10 rounded-full blur-[100px] group-hover:bg-brand-red/20 transition-all duration-700" />
                    <div className="relative z-10 p-6 sm:p-8">
                        {/* Badge */}
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest border mb-4 ${hasTodayScheduled ? 'bg-blue-500/20 text-blue-400 border-blue-500/20' : 'bg-brand-red/20 text-brand-red border-brand-red/20'}`}>
                            {hasTodayScheduled ? <><Calendar className="w-3 h-3" /> Programado para hoy</> : <><Zap className="w-3 h-3 fill-current" /> Recomendado para hoy</>}
                        </span>

                        {/* Title */}
                        <h2 className="text-2xl sm:text-3xl font-heading font-black text-white uppercase italic tracking-tight mb-2">{displayTitle}</h2>
                        <div className="flex flex-wrap items-center gap-3 mb-6 text-[10px] font-black uppercase tracking-widest text-gray-500">
                            {displayDuration && <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {displayDuration} min</span>}
                            <span className="flex items-center gap-1"><Dumbbell className="w-3 h-3" /> {displayExs.length} ejercicios</span>
                            <span className="flex items-center gap-1"><Activity className="w-3 h-3" /> {sportLabel[displaySport] ?? displaySport ?? 'Fitness'}</span>
                        </div>

                        {/* Exercise grid preview */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-6">
                            {displayExs.slice(0, 6).map((ex: any, i: number) => (
                                <div key={i} className="bg-black/40 border border-white/5 rounded-xl px-3 py-2.5">
                                    <p className="text-white text-xs font-bold leading-tight truncate">{ex.name}</p>
                                    <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest truncate">{ex.target || (ex.sets && ex.reps ? `${ex.sets}×${ex.reps}` : 'â€”')}</p>
                                </div>
                            ))}
                        </div>

                        {/* CTA */}
                        <div className="flex gap-3">
                            <Link href={todayHref} className="flex-1 sm:flex-none flex items-center justify-center gap-2 bg-brand-red text-white py-4 px-8 rounded-2xl font-black text-sm uppercase tracking-widest hover:bg-red-600 active:scale-95 transition-all shadow-glow">
                                <Play className="w-4 h-4 fill-current" /> Empezar entrenamiento
                            </Link>
                            {hasTodayScheduled && (
                                <button onClick={async () => {
                                    if (confirm('¿Cancelar este entrenamiento programado?')) {
                                        const r = await deleteScheduledWorkout(todayWorkout!.id);
                                        if (r.success) setScheduled(await getScheduledWorkouts());
                                    }
                                }} className="p-4 rounded-2xl bg-white/5 border border-white/10 text-gray-400 hover:text-white hover:bg-white/10 transition-all" title="Cancelar entrenamiento de hoy">
                                    <X className="w-5 h-5" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* â”€â”€ SEMANA â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
            <div className="bg-muted/50 border border-border rounded-3xl p-5">
                <div className="flex items-center justify-between mb-4">
                    <h3 className="font-black italic uppercase text-sm text-foreground flex items-center gap-2">
                        <Calendar className="w-4 h-4 text-brand-red" /> Esta semana
                    </h3>
                    <Link href="/dashboard/training/logs" className="text-[10px] font-black text-brand-red flex items-center gap-1 uppercase tracking-widest hover:opacity-80">
                        Ver todo <ChevronRight className="w-3 h-3" />
                    </Link>
                </div>
                <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                    {weekDays.map((d, i) => (
                        <div key={i} onClick={() => router.push(`/dashboard/training/logs?date=${d.fullDate}`)}
                            className={`flex flex-col items-center py-3 px-1 rounded-2xl border transition-all cursor-pointer
                                ${d.status === 'active' ? 'bg-brand-red border-brand-red text-white shadow-[0_0_20px_rgba(220,38,38,0.3)] scale-105' :
                                d.status === 'done' ? 'bg-green-500/10 border-green-500/20' :
                                'bg-white/5 border-white/5 text-gray-600 hover:border-white/20'}`}>
                            <span className="text-[9px] font-bold uppercase mb-1">{d.day}</span>
                            <span className={`text-sm sm:text-base font-heading font-black ${d.status === 'done' ? 'text-green-500' : d.status === 'active' ? 'text-white' : ''}`}>{d.date}</span>
                            {d.status === 'done' && <div className="w-1.5 h-1.5 rounded-full bg-green-500 mt-1" />}
                            {scheduled.some(s => {
                                const sd = new Date(s.scheduled_date);
                                return `${sd.getFullYear()}-${String(sd.getMonth()+1).padStart(2,'0')}-${String(sd.getDate()).padStart(2,'0')}` === d.fullDate;
                            }) && d.status !== 'done' && <div className="w-1.5 h-1.5 rounded-full bg-blue-400 mt-1" />}
                        </div>
                    ))}
                </div>
                <div className="flex items-center gap-4 mt-3 text-[9px] font-bold uppercase tracking-widest text-gray-600">
                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-green-500 inline-block" /> Completado</span>
                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-brand-red inline-block" /> Hoy</span>
                    <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-blue-400 inline-block" /> Agendado</span>
                </div>
            </div>

            {/* â”€â”€ GRID: Sesiones + Misiones â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
            <div className="grid lg:grid-cols-5 gap-6">
                {/* Últimas sesiones */}
                <div className="lg:col-span-3 space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="font-heading font-bold text-sm text-foreground uppercase tracking-widest flex items-center gap-2">
                            <Clock className="w-4 h-4 text-brand-red" /> Últimas sesiones
                        </h3>
                        <Link href="/dashboard/training/logs" className="text-[10px] font-black text-brand-red hover:opacity-80 uppercase tracking-widest">
                            Ver historial completo
                        </Link>
                    </div>
                    {isLoading ? (
                        [1,2,3].map(i => <div key={i} className="h-16 bg-white/5 rounded-2xl animate-pulse" />)
                    ) : workouts.length > 0 ? workouts.slice(0, 4).map((w, idx) => {
                        const maxWeight = w.max_weight_kg || 0;
                        return (
                            <div key={idx} className="bg-brand-gray/30 border border-border/10 p-4 rounded-2xl flex items-center justify-between hover:border-border/30 transition-all">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-black/40 rounded-xl flex items-center justify-center text-brand-red border border-white/5 shrink-0">
                                        {w.type === 'class_result' ? <Trophy className="w-5 h-5" /> : <Dumbbell className="w-5 h-5" />}
                                    </div>
                                    <div>
                                        <h4 className="font-bold text-foreground text-sm uppercase tracking-tight leading-tight">{w.title}</h4>
                                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                                            {new Date(w.display_date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}
                                            {w.type !== 'class_result' && w.duration_seconds > 0 && ` · ${Math.floor(w.duration_seconds / 60)} min`}
                                            {w.effort_rpe && ` · RPE ${w.effort_rpe}`}
                                        </p>
                                    </div>
                                </div>
                                <div className="text-right shrink-0">
                                    {maxWeight > 0 ? (
                                        <p className="text-white font-heading font-black italic text-sm">{maxWeight}<span className="text-[9px] text-gray-500 uppercase ml-1">kg</span></p>
                                    ) : (
                                        <p className="text-[10px] text-gray-500 font-bold uppercase">Hecho</p>
                                    )}
                                    {w.is_pr && <span className="text-[8px] bg-yellow-500/20 text-yellow-500 px-1.5 py-0.5 rounded font-black uppercase block mt-0.5">PR</span>}
                                </div>
                            </div>
                        );
                    }) : (
                        <div className="text-center py-10 border border-dashed border-white/5 rounded-2xl">
                            <Dumbbell className="w-8 h-8 text-gray-700 mx-auto mb-3" />
                            <p className="text-gray-400 font-bold text-sm mb-1">Sin sesiones registradas</p>
                            <p className="text-[10px] text-gray-600 uppercase tracking-widest mb-4">Tu historial aparecerá aquí tras completar la primera sesión</p>
                            <Link href="/dashboard/training/session" className="inline-flex items-center gap-2 bg-brand-red/20 text-brand-red border border-brand-red/30 px-4 py-2 rounded-xl text-xs font-black uppercase tracking-widest hover:bg-brand-red/30 transition-all">
                                <Play className="w-3 h-3 fill-current" /> Empezar ahora
                            </Link>
                        </div>
                    )}
                </div>

                {/* Misiones Activas */}
                <div className="lg:col-span-2">
                    <div className="bg-brand-gray/40 border border-border/10 rounded-3xl p-5 relative overflow-hidden backdrop-blur-md h-full">
                        <h3 className="font-heading font-bold text-foreground mb-5 flex items-center gap-2 text-sm">
                            <Target className="w-4 h-4 text-brand-red" /> Misiones Activas
                        </h3>
                        <div className="space-y-5">
                            {isLoading ? (
                                <div className="text-gray-500 text-xs animate-pulse">Cargando misiones...</div>
                            ) : missions.length > 0 ? (
                                missions.map(m => (
                                    <MissionCard key={m.id} title={m.title} progress={(m.current_value / m.goal_value) * 100} desc={m.description} reward={`+${m.xp_reward} XP`} completed={m.is_completed} />
                                ))
                            ) : (
                                <div className="text-gray-500 text-xs">Sin misiones activas.</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* â”€â”€ HYROX Race Center â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
            {/* Sport-contextual bottom banner */}
            {!userSport && !isLoading && (
                <Link href="/dashboard/profile" className="group block bg-gradient-to-r from-white/5 via-muted/50 to-muted/50 border border-white/10 hover:border-brand-red/40 rounded-3xl p-5 sm:p-6 transition-all">
                    <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-gray-400 text-[9px] font-black uppercase tracking-wider mb-2">
                                Personaliza tu experiencia
                            </div>
                            <h3 className="text-lg sm:text-xl font-black uppercase italic text-foreground font-heading">¿Qué deporte practicas?</h3>
                            <p className="text-xs text-muted-foreground leading-relaxed mt-1">
                                Configura tu deporte en tu perfil y recibirás rutinas específicas: running, fútbol, natación, pádel, yoga y mucho más.
                            </p>
                        </div>
                        <div className="shrink-0 bg-white/10 text-white font-black text-xs uppercase tracking-widest px-4 sm:px-6 py-3.5 rounded-2xl flex items-center gap-2 group-hover:bg-brand-red group-hover:shadow-glow transition-all">
                            <Activity className="w-4 h-4" /> <span className="hidden sm:inline">Configurar</span>
                        </div>
                    </div>
                </Link>
            )}
            {(userSport === 'hybrid' || !userSport) && (
                <Link href="/dashboard/hyrox" className="group block bg-gradient-to-r from-brand-red/15 via-muted/50 to-muted/50 border border-brand-red/20 hover:border-brand-red/50 rounded-3xl p-5 sm:p-6 transition-all">
                    <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-red/10 border border-brand-red/20 text-brand-red text-[9px] font-black uppercase tracking-wider mb-2">
                                Nuevo · Race Center
                            </div>
                            <h3 className="text-lg sm:text-xl font-black uppercase italic text-foreground font-heading">HYROX: Splits por Estación</h3>
                            <p className="text-xs text-muted-foreground leading-relaxed mt-1">
                                Registra simulacros completos (8 runs + 8 estaciones), compara cada split con tu mejor marca y sigue tu evolución hacia el día de la carrera.
                            </p>
                        </div>
                        <div className="shrink-0 bg-brand-red text-white font-black text-xs uppercase tracking-widest px-4 sm:px-6 py-3.5 rounded-2xl flex items-center gap-2 group-hover:bg-red-600 transition-all shadow-glow">
                            <Trophy className="w-4 h-4" /> <span className="hidden sm:inline">Entrar</span>
                        </div>
                    </div>
                </Link>
            )}
            {userSport && userSport !== 'hybrid' && (
                <Link href="/dashboard/competitions" className="group block bg-gradient-to-r from-white/5 via-muted/50 to-muted/50 border border-white/10 hover:border-brand-red/40 rounded-3xl p-5 sm:p-6 transition-all">
                    <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-red/10 border border-brand-red/20 text-brand-red text-[9px] font-black uppercase tracking-wider mb-2">
                                {sportLabel[userSport]}
                            </div>
                            <h3 className="text-lg sm:text-xl font-black uppercase italic text-foreground font-heading">Competiciones · {sportLabel[userSport]}</h3>
                            <p className="text-xs text-muted-foreground leading-relaxed mt-1">
                                Descubre eventos, lleva el registro de tus marcas personales y compite con atletas de todo el mundo en tu disciplina.
                            </p>
                        </div>
                        <div className="shrink-0 bg-brand-red text-white font-black text-xs uppercase tracking-widest px-4 sm:px-6 py-3.5 rounded-2xl flex items-center gap-2 group-hover:bg-red-600 transition-all shadow-glow">
                            <Trophy className="w-4 h-4" /> <span className="hidden sm:inline">Explorar</span>
                        </div>
                    </div>
                </Link>
            )}

        </div>
    );
}



function MissionCard({ title, progress, desc, reward, completed }: any) {
    return (
        <div className="space-y-2">
            <div className="flex justify-between items-end">
                <div>
                    <p className={`text-sm font-bold ${completed ? 'text-green-500' : 'text-foreground'}`}>{title}</p>
                    <p className="text-[10px] text-gray-500">{desc}</p>
                </div>
                <span className="text-[10px] font-bold text-brand-red bg-brand-red/10 px-2 py-0.5 rounded">{reward}</span>
            </div>
            <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                <div
                    className={`h-full transition-all duration-1000 ${completed ? 'bg-green-500 shadow-[0_0_10px_rgba(34,197,94,0.3)]' : 'bg-brand-red shadow-[0_0_10px_rgba(220,38,38,0.3)]'}`}
                    style={{ width: `${progress}%` }}
                />
            </div>
        </div>
    )
}

