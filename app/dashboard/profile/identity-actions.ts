"use server";

import { createClient } from "@/utils/supabase/server";

export async function getAthleteIdentityData(targetUserId: string) {
    const supabase = await createClient();

    try {
        // Fetch PRs
        const { data: prs, error: prsErr } = await supabase
            .from('athlete_personal_records')
            .select('*')
            .eq('user_id', targetUserId)
            .order('created_at', { ascending: false });

        // Fetch Competition Results
        const { data: competitions, error: compErr } = await supabase
            .from('athlete_competition_results')
            .select('*')
            .eq('user_id', targetUserId)
            .order('event_date', { ascending: false });

        // Fetch Gym Stamps
        const { data: gymStamps, error: gymErr } = await supabase
            .from('athlete_gym_stamps')
            .select('*')
            .eq('user_id', targetUserId)
            .order('created_at', { ascending: false });

        // Fetch Linked Professionals
        const { data: professionalLinks, error: profErr } = await supabase
            .from('athlete_professional_links')
            .select(`
                id,
                role,
                status,
                linked_at,
                professional:professional_id (
                    id,
                    full_name,
                    username,
                    avatar_url,
                    account_type,
                    main_sport,
                    location
                )
            `)
            .eq('user_id', targetUserId)
            .eq('status', 'active');

        // Fetch profile modalities & level
        const { data: profile, error: profDataErr } = await supabase
            .from('profiles')
            .select('sports_modalities, athlete_level, primary_discipline, gym_home')
            .eq('id', targetUserId)
            .single();

        return {
            prs: prs || [],
            competitions: competitions || [],
            gymStamps: gymStamps || [],
            linkedProfessionals: professionalLinks || [],
            profileData: profile || {
                sports_modalities: ['Hyrox', 'CrossFit', 'Running'],
                athlete_level: 'Rx',
                primary_discipline: 'Functional Fitness',
                gym_home: ''
            }
        };
    } catch (err: any) {
        console.error("Error fetching athlete identity data:", err);
        return {
            prs: [],
            competitions: [],
            gymStamps: [],
            linkedProfessionals: [],
            profileData: {
                sports_modalities: ['Hyrox', 'CrossFit', 'Running'],
                athlete_level: 'Rx',
                primary_discipline: 'Functional Fitness',
                gym_home: ''
            }
        };
    }
}

export async function addPersonalRecord(data: {
    category: string;
    exercise_name: string;
    formatted_value: string;
    numeric_value?: number;
    unit?: string;
    proof_url?: string;
}) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };
    if (!data.exercise_name || !data.formatted_value || !data.category) {
        return { error: "Categoría, ejercicio y marca son requeridos." };
    }

    const { data: newPr, error } = await supabase
        .from('athlete_personal_records')
        .insert({
            user_id: user.id,
            category: data.category,
            exercise_name: data.exercise_name,
            formatted_value: data.formatted_value,
            numeric_value: data.numeric_value || null,
            unit: data.unit || 'kg',
            proof_url: data.proof_url || null,
            is_verified: !!data.proof_url
        })
        .select()
        .single();

    if (error) {
        console.error("Error adding PR:", error);
        return { error: "No se pudo añadir el récord personal." };
    }

    return { success: true, pr: newPr };
}

export async function deletePersonalRecord(recordId: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };

    const { error } = await supabase
        .from('athlete_personal_records')
        .delete()
        .eq('id', recordId)
        .eq('user_id', user.id);

    if (error) {
        return { error: "Error al eliminar el récord." };
    }

    return { success: true };
}

export async function addCompetitionResult(data: {
    event_name: string;
    division?: string;
    formatted_result: string;
    finish_time_seconds?: number;
    overall_rank?: number;
    category_rank?: number;
    total_participants?: number;
    certificate_url?: string;
    event_date?: string;
}) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };
    if (!data.event_name || !data.formatted_result) {
        return { error: "Nombre del evento y resultado son obligatorios." };
    }

    const { data: newComp, error } = await supabase
        .from('athlete_competition_results')
        .insert({
            user_id: user.id,
            event_name: data.event_name,
            division: data.division || 'Open',
            formatted_result: data.formatted_result,
            finish_time_seconds: data.finish_time_seconds || null,
            overall_rank: data.overall_rank || null,
            category_rank: data.category_rank || null,
            total_participants: data.total_participants || null,
            certificate_url: data.certificate_url || null,
            event_date: data.event_date || new Date().toISOString().split('T')[0]
        })
        .select()
        .single();

    if (error) {
        console.error("Error adding competition result:", error);
        return { error: "Error al guardar el resultado de la competencia." };
    }

    return { success: true, competition: newComp };
}

export async function deleteCompetitionResult(compResultId: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };

    const { error } = await supabase
        .from('athlete_competition_results')
        .delete()
        .eq('id', compResultId)
        .eq('user_id', user.id);

    if (error) {
        return { error: "Error al eliminar el resultado de la competencia." };
    }

    return { success: true };
}

export async function addGymStamp(data: {
    gym_name: string;
    location?: string;
    stamp_type?: 'home_box' | 'visited' | 'seminar' | 'guest';
}) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };
    if (!data.gym_name) return { error: "Nombre del centro es obligatorio." };

    const { data: newStamp, error } = await supabase
        .from('athlete_gym_stamps')
        .insert({
            user_id: user.id,
            gym_name: data.gym_name,
            location: data.location || '',
            stamp_type: data.stamp_type || 'visited',
            visit_count: 1
        })
        .select()
        .single();

    if (error) {
        console.error("Error adding gym stamp:", error);
        return { error: "No se pudo registrar el sello de gimnasio." };
    }

    return { success: true, stamp: newStamp };
}

export async function deleteGymStamp(stampId: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };

    const { error } = await supabase
        .from('athlete_gym_stamps')
        .delete()
        .eq('id', stampId)
        .eq('user_id', user.id);

    if (error) {
        return { error: "Error al eliminar sello." };
    }

    return { success: true };
}

export async function updateSportsModalitiesAndLevel(data: {
    sports_modalities: string[];
    athlete_level: string;
    primary_discipline: string;
}) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };

    const { error } = await supabase
        .from('profiles')
        .update({
            sports_modalities: data.sports_modalities,
            athlete_level: data.athlete_level,
            primary_discipline: data.primary_discipline
        })
        .eq('id', user.id);

    if (error) {
        console.error("Error updating modalities:", error);
        return { error: "No se pudo actualizar la información de disciplinas." };
    }

    return { success: true };
}

export async function linkProfessional(professionalId: string, role: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };

    const { data: link, error } = await supabase
        .from('athlete_professional_links')
        .insert({
            user_id: user.id,
            professional_id: professionalId,
            role,
            status: 'active'
        })
        .select()
        .single();

    if (error) {
        console.error("Error linking professional:", error);
        return { error: "No se pudo vincular al profesional." };
    }

    return { success: true, link };
}

export async function unlinkProfessional(linkId: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };

    const { error } = await supabase
        .from('athlete_professional_links')
        .delete()
        .eq('id', linkId)
        .eq('user_id', user.id);

    if (error) {
        return { error: "Error al desvincular profesional." };
    }

    return { success: true };
}

export async function searchProfessionals(query: string) {
    const supabase = await createClient();

    if (!query || query.trim().length < 2) return [];

    const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url, account_type, main_sport, location')
        .or(`full_name.ilike.%${query}%,username.ilike.%${query}%`)
        .limit(10);

    if (error) {
        console.error("Error searching professionals:", error);
        return [];
    }

    return data || [];
}
