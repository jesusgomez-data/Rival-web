import { redirect } from 'next/navigation';

/**
 * Ruta histórica `/center-owner/centers/[id]/edit` consolidada dentro del
 * layout oficial del centro (`/dashboard/gyms/[id]/settings/profile`).
 */
export default async function LegacyEditCenterRedirect({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  redirect(`/dashboard/gyms/${id}/settings/profile`);
}
