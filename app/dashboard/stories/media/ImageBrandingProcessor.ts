import type { MediaProcessor, Watermark } from "./contracts";

/** Única responsabilidad: poner la marca de agua a una imagen. */
export class ImageBrandingProcessor implements MediaProcessor {
    constructor(private readonly watermark: Watermark) {}

    /** Es la opción por defecto: acepta cualquier tipo, así que se registra la última. */
    supports(): boolean {
        return true;
    }

    async process(imageUrl: string): Promise<Blob> {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.src = imageUrl;
        await new Promise((resolve, reject) => {
            img.onload = resolve;
            img.onerror = reject;
        });

        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        if (!ctx) throw new Error("Could not get canvas context");

        ctx.drawImage(img, 0, 0);
        this.watermark.drawWatermark(ctx, canvas.width, canvas.height);

        return new Promise((resolve, reject) => {
            canvas.toBlob((blob) => {
                if (blob) resolve(blob);
                else reject(new Error("Canvas toBlob failed"));
            }, 'image/jpeg', 0.95);
        });
    }
}
