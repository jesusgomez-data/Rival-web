// Helpers para interpolar texto del usuario en filtros PostgREST (.or / .ilike).
// Sin esto, una coma o paréntesis en la búsqueda permite inyectar condiciones
// extra (p.ej. `x%,email.ilike.%@gmail.com`) y filtrar por columnas privadas.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
    return typeof value === 'string' && UUID_RE.test(value);
}

/** Elimina los caracteres con significado en la sintaxis de filtros PostgREST. */
export function sanitizeSearchTerm(value: unknown, maxLength = 64): string {
    if (typeof value !== 'string') return '';
    return value
        .replace(/[,()*%\\"':.]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim()
        .slice(0, maxLength);
}

/** Columnas de perfil seguras para mostrar a otros usuarios en búsquedas. */
export const PUBLIC_PROFILE_SEARCH_COLUMNS = 'id, username, full_name, avatar_url, is_official';

/** Columnas de perfiles que nunca deben enviarse a otros usuarios. */
const PRIVATE_PROFILE_FIELDS = [
    'email', 'phone', 'birth_date', 'stripe_customer_id', 'stripe_subscription_id',
    'stripe_account_id', 'push_subscription', 'push_token',
];

export function stripPrivateProfileFields<T extends Record<string, any> | null | undefined>(profile: T): T {
    if (!profile || typeof profile !== 'object') return profile;
    const copy: Record<string, any> = { ...profile };
    for (const k of PRIVATE_PROFILE_FIELDS) delete copy[k];
    return copy as T;
}
