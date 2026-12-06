"use client";

import { useState, useEffect, useRef } from "react";
import { Send, Trash2, ArrowUpRight } from "lucide-react";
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

    // Sync state whenever router.refresh() brings updated server posts
    useEffect(() => {
        setPosts(initialPosts);
    }, [initialPosts]);

    // Revoke preview object URL on unmount / change to avoid memory leaks
    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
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
            const url = URL.createObjectURL(file);
            setPreviewUrl(url);
            setMediaType(file.type.startsWith('video/') ? 'video' : 'image');
        } else {
            setPreviewUrl(null);
            setMediaType('image');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between sm:items-center bg-card p-5 rounded-2xl border border-border gap-4">
                <div>
                    <h2 className="text-sm font-heading font-black text-foreground uppercase tracking-wider">Gestionar Muro</h2>
                    <p className="text-muted-foreground text-xs mt-0.5">Publica actualizaciones visibles en el perfil público de tu centro.</p>
                </div>
                <a
                    href={`/gym/${centerId}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 bg-foreground text-background px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider hover:opacity-90 transition-opacity shrink-0"
                >
                    <span>Ver perfil público</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
            </div>

            <div className="grid lg:grid-cols-3 gap-6">
                {/* Create Post */}
                <div className="lg:col-span-1">
                    <div className="bg-card border border-border rounded-2xl p-5 sticky top-8">
                        <h3 className="text-xs font-heading font-black text-foreground uppercase tracking-wider mb-4">Nueva Publicación</h3>
                        <form onSubmit={handlePost} className="space-y-4">
                            <textarea
                                name="content"
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                placeholder="Comparte una novedad, evento o logro de la comunidad..."
                                className="w-full h-32 bg-muted/35 border border-border rounded-xl p-3.5 text-foreground placeholder:text-muted-foreground outline-none focus:border-brand-red text-sm resize-none"
                            />

                            <div>
                                <label className="block text-[10px] font-mono font-bold uppercase tracking-widest text-muted-foreground mb-2">
                                    Adjuntar imagen o vídeo
                                </label>
                                <input
                                    ref={fileInputRef}
                                    name="media"
                                    type="file"
                                    accept="image/*,video/*"
                                    onChange={handleFileChange}
                                    className="w-full text-xs text-muted-foreground file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-muted file:text-foreground hover:file:bg-muted/80"
                                />
                                {previewUrl && (
                                    <div className="mt-3 relative rounded-xl overflow-hidden aspect-video border border-border bg-muted">
                                        {mediaType === 'image' ? (
                                            <img src={previewUrl} alt="Vista previa" className="w-full h-full object-cover" />
                                        ) : (
                                            <video src={previewUrl} className="w-full h-full object-cover" controls playsInline />
                                        )}
                                        <button
                                            type="button"
                                            aria-label="Quitar archivo"
                                            onClick={() => {
                                                setPreviewUrl(null);
                                                if (fileInputRef.current) fileInputRef.current.value = "";
                                            }}
                                            className="absolute top-2 right-2 p-1.5 bg-black/70 text-white rounded-lg hover:bg-brand-red transition-colors"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                )}
                            </div>

                            <label className="flex items-center gap-2.5 py-1 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={postAsCenter}
                                    onChange={(e) => setPostAsCenter(e.target.checked)}
                                    className="w-4 h-4 accent-brand-red rounded"
                                />
                                <span className="text-xs font-semibold text-foreground">
                                    Publicar como cuenta oficial del centro
                                </span>
                            </label>

                            <button
                                type="submit"
                                disabled={isPosting}
                                className="w-full bg-brand-red text-white py-3 rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-red-600 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
                            >
                                <Send className="w-3.5 h-3.5" />
                                {isPosting ? "Publicando..." : "Publicar ahora"}
                            </button>
                        </form>
                    </div>
                </div>

                {/* Posts Feed */}
                <div className="lg:col-span-2 space-y-4">
                    {(!posts || posts.length === 0) ? (
                        <div className="bg-card border border-border rounded-2xl p-12 text-center">
                            <p className="text-sm font-semibold text-muted-foreground">Aún no hay publicaciones en el muro del centro.</p>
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
