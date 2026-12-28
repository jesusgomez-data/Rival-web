// Destino al que volver tras iniciar sesión (`?next=`). Lo escribe quien
// construye el enlace, así que solo se aceptan rutas de la propia web:
// cualquier otra cosa sería una redirección abierta.
const BASE = 'https://internal.invalid'

export function safeNextPath(raw: string | null | undefined): string | null {
    if (!raw?.startsWith('/')) return null

    // El parser de URL resuelve igual que el navegador `//host`, `/\host` y
    // los saltos de línea intercalados, que una comprobación de texto no ve.
    const url = new URL(raw, BASE)
    if (url.origin !== BASE || url.pathname.startsWith('//')) return null

    return url.pathname + url.search + url.hash
}
