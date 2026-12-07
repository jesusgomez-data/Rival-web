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

    // Unified Level to Difficulty Mapping
    const getLevelCategory = (level: number): 'beginner' | 'intermediate' | 'elite' => {
        if (level >= 15) return 'elite';
        if (level >= 7) return 'intermediate';
        return 'beginner';
    };

    const currentDayOfWeek = new Date().getDay(); // 0 is Sunday, 1 is Monday...

    const routinePool: Record<string, TrainingPlan[]> = {
        'beginner': [
            {
                id: 'beg-1',
                title: "Constructor de Base (A)",
                description: "Enfoque en fuerza bÃ¡sica y tÃ©cnica de ejecuciÃ³n.",
                sport: 'gym', difficulty: 'beginner', duration_min: 45, is_premium: false,
                exercises: [
                    { id: 'b1', name: "Sentadillas Goblet", target: "3 series x 12 reps", sets: [] },
                    { id: 'b2', name: "Flexiones (Push-ups)", target: "3 series x Max reps", sets: [] },
                    { id: 'b3', name: "Remo con Mancuerna", target: "3 series x 12 reps", sets: [] },
                    { id: 'b4', name: "Plancha", target: "3 series x 45 seg", sets: [] }
                ]
            },
            {
                id: 'beg-h',
                title: "Hybrid Starter",
                description: "IniciaciÃ³n al entrenamiento hÃ­brido: Carrera suave y calistenia.",
                sport: 'hybrid', difficulty: 'beginner', duration_min: 40, is_premium: false,
                exercises: [
                    { id: 'bh1', name: "Run 2km", target: "Z2 Pace", sets: [] },
                    { id: 'bh2', name: "Air Squats", target: "3 series x 20 reps", sets: [] },
                    { id: 'bh3', name: "Push Ups", target: "3 series x 10 reps", sets: [] }
                ]
            }
        ],
        'intermediate': [
            {
                id: 'int-1',
                title: "Empuje de Hipertrofia (Push)",
                description: "DÃ­a de empuje enfocado en pecho, hombros y trÃ­ceps.",
                sport: 'gym', difficulty: 'intermediate', duration_min: 75, is_premium: false,
                exercises: [
                    { id: 'i1', name: "Press de Banca", target: "4 series x 8 reps", sets: [] },
                    { id: 'i2', name: "Press Militar Barra", target: "3 series x 10 reps", sets: [] },
                    { id: 'i3', name: "Aperturas Inclinadas", target: "3 series x 12 reps", sets: [] },
                    { id: 'i4', name: "Elevaciones Laterales", target: "4 series x 15 reps", sets: [] }
                ]
            },
            {
                id: 'int-h',
                title: "WOD HÃ­brido: RIVAL 500",
                description: "Reto metabÃ³lico combinando remo y ejercicios de peso corporal.",
                sport: 'hybrid', difficulty: 'intermediate', duration_min: 35, is_premium: false,
                exercises: [
                    { id: 'ih1', name: "Row 500m", target: "Max Effort", sets: [] },
                    { id: 'ih2', name: "Burpees", target: "50 reps", sets: [] },
                    { id: 'ih3', name: "Kettlebell Swings", target: "50 reps", sets: [] },
                    { id: 'ih4', name: "Row 500m", target: "Finish strong", sets: [] }
                ]
            }
        ],
        'elite': [
            {
                id: 'eli-1',
                title: "Bloque de Poder Ã‰lite (Squat)",
                description: "Alta intensidad para picos de fuerza mÃ¡xima.",
                sport: 'gym', difficulty: 'elite', duration_min: 90, is_premium: true,
                exercises: [
                    { id: 'e1', name: "Sentadilla Trasera", target: "5 series x 3 reps", note: "Singles Pesados", sets: [] },
                    { id: 'e2', name: "Peso Muerto con Pausa", target: "3 series x 5 reps", sets: [] },
                    { id: 'e3', name: "Dominadas Lastradas", target: "4 series x 6 reps", sets: [] },
                    { id: 'e4', name: "Paseo del Granjero", target: "3 series x 40m", sets: [] }
                ]
            },
            {
                id: 'eli-h',
                title: "Hyrox Simulation: Elite",
                description: "Entrenamiento de volumen Hyrox para atletas avanzados.",
                sport: 'hybrid', difficulty: 'elite', duration_min: 80, is_premium: true,
                exercises: [
                    { id: 'eh1', name: "Run 1km", target: "4:00 pace", sets: [] },
                    { id: 'eh2', name: "Sled Push 50m", target: "Heavy", sets: [] },
                    { id: 'eh3', name: "Run 1km", target: "4:15 pace", sets: [] },
                    { id: 'eh4', name: "Burpee Broad Jumps", target: "80 meters", sets: [] }
                ]
            }
        ]
    };

    const userDifficulty = getLevelCategory(profile?.level || 1);
    const pool = routinePool[userDifficulty];
    // Simple rotation logic: Day 1,3,5 -> Routine A, Day 2,4,6 -> Routine B
    const routineIndex = currentDayOfWeek % pool.length;
    const activeRoutine = pool[routineIndex];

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

            {/* â”€â”€ HOY: Entrenamiento del dÃ­a â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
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
                            <span className="flex items-center gap-1"><Activity className="w-3 h-3" /> {displaySport === 'hybrid' ? 'HÃ­brido' : displaySport === 'run' ? 'Running' : 'Gym'}</span>
                        </div>

                        {/* Exercise grid preview */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-6">
                            {displayExs.slice(0, 6).map((ex: any, i: number) => (
                                <div key={i} className="bg-black/40 border border-white/5 rounded-xl px-3 py-2.5">
                                    <p className="text-white text-xs font-bold leading-tight truncate">{ex.name}</p>
                                    <p className="text-gray-500 text-[10px] font-bold uppercase tracking-widest truncate">{ex.target || (ex.sets && ex.reps ? `${ex.sets}Ã—${ex.reps}` : 'â€”')}</p>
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
                                    if (confirm('Â¿Cancelar este entrenamiento programado?')) {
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
                {/* Ãšltimas sesiones */}
                <div className="lg:col-span-3 space-y-3">
                    <div className="flex items-center justify-between">
                        <h3 className="font-heading font-bold text-sm text-foreground uppercase tracking-widest flex items-center gap-2">
                            <Clock className="w-4 h-4 text-brand-red" /> Ãšltimas sesiones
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
                                            {w.type !== 'class_result' && w.duration_seconds > 0 && ` Â· ${Math.floor(w.duration_seconds / 60)} min`}
                                            {w.effort_rpe && ` Â· RPE ${w.effort_rpe}`}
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
                            <p className="text-[10px] text-gray-600 uppercase tracking-widest mb-4">Tu historial aparecerÃ¡ aquÃ­ tras completar la primera sesiÃ³n</p>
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
            <Link href="/dashboard/hyrox" className="group block bg-gradient-to-r from-brand-red/15 via-muted/50 to-muted/50 border border-brand-red/20 hover:border-brand-red/50 rounded-3xl p-5 sm:p-6 transition-all">
                <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-brand-red/10 border border-brand-red/20 text-brand-red text-[9px] font-black uppercase tracking-wider mb-2">
                            Nuevo Â· Race Center
                        </div>
                        <h3 className="text-lg sm:text-xl font-black uppercase italic text-foreground font-heading">HYROX: Splits por EstaciÃ³n</h3>
                        <p className="text-xs text-muted-foreground leading-relaxed mt-1">
                            Registra simulacros completos (8 runs + 8 estaciones), compara cada split con tu mejor marca y sigue tu evoluciÃ³n hacia el dÃ­a de la carrera.
                        </p>
                    </div>
                    <div className="shrink-0 bg-brand-red text-white font-black text-xs uppercase tracking-widest px-4 sm:px-6 py-3.5 rounded-2xl flex items-center gap-2 group-hover:bg-red-600 transition-all shadow-glow">
                        <Trophy className="w-4 h-4" /> <span className="hidden sm:inline">Entrar</span>
                    </div>
                </div>
            </Link>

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

