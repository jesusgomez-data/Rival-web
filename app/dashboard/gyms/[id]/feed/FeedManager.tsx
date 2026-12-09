"use client";

import { useState, useEffect, useRef } from "react";
import { Send, Trash2, ArrowUpRight, ImagePlus, Megaphone, Users, Radio, CheckCircle2, Loader2 } from "lucide-react";
import { createPost } from "../../feed-actions";
import { useRouter } from "next/navigation";
import { centerToast } from "../centerToast";
import GymPostCard from "../../GymPostCard";

export default function FeedManager({ centerId, initialPosts, currentUserId }: any) {
    const router = useRouter();
    const [posts, setPosts] = useState(initialPosts);
    const [content, setContent] = useState("");
    const [isPosting, setIsPosting] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
    const [postAsCenter, setPostAsCenter] = useState(true);
    const fileInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => { setPosts(initialPosts); }, [initialPosts]);

    useEffect(() => {
        return () => { if (previewUrl) URL.revokeObjectURL(previewUrl); };
    }, [previewUrl]);

    async function handlePost(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const hasFile = !!fileInputRef.current?.files?.[0];
        if (!content.trim() && !hasFile) {
            centerToast("Escribe un mensaje o adjunta una imagen/vídeo.", "error");
            return;
        }
        setIsPosting(true);
        const formData = new FormData(e.currentTarget);
        formData.append('postAsCenter', String(postAsCenter));
        const res = await createPost(centerId, formData);
        setIsPosting(false);
        if (res.error) {
            centerToast(res.error, "error");
        } else {
            setContent("");
            setPreviewUrl(null);
            if (fileInputRef.current) fileInputRef.current.value = "";
            centerToast("Publicación creada en el muro", "success");
            router.refresh();
        }
    }

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        if (file) {
            setPreviewUrl(URL.createObjectURL(file));
            setMediaType(file.type.startsWith('video/') ? 'video' : 'image');
        } else {
            setPreviewUrl(null);
            setMediaType('image');
        }
    };

    const postCount = posts?.length ?? 0;

    return (
        <div className="space-y-6">
            {/* Stats + action bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-card border border-border rounded-2xl p-5">
                <div className="flex items-center gap-6">
                    <div className="flex items-center gap-2 text-sm">
                        <Megaphone className="w-4 h-4 text-brand-red" />
                        <span className="font-black text-foreground tabular-nums">{postCount}</span>
                        <span className="text-muted-foreground font-medium">{postCount === 1 ? "publicación" : "publicaciones"}</span>
                    </div>
                    <span className="inline-flex items-center overflow-hidden rounded-full border border-emerald-500/20 text-[10px] font-black uppercase tracking-wider">
                        <span className="flex items-center gap-1 bg-emerald-500/10 px-2.5 py-1 text-emerald-600 dark:text-emerald-400">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse shrink-0" />
                            Muro
                        </span>
                        <span className="bg-emerald-500 px-2.5 py-1 text-white">Público</span>
                    </span>
                </div>
                <a
                    href={`/gym/${centerId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 bg-foreground text-background px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-85 transition-opacity shrink-0"
                >
                    Ver perfil público
                    <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
            </div>

            <div className="grid lg:grid-cols-3 gap-6 items-start">
                {/* ── Composer ── */}
                <div className="lg:col-span-1 sticky top-8">
                    <div className="bg-card border border-border rounded-2xl overflow-hidden">
                        {/* composer header */}
                        <div className="px-5 pt-5 pb-3 border-b border-border flex items-center gap-3">
                            <div className="w-8 h-8 rounded-xl bg-brand-red/10 border border-brand-red/20 flex items-center justify-center shrink-0">
                                <Radio className="w-4 h-4 text-brand-red" />
                            </div>
                            <div>
                                <p className="text-xs font-heading font-black uppercase tracking-wider text-foreground">Nueva Publicación</p>
                                <p className="text-[10px] text-muted-foreground">Llega a toda la comunidad del centro</p>
                            </div>
                        </div>

                        <form onSubmit={handlePost} className="p-5 space-y-4">
                            {/* Textarea */}
                            <div className="relative">
                                <textarea
                                    name="content"
                                    value={content}
                                    onChange={(e) => setContent(e.target.value)}
                                    placeholder="Comparte una novedad, evento o logro de la comunidad..."
                                    maxLength={1000}
                                    rows={5}
                                    className="w-full bg-muted/35 border border-border rounded-xl p-3.5 text-foreground placeholder:text-muted-foreground outline-none focus:border-brand-red text-sm resize-none transition-colors"
                                />
                                {content.length > 0 && (
                                    <span className="absolute bottom-3 right-3 text-[10px] text-muted-foreground tabular-nums">
                                        {content.length}/1000
                                    </span>
                                )}
                            </div>

                            {/* Media upload */}
                            {previewUrl ? (
                                <div className="relative rounded-xl overflow-hidden aspect-video border border-border bg-muted">
                                    {mediaType === 'image' ? (
                                        <img src={previewUrl} alt="Vista previa" className="w-full h-full object-cover" />
                                    ) : (
                                        <video src={previewUrl} className="w-full h-full object-cover" controls playsInline />
                                    )}
                                    <button
                                        type="button"
                                        aria-label="Quitar archivo"
                                        onClick={() => { setPreviewUrl(null); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                                        className="absolute top-2 right-2 p-1.5 bg-black/70 text-white rounded-lg hover:bg-brand-red transition-colors"
                                    >
                                        <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                </div>
                            ) : (
                                <label className="flex items-center gap-2.5 w-full px-4 py-2.5 rounded-xl border border-dashed border-border hover:border-brand-red/50 hover:bg-brand-red/[0.03] transition-all cursor-pointer text-muted-foreground hover:text-foreground group">
                                    <ImagePlus className="w-4 h-4 shrink-0 group-hover:text-brand-red transition-colors" />
                                    <span className="text-xs font-medium">Adjuntar imagen o vídeo</span>
                                    <input
                                        ref={fileInputRef}
                                        name="media"
                                        type="file"
                                        accept="image/*,video/*"
                                        onChange={handleFileChange}
                                        className="sr-only"
                                    />
                                </label>
                            )}

                            {/* Post as center toggle */}
                            <label className="flex items-center gap-3 p-3 rounded-xl bg-muted/40 border border-border cursor-pointer select-none hover:bg-muted/60 transition-colors">
                                <div className={`w-4 h-4 rounded border-2 flex items-center justify-center shrink-0 transition-all ${
                                    postAsCenter ? "bg-brand-red border-brand-red" : "border-border bg-background"
                                }`}>
                                    {postAsCenter && <CheckCircle2 className="w-3 h-3 text-white" />}
                                </div>
                                <input
                                    type="checkbox"
                                    checked={postAsCenter}
                                    onChange={(e) => setPostAsCenter(e.target.checked)}
                                    className="sr-only"
                                />
                                <div>
                                    <p className="text-xs font-semibold text-foreground">Publicar como cuenta oficial</p>
                                    <p className="text-[10px] text-muted-foreground">Aparece con el nombre y logo del centro</p>
                                </div>
                            </label>

                            <button
                                type="submit"
                                disabled={isPosting}
                                className="w-full bg-brand-red text-white py-3 rounded-xl text-xs font-black uppercase tracking-wider hover:bg-red-600 active:scale-[0.98] transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                {isPosting ? (
                                    <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Publicando...</>
                                ) : (
                                    <><Send className="w-3.5 h-3.5" /> Publicar ahora</>
                                )}
                            </button>
                        </form>
                    </div>
                </div>

                {/* ── Posts feed ── */}
                <div className="lg:col-span-2 space-y-4">
                    {(!posts || posts.length === 0) ? (
                        <div className="bg-card border border-border rounded-2xl p-14 text-center flex flex-col items-center gap-4">
                            <div className="w-14 h-14 rounded-2xl bg-muted flex items-center justify-center">
                                <Users className="w-7 h-7 text-muted-foreground" />
                            </div>
                            <div>
                                <p className="font-heading font-black italic uppercase text-lg text-foreground">Tu muro está vacío</p>
                                <p className="text-sm text-muted-foreground mt-1 max-w-xs mx-auto">
                                    Publica resultados, novedades o fotos del box para que la comunidad lo vea.
                                </p>
                            </div>
                        </div>
                    ) : (
                        posts.map((post: any) => (
                            <GymPostCard
                                key={post.id}
                                post={post}
                                organizationId={centerId}
                                currentUserId={currentUserId}
                                isStaff={true}
                            />
                        ))
                    )}
                </div>
            </div>
        </div>
    );
}
