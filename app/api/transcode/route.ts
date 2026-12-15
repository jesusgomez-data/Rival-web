import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { writeFile, readFile, unlink, mkdir } from 'fs/promises';
import { join } from 'path';
import { tmpdir } from 'os';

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

    // Download original from Supabase storage
    const { data: fileData, error: downloadError } = await supabaseAdmin.storage
      .from(bucket)
      .download(storagePath);

    if (downloadError || !fileData) {
      throw new Error(downloadError?.message || 'Download failed');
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

    // Transcode with real FFmpeg binary
    const ffmpegInstaller = await import('@ffmpeg-installer/ffmpeg');
    const ffmpeg = (await import('fluent-ffmpeg')).default;
    ffmpeg.setFfmpegPath(ffmpegInstaller.path);

    await new Promise<void>((resolve, reject) => {
      ffmpeg(inPath)
        .videoCodec('libx264')
        .audioCodec('aac')
        .outputOptions(['-preset fast', '-crf 28', '-movflags +faststart', '-y'])
        .output(outPath)
        .on('end', () => resolve())
        .on('error', (err: unknown) => reject(err))
        .run();
    });

    const mp4Buffer = await readFile(outPath);
    await Promise.all([unlink(inPath), unlink(outPath)]).catch(() => {});

    // Build new path: replace extension with .mp4
    const newPath = storagePath.replace(/\.[^.]+$/, '.mp4');

    const { error: uploadError } = await supabaseAdmin.storage
      .from(bucket)
      .upload(newPath, mp4Buffer, { contentType: 'video/mp4', upsert: true });

    if (uploadError) throw uploadError;

    // Delete the original non-mp4 file if it differs
    if (newPath !== storagePath) {
      await supabaseAdmin.storage.from(bucket).remove([storagePath]).catch(() => {});
    }

    const { data: { publicUrl } } = supabaseAdmin.storage.from(bucket).getPublicUrl(newPath);

    return NextResponse.json({ path: newPath, url: publicUrl });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Transcode failed';
    console.error('[transcode]', err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
