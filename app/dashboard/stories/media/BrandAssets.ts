import type { LogoProvider } from "./contracts";

/** Única responsabilidad: cargar y cachear los recursos de marca (fuente y logo). */
export class BrandAssets implements LogoProvider {
    private logoImage: HTMLImageElement | null = null;

    constructor(private readonly logoUrl: string = "/logo_transparent.svg") {}

    async load(): Promise<HTMLImageElement> {
        // Wait for font
        try {
            if (document.fonts) {
                await document.fonts.load('900 12px Inter');
            }
        } catch (e) {
            console.warn("Font loading failed", e);
        }

        if (this.logoImage && this.logoImage.complete) return this.logoImage;

        return new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = "anonymous";
            img.src = this.logoUrl;
            img.onload = () => {
                this.logoImage = img;
                resolve(img);
            };
            img.onerror = () => reject(new Error("Failed to load logo"));
        });
    }

    getLogo(): HTMLImageElement | null {
        return this.logoImage;
    }
}
