/** Extensión según el tipo real del archivo; `fallback` si el tipo no se reconoce. */
export function extensionFor(mimeType: string, fallback: string): string {
    const base = mimeType.split(';')[0].trim();
    const known: Record<string, string> = {
        'video/mp4': 'mp4',
        'video/webm': 'webm',
        'image/jpeg': 'jpg',
    };
    return known[base] ?? fallback;
}
