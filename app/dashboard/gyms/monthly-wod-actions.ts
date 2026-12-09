'use server'

import { createClient } from "@/utils/supabase/server";
import { revalidatePath } from "next/cache";

export async function saveMonthlyProgram(centerId: string, program: any) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: 'No autenticado' };

    const { data: org } = await supabase
        .from('organizations').select('owner_id, head_coach_id').eq('id', centerId).single();
    if (!org) return { error: 'Centro no encontrado' };

    const isAdmin = org.owner_id === user.id || org.head_coach_id === user.id;
    if (!isAdmin) {
        const { data: role } = await supabase
            .from('center_roles').select('role')
            .eq('organization_id', centerId).eq('user_id', user.id).maybeSingle();
        if (!role || !['owner', 'head_coach', 'coach'].includes(role.role)) {
            return { error: 'Sin permiso' };
        }
    }

    // Upsert: one row per center+month
    const { data, error } = await supabase
        .from('center_posts')
        .upsert({
            organization_id: centerId,
            author_id: user.id,
            post_type: 'monthly_program',
            content: JSON.stringify(program),
            scheduled_for: new Date(`${program.month}-01`).toISOString(),
            post_as_center: true,
        }, {
            onConflict: 'organization_id,post_type,scheduled_for',
            ignoreDuplicates: false,
        })
        .select('id')
        .single();

    if (error) {
        // Fallback: insert if upsert not supported
        const { data: inserted, error: insertError } = await supabase
            .from('center_posts')
            .insert({
                organization_id: centerId,
                author_id: user.id,
                post_type: 'monthly_program',
                content: JSON.stringify(program),
                scheduled_for: new Date(`${program.month}-01`).toISOString(),
                post_as_center: true,
            })
            .select('id')
            .single();
        if (insertError) return { error: insertError.message };
        return { success: true, id: inserted?.id };
    }

    revalidatePath(`/dashboard/gyms/${centerId}/programming`);
    return { success: true, id: data?.id };
}

export async function getMonthlyPrograms(centerId: string) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data } = await supabase
        .from('center_posts')
        .select('id, content, scheduled_for, created_at')
        .eq('organization_id', centerId)
        .eq('post_type', 'monthly_program')
        .order('scheduled_for', { ascending: false })
        .limit(12);

    return (data || []).map(row => {
        try {
            return { id: row.id, ...JSON.parse(row.content), savedAt: row.created_at };
        } catch {
            return null;
        }
    }).filter(Boolean);
}

export async function publishWodFromProgram(centerId: string, wod: {
    d: string;
    title: string;
    focus: string;
    warmup: string;
    scaled: string;
    inter: string;
    adv: string;
    notes: string;
}) {
    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return { error: 'No autenticado' };

    const structure = {
        title: wod.title,
        warmup: wod.warmup,
        blocks: [
            {
                id: 'escalado',
                type: 'AMRAP',
                title: '🟢 ESCALADO',
                description: wod.scaled,
                exercises: [],
                media_urls: [],
            },
            {
                id: 'intermedio',
                type: 'AMRAP',
                title: '🔵 INTERMEDIO',
                description: wod.inter,
                exercises: [],
                media_urls: [],
            },
            {
                id: 'avanzado',
                type: 'FOR TIME',
                title: '🔴 AVANZADO (Rx)',
                description: wod.adv,
                exercises: [],
                media_urls: [],
            },
            {
                id: 'notas',
                type: 'NOTES',
                title: '📋 NOTAS DEL COACH',
                description: wod.notes,
                exercises: [],
                media_urls: [],
            },
        ],
        summary: {
            scoreType: 'REPS',
            scoreLabel: wod.focus,
            totalTime: '60:00',
        },
    };

    const { error } = await supabase.from('center_posts').insert({
        organization_id: centerId,
        author_id: user.id,
        content: JSON.stringify(structure),
        post_type: 'wod',
        scheduled_for: new Date(`${wod.d}T10:00:00`).toISOString(),
        post_as_center: true,
    });

    if (error) return { error: error.message };
    revalidatePath(`/dashboard/gyms/${centerId}/wods`);
    return { success: true };
}
