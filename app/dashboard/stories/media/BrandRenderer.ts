import type { LogoProvider, Outro, Watermark } from "./contracts";

const BRAND_TEXT = "rivalfit.app";

/** Única responsabilidad: el aspecto visual de la marca (marca de agua y cortinilla). */
export class BrandRenderer implements Watermark, Outro {
    constructor(private readonly assets: LogoProvider) {}

    drawWatermark(ctx: CanvasRenderingContext2D, width: number, height: number): void {
        const logo = this.assets.getLogo();
        if (!logo || !logo.complete) return;

        const time = performance.now();
        const corners = [
            { x: 'right', y: 'bottom' },
            { x: 'left', y: 'bottom' },
            { x: 'left', y: 'top' },
            { x: 'right', y: 'top' }
        ];
        const cornerIdx = Math.floor(time / 5000) % corners.length;
        const corner = corners[cornerIdx];

        const cycle = (time % 3000) / 3000;
        const pulse = Math.sin(cycle * Math.PI * 2);
        const alpha = 0.5 + (pulse * 0.1);
        const scale = 0.98 + (pulse * 0.02);

        // Responsive sizing
        const padding = width * 0.04;
        const logoSize = width * 0.04 * scale;
        const fontSize = width * 0.025;
        const boxPaddingH = width * 0.02;
        const boxPaddingV = width * 0.012;

        ctx.font = `italic 900 ${fontSize}px Inter, sans-serif`;
        const textWidth = ctx.measureText(BRAND_TEXT).width;

        const boxWidth = logoSize + textWidth + (boxPaddingH * 3);
        const boxHeight = Math.max(logoSize, fontSize) + (boxPaddingV * 2);

        const x = corner.x === 'right' ? width - boxWidth - padding : padding;
        const y = corner.y === 'bottom' ? height - boxHeight - padding : padding;

        ctx.save();
        ctx.globalAlpha = alpha;

        // Draw Glassmorphic Box
        ctx.fillStyle = "rgba(0, 0, 0, 0.3)";
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 15;
        this.traceRoundedRect(ctx, x, y, boxWidth, boxHeight, 8);
        ctx.fill();

        // Draw Logo
        ctx.drawImage(logo, x + boxPaddingH, y + (boxHeight - logoSize) / 2, logoSize, logoSize);

        // Draw Text
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillText(BRAND_TEXT, x + logoSize + (boxPaddingH * 1.5), y + boxHeight / 2);

        ctx.restore();
    }

    playOutro(ctx: CanvasRenderingContext2D, width: number, height: number): Promise<void> {
        const duration = 3000; // 3 seconds outro
        let previous = performance.now();
        let elapsed = 0;
        const logo = this.assets.getLogo();

        return new Promise((resolve) => {
            const animate = (time: number) => {
                // Tope por fotograma: si la pestaña se oculta, la animación no salta al final.
                elapsed += Math.min(Math.max(time - previous, 0), 100);
                previous = time;
                const progress = Math.min(elapsed / duration, 1);

                // Clear with deep black
                ctx.fillStyle = "#000000";
                ctx.fillRect(0, 0, width, height);

                // Subtle red radial glow
                const gradient = ctx.createRadialGradient(width / 2, height / 2, 0, width / 2, height / 2, width * 0.8);
                gradient.addColorStop(0, "rgba(220, 38, 38, 0.15)");
                gradient.addColorStop(1, "transparent");
                ctx.fillStyle = gradient;
                ctx.fillRect(0, 0, width, height);

                if (logo && logo.complete) {
                    // Logo animation: fade in and slight scale up
                    const logoProgress = Math.min(progress / 0.4, 1);
                    const logoSize = (width * 0.4) * (0.95 + (logoProgress * 0.05));
                    ctx.save();
                    ctx.globalAlpha = logoProgress;
                    ctx.drawImage(logo, (width - logoSize) / 2, (height - logoSize) / 2 - 40, logoSize, logoSize);
                    ctx.restore();
                }

                // Text animation: fade in after logo
                const textAlpha = Math.max(0, (progress - 0.4) / 0.4);
                if (textAlpha > 0) {
                    ctx.save();
                    ctx.globalAlpha = textAlpha;
                    ctx.fillStyle = "#FFFFFF";
                    ctx.font = `italic 900 ${Math.floor(width * 0.08)}px Inter, sans-serif`;
                    ctx.textAlign = "center";
                    ctx.fillText(BRAND_TEXT, width / 2, height / 2 + (width * 0.25));
                    ctx.restore();
                }

                if (progress < 1) {
                    requestAnimationFrame(animate);
                } else {
                    // Final flush
                    setTimeout(resolve, 100);
                }
            };
            requestAnimationFrame(animate);
        });
    }

    private traceRoundedRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.lineTo(x + w - r, y);
        ctx.quadraticCurveTo(x + w, y, x + w, y + r);
        ctx.lineTo(x + w, y + h - r);
        ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
        ctx.lineTo(x + r, y + h);
        ctx.quadraticCurveTo(x, y + h, x, y + h - r);
        ctx.lineTo(x, y + r);
        ctx.quadraticCurveTo(x, y, x + r, y);
        ctx.closePath();
    }
}
