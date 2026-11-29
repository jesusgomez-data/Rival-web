'use client'
import { PROFILE_PUBLIC_COLUMNS } from "@/lib/profile-columns";

import { useEffect, useState } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { Loader2, ArrowLeft, Trophy } from 'lucide-react'
import Link from 'next/link'
import FeedPost from '../../FeedPost'
import { useLanguage } from '@/app/LanguageContext'

export default function PostPage() {
    const params = useParams()
    const router = useRouter()
    const { language } = useLanguage()
    const postId = params.id as string
    const [post, setPost] = useState<any>(null)
    const [loading, setLoading] = useState(true)
    const [currentUser, setCurrentUser] = useState<any>(null)
    const [errorMsg, setErrorMsg] = useState<string | null>(null)
    const supabase = createClient()

    useEffect(() => {
        async function loadPost() {
            if (!postId) return;
            setLoading(true)
            setErrorMsg(null)
            try {
                const { data: { user } } = await supabase.auth.getUser()
                setCurrentUser(user)

                console.log("[PostPage] Buscando señal ID:", postId)
                
                // Intento 1: Con todos los joins completos (incluye workout completo)
                let result = await supabase
                    .from('posts')
                    .select(`
                        *,
                        profiles:user_id (${PROFILE_PUBLIC_COLUMNS}),
                        workouts:workout_id (*),
                        likes (user_id),
                        comments:comments(count)
                    `)
                    .eq('id', postId)
                    .single()

                // Intento 2: Básico si el anterior falla (por si alguna relación falló)
                if (result.error && result.error.code !== 'PGRST116') {
                    result = await supabase
                        .from('posts')
                        .select('*')
                        .eq('id', postId)
                        .single()
                }

                if (result.error) {
                    if (result.error.code === 'PGRST116') {
                        setErrorMsg(language === 'es' ? 'Esta publicación ya no existe o fue eliminada.' : 'This post no longer exists or was deleted.')
                    } else {
                        setErrorMsg(language === 'es' ? 'No pudimos cargar esta publicación. Inténtalo de nuevo.' : 'Could not load this post. Please try again.')
                    }
                } else {
                    setPost(result.data)
                }
            } catch (err: any) {
                console.error("[PostPage] Error en catch:", err)
                setErrorMsg(err.message || 'Error desconocido')
            } finally {
                setLoading(false)
            }
        }

        loadPost()
    }, [postId, supabase])

    const formatTimeAgo = (date: string) => {
        try {
            const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
            if (seconds < 60) return `${seconds}s`;
            const minutes = Math.floor(seconds / 60);
            if (minutes < 60) return `${minutes}m`;
            const hours = Math.floor(minutes / 60);
            if (hours < 24) return `${hours}h`;
            return `${Math.floor(hours / 24)}d`;
        } catch (e) { return 'recientemente'; }
    }

    if (loading) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="text-center space-y-4">
                    <div className="w-12 h-12 border-4 border-brand-red border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-muted-foreground text-sm font-bold uppercase tracking-widest animate-pulse">
                        {language === 'es' ? 'Localizando señal...' : 'Locating signal...'}
                    </p>
                </div>
            </div>
        )
    }

    if (errorMsg || !post) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background p-6">
                <div className="text-center space-y-6 max-w-sm">
                    <div className="w-20 h-20 bg-card rounded-full flex items-center justify-center mx-auto border border-border">
                        <Trophy className="w-10 h-10 text-muted-foreground opacity-60" />
                    </div>
                    <div className="space-y-3">
                        <h2 className="text-xl font-heading font-black italic uppercase text-foreground tracking-tighter">
                            {language === 'es' ? 'PUBLICACIÓN NO DISPONIBLE' : 'POST UNAVAILABLE'}
                        </h2>
                        <p className="text-sm text-muted-foreground font-medium">
                            {errorMsg || (language === 'es' ? 'Esta publicación ya no existe o fue eliminada.' : 'This post does not exist.')}
                        </p>
                    </div>
                    <Link 
                        href="/dashboard" 
                        className="inline-flex items-center gap-2 text-brand-red font-black uppercase tracking-widest text-xs hover:gap-4 transition-all"
                    >
                        <ArrowLeft className="w-4 h-4" />
                        {language === 'es' ? 'VOLVER AL FEED' : 'BACK TO FEED'}
                    </Link>
                </div>
            </div>
        )
    }

    return (
        <div className="max-w-3xl mx-auto py-6 md:py-12 px-0 sm:px-4 lg:px-8 space-y-6">
            <div className="flex items-center gap-4 mb-8 px-4 sm:px-0">
                <button
                    type="button"
                    onClick={() => (typeof window !== 'undefined' && window.history.length > 1 ? router.back() : router.push('/dashboard'))}
                    className="p-3 bg-card hover:bg-muted rounded-2xl border border-border transition-all group"
                    aria-label="Volver"
                >
                    <ArrowLeft className="w-5 h-5 text-muted-foreground group-hover:text-foreground transition-colors" />
                </button>
                <div>
                    <h1 className="text-2xl font-heading font-black italic uppercase text-foreground tracking-tighter leading-none">
                        {language === 'es' ? 'PUBLICACIÓN ' : 'POST '}<span className="text-brand-red">{language === 'es' ? 'DETALLE' : 'DETAILS'}</span>
                    </h1>
                    <p className="text-[10px] text-muted-foreground font-black uppercase tracking-[0.2em] mt-1.5">
                        {language === 'es' ? 'Rival Fit Comunidad' : 'Rival Fit Community'}
                    </p>
                </div>
            </div>

            <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <FeedPost
                    postId={post.id}
                    username={post.profiles?.username}
                    user={post.profiles?.full_name || "Atleta"}
                    action={post.media_type === 'class_result' ? (language === 'es' ? "ha completado una sesión de clase" : "completed a class session") : post.workout_id ? (language === 'es' ? "ha completado un entrenamiento" : "completed a workout") : (language === 'es' ? "ha publicado una actualización" : "posted an update")}
                    time={formatTimeAgo(post.created_at)}
                    avatar={post.profiles?.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(post.profiles?.full_name || 'User')}&background=random`}
                    image={post.media_url}
                    initialLikes={post.likes ? post.likes.length : 0}
                    hasLikedInitial={post.likes?.some((l: any) => l.user_id === currentUser?.id) || false}
                    comments={post.comments?.[0]?.count || 0}
                    highlight={post.workouts?.title}
                    workoutData={post.workouts}
                    mediaType={post.media_type}
                    caption={post.caption}
                    currentUserId={currentUser?.id}
                    authorId={post.user_id}
                    isOfficial={post.profiles?.is_official}
                    post_type={post.post_type || post.media_type}
                    wod_data={post.wod_data ?? (post.post_type === 'wod' ? post.media_url : null)}
                    music_url={post.music_url}
                    music_title={post.music_title}
                    music_artist={post.music_artist}
                    cover_url={post.cover_url}
                    thumbnail_url={post.thumbnail_url}
                    viewCount={post.view_count || 0}
                />
            </div>
        </div>
    )
}
