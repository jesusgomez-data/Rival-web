import { createClient } from "@/utils/supabase/server";
import { notFound } from "next/navigation";
import BoxTvClient from "./BoxTvClient";
import { getCenterPlanConfig } from "@/lib/plan-permissions";
import Link from "next/link";
import { Lock, Sparkles, ArrowLeft } from "lucide-react";

export default async function BoxTvPage({
    params,
}: {
    params: Promise<{ id: string }>;
}) {
    const { id } = await params;
    const supabase = await createClient();

    // 1. Fetch organization
    const { data: org } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', id)
        .single();

    if (!org) notFound();

    const planConfig = getCenterPlanConfig(org.plan);
    const isProOrElite = planConfig.id === 'pro' || planConfig.id === 'elite';

    // 2. Fetch today's WODs for this organization
    const today = new Date().toISOString().split('T')[0];
    const { data: todayWods } = await supabase
        .from('posts')
        .select(`
            *,
            author:profiles!author_id (full_name, avatar_url)
        `)
        .eq('organization_id', id)
        .eq('is_wod', true)
        .gte('created_at', `${today}T00:00:00.000Z`)
        .order('created_at', { ascending: false })
        .limit(5);

    // 3. Fetch today's classes
    const { data: todayClasses } = await supabase
        .from('classes')
        .select(`
            *,
            coach:profiles!coach_id (full_name, avatar_url),
            enrollments:class_enrollments(count)
        `)
        .eq('organization_id', id)
        .gte('scheduled_time', `${today}T00:00:00.000Z`)
        .lte('scheduled_time', `${today}T23:59:59.999Z`)
        .order('scheduled_time', { ascending: true });

    // 4. Fetch leaderboards/results for today's classes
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

    if (!isProOrElite) {
        return (
            <div className="min-h-screen bg-[#06080b] flex items-center justify-center p-6 text-center text-white">
                <div className="max-w-md w-full bg-[#0d1017] border border-orange-500/20 rounded-3xl p-8 space-y-6 shadow-2xl">
                    <div className="w-14 h-14 rounded-2xl bg-orange-500/10 border border-orange-500/30 flex items-center justify-center mx-auto text-brand-orange">
                        <Lock className="w-7 h-7" />
                    </div>
                    <div className="space-y-2">
                        <span className="text-[10px] font-mono font-black uppercase text-brand-orange bg-brand-orange/10 px-2.5 py-1 rounded border border-brand-orange/20">
                            EXCLUSIVO PLAN PRO & ELITE
                        </span>
                        <h1 className="text-2xl font-outfit font-black uppercase tracking-tight text-white">
                            Modo Pantalla Box TV
                        </h1>
                        <p className="text-xs text-zinc-400 leading-relaxed font-medium">
                            La pizarra digital en vivo con WOD del día, cronómetro sincronizado y tabla de clasificación para proyectar en las pantallas de tu box requiere el Plan Pro.
                        </p>
                    </div>

                    <div className="pt-2 flex flex-col gap-3">
                        <Link
                            href={`/dashboard/gyms/${id}/settings/billing`}
                            className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-brand-orange to-orange-600 text-white text-xs font-black uppercase tracking-wider font-outfit shadow-lg hover:brightness-110 active:scale-95 transition-all flex items-center justify-center gap-2"
                        >
                            <Sparkles className="w-4 h-4" />
                            <span>Actualizar a Plan Pro ($59 USD)</span>
                        </Link>
                        <Link
                            href={`/dashboard/gyms/${id}`}
                            className="text-xs text-zinc-400 hover:text-white uppercase font-mono font-bold tracking-wider"
                        >
                            Volver al Panel
                        </Link>
                    </div>
                </div>
            </div>
        );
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
