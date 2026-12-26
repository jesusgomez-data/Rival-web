// Límites y utilidades compartidos entre Rival Command y sus server actions.

export const OFFICIAL_MAX_FILES = 10;
export const OFFICIAL_MAX_VIDEO_SECONDS = 60; // mismo límite que CreatePost
export const OFFICIAL_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'mp4', 'mov', 'webm', 'm4v'];

// media_url es una URL suelta o, en carruseles, un array JSON de URLs
export function getMediaUrls(mediaUrl: string | null): string[] {
    if (!mediaUrl) return [];
    if (!mediaUrl.startsWith('[')) return mediaUrl.startsWith('http') ? [mediaUrl] : [];
    try {
        const parsed = JSON.parse(mediaUrl);
        return Array.isArray(parsed) ? parsed.filter((url) => typeof url === 'string') : [];
    } catch {
        return [];
    }
}
