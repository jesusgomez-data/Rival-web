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
  try {
    const { storagePath, bucket = 'posts' } = await req.json() as { storagePath: string; bucket?: string };

    if (!storagePath) {
      return NextResponse.json({ error: 'storagePath required' }, { status: 400 });
    }

    const ffmpegPath = ffmpegInstaller.path;
    if (!ffmpegPath) {
      throw new Error('FFmpeg binary not found — check @ffmpeg-installer/ffmpeg installation');
    }

    // Download original from Supabase storage
    const { data: fileData, error: downloadError } = await supabaseAdmin.storage
      .from(bucket)
      .download(storagePath);

    if (downloadError || !fileData) {
      throw new Error(`Download failed: ${downloadError?.message ?? 'no data'}`);
    }

    const inputBuffer = Buffer.from(await fileData.arrayBuffer());

    // Write to /tmp
    const tmpDir = join(tmpdir(), 'rivalfit-transcode');
    await mkdir(tmpDir, { recursive: true });

    const ext = storagePath.split('.').pop() || 'mov';
    const ts = Date.now();
    const inPath = join(tmpDir, `input_${ts}.${ext}`);
    const outPath = join(tmpDir, `output_${ts}.mp4`);

    await writeFile(inPath, inputBuffer);

    // Transcode: H.264 + AAC, yuv420p (converts HEVC 10-bit HDR to 8-bit SDR for Chrome/Android)
    const args = [
      '-i', inPath,
      '-c:v', 'libx264',
      '-preset', 'fast',
      '-crf', '28',
      '-pix_fmt', 'yuv420p',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      '-y',
      outPath,
    ];

    await execFileAsync(ffmpegPath, args, { maxBuffer: 100 * 1024 * 1024 });

    const mp4Buffer = await readFile(outPath);
    await Promise.all([unlink(inPath), unlink(outPath)]).catch(() => {});

    // Build new path: replace extension with .mp4
    const newPath = storagePath.replace(/\.[^.]+$/, '.mp4');

    const { error: uploadError } = await supabaseAdmin.storage
      .from(bucket)
      .upload(newPath, mp4Buffer, { contentType: 'video/mp4', upsert: true });

    if (uploadError) throw new Error(`Upload failed: ${uploadError.message}`);

    // Delete original non-mp4 file if path changed
    if (newPath !== storagePath) {
      await supabaseAdmin.storage.from(bucket).remove([storagePath]).catch(() => {});
    }

    const { data: { publicUrl } } = supabaseAdmin.storage.from(bucket).getPublicUrl(newPath);

    return NextResponse.json({ path: newPath, url: publicUrl });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('[transcode]', message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
