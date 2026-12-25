import { afterEach, describe, expect, it, vi } from 'vitest';
import { BrandRenderer } from '@/app/dashboard/stories/media/BrandRenderer';
import { MediaBrandingService } from '@/app/dashboard/stories/media/MediaBrandingService';
import { MediaDelivery } from '@/app/dashboard/stories/media/MediaDelivery';
import { ImageBrandingProcessor } from '@/app/dashboard/stories/media/ImageBrandingProcessor';
import { VideoBrandingProcessor } from '@/app/dashboard/stories/media/VideoBrandingProcessor';
import type { LogoProvider, MediaProcessor } from '@/app/dashboard/stories/media/contracts';

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

const fakeAssets = (load: () => Promise<unknown> = async () => {}): LogoProvider => ({
    load,
    getLogo: () => null,
});

const fakeProcessor = (accepts: (type: string) => boolean, result: string): MediaProcessor => ({
    supports: accepts,
    process: async () => new Blob([result]),
});

describe('MediaBrandingService', () => {
    const video = fakeProcessor(t => t.includes('video'), 'video');
    const image = fakeProcessor(() => true, 'image');

    it('elige el procesador según el tipo de medio', async () => {
        const service = new MediaBrandingService(fakeAssets(), [video, image]);
        expect(await (await service.process('u', 'video/mp4')).text()).toBe('video');
        expect(await (await service.process('u', 'image')).text()).toBe('image');
    });

    it('procesa igualmente si el logo no carga', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const assets = fakeAssets(async () => { throw new Error('sin logo'); });
        const service = new MediaBrandingService(assets, [image]);
        expect(await (await service.process('u', 'image')).text()).toBe('image');
    });

    it('falla con un mensaje claro si nadie soporta el tipo', async () => {
        const service = new MediaBrandingService(fakeAssets(), [video]);
        await expect(service.process('u', 'audio')).rejects.toThrow('Unsupported media type: audio');
    });
});

describe('reglas de soporte', () => {
    const noop = { drawWatermark: () => {}, playOutro: async () => {} };

    it('el de vídeo solo acepta vídeo y el de imagen es el comodín', () => {
        const video = new VideoBrandingProcessor(noop, noop);
        expect(video.supports('video')).toBe(true);
        expect(video.supports('image')).toBe(false);
        expect(new ImageBrandingProcessor(noop).supports()).toBe(true);
    });
});

describe('BrandRenderer', () => {
    const fakeContext = () => ({
        measureText: () => ({ width: 100 }),
        save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(), closePath: vi.fn(), fill: vi.fn(),
        moveTo: vi.fn(), lineTo: vi.fn(), quadraticCurveTo: vi.fn(),
        drawImage: vi.fn(), fillText: vi.fn(),
    });

    it('no pinta nada si no hay logo', () => {
        const ctx = fakeContext();
        new BrandRenderer(fakeAssets()).drawWatermark(ctx as unknown as CanvasRenderingContext2D, 1000, 500);
        expect(ctx.fillText).not.toHaveBeenCalled();
    });

    it('pinta logo y texto en la esquina inferior derecha al empezar', () => {
        vi.stubGlobal('performance', { now: () => 0 });
        const logo = { complete: true } as HTMLImageElement;
        const ctx = fakeContext();
        new BrandRenderer({ load: async () => {}, getLogo: () => logo })
            .drawWatermark(ctx as unknown as CanvasRenderingContext2D, 1000, 500);

        const [, textX, textY] = ctx.fillText.mock.calls[0];
        expect(ctx.drawImage).toHaveBeenCalledOnce();
        expect(textX).toBeGreaterThan(500);
        expect(textY).toBeGreaterThan(250);
    });
});

describe('MediaDelivery', () => {
    const blob = new Blob(['x'], { type: 'image/jpeg' });

    function stubDownload() {
        const anchor = { click: vi.fn(), href: '', download: '' };
        vi.stubGlobal('document', {
            createElement: () => anchor,
            body: { appendChild: vi.fn(), removeChild: vi.fn() },
        });
        return anchor;
    }

    const abort = Object.assign(new Error('cancelado'), { name: 'AbortError' });

    it('comparte y no descarga cuando el dispositivo lo permite', async () => {
        const anchor = stubDownload();
        const share = vi.fn(async () => {});
        vi.stubGlobal('navigator', { share, canShare: () => true });
        await new MediaDelivery().deliver(blob, 'a.jpg');
        expect(share).toHaveBeenCalledOnce();
        expect(anchor.click).not.toHaveBeenCalled();
    });

    it('no descarga si el usuario cancela el menú de compartir', async () => {
        const anchor = stubDownload();
        vi.stubGlobal('navigator', { share: async () => { throw abort; }, canShare: () => true });
        await new MediaDelivery().deliver(blob, 'a.jpg');
        expect(anchor.click).not.toHaveBeenCalled();
    });

    it('descarga cuando no se puede compartir', async () => {
        const anchor = stubDownload();
        vi.stubGlobal('navigator', {});
        await new MediaDelivery().deliver(blob, 'a.jpg');
        expect(anchor.click).toHaveBeenCalledOnce();
        expect(anchor.download).toBe('a.jpg');
    });
});
