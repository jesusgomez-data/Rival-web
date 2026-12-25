/**
 * Un bloque por cada bug del procesado de medios.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ImageBrandingProcessor } from '@/app/dashboard/stories/media/ImageBrandingProcessor';
import { VideoBrandingProcessor } from '@/app/dashboard/stories/media/VideoBrandingProcessor';
import { extensionFor } from '@/app/dashboard/stories/media/fileExtension';
import { createStallWatchdog, pauseWhileHidden } from '@/app/dashboard/stories/media/recordingGuards';

const noop = { drawWatermark: () => {}, playOutro: async () => {} };

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe('bug 1: los vídeos largos agotaban un límite fijo de 90 s', () => {
    beforeEach(() => { vi.useFakeTimers(); });

    it('no salta mientras haya avance, dure lo que dure', () => {
        const onStall = vi.fn();
        const watchdog = createStallWatchdog(30_000, onStall);
        for (let i = 0; i < 20; i++) {
            vi.advanceTimersByTime(20_000); // 400 s en total
            watchdog.beat();
        }
        expect(onStall).not.toHaveBeenCalled();
        watchdog.stop();
    });

    it('salta si no hay avance', () => {
        const onStall = vi.fn();
        createStallWatchdog(30_000, onStall);
        vi.advanceTimersByTime(30_000);
        expect(onStall).toHaveBeenCalledOnce();
    });
});

describe('bug 2: la extensión no coincidía con el contenido', () => {
    it('la deduce del tipo real del archivo', () => {
        expect(extensionFor('video/webm;codecs=vp8,opus', 'mp4')).toBe('webm');
        expect(extensionFor('video/mp4;codecs=avc1,mp4a.40.2', 'mp4')).toBe('mp4');
        expect(extensionFor('image/jpeg', 'jpg')).toBe('jpg');
        expect(extensionFor('', 'mp4')).toBe('mp4');
    });
});

describe('bug 3: espera infinita si toBlob falla', () => {
    it('rechaza la promesa', async () => {
        vi.stubGlobal('Image', class {
            naturalWidth = 10;
            naturalHeight = 10;
            onload: () => void = () => {};
            set src(_: string) { queueMicrotask(() => this.onload()); }
        });
        vi.stubGlobal('document', {
            createElement: () => ({
                getContext: () => ({ drawImage: () => {} }),
                toBlob: (callback: (b: Blob | null) => void) => setTimeout(() => callback(null)),
            }),
        });

        await expect(new ImageBrandingProcessor(noop).process('u')).rejects.toThrow('toBlob');
    }, 1000);
});

describe('bug 4: fugas cuando el vídeo falla', () => {
    it('quita el <video> y libera la URL temporal', async () => {
        const video = {
            style: {}, readyState: 0, remove: vi.fn(),
            onerror: null as null | (() => void),
        };
        vi.stubGlobal('document', {
            createElement: () => video,
            body: { appendChild: () => queueMicrotask(() => video.onerror?.()) },
        });
        vi.stubGlobal('fetch', async () => ({ blob: async () => new Blob(['roto']) }));
        const revoke = vi.spyOn(URL, 'revokeObjectURL');
        vi.spyOn(console, 'log').mockImplementation(() => {});

        await expect(new VideoBrandingProcessor(noop, noop).process('u')).rejects.toThrow('Video source error');
        expect(video.remove).toHaveBeenCalledOnce();
        expect(revoke).toHaveBeenCalledOnce();
    });
});

describe('bug 5: la grabación seguía con la pestaña oculta', () => {
    function fakeDocument() {
        const target = new EventTarget() as EventTarget & { hidden: boolean };
        target.hidden = false;
        return target;
    }

    const setHidden = (doc: ReturnType<typeof fakeDocument>, hidden: boolean) => {
        doc.hidden = hidden;
        doc.dispatchEvent(new Event('visibilitychange'));
    };

    it('pausa al ocultar, reanuda al volver y deja de escuchar al terminar', () => {
        const doc = fakeDocument();
        const pause = vi.fn();
        const resume = vi.fn();
        const stop = pauseWhileHidden(doc, pause, resume);

        setHidden(doc, true);
        setHidden(doc, false);
        expect(pause).toHaveBeenCalledOnce();
        expect(resume).toHaveBeenCalledOnce();

        stop();
        setHidden(doc, true);
        expect(pause).toHaveBeenCalledOnce();
    });

    it('pausa enseguida si ya estaba oculta', () => {
        const doc = fakeDocument();
        doc.hidden = true;
        const pause = vi.fn();
        pauseWhileHidden(doc, pause, vi.fn());
        expect(pause).toHaveBeenCalledOnce();
    });
});
