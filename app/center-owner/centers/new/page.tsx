import { redirect } from 'next/navigation';

/**
 * Ruta histórica `/center-owner/centers/new` consolidada hacia el asistente
 * oficial de alta de centros (`/center-signup`).
 */
export default function LegacyNewCenterRedirect() {
  redirect('/center-signup');
}
