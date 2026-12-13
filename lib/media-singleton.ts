/**
 * Global Media Singleton — guarantees ONLY ONE <video> or <audio> element
 * can play at any time across the entire RivalFit app (Feed, Stories, Reels, Gallery).
 */
export function pauseAllMedia(except?: HTMLMediaElement | null) {
    if (typeof document === 'undefined') return;
    document.querySelectorAll('video, audio').forEach((node) => {
        const el = node as HTMLMediaElement;
        if (except && el === except) return;
        try {
            if (!el.paused) {
                el.pause();
            }
        } catch {
            // ignore
        }
    });
}
