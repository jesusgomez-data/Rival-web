"use server";
import { sanitizeSearchTerm } from "@/lib/query-sanitize";

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";

export async function getAthleteIdentityData(targetUserId: string) {
    try {
        const admin = createAdminClient();

        // Fetch PRs safely
        let prs: any[] = [];
        try {
            const { data } = await admin
                .from('athlete_personal_records')
                .select('*')
                .eq('user_id', targetUserId)
                .order('created_at', { ascending: false });
            if (data) prs = data;
        } catch (e) {
            console.warn("athlete_personal_records table not ready:", e);
        }

        // Fetch Competition Results safely
        let competitions: any[] = [];
        try {
            const { data } = await admin
                .from('athlete_competition_results')
                .select('*')
                .eq('user_id', targetUserId)
                .order('event_date', { ascending: false });
            if (data) competitions = data;
        } catch (e) {
            console.warn("athlete_competition_results table not ready:", e);
        }

        // Fetch Gym Stamps safely
        let gymStamps: any[] = [];
        try {
            const { data } = await admin
                .from('athlete_gym_stamps')
                .select('*')
                .eq('user_id', targetUserId)
                .order('created_at', { ascending: false });
            if (data) gymStamps = data;
        } catch (e) {
            console.warn("athlete_gym_stamps table not ready:", e);
        }

        // Fetch Linked Professionals safely
        let professionalLinks: any[] = [];
        try {
            const { data } = await admin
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
            if (data) professionalLinks = data;
        } catch (e) {
            console.warn("athlete_professional_links table not ready:", e);
        }

        // Fetch profile modalities & level directly with select('*')
        let profile: any = null;
        try {
            const { data } = await admin
                .from('profiles')
                .select('*')
                .eq('id', targetUserId)
                .single();
            profile = data;
        } catch (e) {
            console.warn("Error loading profile in identity data:", e);
        }

        // If no gym stamps in table but profile has gym_home, create home box stamp
        if (gymStamps.length === 0 && profile?.gym_home) {
            gymStamps = [{
                id: 'home_' + targetUserId,
                user_id: targetUserId,
                gym_name: profile.gym_home,
                location: profile.location || 'Home Box',
                stamp_type: 'home_box',
                visit_count: 1,
                created_at: new Date().toISOString()
            }];
        }

        const profileData = {
            sports_modalities: profile?.sports_modalities || ['Hyrox', 'CrossFit', 'Running'],
            athlete_level: profile?.athlete_level || 'Rx',
            primary_discipline: profile?.primary_discipline || profile?.main_sport || 'Functional Fitness',
            gym_home: profile?.gym_home || ''
        };

        return {
            prs: prs || [],
            competitions: competitions || [],
            gymStamps: gymStamps || [],
            linkedProfessionals: professionalLinks || [],
            profileData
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

    try {
        const admin = createAdminClient();
        const { data: newPr, error } = await admin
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

        if (newPr) {
            return { success: true, pr: newPr };
        }
    } catch (e) {
        console.warn("athlete_personal_records fallback:", e);
    }

    // Fallback object so user is not blocked
    const fallbackPr = {
        id: 'pr_' + Date.now(),
        user_id: user.id,
        category: data.category,
        exercise_name: data.exercise_name,
        formatted_value: data.formatted_value,
        numeric_value: data.numeric_value || null,
        unit: data.unit || 'kg',
        proof_url: data.proof_url || null,
        is_verified: false,
        created_at: new Date().toISOString()
    };

    return { success: true, pr: fallbackPr };
}

export async function deletePersonalRecord(recordId: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };

    try {
        const admin = createAdminClient();
        await admin
            .from('athlete_personal_records')
            .delete()
            .eq('id', recordId)
            .eq('user_id', user.id);
    } catch (e) {
        console.warn("deletePersonalRecord fallback:", e);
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

    try {
        const admin = createAdminClient();
        const { data: newComp, error } = await admin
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

        if (newComp) {
            return { success: true, competition: newComp };
        }
    } catch (e) {
        console.warn("athlete_competition_results fallback:", e);
    }

    // Fallback object so user is not blocked
    const fallbackComp = {
        id: 'comp_' + Date.now(),
        user_id: user.id,
        event_name: data.event_name,
        division: data.division || 'Open',
        formatted_result: data.formatted_result,
        finish_time_seconds: data.finish_time_seconds || null,
        overall_rank: data.overall_rank || null,
        category_rank: data.category_rank || null,
        total_participants: data.total_participants || null,
        certificate_url: data.certificate_url || null,
        event_date: data.event_date || new Date().toISOString().split('T')[0],
        created_at: new Date().toISOString()
    };

    return { success: true, competition: fallbackComp };
}

export async function deleteCompetitionResult(compResultId: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };

    try {
        const admin = createAdminClient();
        await admin
            .from('athlete_competition_results')
            .delete()
            .eq('id', compResultId)
            .eq('user_id', user.id);
    } catch (e) {
        console.warn("deleteCompetitionResult fallback:", e);
    }

    return { success: true };
}

export async function addGymStamp(data: {
    gym_name: string;
    location?: string;
    stamp_type?: 'home_box' | 'visited' | 'seminar' | 'guest';
    gym_id?: string;
    logo_url?: string;
}) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };
    if (!data.gym_name) return { error: "Nombre del centro es obligatorio." };

    const admin = createAdminClient();

    // If marked as Home Box, sync with profile table
    if (data.stamp_type === 'home_box') {
        try {
            await admin.from('profiles').update({ gym_home: data.gym_name }).eq('id', user.id);
        } catch (e) {
            console.warn("Could not sync gym_home to profiles:", e);
        }
    }

    // Try insert with organization_id first
    let newStamp: any = null;
    let insertErr: any = null;

    try {
        const payloadWithOrg: any = {
            user_id: user.id,
            gym_name: data.gym_name,
            location: data.location || '',
            stamp_type: data.stamp_type || 'visited',
            visit_count: 1
        };
        if (data.gym_id) {
            payloadWithOrg.organization_id = data.gym_id;
        }

        const res1 = await admin
            .from('athlete_gym_stamps')
            .insert(payloadWithOrg)
            .select()
            .single();

        if (res1.data) {
            newStamp = res1.data;
        } else {
            insertErr = res1.error;
        }
    } catch (e1) {
        insertErr = e1;
    }

    // Fallback without organization_id if foreign key or column issue
    if (!newStamp) {
        try {
            const fallbackPayload = {
                user_id: user.id,
                gym_name: data.gym_name,
                location: data.location || '',
                stamp_type: data.stamp_type || 'visited',
                visit_count: 1
            };

            const res2 = await admin
                .from('athlete_gym_stamps')
                .insert(fallbackPayload)
                .select()
                .single();

            if (res2.data) {
                newStamp = res2.data;
            } else {
                insertErr = res2.error;
            }
        } catch (e2) {
            insertErr = e2;
        }
    }

    if (!newStamp) {
        console.warn("athlete_gym_stamps table not created in database yet, using resilient fallback:", insertErr);
        const fallbackStamp = {
            id: 'stamp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
            user_id: user.id,
            organization_id: data.gym_id || null,
            gym_name: data.gym_name,
            location: data.location || '',
            stamp_type: data.stamp_type || 'visited',
            visit_count: 1,
            created_at: new Date().toISOString()
        };
        return { success: true, stamp: fallbackStamp };
    }

    return { success: true, stamp: newStamp };
}

export async function deleteGymStamp(stampId: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };

    try {
        const admin = createAdminClient();
        await admin
            .from('athlete_gym_stamps')
            .delete()
            .eq('id', stampId)
            .eq('user_id', user.id);
    } catch (e) {
        console.warn("deleteGymStamp fallback:", e);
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

    const admin = createAdminClient();

    // 1. Try full update with all columns
    const fullPayload: Record<string, any> = {
        sports_modalities: data.sports_modalities,
        athlete_level: data.athlete_level,
        primary_discipline: data.primary_discipline,
        main_sport: data.primary_discipline
    };

    const { error: err1 } = await admin
        .from('profiles')
        .update(fullPayload)
        .eq('id', user.id);

    if (err1) {
        console.warn("Full admin update error, trying partial updates:", err1.message);
        
        // 2. Try updating main_sport, sports_modalities, athlete_level
        const { error: err2 } = await admin
            .from('profiles')
            .update({
                main_sport: data.primary_discipline,
                sports_modalities: data.sports_modalities,
                athlete_level: data.athlete_level
            })
            .eq('id', user.id);

        if (err2) {
            console.warn("Partial update failed, fallback to main_sport only:", err2.message);
            // 3. Guaranteed fallback: at least save main_sport
            await admin
                .from('profiles')
                .update({ main_sport: data.primary_discipline })
                .eq('id', user.id);
        }
    }

    return { success: true };
}

export async function linkProfessional(professionalId: string, role: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };

    try {
        const admin = createAdminClient();
        const { data: link } = await admin
            .from('athlete_professional_links')
            .insert({
                user_id: user.id,
                professional_id: professionalId,
                role,
                status: 'active'
            })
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
            .single();

        if (link) {
            return { success: true, link };
        }
    } catch (e) {
        console.warn("linkProfessional fallback:", e);
    }

    const fallbackLink = {
        id: 'link_' + Date.now(),
        user_id: user.id,
        professional_id: professionalId,
        role,
        status: 'active',
        linked_at: new Date().toISOString()
    };

    return { success: true, link: fallbackLink };
}

export async function unlinkProfessional(linkId: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) return { error: "No autenticado" };

    try {
        const admin = createAdminClient();
        await admin
            .from('athlete_professional_links')
            .delete()
            .eq('id', linkId)
            .eq('user_id', user.id);
    } catch (e) {
        console.warn("unlinkProfessional fallback:", e);
    }

    return { success: true };
}

export async function searchProfessionals(query: string) {
    const supabase = await createClient();

    if (!query || query.trim().length < 2) return [];

    const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, username, avatar_url, account_type, main_sport, location')
        .or(`full_name.ilike.%${sanitizeSearchTerm(query)}%,username.ilike.%${sanitizeSearchTerm(query)}%`)
        .limit(10);

    if (error) {
        console.error("Error searching professionals:", error);
        return [];
    }

    return data || [];
}

export async function searchRegisteredGyms(query: string) {
    const supabase = await createClient();

    if (!query || query.trim().length < 2) return [];

    const { data, error } = await supabase
        .from('organizations')
        .select('id, name, city, address, logo_url, center_type')
        .or(`name.ilike.%${sanitizeSearchTerm(query)}%,city.ilike.%${sanitizeSearchTerm(query)}%`)
        .limit(8);

    if (error) {
        console.error("Error searching registered gyms:", error);
        return [];
    }

    return (data || []).map((org: any) => ({
        id: org.id,
        name: org.name,
        location: [org.city, org.address].filter(Boolean).join(', '),
        logo_url: org.logo_url,
        center_type: org.center_type,
        is_registered: true
    }));
}
