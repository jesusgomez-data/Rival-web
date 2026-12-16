import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { writeFile, readFile, unlink, mkdir } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';
import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

// Use require() so CJS named exports resolve correctly (dynamic import() wraps them under .default)
// eslint-disable-next-line @typescript-eslint/no-require-imports
const ffmpegInstaller = require('@ffmpeg-installer/ffmpeg') as { path: string; version: string };

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  let inPath = '';
  let outPath = '';

  try {
    const body = (await req.json()) as {
      storagePath?: string;
      bucket?: string;
      postId?: string;
      storyId?: string;
    };
    const { storagePath, bucket = 'posts', postId, storyId } = body;

    if (!storagePath) {
      return NextResponse.json({ error: 'storagePath required' }, { status: 400 });
    }

    const ffmpegPath = ffmpegInstaller.path;
    if (!ffmpegPath) {
      throw new Error('FFmpeg binary not found — check @ffmpeg-installer/ffmpeg installation');
    }

    // Download original from Supabase storage.
    // If the original was already deleted by an earlier transcode that finished after
    // the client timed out, check if the transcoded .mp4 / _h264.mp4 already exists and recover it!
    const baseWithoutExt = storagePath.replace(/\.[^.]+$/, '').replace(/_h264$/, '');
    const { data: fileData, error: downloadError } = await supabaseAdmin.storage
      .from(bucket)
      .download(storagePath);

    if (downloadError || !fileData) {
      for (const candidate of [`${baseWithoutExt}_h264.mp4`, `${baseWithoutExt}.mp4`]) {
        if (candidate === storagePath) continue;
        const { data: { publicUrl: candidateUrl } } = supabaseAdmin.storage.from(bucket).getPublicUrl(candidate);
        const head = await fetch(candidateUrl, { method: 'HEAD' }).catch(() => null);
        if (head?.ok) {
          if (postId) {
            await supabaseAdmin.from('posts').update({ media_url: candidateUrl }).eq('id', postId);
          }
          if (storyId) {
            await supabaseAdmin.from('stories').update({ media_url: candidateUrl }).eq('id', storyId);
          }
          return NextResponse.json({ path: candidate, url: candidateUrl, recovered: true });
        }
      }
      throw new Error(`Download failed: ${downloadError?.message ?? 'no data'}`);
    }

    const inputBuffer = Buffer.from(await fileData.arrayBuffer());
    if (inputBuffer.byteLength < 512) {
      throw new Error(`Input file too small (${inputBuffer.byteLength} bytes)`);
    }

    // Write to /tmp
    const tmpDir = join(tmpdir(), 'rivalfit-transcode');
    await mkdir(tmpDir, { recursive: true });

    const rawExt = (storagePath.split('.').pop() || 'mov').toLowerCase().replace(/[^a-z0-9]/g, '');
    const ts = `${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    inPath = join(tmpDir, `input_${ts}.${rawExt || 'mov'}`);
    outPath = join(tmpDir, `output_${ts}.mp4`);

    await writeFile(inPath, inputBuffer);

    // Universally playable H.264 8-bit (yuv420p) + AAC MP4 optimized for Vercel Serverless:
    // - `-map 0:v:0 -map 0:a:0?`: strips Apple QuickTime metadata/timecode tracks that break MP4 muxing
    // - `scale` caps to 720p max + even dimensions (prevents libx264 crash on odd sizes & 5x faster on serverless)
    // - `-r 30`: caps 60fps/120fps iPhone videos to 30fps so transcoding finishes in ~3-6s without timeout
    // - `-profile:v main -level 4.0 -pix_fmt yuv420p`: converts 10-bit iPhone HDR HEVC -> universal 8-bit SDR
    // - `-preset ultrafast -crf 26`: fast enough for Vercel Hobby/Pro while keeping sharp mobile quality
    // - `-movflags +faststart`: puts moov atom at the start for instant streaming playback
    const args = [
      '-i', inPath,
      '-map', '0:v:0',
      '-map', '0:a:0?',
      '-vf', "scale='min(720,iw)':'min(1280,ih)':force_original_aspect_ratio=decrease,scale=trunc(iw/2)*2:trunc(ih/2)*2",
      '-r', '30',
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
      outPath,
    ];

    await execFileAsync(ffmpegPath, args, {
      maxBuffer: 50 * 1024 * 1024,
      timeout: 55_000,
    });

    const mp4Buffer = await readFile(outPath);
    if (mp4Buffer.byteLength < 1024) {
      throw new Error(`Transcoded MP4 is empty (${mp4Buffer.byteLength} bytes)`);
    }

    // Build new path: always end with _h264.mp4 so browser/CDN cache is busted cleanly
    const newPath = `${baseWithoutExt}_h264.mp4`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from(bucket)
      .upload(newPath, mp4Buffer, {
        contentType: 'video/mp4',
        cacheControl: '31536000',
        upsert: true,
      });

    if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

    // IMPORTANT: Do NOT delete the original file here. If the client timed out waiting
    // for /api/transcode and saved the original URL in DB, deleting the original causes
    // an immediate 404 (VIDEO_NO_DISPONIBLE). Keeping it guarantees zero broken URLs.

    const { data: { publicUrl } } = supabaseAdmin.storage.from(bucket).getPublicUrl(newPath);

    // Optional in-place DB repair for already-published broken posts/stories
    if (postId) {
      await supabaseAdmin.from('posts').update({ media_url: publicUrl }).eq('id', postId);
    }
    if (storyId) {
      await supabaseAdmin.from('stories').update({ media_url: publicUrl }).eq('id', storyId);
    }

    return NextResponse.json({ path: newPath, url: publicUrl, bytes: mp4Buffer.byteLength });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[transcode]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    await Promise.all([
      inPath ? unlink(inPath).catch(() => {}) : Promise.resolve(),
      outPath ? unlink(outPath).catch(() => {}) : Promise.resolve(),
    ]);
  }
}
