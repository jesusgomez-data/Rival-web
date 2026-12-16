'use server';

import { createClient } from '@/utils/supabase/server';
import { createAdminClient } from '@/utils/supabase/admin';
import { revalidatePath } from 'next/cache';
import { publishCoachWorkoutToFeed } from '../coach/coach-actions';

export type AgendaItemKind = 'box_class' | 'coach_workout' | 'competition' | 'reminder';

export interface AgendaItem {
    id: string;
    kind: AgendaItemKind;
    title: string;
    date: string; // YYYY-MM-DD
    time?: string | null; // HH:mm
    subtitle?: string | null;
    isCompleted?: boolean;
    sourceId: string;
    workoutPayload?: {
        title: string;
        exercises: any[];
        sportType?: string;
    };
}

/**
 * Devuelve la agenda unificada y cronológica del atleta autenticado:
 * 1) Clases reservadas en boxes/gimnasios (class_enrollments + trial_requests aprobadas)
 * 2) Entrenamientos agendados desde Coach Online o recordatorios personales (scheduled_workouts)
 * 3) Próximas competencias registradas (athlete_competitions con fecha >= hoy)
 */
export async function getAthleteAgenda(): Promise<AgendaItem[]> {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const admin = createAdminClient();
    const todayIso = new Date().toISOString().split('T')[0];
    const items: AgendaItem[] = [];

    const [scheduledRes, trialsRes, memberRowsRes, compsRes] = await Promise.allSettled([
        supabase
            .from('scheduled_workouts')
            .select('id, title, scheduled_date, is_completed, exercises, sport_type')
            .eq('user_id', user.id)
            .gte('scheduled_date', todayIso)
            .order('scheduled_date', { ascending: true })
            .limit(30),
        admin
            .from('trial_requests')
            .select('id, scheduled_date, status, organization:organizations(name), class:classes(name)')
            .eq('user_id', user.id)
            .in('status', ['approved', 'confirmed'])
            .gte('scheduled_date', new Date().toISOString())
            .order('scheduled_date', { ascending: true })
            .limit(10),
        admin
            .from('members')
            .select('id, organization_id')
            .eq('user_id', user.id),
        supabase
            .from('athlete_competitions')
            .select('id, event_name, division, event_date')
            .eq('user_id', user.id)
            .gte('event_date', todayIso)
            .order('event_date', { ascending: true })
            .limit(15),
    ]);

    // 1. Scheduled workouts & personal reminders
    if (scheduledRes.status === 'fulfilled' && Array.isArray(scheduledRes.value.data)) {
        for (const w of scheduledRes.value.data as any[]) {
            const exercises = Array.isArray(w.exercises) ? w.exercises : [];
            const rawSport = String(w.sport_type || '').toLowerCase();
            const isReminder = rawSport === 'recordatorio' || (exercises.length === 0 && rawSport !== 'competencia');
            const isComp = rawSport === 'competencia';
            items.push({
                id: `sw-${w.id}`,
                kind: isComp ? 'competition' : isReminder ? 'reminder' : 'coach_workout',
                title: w.title || 'Entrenamiento programado',
                date: w.scheduled_date,
                subtitle: isComp
                    ? 'Competencia agendada'
                    : isReminder
                        ? 'Recordatorio personal'
                        : exercises.length > 0
                            ? `${exercises.length} ejercicios · Coach Online`
                            : 'Entrenamiento agendado',
                isCompleted: Boolean(w.is_completed),
                sourceId: w.id,
                workoutPayload: exercises.length > 0
                    ? { title: w.title, exercises, sportType: w.sport_type || undefined }
                    : undefined,
            });
        }
    }

    // 2. Approved trial classes
    if (trialsRes.status === 'fulfilled' && Array.isArray(trialsRes.value.data)) {
        for (const tr of trialsRes.value.data as any[]) {
            if (!tr.scheduled_date) continue;
            const d = new Date(tr.scheduled_date);
            items.push({
                id: `trial-${tr.id}`,
                kind: 'box_class',
                title: tr.class?.name || 'Clase de Prueba',
                date: d.toISOString().split('T')[0],
                time: d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
                subtitle: tr.organization?.name ? `${tr.organization.name} · Clase de prueba` : 'Clase de prueba',
                sourceId: tr.id,
            });
        }
    }

    // 3. Reserved Box / Gym classes via class_enrollments (user_id or member_id)
    const memberIds =
        memberRowsRes.status === 'fulfilled' && Array.isArray(memberRowsRes.value.data)
            ? (memberRowsRes.value.data as any[]).map((m) => m.id).filter(Boolean)
            : [];

    const enrollQueries: Promise<any>[] = [
        Promise.resolve(
            admin
                .from('class_enrollments')
                .select('id, class:classes!inner(id, name, scheduled_time, organization:organizations(name))')
                .eq('user_id', user.id)
                .gte('class.scheduled_time', new Date().toISOString())
                .limit(20)
        ),
    ];
    if (memberIds.length > 0) {
        enrollQueries.push(
            Promise.resolve(
                admin
                    .from('class_enrollments')
                    .select('id, class:classes!inner(id, name, scheduled_time, organization:organizations(name))')
                    .in('member_id', memberIds)
                    .gte('class.scheduled_time', new Date().toISOString())
                    .limit(20)
            )
        );
    }

    const enrollResults = await Promise.allSettled(enrollQueries);
    const seenClassIds = new Set<string>();
    for (const res of enrollResults) {
        if (res.status !== 'fulfilled' || !Array.isArray(res.value?.data)) continue;
        for (const enr of res.value.data as any[]) {
            const cls = enr.class;
            if (!cls?.id || !cls?.scheduled_time || seenClassIds.has(cls.id)) continue;
            seenClassIds.add(cls.id);
            const d = new Date(cls.scheduled_time);
            items.push({
                id: `cls-${enr.id}`,
                kind: 'box_class',
                title: cls.name || 'Clase reservada',
                date: d.toISOString().split('T')[0],
                time: d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
                subtitle: cls.organization?.name ? `${cls.organization.name} · Clase reservada` : 'Clase en Box',
                sourceId: enr.id,
            });
        }
    }

    // 4. Upcoming competitions from athlete_competitions
    if (compsRes.status === 'fulfilled' && Array.isArray(compsRes.value.data)) {
        for (const c of compsRes.value.data as any[]) {
            if (!c.event_date) continue;
            items.push({
                id: `comp-${c.id}`,
                kind: 'competition',
                title: c.event_name,
                date: c.event_date,
                subtitle: c.division ? `Competencia · ${c.division}` : 'Próxima competencia',
                sourceId: c.id,
            });
        }
    }

    // Sort chronologically (date asc, then time asc)
    items.sort((a, b) => {
        const cmpDate = a.date.localeCompare(b.date);
        if (cmpDate !== 0) return cmpDate;
        return (a.time || '23:59').localeCompare(b.time || '23:59');
    });

    return items;
}

/**
 * Guarda un recordatorio personal, entrenamiento o competencia rápida en la agenda del atleta.
 */
export async function addAgendaReminder(input: {
    title: string;
    date: string;
    category: 'Recordatorio' | 'Competencia' | 'Entreno';
}) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: 'No autenticado' };

    const cleanTitle = (input.title || '').trim();
    if (!cleanTitle || !input.date) {
        return { error: 'Título y fecha son obligatorios' };
    }

    const { error } = await supabase.from('scheduled_workouts').insert({
        user_id: user.id,
        title: cleanTitle,
        scheduled_date: input.date,
        sport_type: input.category,
        exercises: [],
    });

    if (error) {
        console.error('[addAgendaReminder]', error);
        return { error: error.message };
    }

    return { success: true };
}

/**
 * Publica un entrenamiento completado desde la Agenda del Atleta directamente en el Feed principal
 * usando el formato oficial WOD de RivalFit.
 */
export async function publishAgendaItemToFeed(input: {
    title: string;
    durationMinutes: number;
    intensity: string;
    sportType?: string;
    notes?: string;
    exercises?: Array<{ name?: string; sets?: string | number; reps?: string | number }>;
}) {
    const cleanTitle = (input.title || '').trim();
    if (!cleanTitle) return { error: 'Falta el título del entrenamiento' };

    const normalizedExercises = (input.exercises || [])
        .filter((ex) => ex && typeof ex.name === 'string' && ex.name.trim().length > 0)
        .map((ex) => ({
            name: String(ex.name).trim(),
            sets: ex.sets !== undefined && ex.sets !== null ? String(ex.sets) : '---',
            reps: ex.reps !== undefined && ex.reps !== null ? String(ex.reps) : '',
        }));

    const durationStr = `${Math.max(5, Math.min(300, Number(input.durationMinutes) || 60))} min`;

    const res = await publishCoachWorkoutToFeed({
        title: cleanTitle,
        duration: durationStr,
        intensity: input.intensity || 'Moderada',
        sportType: input.sportType || 'CROSS_TRAINING',
        description: input.notes?.trim() || undefined,
        exercises: normalizedExercises.length > 0
            ? normalizedExercises
            : [{ name: cleanTitle, sets: '1', reps: 'Completado' }],
    });

    if ('error' in res && res.error) {
        return { error: res.error };
    }

    revalidatePath('/dashboard');
    revalidatePath('/dashboard/profile');
    return { success: true };
}
