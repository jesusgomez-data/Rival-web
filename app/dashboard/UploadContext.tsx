"use client";

import React, { createContext, useContext, useState, useCallback } from 'react';
import { createClient } from '@/utils/supabase/client';
import { createUserPost, createPRPost, createWodPost } from './explore/actions';
import { Loader2, CheckCircle2, XCircle, Clock, ChevronDown, ChevronUp } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import PRCelebrationModal from './training/session/PRCelebrationModal';
import { transcodeToMp4 } from '@/lib/video-transcode';
const VIDEO_EXTENSIONS = ['mp4', 'mov', 'webm', 'ogg', 'm4v', 'hevc', '3gp', 'mkv', 'avi'];

/**
 * Guarantees a universally playable 8-bit H.264/AAC MP4 URL:
 * 1) Tries fast server-side FFmpeg (`/api/transcode`, ~3-6s at 720p/30fps ultrafast)
 * 2) If server transcode fails or times out, falls back to client-side FFmpeg.wasm
 *    (`transcodeToMp4`) and uploads the resulting `_h264.mp4` directly to Supabase.
 */
async function ensureUniversalMp4(
    supabase: ReturnType<typeof createClient>,
    originalFile: File,
    storagePath: string,
    bucket: string,
    onProgress?: (pct: number) => void
): Promise<{ path: string; url: string } | null> {
    // 1. Server-side transcode (primary)
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 58_000);
        const res = await fetch('/api/transcode', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ storagePath, bucket }),
            signal: controller.signal,
        });
        clearTimeout(timer);

        if (res.ok) {
            const json = await res.json();
            if (json?.url && json?.path) {
                return { path: json.path, url: json.url };
            }
        } else {
            const errText = await res.text().catch(() => '');
            console.warn('[ensureUniversalMp4] Server transcode failed:', res.status, errText);
        }
    } catch (err) {
        console.warn('[ensureUniversalMp4] Server transcode error/timeout, falling back to browser FFmpeg:', err);
    }

    // 2. Client-side FFmpeg.wasm fallback (guarantees playback even if Vercel times out)
    try {
        const transcoded = await transcodeToMp4(originalFile, onProgress);
        if (transcoded && transcoded !== originalFile && transcoded.size > 1024) {
            const baseWithoutExt = storagePath.replace(/\.[^.]+$/, '').replace(/_h264$/, '');
            const newPath = `${baseWithoutExt}_h264.mp4`;
            const { error: upErr } = await supabase.storage
                .from(bucket)
                .upload(newPath, transcoded, {
                    contentType: 'video/mp4',
                    cacheControl: '31536000',
                    upsert: true,
                });
            if (!upErr) {
                if (newPath !== storagePath) {
                    await supabase.storage.from(bucket).remove([storagePath]).catch(() => {});
                }
                const { data: { publicUrl } } = supabase.storage.from(bucket).getPublicUrl(newPath);
                return { path: newPath, url: publicUrl };
            }
        }
    } catch (err) {
        console.error('[ensureUniversalMp4] Client FFmpeg fallback failed:', err);
    }

    return null;
}

interface UploadTask {
    id: string;
    progress: number;
    status: 'uploading' | 'processing' | 'completed' | 'error';
    error?: string;
    caption: string;
    preview?: string;
    previewIsVideo?: boolean;
    type: 'standard' | 'pr' | 'wod';
    minimized?: boolean;
}

interface UploadContextType {
    startUpload: (data: any) => void;
    startStoryUpload: (data: any) => void;
    cancelUpload: (id: string) => void;
    activeUploads: UploadTask[];
}

const UploadContext = createContext<UploadContextType | undefined>(undefined);

// ── Robustez de subidas ─────────────────────────────────────────
const MAX_FILE_MB = 200;
const UPLOAD_TIMEOUT_MS = 180_000; // 3 min por intento: nunca dejar el spinner colgado

async function withTimeout<T>(promise: PromiseLike<T>, ms: number, label: string): Promise<T> {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const timeout = new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${label} tardó demasiado. Comprueba tu conexión e inténtalo de nuevo.`)), ms);
    });
    try {
        return await Promise.race([promise, timeout]);
    } finally {
        if (timer) clearTimeout(timer);
    }
}

function fileTooBigError(file: File): string | null {
    if (file.size > MAX_FILE_MB * 1024 * 1024) {
        const sizeMb = Math.round(file.size / (1024 * 1024));
        return `El archivo pesa ${sizeMb} MB (máx. ${MAX_FILE_MB} MB). Recorta el vídeo o bájale la calidad e inténtalo de nuevo.`;
    }
    return null;
}

// ¿Formato de vídeo incompatible con iOS/Safari? (.MOV/HEVC de iPhone, .WebM de Chrome/Android)
// WebM nunca se reproduce en Safari/iOS bajo ninguna circunstancia.
function needsTranscode(file: File): boolean {
    const name = (file.name || '').toLowerCase();
    const type = (file.type || '').toLowerCase();
    const isVideoFile = type.startsWith('video/') || /\.(mov|m4v|hevc|3gp|webm)$/.test(name);
    if (!isVideoFile) return false;
    return type.includes('quicktime') || type.includes('webm') || /\.(mov|m4v|hevc|3gp|webm)$/.test(name);
}

function isWebM(file: File): boolean {
    const type = (file.type || '').toLowerCase();
    const name = (file.name || '').toLowerCase();
    return type.includes('webm') || name.endsWith('.webm');
}

// Máx. duración que re-codificamos en el dispositivo (más allá, subimos el original)
const MAX_TRANSCODE_SECONDS = 300;

function getVideoDuration(file: File): Promise<number> {
    return new Promise((resolve) => {
        const v = document.createElement('video');
        v.preload = 'metadata';
        v.onloadedmetadata = () => {
            const d = v.duration;
            URL.revokeObjectURL(v.src);
            resolve(isFinite(d) && d > 0 ? d : 0);
        };
        v.onerror = () => resolve(0);
        v.src = URL.createObjectURL(file);
    });
}

export function UploadProvider({ children }: { children: React.ReactNode }) {
    const [uploads, setUploads] = useState<UploadTask[]>([]);
    const [celebrationPRs, setCelebrationPRs] = useState<any[]>([]);
    const [celebrationUser, setCelebrationUser] = useState<string>("");
    const supabase = createClient();

    // La subida vive solo en memoria de esta pestaña: si el usuario cierra o
    // recarga la app mientras hay una tarea en curso, se pierde sin avisar
    // (por eso "si salgo de la app no se carga nada"). No podemos sobrevivir
    // a que la app se cierre del todo, pero sí podemos avisar antes de que
    // ocurra en el navegador.
    React.useEffect(() => {
        const hasActiveUpload = uploads.some(u => u.status === 'uploading' || u.status === 'processing');
        if (!hasActiveUpload) return;
        const handler = (e: BeforeUnloadEvent) => {
            e.preventDefault();
            e.returnValue = '';
        };
        window.addEventListener('beforeunload', handler);
        return () => window.removeEventListener('beforeunload', handler);
    }, [uploads]);

    const startUpload = useCallback(async (data: {
        content: string;
        file: File | null;
        postType: 'standard' | 'pr' | 'wod';
        exercise?: string;
        weight?: string;
        sport?: string;
        totalTime?: string;
        scoreType?: string;
        scoreLabel?: string;
        selectedTrack?: any;
        currentUser: any;
        preview?: string;
        wodData?: any;
        scheduledFor?: string;
        coverFile?: File | null;
    }) => {
        const id = Math.random().toString(36).substring(7);
        const newTask: UploadTask = {
            id,
            progress: 0,
            status: 'uploading',
            caption: data.content || `${data.exercise}: ${data.weight}kg`,
            preview: data.preview,
            previewIsVideo: data.file?.type?.startsWith('video/') || false,
            type: data.postType
        };

        setUploads(prev => [newTask, ...prev]);

        // Guardia de tamaño: error claro inmediato en vez de subida eterna
        if (data.file) {
            const sizeError = fileTooBigError(data.file);
            if (sizeError) {
                setUploads(prev => prev.map(u => u.id === id ? { ...u, status: 'error', error: sizeError } : u));
                return;
            }
        }

        try {
            let mediaUrl = null;
            let mediaType = null;

            if (data.file) {
                const file = data.file;
                const isVideoFile = file.type.startsWith('video/') || VIDEO_EXTENSIONS.some(e => file.name.toLowerCase().endsWith(`.${e}`));
                const origExt = (file.name.split('.').pop() || '').toLowerCase();
                const fileExt = origExt || (isVideoFile ? 'mov' : 'jpg');
                const userId = data.currentUser?.id || 'anon';
                const fileName = `${userId}/${Date.now()}.${fileExt}`;
                const mimeType = file.type || (isVideoFile ? 'video/mp4' : 'image/jpeg');

                // Upload original file
                let uploadData = null;
                let uploadError = null;
                let attempts = 0;
                const maxAttempts = 3;

                while (attempts < maxAttempts && !uploadData) {
                    attempts++;
                    try {
                        const result = await withTimeout<{ data: any; error: any }>(
                            supabase.storage
                                .from('posts')
                                .upload(fileName, file, {
                                    cacheControl: '3600',
                                    upsert: true,
                                    contentType: mimeType,
                                    duplex: 'half'
                                } as any),
                            UPLOAD_TIMEOUT_MS,
                            'La subida del archivo'
                        );

                        if (result.error) throw result.error;
                        uploadData = result.data;
                    } catch (err: any) {
                        uploadError = err;
                        if (attempts < maxAttempts) {
                            await new Promise(r => setTimeout(r, 1000 * Math.pow(2, attempts - 1)));
                        }
                    }
                }

                if (!uploadData && uploadError) throw uploadError;

                let finalFileName = fileName;
                mediaType = isVideoFile ? 'video' : 'image';

                // Transcode to universal H.264/AAC MP4 (server-side first, browser FFmpeg.wasm fallback)
                if (isVideoFile) {
                    setUploads(prev => prev.map(u => u.id === id ? { ...u, status: 'processing', caption: 'Optimizando vídeo...', progress: 50 } : u));
                    setTimeout(() => setUploads(prev => prev.map(u => u.id === id && (u.status === 'processing' || u.status === 'uploading') ? { ...u, minimized: true } : u)), 6000);
                    const transcoded = await ensureUniversalMp4(supabase, file, fileName, 'posts', (pct) => {
                        setUploads(prev => prev.map(u => u.id === id ? { ...u, progress: Math.max(50, Math.min(85, Math.round(50 + pct * 0.35))) } : u));
                    });
                    if (transcoded) {
                        finalFileName = transcoded.path;
                        mediaUrl = transcoded.url;
                    }
                }

                if (!mediaUrl) {
                    const { data: { publicUrl } } = supabase.storage.from('posts').getPublicUrl(finalFileName);
                    mediaUrl = publicUrl;
                }

                setUploads(prev => prev.map(u => u.id === id ? { ...u, progress: 60, status: 'processing' } : u));
            }

            // Upload cover/thumbnail if provided
            let thumbnailUrl: string | null = null;
            if (data.coverFile) {
                const coverExt = data.coverFile.name.split('.').pop() || 'jpg';
                const userId = data.currentUser?.id || 'anon';
                const coverFileName = `${userId}/cover_${Date.now()}.${coverExt}`;
                const { error: coverError } = await supabase.storage
                    .from('posts')
                    .upload(coverFileName, data.coverFile, { cacheControl: '3600', upsert: true });
                if (!coverError) {
                    const { data: { publicUrl: coverUrl } } = supabase.storage.from('posts').getPublicUrl(coverFileName);
                    thumbnailUrl = coverUrl;
                }
            }

            const formData = new FormData();
            if (data.scheduledFor) {
                formData.append("scheduled_for", data.scheduledFor);
            }
            if (data.selectedTrack) {
                formData.append("music_url", data.selectedTrack.url);
                formData.append("music_title", data.selectedTrack.title);
                formData.append("music_artist", data.selectedTrack.artist);
            }

            let res: any;
            if (data.postType === 'pr') {
                formData.append("exercise", data.exercise || '');
                formData.append("weight", data.weight || '');
                formData.append("sport", data.sport || '');
                if (mediaUrl) formData.append("media_url", mediaUrl);
                else if (data.file) formData.append("media", data.file);
                res = await createPRPost(formData);
            } else if (data.postType === 'wod') {
                formData.append("content", data.content);
                if (data.wodData) {
                    formData.append("wod_data", JSON.stringify({ ...data.wodData, media_url: mediaUrl }));
                }
                res = await createWodPost(formData);
            } else {
                formData.append("content", data.content);
                if (mediaUrl) {
                    formData.append("media_url", mediaUrl);
                    formData.append("media_type", mediaType!);
                } else if (data.file) {
                    formData.append("media", data.file);
                }
                if (thumbnailUrl) formData.append("thumbnail_url", thumbnailUrl);
                res = await createUserPost(formData);
            }

            if (res?.error) throw new Error(res.error);
            setUploads(prev => prev.map(u => u.id === id ? { ...u, status: 'completed', progress: 100 } : u));
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('feed-post-created'));
            }
            if (data.postType === 'pr' && res?.prDetails && res.prDetails.isNewPR) {
                setCelebrationPRs([res.prDetails]);
                setCelebrationUser(res.prDetails.userName || data.currentUser?.username || data.currentUser?.full_name || data.currentUser?.email?.split('@')[0] || "Atleta");
            }
            setTimeout(() => setUploads(prev => prev.filter(u => u.id !== id)), 5000);

        } catch (error: any) {
            console.error("Background upload failed:", error);
            setUploads(prev => prev.map(u => u.id === id ? { ...u, status: 'error', error: error.message || "Error" } : u));
        }
    }, [supabase]);

    const startStoryUpload = useCallback(async (data: {
        file: File | null;
        trimRange?: { start: number, end: number };
        overlays: any[];
        selectedTrack?: any;
        currentUser: any;
        previewUrl?: string;
    }) => {
        const id = `story_${Math.random().toString(36).substring(7)}`;
        const newTask: UploadTask = {
            id,
            progress: 0,
            status: 'processing',
            caption: 'Publicando Historia...',
            preview: data.previewUrl,
            previewIsVideo: data.file?.type?.startsWith('video/') || false,
            type: 'standard'
        };

        setUploads(prev => [newTask, ...prev]);

        try {
            let finalFile = data.file;

            // 1. Background Trimming if needed
            if (data.file && data.file.type.startsWith('video/') && data.trimRange) {
                setUploads(prev => prev.map(u => u.id === id ? { ...u, caption: 'Recortando video...' } : u));
                finalFile = await trimVideoInBackground(data.file, data.trimRange, (progress) => {
                    setUploads(prev => prev.map(u => u.id === id ? { ...u, progress: progress * 0.5 } : u));
                });
                if (finalFile && isWebM(finalFile)) {
                    setUploads(prev => prev.map(u => u.id === id ? {
                        ...u,
                        status: 'error',
                        error: 'El formato WebM no es compatible con iOS. Por favor, convierte el video a MP4 antes de subirlo.'
                    } : u));
                    return;
                }
            }

            // 2. Upload to Storage
            setUploads(prev => prev.map(u => u.id === id ? { ...u, progress: 50, status: 'uploading', caption: 'Subiendo historia...' } : u));

            if (!finalFile) throw new Error("No se pudo procesar el archivo multimedia.");

            const storySizeError = fileTooBigError(finalFile);
            if (storySizeError) throw new Error(storySizeError);

            const fileExt = finalFile.name?.split('.').pop()?.toLowerCase() || 'mp4';
            const userId = data.currentUser?.id || 'anonymous';
            const fileName = `${userId}/story_${Date.now()}.${fileExt}`;

            const isStoryVideo = finalFile.type.startsWith('video/') || VIDEO_EXTENSIONS.some(e => finalFile.name.toLowerCase().endsWith(`.${e}`));
            const storyMimeType = finalFile.type || (isStoryVideo ? 'video/mp4' : 'image/jpeg');

            const { error: uploadError } = await withTimeout<{ data: any; error: any }>(
                supabase.storage.from('posts').upload(fileName, finalFile, {
                    cacheControl: '3600',
                    upsert: true,
                    contentType: storyMimeType,
                }),
                UPLOAD_TIMEOUT_MS,
                'La subida de la historia'
            );
            if (uploadError) throw uploadError;

            let storyPublicUrl = supabase.storage.from('posts').getPublicUrl(fileName).data.publicUrl;

            // Transcode story video to universal H.264/AAC MP4 (server-side first, browser FFmpeg.wasm fallback)
            if (isStoryVideo) {
                setUploads(prev => prev.map(u => u.id === id ? { ...u, status: 'processing', caption: 'Optimizando vídeo...', progress: 55 } : u));
                setTimeout(() => setUploads(prev => prev.map(u => u.id === id && (u.status === 'processing' || u.status === 'uploading') ? { ...u, minimized: true } : u)), 6000);
                const transcoded = await ensureUniversalMp4(supabase, finalFile, fileName, 'posts', (pct) => {
                    setUploads(prev => prev.map(u => u.id === id ? { ...u, progress: Math.max(55, Math.min(88, Math.round(55 + pct * 0.33))) } : u));
                });
                if (transcoded) {
                    storyPublicUrl = transcoded.url;
                }
            }

            const publicUrl = storyPublicUrl;

            // 3. Save to DB
            setUploads(prev => prev.map(u => u.id === id ? { ...u, progress: 90, status: 'processing', caption: 'Finalizando...' } : u));

            const metadata = {
                overlays: data.overlays,
                music: data.selectedTrack ? {
                    url: data.selectedTrack.url,
                    title: data.selectedTrack.title,
                    artist: data.selectedTrack.artist
                } : null
            };

            const { error: dbError } = await supabase.from('stories').insert({
                user_id: data.currentUser.id,
                media_url: publicUrl,
                media_type: isStoryVideo ? 'video' : 'image',
                duration_seconds: 30,
                expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
                metadata: metadata,
                music_url: data.selectedTrack?.url || null,
                music_title: data.selectedTrack?.title || null,
                music_artist: data.selectedTrack?.artist || null
            });

            if (dbError) throw dbError;

            setUploads(prev => prev.map(u => u.id === id ? { ...u, status: 'completed', progress: 100, caption: '¡Historia subida!' } : u));
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('story-created'));
            }
            setTimeout(() => setUploads(prev => prev.filter(u => u.id !== id)), 5000);

        } catch (error: any) {
            console.error("Story background task failed:", error);
            setUploads(prev => prev.map(u => u.id === id ? { ...u, status: 'error', error: error.message } : u));
        }
    }, [supabase]);

    const trimVideoInBackground = async (file: File, range: { start: number, end: number }, onProgress: (p: number) => void): Promise<File> => {
        return new Promise(async (resolve, reject) => {
            try {
                const video = document.createElement('video');
                video.src = URL.createObjectURL(file);
                video.muted = false;
                video.volume = 1;
                video.playsInline = true;

                await new Promise(r => video.onloadedmetadata = r);

                // Limitar la resolución de recodificación: dibujar+codificar 4K en
                // tiempo real vía canvas satura la CPU en gama media/baja y el
                // MediaRecorder acaba escribiendo timestamps erróneos → cámara lenta.
                // Bajando a máx. 1080px en el lado largo el dispositivo puede seguir
                // el ritmo real y evita ese desfase.
                const MAX_DIMENSION = 1080;
                const srcW = video.videoWidth;
                const srcH = video.videoHeight;
                const scale = Math.min(1, MAX_DIMENSION / Math.max(srcW, srcH));
                const outW = Math.round(srcW * scale / 2) * 2; // par, requerido por muchos codecs
                const outH = Math.round(srcH * scale / 2) * 2;

                const canvas = document.createElement('canvas');
                canvas.width = outW;
                canvas.height = outH;
                const ctx = canvas.getContext('2d')!;

                // Capturar el stream del canvas
                // @ts-ignore
                const canvasStream = canvas.captureStream ? canvas.captureStream(30) : (canvas as any).webkitCaptureStream ? (canvas as any).webkitCaptureStream(30) : null;

                if (!canvasStream) throw new Error("Tu navegador no soporta captura de video desde canvas.");

                let audioTracks: MediaStreamTrack[] = [];
                try {
                    // @ts-ignore
                    const videoStream = video.captureStream ? video.captureStream() : (video as any).mozCaptureStream ? (video as any).mozCaptureStream() : (video as any).webkitCaptureStream ? (video as any).webkitCaptureStream() : null;
                    if (videoStream) audioTracks = videoStream.getAudioTracks();
                } catch (e) {
                    console.warn("No se pudo capturar el audio del video:", e);
                }

                const finalStream = new MediaStream([...canvasStream.getVideoTracks(), ...audioTracks]);

                // Detectar el mejor MIME type soportado
                const possibleTypes = [
                    'video/mp4;codecs=h264,aac',
                    'video/mp4',
                    'video/webm;codecs=h264,opus',
                    'video/webm;codecs=vp9,opus',
                    'video/webm'
                ];

                let mimeType = '';
                for (const type of possibleTypes) {
                    if (MediaRecorder.isTypeSupported(type)) {
                        mimeType = type;
                        break;
                    }
                }

                if (!mimeType) throw new Error("No se encontró un formato de video soportado para grabar.");

                // MediaRecorder solo puede grabar en el formato que el propio
                // navegador sepa producir — y salvo Safari, ningún navegador
                // (Chrome/Android incluido) sabe grabar MP4 real, así que este
                // bucle acaba eligiendo WebM en la inmensa mayoría de
                // dispositivos. WebM no se reproduce en Safari/iOS bajo NINGUNA
                // circunstancia (no es un bug de reproducción, es una
                // limitación real de esa plataforma) — esto es lo que hacía que
                // un vídeo recortado/re-codificado en Android quedase
                // "VIDEO_NO_DISPONIBLE" para cualquier amigo en iPhone. Como no
                // hay recodificación en servidor, la única forma segura de no
                // publicar algo irreproducible es devolver el archivo original
                // sin tocar en ese caso (normalmente ya es MP4/H.264, compatible
                // con todo, al venir directo de la cámara del móvil).
                if (!mimeType.includes('mp4')) {
                    URL.revokeObjectURL(video.src);
                    onProgress(100);
                    resolve(file);
                    return;
                }

                // Bitrate proporcional a la resolución final (antes era fijo en 2.5 Mbps
                // incluso para 1080p+, de ahí la baja calidad reportada).
                const pixelCount = outW * outH;
                const videoBitsPerSecond = Math.round(Math.min(8_000_000, Math.max(2_500_000, pixelCount * 6)));

                const recorder = new MediaRecorder(finalStream, {
                    mimeType,
                    videoBitsPerSecond
                });
                const chunks: Blob[] = [];

                recorder.ondataavailable = (e) => chunks.push(e.data);
                recorder.onstop = () => {
                    const blob = new Blob(chunks, { type: mimeType });
                    resolve(new File([blob], `trimmed_${Date.now()}.mp4`, { type: mimeType }));
                };

                video.currentTime = range.start;
                await new Promise(r => video.onseeked = r);

                recorder.start();
                video.play();

                const recDuration = range.end - range.start;
                let stopped = false;
                let lastProgressUpdate = 0;

                const finish = () => {
                    if (stopped) return;
                    stopped = true;
                    try { recorder.stop(); } catch { /* noop */ }
                    video.pause();
                    onProgress(100);
                };

                // Dibujo por fotograma real (rAF ≈ 60fps). El anterior setInterval
                // de 100ms producía vídeos a ~10fps: el efecto "cámara lenta".
                const drawFrame = () => {
                    if (stopped) return;
                    if (video.currentTime >= range.end || video.ended) {
                        finish();
                        return;
                    }
                    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
                    const now = performance.now();
                    if (now - lastProgressUpdate > 250) {
                        lastProgressUpdate = now;
                        onProgress(((video.currentTime - range.start) / recDuration) * 100);
                    }
                    requestAnimationFrame(drawFrame);
                };
                requestAnimationFrame(drawFrame);

            } catch (err) {
                reject(err);
            }
        });
    };

    const cancelUpload = (id: string) => {
        setUploads(prev => prev.filter(u => u.id !== id));
    };

    return (
        <UploadContext.Provider value={{ startUpload, startStoryUpload, cancelUpload, activeUploads: uploads }}>
            {children}

            {/* Global Task Indicator - Premium Redesign */}
            <div className="fixed left-3 right-3 bottom-[calc(6.25rem+env(safe-area-inset-bottom,0px))] md:left-auto md:right-6 md:bottom-6 md:w-[360px] z-[120] flex flex-col gap-2 pointer-events-none">
                <AnimatePresence>
                    {uploads.map(task => (
                        <motion.div
                            key={task.id}
                            initial={{ opacity: 0, y: 18, scale: 0.98 }}
                            animate={{ opacity: 1, y: 0, scale: 1 }}
                            exit={{ opacity: 0, y: 12, scale: 0.98 }}
                            className="group relative overflow-hidden pointer-events-auto"
                        >
                            {/* Minimized pill — shown when processing in background */}
                            {task.minimized && task.status !== 'completed' && task.status !== 'error' ? (
                                <div className="flex items-center gap-2 bg-[#0b0b0b]/95 backdrop-blur-2xl rounded-full border border-white/10 shadow-[0_8px_24px_rgba(0,0,0,0.5)] px-3 py-2">
                                    <Loader2 className="w-3.5 h-3.5 text-brand-red animate-spin shrink-0" />
                                    <span className="text-[10px] font-black uppercase tracking-[0.15em] text-white/70 truncate max-w-[160px]">
                                        {task.caption || 'Procesando...'}
                                    </span>
                                    <button
                                        onClick={() => setUploads(prev => prev.map(u => u.id === task.id ? { ...u, minimized: false } : u))}
                                        className="p-0.5 rounded-full hover:bg-white/10 transition-colors shrink-0"
                                        aria-label="Expandir"
                                    >
                                        <ChevronUp className="w-3.5 h-3.5 text-white/50" />
                                    </button>
                                </div>
                            ) : (
                                <>
                                    {/* Background with Glassmorphism */}
                                    <div className="absolute inset-0 bg-[#0b0b0b]/92 backdrop-blur-2xl rounded-2xl border border-white/10 shadow-[0_16px_38px_rgba(0,0,0,0.45)] transition-all group-hover:border-brand-red/30" />

                                    {/* Decorative Glow */}
                                    <div className="absolute -top-10 -right-10 w-20 h-20 bg-brand-red/10 blur-[34px] rounded-full pointer-events-none" />

                                    <div className="relative p-3 flex gap-3 items-center">
                                        {/* Preview Thumbnail */}
                                        <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/10 overflow-hidden shrink-0 relative shadow-inner">
                                            {task.preview && task.previewIsVideo ? (
                                                // blob: URLs (archivo local aún sin subir) no pueden pasar por
                                                // next/image: no son fetcheables desde el servidor de Next para
                                                // optimizarlas, y un blob de vídeo tampoco es decodificable como
                                                // imagen — de ahí el icono roto. Un <video> sí puede leer el blob.
                                                <video src={task.preview} muted playsInline className="w-full h-full object-cover" />
                                            ) : task.preview ? (
                                                <img src={task.preview} alt="Preview" className="w-full h-full object-cover" />
                                            ) : (
                                                <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-brand-red/20 to-transparent">
                                                    <Clock className="w-5 h-5 text-brand-red animate-pulse" />
                                                </div>
                                            )}
                                            {/* Small Overlay Icon based on State */}
                                            <div className="absolute top-1 right-1">
                                                {task.status === 'completed' && (
                                                    <div className="bg-green-500 rounded-full p-0.5 shadow-lg">
                                                        <CheckCircle2 className="w-2.5 h-2.5 text-white" />
                                                    </div>
                                                )}
                                            </div>
                                        </div>

                                        {/* Content Area */}
                                        <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                                            <div className="flex items-center justify-between">
                                                <span className="text-[10px] font-black uppercase tracking-[0.18em] text-brand-red italic drop-shadow-sm">
                                                    {task.status === 'uploading' ? 'Subiendo' :
                                                        task.status === 'completed' ? 'Listo' :
                                                            task.status === 'error' ? 'Error' : 'Procesando'}
                                                </span>

                                                <div className="flex items-center gap-1">
                                                    {task.status !== 'completed' && task.status !== 'error' && (
                                                        <>
                                                            <Loader2 className="w-4 h-4 text-brand-red animate-spin opacity-80" />
                                                            <button
                                                                onClick={() => setUploads(prev => prev.map(u => u.id === task.id ? { ...u, minimized: true } : u))}
                                                                className="p-1 rounded-lg hover:bg-white/10 transition-colors"
                                                                aria-label="Minimizar"
                                                            >
                                                                <ChevronDown className="w-3.5 h-3.5 text-white/50" />
                                                            </button>
                                                        </>
                                                    )}
                                                    {(task.status === 'completed' || task.status === 'error') && (
                                                        <button
                                                            onClick={() => cancelUpload(task.id)}
                                                            className={`p-1 rounded-lg transition-colors ${task.status === 'completed' ? 'hover:bg-white/10' : 'hover:bg-red-500/20'}`}
                                                        >
                                                            <XCircle className={`w-4 h-4 ${task.status === 'completed' ? 'text-gray-400' : 'text-brand-red'}`} />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>

                                            <h4 className="text-sm font-extrabold text-white truncate tracking-tight">
                                                {task.caption || 'Publicando historia...'}
                                            </h4>

                                            {/* Progress Bar Container */}
                                            <div className="relative mt-1">
                                                <div className="h-1 bg-white/10 rounded-full overflow-hidden w-full backdrop-blur-sm shadow-inner">
                                                    <motion.div
                                                        initial={{ width: 0 }}
                                                        animate={{ width: `${task.progress}%` }}
                                                        transition={{ duration: 0.5, ease: "easeOut" }}
                                                        className={`h-full rounded-full transition-all relative ${task.status === 'error' ? 'bg-red-500' : 'bg-brand-red'}`}
                                                    >
                                                        {/* Bar Shine Effect */}
                                                        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/30 to-transparent animate-[shimmer_2s_infinite]" />
                                                    </motion.div>
                                                </div>

                                                {/* Status Detail Text */}
                                                <p className="text-[9px] font-bold text-white/45 uppercase tracking-widest mt-1.5 truncate">
                                                    {task.status === 'processing' && task.progress < 50 ? 'Recortando y preparando...' :
                                                        task.status === 'uploading' ? 'Sincronizando con la arena...' :
                                                            task.status === 'completed' ? '¡Publicado con éxito!' :
                                                                task.status === 'error' ? task.error : 'Finalizando...'}
                                                </p>
                                            </div>
                                        </div>
                                    </div>
                                </>
                            )}
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            {celebrationPRs.length > 0 && (
                <PRCelebrationModal
                    achievements={celebrationPRs}
                    onClose={() => setCelebrationPRs([])}
                    userName={celebrationUser}
                />
            )}
        </UploadContext.Provider>
    );
}

export function useUploads() {
    const context = useContext(UploadContext);
    if (!context) throw new Error('useUploads must be used within an UploadProvider');
    return context;
}
