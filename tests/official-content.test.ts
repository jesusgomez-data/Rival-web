import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getMediaUrls } from '@/lib/official-content';

const state = vi.hoisted(() => ({
    admin: true,
    post: null as any,
    inserted: [] as any[],
    deleted: 0,
    removed: [] as string[][],
}));

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('@/utils/admin', () => ({ isUserAdmin: async () => state.admin }));
vi.mock('@/utils/supabase/admin', () => ({
    createAdminClient: () => ({
        from: (table: string) => {
            let deleting = false;
            const query: any = {
                select: () => query,
                eq: () => query,
                delete: () => { deleting = true; return query; },
                insert: async (row: any) => { state.inserted.push(row); return { error: null }; },
                maybeSingle: async () => ({ data: table === 'profiles' ? { id: 'official', username: 'rivalfit' } : state.post }),
                then: (resolve: any) => { if (deleting) state.deleted++; resolve({ error: null }); },
            };
            return query;
        },
        storage: {
            from: () => ({
                getPublicUrl: (path: string) => ({ data: { publicUrl: `https://x.co/posts/${path}` } }),
                createSignedUploadUrl: async () => ({ data: { token: 't' }, error: null }),
                remove: async (paths: string[]) => { state.removed.push(paths); return { error: null }; },
            }),
        },
    }),
}));

import { createOfficialUploadUrls, deleteOfficialPost, publishOfficialPost } from '@/app/dashboard/admin/official-content-actions';

beforeEach(() => {
    Object.assign(state, { admin: true, post: null, inserted: [], deleted: 0, removed: [] });
});

describe('contenido oficial', () => {
    it('rechaza a quien no es admin', async () => {
        state.admin = false;
        expect(await publishOfficialPost({ caption: 'hola', paths: [], kind: 'text' })).toEqual({ error: 'No autorizado' });
        expect(await createOfficialUploadUrls(['jpg'])).toEqual({ error: 'No autorizado' });
        expect(await deleteOfficialPost('1')).toEqual({ error: 'No autorizado' });
        expect(state.inserted).toHaveLength(0);
        expect(state.deleted).toBe(0);
    });

    it('publica un carrusel como la cuenta oficial', async () => {
        const res = await publishOfficialPost({ caption: ' hola ', paths: ['official/a.jpg', 'official/b.jpg'], kind: 'image' });
        expect(res).toEqual({ success: true });
        expect(state.inserted[0]).toMatchObject({ user_id: 'official', caption: 'hola', media_type: 'carousel' });
        expect(JSON.parse(state.inserted[0].media_url)).toEqual([
            'https://x.co/posts/official/a.jpg',
            'https://x.co/posts/official/b.jpg',
        ]);
    });

    it('rechaza archivos de otra carpeta, publicaciones vacías y formatos raros', async () => {
        expect(await publishOfficialPost({ caption: '', paths: ['otro/a.jpg'], kind: 'image' })).toHaveProperty('error');
        expect(await publishOfficialPost({ caption: '', paths: ['official/../otro/a.jpg'], kind: 'image' })).toHaveProperty('error');
        expect(await publishOfficialPost({ caption: '  ', paths: [], kind: 'text' })).toHaveProperty('error');
        expect(await createOfficialUploadUrls(['exe'])).toHaveProperty('error');
        expect(state.inserted).toHaveLength(0);
    });

    it('al borrar solo elimina archivos propios', async () => {
        state.post = {
            media_url: JSON.stringify(['https://x.co/posts/official/a.jpg', 'https://x.co/posts/otro/b.jpg']),
            cover_url: null,
        };
        expect(await deleteOfficialPost('1')).toEqual({ success: true });
        expect(state.deleted).toBe(1);
        expect(state.removed).toEqual([['official/a.jpg']]);
    });

    it('no borra una publicación que no es oficial', async () => {
        expect(await deleteOfficialPost('1')).toEqual({ error: 'Publicación no encontrada' });
        expect(state.deleted).toBe(0);
    });

    it('lee media_url suelto, carrusel o no multimedia', () => {
        expect(getMediaUrls('https://x.co/a.jpg')).toEqual(['https://x.co/a.jpg']);
        expect(getMediaUrls('["https://x.co/a.jpg"]')).toEqual(['https://x.co/a.jpg']);
        expect(getMediaUrls('{"exerciseName":"Squat"}')).toEqual([]);
        expect(getMediaUrls(null)).toEqual([]);
    });
});
