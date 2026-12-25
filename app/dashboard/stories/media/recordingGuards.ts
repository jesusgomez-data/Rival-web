/** Vigilantes de una grabación en tiempo real. Cada función devuelve cómo apagarse. */

/** Llama a `onStall` si pasan `ms` sin que nadie llame a `beat()`. */
export function createStallWatchdog(ms: number, onStall: () => void) {
    let timer: ReturnType<typeof setTimeout>;
    const stop = () => clearTimeout(timer);
    const beat = () => {
        stop();
        timer = setTimeout(onStall, ms);
    };
    beat();
    return { beat, stop };
}

type VisibilitySource = Pick<Document, 'hidden' | 'addEventListener' | 'removeEventListener'>;

/** Pausa mientras la pestaña está oculta (el navegador deja de pintar) y reanuda al volver. */
export function pauseWhileHidden(doc: VisibilitySource, pause: () => void, resume: () => void): () => void {
    const onChange = () => (doc.hidden ? pause() : resume());
    doc.addEventListener('visibilitychange', onChange);
    if (doc.hidden) pause();
    return () => doc.removeEventListener('visibilitychange', onChange);
}
