import { createAdminClient } from '@/utils/supabase/admin';
import { notFound } from 'next/navigation';
import TvPublicClient from './TvPublicClient';

export const dynamic = 'force-dynamic';

export default async function PublicTvPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const admin = createAdminClient();

  const { data: org } = await admin
    .from('organizations')
    .select('id, name, logo_url, city, country')
    .eq('id', id)
    .single();

  if (!org) notFound();

  const now = new Date();
  const dayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0).toISOString();
  const dayEnd   = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).toISOString();

  const [{ data: todayWods }, { data: todayClasses }, { data: classResults }] = await Promise.all([
    admin
      .from('center_posts')
      .select('id, content, created_at')
      .eq('organization_id', id)
      .eq('post_type', 'wod')
      .gte('created_at', dayStart)
      .lte('created_at', dayEnd)
      .order('created_at', { ascending: false })
      .limit(1),
    admin
      .from('classes')
      .select('id, name, scheduled_time')
      .eq('organization_id', id)
      .gte('scheduled_time', dayStart)
      .lte('scheduled_time', dayEnd)
      .order('scheduled_time', { ascending: true }),
    admin
      .from('class_results')
      .select('id, class_id, score, score_type')
      .order('created_at', { ascending: false })
      .limit(50),
  ]);

  return (
    <TvPublicClient
      org={org}
      primaryWod={todayWods?.[0] ?? null}
      todayClasses={todayClasses ?? []}
      classResults={classResults ?? []}
    />
  );
}
