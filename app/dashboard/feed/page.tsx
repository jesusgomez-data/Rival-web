import { createClient } from '@/utils/supabase/server';
import FeedClient from './FeedClient';

export const dynamic = 'force-dynamic';

export default async function FeedPage() {
  const supabase = await createClient();

  const [{ data: recentPRs }, { data: recentWods }] = await Promise.all([
    supabase
      .from('workouts')
      .select('id, title, notes, created_at, profiles:user_id(full_name, username, avatar_url)')
      .eq('is_pr', true)
      .order('created_at', { ascending: false })
      .limit(20),
    supabase
      .from('workouts')
      .select('id, title, notes, created_at, profiles:user_id(full_name, username, avatar_url)')
      .eq('is_pr', false)
      .order('created_at', { ascending: false })
      .limit(10),
  ]);

  return <FeedClient initialPRs={recentPRs ?? []} initialWods={recentWods ?? []} />;
}
