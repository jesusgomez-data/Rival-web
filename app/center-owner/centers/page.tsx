import { redirect } from 'next/navigation';
import { createClient } from '@/utils/supabase/server';

/**
 * Ruta histórica `/center-owner/centers` consolidada hacia el panel oficial
 * `/dashboard/gyms` (o directamente al centro único del propietario).
 */
export default async function LegacyOwnerCentersRedirect() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/center-owner/login');
  }

  const { data: ownedOrgs } = await supabase
    .from('organizations')
    .select('id')
    .eq('owner_id', user.id)
    .limit(2);

  if (ownedOrgs && ownedOrgs.length === 1) {
    redirect(`/dashboard/gyms/${ownedOrgs[0].id}`);
  }

  redirect('/dashboard/gyms');
}
