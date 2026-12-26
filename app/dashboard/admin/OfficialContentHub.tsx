'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ExternalLink, ImagePlus, Loader2, Megaphone, Pencil, Send, Trash2, X } from 'lucide-react';
import { createClient } from '@/utils/supabase/client';
import { cn } from '@/lib/utils';
import {
    OFFICIAL_EXTENSIONS,
    OFFICIAL_MAX_FILES,
    OFFICIAL_MAX_VIDEO_SECONDS,
    getMediaUrls,
} from '@/lib/official-content';
import {
    createOfficialUploadUrls,
    deleteOfficialPost,
    getOfficialContent,
    publishOfficialPost,
    updateOfficialCaption,
    type OfficialPost,
} from './official-content-actions';

interface Props {
    onToast: (message: string) => void;
    onBroadcast: () => void;
}

interface Draft {
    file: File;
    preview: string;
}

const isVideo = (file: File) => file.type.startsWith('video/');
const extensionOf = (file: File) => (file.name.split('.').pop() || '').toLowerCase();

function getVideoDuration(src: string) {
    return new Promise<number>((resolve) => {
        const video = document.createElement('video');
        video.preload = 'metadata';
        video.onloadedmetadata = () => resolve(video.duration);
        video.onerror = () => resolve(0);
        video.src = src;
    });
}

export default function OfficialContentHub({ onToast, onBroadcast }: Props) {
    const [username, setUsername] = useState('rivalfit');
    const [posts, setPosts] = useState<OfficialPost[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);

    const [caption, setCaption] = useState('');
    const [drafts, setDrafts] = useState<Draft[]>([]);
    const [cover, setCover] = useState<Draft | null>(null);
    const [formError, setFormError] = useState<string | null>(null);
    const [confirming, setConfirming] = useState(false);
    const [publishing, setPublishing] = useState<string | null>(null);

    const [editing, setEditing] = useState<{ id: string; caption: string } | null>(null);
    const [deleteId, setDeleteId] = useState<string | null>(null);
    const [busyId, setBusyId] = useState<string | null>(null);

    const fileRef = useRef<HTMLInputElement>(null);
    const coverRef = useRef<HTMLInputElement>(null);

    const hasVideo = drafts.length === 1 && isVideo(drafts[0].file);

    const load = useCallback(async () => {
        try {
            const res = await getOfficialContent();
            if ('error' in res) {
                setLoadError(res.error ?? 'No se pudo cargar');
            } else {
                setUsername(res.account.username);
                setPosts(res.posts);
                setLoadError(null);
            }
        } catch {
            setLoadError('No se pudo cargar el contenido oficial');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        load();
    }, [load]);

    const clearForm = () => {
        setCaption('');
        setDrafts([]);
        setCover(null);
        setFormError(null);
        setConfirming(false);
    };

    async function addFiles(list: FileList | null) {
        const files = Array.from(list ?? []);
        if (fileRef.current) fileRef.current.value = '';
        if (files.length === 0) return;

        setFormError(null);
        setConfirming(false);

        const invalid = files.find((f) => !OFFICIAL_EXTENSIONS.includes(extensionOf(f)));
        if (invalid) return setFormError(`Formato no admitido: ${invalid.name}`);

        const next = [...drafts, ...files.map((file) => ({ file, preview: URL.createObjectURL(file) }))];
        if (next.length > 1 && next.some((d) => isVideo(d.file))) {
            return setFormError('Un vídeo se publica solo, sin más archivos.');
        }
        if (next.length > OFFICIAL_MAX_FILES) return setFormError(`Máximo ${OFFICIAL_MAX_FILES} imágenes.`);

        if (next.length === 1 && isVideo(next[0].file)) {
            const duration = await getVideoDuration(next[0].preview);
            if (duration > OFFICIAL_MAX_VIDEO_SECONDS) {
                return setFormError(`El vídeo dura ${Math.round(duration)} s. El máximo son ${OFFICIAL_MAX_VIDEO_SECONDS} s.`);
            }
        }

        setDrafts(next);
    }

    const removeDraft = (index: number) => {
        setDrafts((prev) => prev.filter((_, i) => i !== index));
        setCover(null);
        setConfirming(false);
    };

    const moveDraft = (index: number, step: -1 | 1) => {
        setDrafts((prev) => {
            const next = [...prev];
            [next[index], next[index + step]] = [next[index + step], next[index]];
            return next;
        });
    };

    async function publish() {
        setFormError(null);
        setPublishing('Preparando…');
        try {
            const files = drafts.map((d) => d.file);
            if (hasVideo && cover) files.push(cover.file);

            let paths: string[] = [];
            if (files.length > 0) {
                const res = await createOfficialUploadUrls(files.map(extensionOf));
                if ('error' in res) throw new Error(res.error);

                const storage = createClient().storage.from('posts');
                for (const [i, upload] of res.uploads.entries()) {
                    setPublishing(`Subiendo ${i + 1} de ${files.length}…`);
                    const { error } = await storage.uploadToSignedUrl(upload.path, upload.token, files[i], {
                        cacheControl: '3600',
                        contentType: files[i].type || undefined,
                    });
                    if (error) throw new Error(error.message);
                }
                paths = res.uploads.map((u) => u.path);
            }

            setPublishing('Publicando…');
            const result = await publishOfficialPost({
                caption,
                paths: paths.slice(0, drafts.length),
                kind: drafts.length === 0 ? 'text' : hasVideo ? 'video' : 'image',
                coverPath: paths[drafts.length],
            });
            if (result.error) throw new Error(result.error);

            clearForm();
            onToast('Publicado como @' + username);
            await load();
        } catch (err) {
            setFormError(err instanceof Error ? err.message : 'No se pudo publicar');
            setConfirming(false);
        } finally {
            setPublishing(null);
        }
    }

    async function saveCaption() {
        if (!editing) return;
        setBusyId(editing.id);
        const res = await updateOfficialCaption(editing.id, editing.caption);
        setBusyId(null);
        if (res.error) return onToast(`Error: ${res.error}`);
        setPosts((prev) => prev.map((p) => (p.id === editing.id ? { ...p, caption: editing.caption.trim() } : p)));
        setEditing(null);
        onToast('Texto actualizado');
    }

    async function remove(id: string) {
        setBusyId(id);
        const res = await deleteOfficialPost(id);
        setBusyId(null);
        setDeleteId(null);
        if (res.error) return onToast(`Error: ${res.error}`);
        setPosts((prev) => prev.filter((p) => p.id !== id));
        onToast('Publicación eliminada');
    }

    const canPublish = !publishing && !loadError && (caption.trim().length > 0 || drafts.length > 0);

    return (
        <div className="space-y-5">
            {/* Composer */}
            <section className="bg-card border border-border rounded-2xl p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                        <h2 className="text-xs font-heading font-black uppercase tracking-wider text-foreground flex items-center gap-2">
                            <Send className="w-4 h-4 text-brand-red" />
                            Nueva publicación oficial
                        </h2>
                        <p className="text-xs text-muted-foreground mt-0.5">
                            Sale en el feed como @{username}, para todos los usuarios.
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={onBroadcast}
                        className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-xs font-bold text-foreground transition-colors"
                    >
                        <Megaphone className="w-3.5 h-3.5 text-brand-red" />
                        Enviar comunicado (notificación)
                    </button>
                </div>

                <textarea
                    value={caption}
                    onChange={(e) => {
                        setCaption(e.target.value);
                        setConfirming(false);
                    }}
                    disabled={!!publishing}
                    rows={4}
                    aria-label="Texto de la publicación"
                    placeholder="Escribe el texto. Puedes usar #hashtags."
                    className="w-full bg-background border border-border rounded-xl px-3.5 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none focus:border-brand-red/50 resize-y"
                />

                {drafts.length > 0 && (
                    <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                        {drafts.map((draft, index) => (
                            <div key={draft.preview} className="relative aspect-square rounded-lg overflow-hidden border border-border bg-muted">
                                {isVideo(draft.file) ? (
                                    <video src={draft.preview} className="w-full h-full object-cover" muted playsInline controls />
                                ) : (
                                    // eslint-disable-next-line @next/next/no-img-element
                                    <img src={draft.preview} alt={`Imagen ${index + 1}`} className="w-full h-full object-cover" />
                                )}
                                <button
                                    type="button"
                                    onClick={() => removeDraft(index)}
                                    disabled={!!publishing}
                                    aria-label="Quitar archivo"
                                    className="absolute top-1 right-1 p-1 rounded-full bg-black/70 text-white"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                                {drafts.length > 1 && (
                                    <div className="absolute bottom-1 inset-x-1 flex items-center justify-between">
                                        <button
                                            type="button"
                                            onClick={() => moveDraft(index, -1)}
                                            disabled={index === 0 || !!publishing}
                                            aria-label="Mover antes"
                                            className="p-1 rounded bg-black/70 text-white disabled:opacity-30"
                                        >
                                            <ChevronLeft className="w-3 h-3" />
                                        </button>
                                        <span className="text-[10px] font-mono font-bold text-white bg-black/70 rounded px-1.5">{index + 1}</span>
                                        <button
                                            type="button"
                                            onClick={() => moveDraft(index, 1)}
                                            disabled={index === drafts.length - 1 || !!publishing}
                                            aria-label="Mover después"
                                            className="p-1 rounded bg-black/70 text-white disabled:opacity-30"
                                        >
                                            <ChevronRight className="w-3 h-3" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                )}

                {formError && <p role="alert" className="text-xs font-semibold text-brand-red">{formError}</p>}

                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <input
                            ref={fileRef}
                            type="file"
                            multiple
                            accept={OFFICIAL_EXTENSIONS.map((e) => `.${e}`).join(',')}
                            onChange={(e) => addFiles(e.target.files)}
                            className="hidden"
                        />
                        <button
                            type="button"
                            onClick={() => fileRef.current?.click()}
                            disabled={!!publishing}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-xs font-bold text-foreground disabled:opacity-50"
                        >
                            <ImagePlus className="w-3.5 h-3.5" />
                            Añadir fotos o vídeo
                        </button>
                        {hasVideo && (
                            <>
                                <input
                                    ref={coverRef}
                                    type="file"
                                    accept=".jpg,.jpeg,.png,.webp"
                                    onChange={(e) => {
                                        const file = e.target.files?.[0];
                                        if (file) setCover({ file, preview: URL.createObjectURL(file) });
                                    }}
                                    className="hidden"
                                />
                                <button
                                    type="button"
                                    onClick={() => coverRef.current?.click()}
                                    disabled={!!publishing}
                                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-muted/60 hover:bg-muted border border-border text-xs font-bold text-foreground disabled:opacity-50"
                                >
                                    {cover && (
                                        // eslint-disable-next-line @next/next/no-img-element
                                        <img src={cover.preview} alt="" className="w-4 h-4 rounded object-cover" />
                                    )}
                                    {cover ? 'Cambiar portada' : 'Elegir portada'}
                                </button>
                            </>
                        )}
                    </div>

                    {publishing ? (
                        <span className="inline-flex items-center gap-2 text-xs font-bold text-muted-foreground">
                            <Loader2 className="w-4 h-4 animate-spin" />
                            {publishing}
                        </span>
                    ) : confirming ? (
                        <div className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground">Lo verán todos los usuarios.</span>
                            <button type="button" onClick={publish} className="px-3.5 py-2 rounded-lg bg-brand-red hover:bg-red-600 text-white text-xs font-bold">
                                Publicar ahora
                            </button>
                            <button type="button" onClick={() => setConfirming(false)} className="px-3 py-2 rounded-lg bg-muted text-muted-foreground text-xs font-bold">
                                Cancelar
                            </button>
                        </div>
                    ) : (
                        <button
                            type="button"
                            onClick={() => setConfirming(true)}
                            disabled={!canPublish}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand-red hover:bg-red-600 text-white text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                            <Send className="w-3.5 h-3.5" />
                            Publicar
                        </button>
                    )}
                </div>
            </section>

            {/* Publicados */}
            <section className="bg-card border border-border rounded-2xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
                    <h2 className="text-xs font-heading font-black uppercase tracking-wider text-foreground">Publicado</h2>
                    <span className="text-[11px] font-mono text-muted-foreground">{posts.length} recientes</span>
                </div>

                {loading ? (
                    <div className="py-10 flex justify-center">
                        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
                    </div>
                ) : loadError ? (
                    <p role="alert" className="py-10 px-5 text-center text-xs text-brand-red">{loadError}</p>
                ) : posts.length === 0 ? (
                    <p className="py-10 text-center text-xs text-muted-foreground">Todavía no hay publicaciones oficiales.</p>
                ) : (
                    <div className="divide-y divide-border">
                        {posts.map((post) => {
                            const urls = getMediaUrls(post.media_url);
                            const thumb = post.cover_url || urls[0];
                            const showVideo = post.media_type === 'video' && !post.cover_url;
                            const isEditing = editing?.id === post.id;

                            return (
                                <div key={post.id} className="p-4 flex items-start gap-3">
                                    <div className="w-16 h-16 rounded-lg overflow-hidden border border-border bg-muted shrink-0 flex items-center justify-center">
                                        {!thumb ? (
                                            <span className="text-[9px] font-mono uppercase text-muted-foreground">{post.media_type || 'texto'}</span>
                                        ) : showVideo ? (
                                            <video src={`${thumb}#t=0.1`} preload="metadata" muted className="w-full h-full object-cover" />
                                        ) : (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img src={thumb} alt="" loading="lazy" className="w-full h-full object-cover" />
                                        )}
                                    </div>

                                    <div className="min-w-0 flex-1 space-y-1.5">
                                        {isEditing ? (
                                            <div className="space-y-2">
                                                <textarea
                                                    value={editing.caption}
                                                    onChange={(e) => setEditing({ id: post.id, caption: e.target.value })}
                                                    rows={4}
                                                    aria-label="Editar texto"
                                                    className="w-full bg-background border border-border rounded-lg px-3 py-2 text-xs text-foreground outline-none focus:border-brand-red/50"
                                                />
                                                <div className="flex gap-2">
                                                    <button type="button" onClick={saveCaption} disabled={busyId === post.id} className="px-3 py-1.5 rounded-lg bg-foreground text-background text-[11px] font-bold disabled:opacity-60">
                                                        {busyId === post.id ? 'Guardando…' : 'Guardar'}
                                                    </button>
                                                    <button type="button" onClick={() => setEditing(null)} className="px-3 py-1.5 rounded-lg bg-muted text-muted-foreground text-[11px] font-bold">
                                                        Cancelar
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <p className={cn('text-xs leading-relaxed line-clamp-3 whitespace-pre-line', post.caption ? 'text-foreground' : 'text-muted-foreground italic')}>
                                                {post.caption || 'Sin texto'}
                                            </p>
                                        )}
                                        <p className="text-[10px] font-mono text-muted-foreground">
                                            {new Date(post.created_at).toLocaleDateString('es-ES', { day: '2-digit', month: 'short', year: 'numeric' })}
                                            {urls.length > 1 && ` · ${urls.length} fotos`}
                                            {` · ${post.likes} likes · ${post.comments} comentarios · ${post.view_count ?? 0} vistas`}
                                        </p>
                                    </div>

                                    <div className="flex items-center gap-1 shrink-0">
                                        {deleteId === post.id ? (
                                            <>
                                                <button type="button" onClick={() => remove(post.id)} disabled={busyId === post.id} className="px-2 py-1 rounded bg-brand-red text-white text-[11px] font-bold disabled:opacity-60">
                                                    {busyId === post.id ? 'Eliminando…' : 'Eliminar'}
                                                </button>
                                                <button type="button" onClick={() => setDeleteId(null)} className="px-2 py-1 rounded bg-muted text-muted-foreground text-[11px] font-bold">
                                                    No
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                <Link href={`/dashboard/post/${post.id}`} title="Ver" aria-label="Ver publicación" className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground">
                                                    <ExternalLink className="w-3.5 h-3.5" />
                                                </Link>
                                                <button type="button" onClick={() => setEditing({ id: post.id, caption: post.caption || '' })} title="Editar texto" aria-label="Editar texto" className="p-2 rounded-lg hover:bg-muted text-muted-foreground hover:text-foreground">
                                                    <Pencil className="w-3.5 h-3.5" />
                                                </button>
                                                <button type="button" onClick={() => setDeleteId(post.id)} title="Eliminar" aria-label="Eliminar publicación" className="p-2 rounded-lg hover:bg-brand-red/10 text-muted-foreground hover:text-brand-red">
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}
