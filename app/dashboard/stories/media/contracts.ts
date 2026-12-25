/**
 * Contratos (interfaces) del procesado de medios.
 * Son pequeños a propósito (ISP): cada clase depende solo de lo que usa.
 */

export type ProgressCallback = (percent: number) => void;

/** Da acceso al logo de la marca, cargándolo si hace falta. */
export interface LogoProvider {
    load(): Promise<unknown>;
    getLogo(): HTMLImageElement | null;
}

/** Pinta la marca de agua sobre un fotograma. */
export interface Watermark {
    drawWatermark(ctx: CanvasRenderingContext2D, width: number, height: number): void;
}

/** Anima la cortinilla final. La promesa se resuelve cuando termina. */
export interface Outro {
    playOutro(ctx: CanvasRenderingContext2D, width: number, height: number): Promise<void>;
}

/** Una estrategia de procesado para un tipo de medio. */
export interface MediaProcessor {
    supports(mediaType: string): boolean;
    process(mediaUrl: string, onProgress?: ProgressCallback): Promise<Blob>;
}
