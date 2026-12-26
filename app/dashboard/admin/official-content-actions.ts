'use server';

// Publicaciones de la cuenta @rivalfit desde Rival Command.
// El admin tiene su propia sesión, así que todo va con service role tras isUserAdmin().

import { revalidatePath } from 'next/cache';
import { isUserAdmin } from '@/utils/admin';
import { createAdminClient } from '@/utils/supabase/admin';
import { OFFICIAL_MAX_FILES, OFFICIAL_EXTENSIONS, getMediaUrls } from '@/lib/official-content';

export interface OfficialPost {
    id: string;
    caption: string | null;
    media_url: string | null;
    media_type: string | null;
    cover_url: string | null;
    created_at: string;
    view_count: number | null;
    likes: number;
    comments: number;
}

type AdminClient = ReturnType<typeof createAdminClient>;

async function getContext() {
    if (!(await isUserAdmin())) return { error: 'No autorizado' } as const;

    const db = createAdminClient();
    const { data: account } = await db
        .from('profiles')
        .select('id, username, full_name, avatar_url')
        .eq('username', 'rivalfit')
        .eq('is_official', true)
        .maybeSingle();

    if (!account) return { error: 'No existe la cuenta oficial @rivalfit' } as const;
    return { db, account } as const;
}

function revalidateFeeds() {
    revalidatePath('/dashboard');
    revalidatePath('/dashboard/community');
    revalidatePath('/dashboard/explore');
}

// Solo se aceptan rutas dentro de la carpeta de la cuenta oficial
function isOfficialPath(path: string, accountId: string) {
    return path.startsWith(`${accountId}/`) && !path.includes('..');
}

function publicUrl(db: AdminClient, path: string) {
    return db.storage.from('posts').getPublicUrl(path).data.publicUrl;
}

export async function getOfficialContent() {
    const ctx = await getContext();
    if ('error' in ctx) return { error: ctx.error };

    const { data, error } = await ctx.db
        .from('posts')
        .select('id, caption, media_url, media_type, cover_url, created_at, view_count, likes(count), comments(count)')
        .eq('user_id', ctx.account.id)
        .order('created_at', { ascending: false })
        .limit(50);

    if (error) return { error: error.message };

    const posts: OfficialPost[] = (data ?? []).map((post: any) => ({
        ...post,
        likes: post.likes?.[0]?.count ?? 0,
        comments: post.comments?.[0]?.count ?? 0,
    }));

    return { account: ctx.account, posts };
}

// El navegador sube el archivo directo a Storage con estas URLs firmadas
// (una server action no admite vídeos en el cuerpo de la petición).
export async function createOfficialUploadUrls(extensions: string[]) {
    const ctx = await getContext();
    if ('error' in ctx) return { error: ctx.error };

    // +1 por la portada del vídeo
    if (extensions.length === 0 || extensions.length > OFFICIAL_MAX_FILES + 1) {
        return { error: 'Número de archivos no válido' };
    }

    const stamp = Date.now();
    const uploads: { path: string; token: string }[] = [];

    for (const [index, raw] of extensions.entries()) {
        const ext = raw.toLowerCase();
        if (!OFFICIAL_EXTENSIONS.includes(ext)) return { error: `Formato no admitido: .${ext}` };

        const path = `${ctx.account.id}/${stamp}-${String(index).padStart(3, '0')}.${ext}`;
        const { data, error } = await ctx.db.storage.from('posts').createSignedUploadUrl(path);
        if (error || !data) return { error: error?.message ?? 'No se pudo preparar la subida' };

        uploads.push({ path, token: data.token });
    }

    return { uploads };
}

export async function publishOfficialPost(input: {
    caption: string;
    paths: string[];
    kind: 'text' | 'image' | 'video';
    coverPath?: string;
}) {
    const ctx = await getContext();
    if ('error' in ctx) return { error: ctx.error };

    const caption = input.caption.trim();
    const { paths, kind, coverPath } = input;
    const allPaths = coverPath ? [...paths, coverPath] : paths;

    if (!caption && paths.length === 0) return { error: 'La publicación está vacía' };
    if (paths.length > OFFICIAL_MAX_FILES) return { error: `Máximo ${OFFICIAL_MAX_FILES} imágenes` };
    if (kind === 'video' && paths.length !== 1) return { error: 'Un vídeo se publica solo' };
    if (!allPaths.every((path) => isOfficialPath(path, ctx.account.id))) {
        return { error: 'Archivo fuera de la carpeta oficial' };
    }

    const urls = paths.map((path) => publicUrl(ctx.db, path));
    let mediaType: string | null = null;
    if (urls.length > 1) mediaType = 'carousel';
    else if (urls.length === 1) mediaType = kind === 'video' ? 'video' : 'image';

    const { error } = await ctx.db.from('posts').insert({
        user_id: ctx.account.id,
        caption,
        media_type: mediaType,
        media_url: urls.length > 1 ? JSON.stringify(urls) : urls[0] ?? null,
        cover_url: coverPath ? publicUrl(ctx.db, coverPath) : null,
    });

    if (error) return { error: error.message };

    revalidateFeeds();
    return { success: true };
}

export async function updateOfficialCaption(postId: string, caption: string) {
    const ctx = await getContext();
    if ('error' in ctx) return { error: ctx.error };

    const { data, error } = await ctx.db
        .from('posts')
        .update({ caption: caption.trim() })
        .eq('id', postId)
        .eq('user_id', ctx.account.id)
        .select('id');

    if (error) return { error: error.message };
    if (!data?.length) return { error: 'Publicación no encontrada' };

    revalidateFeeds();
    return { success: true };
}

export async function deleteOfficialPost(postId: string) {
    const ctx = await getContext();
    if ('error' in ctx) return { error: ctx.error };

    const { data: post } = await ctx.db
        .from('posts')
        .select('media_url, cover_url')
        .eq('id', postId)
        .eq('user_id', ctx.account.id)
        .maybeSingle();

    if (!post) return { error: 'Publicación no encontrada' };

    const { error } = await ctx.db.from('posts').delete().eq('id', postId).eq('user_id', ctx.account.id);
    if (error) return { error: error.message };

    // Un repost apunta a archivos de otro usuario: solo se borran los propios
    const ownPaths = [...getMediaUrls(post.media_url), post.cover_url]
        .map((url) => url?.split('/posts/')[1])
        .filter((path): path is string => Boolean(path) && isOfficialPath(path!, ctx.account.id));

    if (ownPaths.length > 0) await ctx.db.storage.from('posts').remove(ownPaths);

    revalidateFeeds();
    return { success: true };
}
