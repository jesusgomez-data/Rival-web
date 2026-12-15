'use client';

/**
 * Transcodes a video file to H.264/AAC MP4 using FFmpeg.wasm (single-thread).
 * No COOP/COEP headers required. WASM loads on-demand from CDN (~30 MB, cached).
 */

let ffmpegInstance: import('@ffmpeg/ffmpeg').FFmpeg | null = null;
let ffmpegLoading: Promise<import('@ffmpeg/ffmpeg').FFmpeg> | null = null;

async function getFFmpeg(): Promise<import('@ffmpeg/ffmpeg').FFmpeg> {
  if (ffmpegInstance?.loaded) return ffmpegInstance;
  if (ffmpegLoading) return ffmpegLoading;

  ffmpegLoading = (async () => {
    const { FFmpeg } = await import('@ffmpeg/ffmpeg');
    const { toBlobURL } = await import('@ffmpeg/util');

    const ff = new FFmpeg();
    const baseURL = 'https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm';

    await ff.load({
      coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript'),
      wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm'),
    });

    ffmpegInstance = ff;
    ffmpegLoading = null;
    return ff;
  })();

  return ffmpegLoading;
}

/** Returns true if the file needs transcoding (not plain H.264 MP4). */
export function needsVideoTranscode(file: File): boolean {
  const name = file.name.toLowerCase();
  const type = (file.type || '').toLowerCase();
  if (!type.startsWith('video/') && !/\.(mov|mp4|m4v|webm|hevc|3gp|mkv|avi)$/i.test(name)) return false;
  // Already a plain MP4 with h264 — skip
  if (type === 'video/mp4' && /\.mp4$/i.test(name)) return false;
  return true;
}

/**
 * Transcodes `file` to H.264/AAC MP4.
 * @param file   Input video (any format).
 * @param onProgress  Called with 0–100 during processing.
 * @returns  MP4 File, or the original if transcoding fails.
 */
export async function transcodeToMp4(
  file: File,
  onProgress?: (pct: number) => void
): Promise<File> {
  try {
    const { fetchFile } = await import('@ffmpeg/util');
    const ff = await getFFmpeg();

    onProgress?.(5);

    const inExt = file.name.split('.').pop() || 'mov';
    const inName = `input.${inExt}`;
    const outName = 'output.mp4';

    ff.on('progress', ({ progress }) => {
      onProgress?.(Math.round(5 + progress * 90));
    });

    await ff.writeFile(inName, await fetchFile(file));

    // H.264 + AAC, fast preset, web-optimised (faststart moves moov atom to front)
    await ff.exec([
      '-i', inName,
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '28',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      '-y',
      outName,
    ]);

    const rawData = await ff.readFile(outName);
    const bytes = rawData instanceof Uint8Array ? rawData : new Uint8Array(rawData as unknown as ArrayBuffer);

    // Cleanup virtual FS
    await ff.deleteFile(inName).catch(() => {});
    await ff.deleteFile(outName).catch(() => {});

    onProgress?.(100);

    return new File([bytes as unknown as BlobPart], `${Date.now()}_transcoded.mp4`, { type: 'video/mp4' });
  } catch (err) {
    console.warn('[transcodeToMp4] FFmpeg failed, uploading original:', err);
    onProgress?.(100);
    return file; // Safe fallback — never block the upload
  }
}
