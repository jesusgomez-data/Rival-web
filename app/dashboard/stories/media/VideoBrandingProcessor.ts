import type { MediaProcessor, Outro, ProgressCallback, Watermark } from "./contracts";
import { createStallWatchdog, pauseWhileHidden } from "./recordingGuards";

const MIME_TYPES = [
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4'
];

/** Tiempo máximo sin avanzar antes de dar la grabación por colgada. */
const STALL_LIMIT_MS = 30_000;

/** Única responsabilidad: regrabar un vídeo con marca de agua y cortinilla. */
export class VideoBrandingProcessor implements MediaProcessor {
    constructor(
        private readonly watermark: Watermark,
        private readonly outro: Outro
    ) {}

    supports(mediaType: string): boolean {
        return mediaType.includes('video');
    }

    async process(videoUrl: string, onProgress?: ProgressCallback): Promise<Blob> {
        console.log("[VideoProcessor] Pre-fetching video for CORS bypass...");
        let finalUrl = videoUrl;
        let isLocalBlob = false;

        try {
            const res = await fetch(videoUrl);
            const blob = await res.blob();
            finalUrl = URL.createObjectURL(blob);
            isLocalBlob = true;
        } catch (e) {
            console.warn("[VideoProcessor] Pre-fetch failed, attempting direct capture...", e);
        }

        // Cada recurso apunta aquí cómo liberarse; se ejecuta acabe bien o mal.
        const cleanups: Array<() => void> = [];
        if (isLocalBlob) cleanups.push(() => URL.revokeObjectURL(finalUrl));

        try {
            return await this.record(finalUrl, cleanups, onProgress);
        } finally {
            cleanups.reverse().forEach(cleanup => cleanup());
        }
    }

    private async record(
        videoSrc: string,
        cleanups: Array<() => void>,
        onProgress?: ProgressCallback
    ): Promise<Blob> {
        const video = document.createElement('video');
        video.crossOrigin = "anonymous";
        video.src = videoSrc;
        video.muted = true;
        video.playsInline = true;
        video.preload = "auto";
        video.style.position = 'fixed';
        video.style.top = '-9999px';
        video.style.left = '-9999px';
        video.style.visibility = 'hidden';
        document.body.appendChild(video);
        cleanups.push(() => video.remove());

        // Step 1: Wait for metadata with timeout
        await new Promise<void>((resolve, reject) => {
            const timeout = setTimeout(() => reject(new Error("Video loading timeout")), 15000);
            video.onloadedmetadata = () => {
                clearTimeout(timeout);
                resolve();
            };
            video.onerror = () => {
                clearTimeout(timeout);
                reject(new Error("Video source error"));
            };
            if (video.readyState >= 1) {
                clearTimeout(timeout);
                resolve();
            }
        });

        const canvas = document.createElement('canvas');
        // Optimization: Cap at 720p for processing stability
        const MAX_WIDTH = 1280;
        const targetWidth = video.videoWidth > MAX_WIDTH ? MAX_WIDTH : video.videoWidth;
        const targetHeight = (video.videoHeight / video.videoWidth) * targetWidth;
        canvas.width = targetWidth;
        canvas.height = targetHeight;

        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) throw new Error("Could not get canvas context");

        // Step 2: Set up AudioContext for precise capture
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        cleanups.push(() => { audioContext.close(); });

        // Ensure destination is created before source
        const destination = audioContext.createMediaStreamDestination();
        const source = audioContext.createMediaElementSource(video);

        // Connect to destination stream for recording
        source.connect(destination);

        // Connect to a GainNode with 0 volume to keep it physically silent during processing but "active"
        const silentGain = audioContext.createGain();
        silentGain.gain.value = 0;
        source.connect(silentGain);
        silentGain.connect(audioContext.destination);

        // Force resume AudioContext
        if (audioContext.state === 'suspended') {
            await audioContext.resume();
        }

        // Step 3: Combine Canvas and Audio streams
        const canvasStream = canvas.captureStream(25);

        // Combine tracks into a new MediaStream
        const combinedStream = new MediaStream();
        canvasStream.getVideoTracks().forEach(track => combinedStream.addTrack(track));

        // Get audio tracks from destination
        const audioTracks = destination.stream.getAudioTracks();
        console.log(`[VideoProcessor] Audio tracks found: ${audioTracks.length}`);
        audioTracks.forEach(track => combinedStream.addTrack(track));

        const supportedType = this.getSupportedMimeType();
        const chunks: Blob[] = [];
        const recorder = new MediaRecorder(combinedStream, {
            mimeType: supportedType,
            videoBitsPerSecond: 4000000 // Slightly lower for guaranteed stability
        });

        recorder.ondataavailable = (e) => {
            if (e.data.size > 0) chunks.push(e.data);
        };

        const stopRecorder = () => {
            if (recorder.state !== 'inactive') recorder.stop();
        };

        return new Promise<Blob>((resolve, reject) => {
            let isOutroStarted = false;
            let processActive = true;
            let lastTime = 0;

            const fail = (error: unknown) => {
                if (!processActive) return;
                processActive = false;
                stopRecorder();
                reject(error);
            };

            const watchdog = createStallWatchdog(STALL_LIMIT_MS, () =>
                fail(new Error("Video processing stalled (30s without progress)"))
            );
            cleanups.push(watchdog.stop);

            recorder.onstop = () => {
                // El tipo real lo dice la grabadora (importa si no pedimos ninguno).
                resolve(new Blob(chunks, { type: recorder.mimeType || supportedType }));
            };

            const drawLoop = () => {
                if (!processActive) return;

                if (video.ended || (video.currentTime >= video.duration - 0.1)) {
                    if (!isOutroStarted) {
                        isOutroStarted = true;
                        watchdog.beat();
                        this.outro.playOutro(ctx, canvas.width, canvas.height).then(stopRecorder);
                    }
                    return;
                }

                if (video.currentTime > lastTime) {
                    lastTime = video.currentTime;
                    watchdog.beat();
                }

                // Smooth frame drawing
                ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                this.watermark.drawWatermark(ctx, canvas.width, canvas.height);

                // Report progress
                if (onProgress && video.duration) {
                    const percent = Math.min(99, (video.currentTime / video.duration) * 100);
                    onProgress(percent);
                }

                requestAnimationFrame(drawLoop);
            };

            const pause = () => {
                watchdog.stop();
                video.pause();
                if (recorder.state === 'recording') recorder.pause();
            };

            const resume = () => {
                watchdog.beat();
                if (recorder.state === 'paused') recorder.resume();
                // play() sobre un vídeo terminado lo reiniciaría
                if (!video.ended && !isOutroStarted) video.play().catch(fail);
            };

            const start = async () => {
                // Ensure everything is ready
                video.currentTime = 0;
                video.muted = false;
                video.volume = 1.0;

                if (audioContext.state === 'suspended') await audioContext.resume();

                // Small delay to let audio tracks "warm up"
                await new Promise(r => setTimeout(r, 200));

                recorder.start(200); // 200ms blocks
                await video.play();
                if (!processActive) return; // ya falló: no registrar nada más
                cleanups.push(pauseWhileHidden(document, pause, resume));
                requestAnimationFrame(drawLoop);
            };

            start().catch(err => {
                console.error("Video processing failed", err);
                fail(err);
            });
        });
    }

    private getSupportedMimeType(): string {
        for (const type of MIME_TYPES) {
            if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(type)) {
                console.log(`[VideoProcessor] Using MimeType: ${type}`);
                return type;
            }
        }
        return '';
    }
}
