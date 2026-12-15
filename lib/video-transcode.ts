'use client';

/**
 * Transcodes ANY video file (including iPhone 10-bit HDR HEVC .MOV/.MP4 and WebM)
 * to universally playable 8-bit H.264 (yuv420p) + AAC MP4 using FFmpeg.wasm.
 *
 * Key production fixes:
 *  - Uses jsDelivr (with unpkg fallback) + CSP worker-src/wasm-unsafe-eval/blob: support
 *  - Resets `ffmpegLoading` on failure so transient network errors don't brick the session
 *  - Forces `-pix_fmt yuv420p` + `-profile:v main -level 4.0` (10-bit iPhone HDR HEVC
 *    otherwise encodes to 10-bit H.264 which Chrome/Safari refuse to decode!)
 *  - Caps resolution to max 1080px + ensures even dimensions (libx264 crashes on odd sizes)
 *  - Verifies non-zero exit code & non-empty output bytes before replacing the file
 */

let ffmpegInstance: import('@ffmpeg/ffmpeg').FFmpeg | null = null;
let ffmpegLoading: Promise<import('@ffmpeg/ffmpeg').FFmpeg> | null = null;

const CDN_BASES = [
  'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm',
  'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm',
];

async function getFFmpeg(): Promise<import('@ffmpeg/ffmpeg').FFmpeg> {
  if (ffmpegInstance?.loaded) return ffmpegInstance;
  if (ffmpegLoading) return ffmpegLoading;

  ffmpegLoading = (async () => {
    try {
      const { FFmpeg } = await import('@ffmpeg/ffmpeg');
      const { toBlobURL } = await import('@ffmpeg/util');

      let lastErr: unknown = null;
      for (const baseURL of CDN_BASES) {
        try {
          const ff = new FFmpeg();
          const [coreURL, wasmURL] = await Promise.all([
            toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
            toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
          ]);
          await ff.load({ coreURL, wasmURL });
          ffmpegInstance = ff;
          ffmpegLoading = null;
          return ff;
        } catch (err) {
          lastErr = err;
          console.warn(`[getFFmpeg] Failed loading from ${baseURL}:`, err);
        }
      }
      throw lastErr || new Error('Could not load FFmpeg core from any CDN');
    } catch (err) {
      // CRITICAL: clear cached rejected promise so next upload can retry
      ffmpegLoading = null;
      throw err;
    }
  })();

  return ffmpegLoading;
}

/** Returns true if the file is a video (always transcode — iPhone MP4s can be HEVC/HDR which Chrome cannot play). */
export function needsVideoTranscode(file: File): boolean {
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  return type.startsWith('video/') || /\.(mov|mp4|m4v|webm|hevc|3gp|mkv|avi)$/i.test(name);
}

/**
 * Transcodes `file` to universally compatible 8-bit H.264/AAC MP4 (yuv420p, faststart).
 * @param file       Input video (MOV, HEVC, HDR, WebM, MP4, etc.)
 * @param onProgress Called with 0–100 during processing.
 * @returns          MP4 File, or the original if transcoding fails.
 */
export async function transcodeToMp4(
  file: File,
  onProgress?: (pct: number) => void
): Promise<File> {
  let ff: import('@ffmpeg/ffmpeg').FFmpeg | null = null;
  const runId = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const rawExt = (file.name.split('.').pop() || 'mp4').toLowerCase().replace(/[^a-z0-9]/g, '');
  const inName = `in_${runId}.${rawExt || 'mp4'}`;
  const outName = `out_${runId}.mp4`;

  const progressHandler = ({ progress }: { progress: number }) => {
    if (Number.isFinite(progress) && progress >= 0) {
      onProgress?.(Math.min(95, Math.round(5 + Math.min(1, progress) * 90)));
    }
  };

  try {
    const { fetchFile } = await import('@ffmpeg/util');
    ff = await getFFmpeg();

    onProgress?.(5);
    ff.on('progress', progressHandler);

    await ff.writeFile(inName, await fetchFile(file));

    // Universally playable H.264 8-bit (yuv420p) + AAC MP4:
    // - Caps max side to 1080p and guarantees even width/height (prevents libx264 failures & mobile OOM)
    // - `-pix_fmt yuv420p` converts 10-bit iPhone HDR HEVC into standard 8-bit playable on ALL browsers
    // - `-movflags +faststart` puts moov atom at the start for instant streaming playback
    // - `-map 0:v:0 -map 0:a:0?` safely handles videos with or without an audio track
    const exitCode = await ff.exec([
      '-i', inName,
      '-map', '0:v:0',
      '-map', '0:a:0?',
      '-vf', "scale='min(1080,iw)':'min(1920,ih)':force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2",
      '-c:v', 'libx264',
      '-profile:v', 'main',
      '-level', '4.0',
      '-pix_fmt', 'yuv420p',
      '-preset', 'ultrafast',
      '-crf', '26',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-ac', '2',
      '-movflags', '+faststart',
      '-y',
      outName,
    ]);

    if (exitCode !== 0) {
      throw new Error(`FFmpeg exited with code ${exitCode}`);
    }

    const rawData = await ff.readFile(outName);
    const bytes = rawData instanceof Uint8Array
      ? rawData
      : new Uint8Array(rawData as unknown as ArrayBuffer);

    if (!bytes || bytes.byteLength < 1024) {
      throw new Error(`Transcoded MP4 is empty (${bytes?.byteLength ?? 0} bytes)`);
    }

    onProgress?.(100);
    return new File([bytes as unknown as BlobPart], `${Date.now()}_transcoded.mp4`, {
      type: 'video/mp4',
    });
  } catch (err) {
    console.error('[transcodeToMp4] FFmpeg failed, uploading original:', err);
    onProgress?.(100);
    return file;
  } finally {
    if (ff) {
      try { ff.off('progress', progressHandler); } catch {}
      await ff.deleteFile(inName).catch(() => {});
      await ff.deleteFile(outName).catch(() => {});
    }
  }
}
