/** Única responsabilidad: entregar un archivo al usuario (compartir o descargar). */
export class MediaDelivery {
    async deliver(blob: Blob, filename: string): Promise<void> {
        console.log(`[VideoProcessor] Initiating download/share for ${filename} (${blob.type}, ${blob.size} bytes)`);

        if (await this.tryShare(blob, filename)) return;
        this.download(blob, filename);
    }

    /** true si no hay que hacer nada más: se compartió o el usuario canceló. */
    private async tryShare(blob: Blob, filename: string): Promise<boolean> {
        try {
            const file = new File([blob], filename, { type: blob.type });
            const canShare = !!navigator.share && (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] }));
            if (!canShare) return false;

            await navigator.share({
                files: [file],
                title: 'Rival Fit',
                text: 'Mira mi entrenamiento en Rival Fit #RivalFit'
            });
            return true;
        } catch (err) {
            if ((err as Error).name === 'AbortError') return true;
            console.error("[VideoProcessor] Share failed, falling back to download", err);
            return false;
        }
    }

    private download(blob: Blob, filename: string): void {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 2000);
    }
}
