import { createClient } from "@/utils/supabase/server";
import { notFound, redirect } from "next/navigation";
import BoxTvClient from "./BoxTvClient";
import { verifyCenterPageAccess, PlanGateNotice } from "../PlanGateNotice";

export const dynamic = 'force-dynamic';

export default async function BoxTvPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;

    // Verify staff access & Pro/Elite tier BEFORE querying TV data
    const access = await verifyCenterPageAccess(id, { requiredTier: 'pro' });
    if (!access.allowed) {
        if (access.reason === 'upgrade_required') {
            return <PlanGateNotice orgId={id} requiredTier="pro" featureLabel="Modo Pantalla Box TV" />;
        }
        redirect(`/dashboard/gyms/${id}`);
    }

    const supabase = await createClient();

    const { data: org } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', id)
        .single();

    if (!org) notFound();

    // Use local-day start/end range (24h window around today)
    const now = new Date();
    const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0).toISOString();
    const dayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).toISOString();

    // Fetch today's WODs from center_posts (where WodManager actually publishes them)
    const { data: todayWods } = await supabase
        .from('center_posts')
        .select(`
            *,
            author:profiles!author_id (full_name, avatar_url)
        `)
        .eq('organization_id', id)
        .eq('post_type', 'wod')
        .gte('created_at', dayStart)
        .lte('created_at', dayEnd)
        .order('created_at', { ascending: false })
        .limit(5);

    const { data: todayClasses } = await supabase
        .from('classes')
        .select(`
            *,
            coach:profiles!coach_id (full_name, avatar_url),
            enrollments:class_enrollments(count)
        `)
        .eq('organization_id', id)
        .gte('scheduled_time', dayStart)
        .lte('scheduled_time', dayEnd)
        .order('scheduled_time', { ascending: true });

    const classIds = (todayClasses || []).map(c => c.id);
    let classResults: any[] = [];
    if (classIds.length > 0) {
        const { data: results } = await supabase
            .from('class_results')
            .select(`
                *,
                user:profiles!user_id (full_name, username, avatar_url)
            `)
            .in('class_id', classIds)
            .order('created_at', { ascending: false });
        classResults = results || [];
    }

    return (
        <BoxTvClient
            org={org}
            todayWods={todayWods || []}
            todayClasses={todayClasses || []}
            classResults={classResults}
        />
    );
}
