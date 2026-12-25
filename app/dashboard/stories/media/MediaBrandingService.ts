import type { LogoProvider, MediaProcessor, ProgressCallback } from "./contracts";

/** Coordina: carga la marca y delega en el primer procesador que soporte el tipo. */
export class MediaBrandingService {
    constructor(
        private readonly assets: LogoProvider,
        private readonly processors: MediaProcessor[]
    ) {}

    async process(mediaUrl: string, mediaType: string, onProgress?: ProgressCallback): Promise<Blob> {
        // Si el logo falla seguimos: es mejor entregar el archivo sin marca que no entregarlo.
        await this.assets.load().catch(err => console.error("Assets load failed", err));

        const processor = this.processors.find(p => p.supports(mediaType));
        if (!processor) throw new Error(`Unsupported media type: ${mediaType}`);

        return processor.process(mediaUrl, onProgress);
    }
}
