import { redirect } from 'next/navigation';

/**
 * La sección "Análisis" se unificó dentro de Coach Online (?tab=insights)
 * para evitar duplicidad en el menú lateral.
 */
export default function AnalyticsRedirectPage() {
    redirect('/dashboard/coach?tab=insights');
}
