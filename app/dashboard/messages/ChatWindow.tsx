'use client'

import React, { useEffect, useRef, useState, useCallback } from 'react'
import Image from 'next/image'
import { format, isToday, isYesterday, isSameDay } from 'date-fns'
import { es } from 'date-fns/locale'
import {
    Send, Loader2, MessageSquarePlus, ChevronLeft, Trash2, Edit2,
    X, Check, Copy, Smile, ChevronDown, Film, Eye, EyeOff,
    Camera, Video, Mic, Users, ImagePlus, Search, Square, Play, Pause, RefreshCw, Reply
} from 'lucide-react'
import { clsx } from 'clsx'
import { motion, AnimatePresence } from 'framer-motion'
import dynamic from 'next/dynamic'
import type { Theme, EmojiClickData } from 'emoji-picker-react'
const EmojiPicker = dynamic(() => import('emoji-picker-react'), { ssr: false })
import MentionText from '@/components/MentionText'
import MentionInput from '@/components/MentionInput'
import { createClient } from '@/utils/supabase/client'
import { markViewOnceViewed } from './actions'
import { playEmojiSound, playSendSound, playReceiveSound, playNudgeSound } from './emojiSounds'
import { useTheme } from '../../ThemeContext'
import LikeFist from '@/components/LikeFist'

const QUICK_EMOJIS = ['❤️', '🔥', '💪', '😂', '😮', '👏', '🏆', '⚡']

function audioExtFromMime(mime: string): string {
    const m = (mime || '').toLowerCase()
    if (m.includes('mp4') || m.includes('aac') || m.includes('m4a')) return 'm4a'
    if (m.includes('ogg')) return 'ogg'
    return 'webm'
}

// MSN-style emoji shortcuts → big flying emoji
const MSN_SHORTCUTS: Record<string, string> = {
    ':)': '😊', ':D': '😄', ':(': '😢', ';)': '😉', ':P': '😛',
    ':O': '😮', ":'(": '😭', 'XD': '😆', '<3': '❤️', ':*': '😘',
}

function isEmojiOnly(text: string): boolean {
    if (!text?.trim()) return false
    const t = text.trim()
    if (t.length > 14) return false
    // Unicode emoji detection
    const emojiRegex = /^[\p{Emoji_Presentation}\p{Extended_Pictographic}\s]+$/u
    return emojiRegex.test(t)
}

function DateSeparator({ date, dk }: { date: Date; dk?: boolean }) {
    let label: string
    if (isToday(date)) label = 'Hoy'
    else if (isYesterday(date)) label = 'Ayer'
    else label = format(date, "EEEE d 'de' MMMM", { locale: es })
    return (
        <div className="flex items-center gap-3 my-5 px-2">
            <div className={clsx("flex-1 h-px", dk ? "bg-white/[0.05]" : "bg-gray-200")} />
            <span className={clsx("text-[9px] font-black uppercase tracking-widest px-3 py-1 rounded-full border shrink-0", dk ? "border-white/[0.07] bg-white/[0.03] text-white/25" : "border-gray-200 bg-white text-gray-400")}>
                {label}
            </span>
            <div className={clsx("flex-1 h-px", dk ? "bg-white/[0.05]" : "bg-gray-200")} />
        </div>
    )
}

function formatAudioTime(seconds: number): string {
    if (!isFinite(seconds) || seconds < 0) return '0:00'
    const m = Math.floor(seconds / 60)
    const s = Math.floor(seconds % 60)
    return `${m}:${s.toString().padStart(2, '0')}`
}

// Reproductor de notas de voz con diseño propio: reemplaza el <audio controls>
// nativo, que en Safari/iOS se ve como un simple botón sin estilo (o el texto
// "Error" reemplazándolo por completo cuando el formato falla al cargar).
function VoiceMessagePlayer({ src, isMine, dk }: { src: string; isMine: boolean; dk?: boolean }) {
    const audioRef = useRef<HTMLAudioElement | null>(null)
    const [isPlaying, setIsPlaying] = useState(false)
    const [duration, setDuration] = useState(0)
    const [currentTime, setCurrentTime] = useState(0)
    const [hasError, setHasError] = useState(false)
    const [isLoading, setIsLoading] = useState(false)

    const togglePlay = () => {
        const audio = audioRef.current
        if (!audio) return
        if (hasError) {
            // Reintento manual: recarga el <audio> desde cero antes de reproducir.
            setHasError(false)
            setIsLoading(true)
            audio.load()
            audio.play().catch(() => setHasError(true))
            return
        }
        if (isPlaying) {
            audio.pause()
        } else {
            audio.play().catch(() => setHasError(true))
        }
    }

    const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0
    const accent = isMine ? 'text-white' : 'text-brand-red'
    const trackBg = isMine ? 'bg-white/25' : dk ? 'bg-white/15' : 'bg-gray-300'
    const trackFill = isMine ? 'bg-white' : 'bg-brand-red'

    return (
        <div className="flex items-center gap-2.5 min-w-[200px]">
            <audio
                ref={audioRef}
                src={src}
                preload="metadata"
                onLoadedMetadata={(e) => { const d = e.currentTarget.duration; if (isFinite(d)) setDuration(d); setIsLoading(false) }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => { setIsPlaying(false); setCurrentTime(0) }}
                onWaiting={() => setIsLoading(true)}
                onCanPlay={() => setIsLoading(false)}
                onError={() => { setIsLoading(false); setIsPlaying(false); setHasError(true) }}
                className="hidden"
            />
            <button
                type="button"
                onClick={togglePlay}
                className={clsx(
                    'w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all active:scale-90',
                    hasError
                        ? 'bg-red-500/15 text-red-400'
                        : isMine ? 'bg-white/20 hover:bg-white/30' : 'bg-brand-red/15 hover:bg-brand-red/25'
                )}
                aria-label={hasError ? 'Reintentar' : isPlaying ? 'Pausar' : 'Reproducir'}
            >
                {isLoading ? (
                    <Loader2 className={clsx('w-4 h-4 animate-spin', accent)} />
                ) : hasError ? (
                    <RefreshCw className="w-4 h-4" />
                ) : isPlaying ? (
                    <Pause className={clsx('w-4 h-4 fill-current', accent)} />
                ) : (
                    <Play className={clsx('w-4 h-4 fill-current ml-0.5', accent)} />
                )}
            </button>

            <div className="flex-1 min-w-0">
                {hasError ? (
                    <span className="text-[11px] font-bold text-red-400">Audio no disponible · toca para reintentar</span>
                ) : (
                    <>
                        <div className={clsx('h-1 rounded-full w-full overflow-hidden', trackBg)}>
                            <div className={clsx('h-full rounded-full transition-all', trackFill)} style={{ width: `${progressPct}%` }} />
                        </div>
                        <span className={clsx('text-[10px] font-bold mt-1 block', isMine ? 'text-white/60' : dk ? 'text-white/40' : 'text-gray-500')}>
                            {formatAudioTime(isPlaying || currentTime > 0 ? currentTime : duration)}
                        </span>
                    </>
                )}
            </div>
        </div>
    )
}

// View-once fullscreen viewer with 30-second countdown
function ViewOnceViewer({ msg, onClose, onViewed }: { msg: any; onClose: () => void; onViewed: () => void }) {
    const [seconds, setSeconds] = useState(30)
    const [hasMarked, setHasMarked] = useState(false)

    useEffect(() => {
        if (!hasMarked) {
            setHasMarked(true)
            onViewed()
        }
        const t = setInterval(() => {
            setSeconds(s => {
                if (s <= 1) { clearInterval(t); onClose(); return 0 }
                return s - 1
            })
        }, 1000)
        return () => clearInterval(t)
    }, [])

    const isVideo = msg.type === 'view_once_video'

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="dark-section fixed inset-0 z-[200] bg-black flex flex-col"
        >
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-12 pb-4 bg-gradient-to-b from-black to-transparent absolute top-0 left-0 right-0 z-10">
                <button onClick={onClose} className="p-2 bg-white/10 rounded-full hover:bg-white/20 transition-colors">
                    <X className="w-5 h-5 text-white" />
                </button>
                <div className="flex items-center gap-2 bg-black/60 backdrop-blur-xl px-4 py-2 rounded-full border border-white/10 shadow-2xl">
                    <Eye className="w-4 h-4 text-brand-red animate-pulse" />
                    <span className="text-white font-black text-sm">{seconds}s</span>
                    <div className="w-20 h-1 bg-white/20 rounded-full overflow-hidden ml-2">
                        <motion.div
                            className="h-full bg-brand-red rounded-full"
                            style={{ width: `${(seconds / 30) * 100}%` }}
                            transition={{ duration: 1 }}
                        />
                    </div>
                </div>
                <div className="w-9" />
            </div>

            {/* Media */}
            <div className="flex-1 flex items-center justify-center p-4">
                {isVideo ? (
                    <video
                        src={msg.video_url}
                        autoPlay
                        playsInline
                        controls={false}
                        className="max-w-full max-h-full object-contain rounded-2xl shadow-[0_0_50px_rgba(220,38,38,0.2)]"
                    />
                ) : (
                    <Image
                        src={msg.image_url}
                        alt="Ver una vez"
                        width={1000}
                        height={1000}
                        className="max-w-full max-h-full object-contain rounded-2xl shadow-[0_0_50px_rgba(220,38,38,0.2)]"
                    />
                )}
            </div>

            <p className="text-center text-white/30 text-[10px] font-black uppercase tracking-widest pb-8 italic">
                Solo puedes ver esto una vez
            </p>
        </motion.div>
    )
}

interface ChatWindowProps {
    messages: any[]
    otherPerson: any
    currentUserId: string
    conversationId?: string | null
    myProfile?: any
    onSendMessage: (text: string, imageUrl?: string, videoUrl?: string, isViewOnce?: boolean, documentUrl?: string, documentName?: string, audioUrl?: string, replyToId?: string, gifUrl?: string) => void
    onUploadImage?: (file: File) => Promise<{ url?: string; error?: string }>
    onUploadVideo?: (file: File) => Promise<{ url?: string; error?: string }>
    onUploadAudio?: (file: File) => Promise<{ url?: string; error?: string }>
    onDeleteMessage?: (id: string) => Promise<any> | void
    onEditMessage?: (id: string, text: string) => void
    onToggleLike?: (id: string, currentStatus: boolean) => void
    onDeleteConversation?: () => void
    isLoading?: boolean
    onBack?: () => void
    isOnline?: boolean
    otherParticipantLastRead?: string | null
}

export default function ChatWindow({
    messages, otherPerson, currentUserId, conversationId, myProfile,
    onSendMessage, onUploadImage, onUploadVideo, onUploadAudio,
    onDeleteMessage, onEditMessage, onToggleLike, onDeleteConversation,
    isLoading, onBack, isOnline, otherParticipantLastRead,
}: ChatWindowProps) {
    const scrollRef = useRef<HTMLDivElement>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const videoInputRef = useRef<HTMLInputElement>(null)
    const typingChannelRef = useRef<any>(null)
    const lastTypingSentRef = useRef(0)
    const longPressTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
    const prevMsgLenRef = useRef(0)
    const doubleTapRef = useRef<{ id: string; time: number } | null>(null)

    const [inputValue, setInputValue] = useState('')
    const [editingId, setEditingId] = useState<string | null>(null)
    const [editValue, setEditValue] = useState('')
    const [isUploading, setIsUploading] = useState(false)
    const [lightboxUrl, setLightboxUrl] = useState<string | null>(null)
    const [lightboxIsVideo, setLightboxIsVideo] = useState(false)
    const [likedAnimId, setLikedAnimId] = useState<string | null>(null)
    const [showEmoji, setShowEmoji] = useState(false)
    const [deletingId, setDeletingId] = useState<string | null>(null)
    const [confirmDeleteConv, setConfirmDeleteConv] = useState(false)
    const [isOtherTyping, setIsOtherTyping] = useState(false)
    const [actionSheet, setActionSheet] = useState<{ msg: any; isMine: boolean } | null>(null)
    const [showScrollBtn, setShowScrollBtn] = useState(false)
    const [unreadBadge, setUnreadBadge] = useState(0)
    const [isViewOnceMode, setIsViewOnceMode] = useState(false)
    const [viewOnceMsg, setViewOnceMsg] = useState<any | null>(null)
    const [viewedIds, setViewedIds] = useState<Set<string>>(new Set())
    const [showMediaPicker, setShowMediaPicker] = useState(false)
    const [pendingMediaPreview, setPendingMediaPreview] = useState<{ url: string; type: 'image' | 'video' } | null>(null)
    const [pendingMediaFile, setPendingMediaFile] = useState<File | null>(null)
    const [replyingTo, setReplyingTo] = useState<any>(null)
    
    // Audio Recording
    const [isRecording, setIsRecording] = useState(false)
    const [recordingDuration, setRecordingDuration] = useState(0)
    const mediaRecorderRef = useRef<MediaRecorder | null>(null)
    const audioChunksRef = useRef<Blob[]>([])
    // Formato realmente negociado con el navegador — nunca asumir 'audio/webm'.
    // Safari/iOS no soporta grabar NI reproducir webm; si se fuerza esa
    // etiqueta sobre un blob que en realidad es mp4/aac, el audio queda
    // "roto" (Safari muestra "Error" en el reproductor nativo).
    const recordedMimeTypeRef = useRef<string>('audio/webm')
    const recordingIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
    const shouldSendAudioRef = useRef(false)
    const [pendingAudioBlob, setPendingAudioBlob] = useState<Blob | null>(null)
    const [pendingAudioUrl, setPendingAudioUrl] = useState<string | null>(null)
    // ── MSN Search ───────────────────────────────────────────────────────────
    const [showSearch, setShowSearch] = useState(false)
    const [searchQuery, setSearchQuery] = useState('')
    const searchInputRef = useRef<HTMLInputElement>(null)

    // ── MSN Flying emoji ─────────────────────────────────────────────────────
    const [flyingEmoji, setFlyingEmoji] = useState<{ text: string; key: number } | null>(null)
    const [nudging, setNudging] = useState(false)
    const prevMsgIdsRef = useRef<Set<string>>(new Set())

    const supabase = createClient()
    const { theme } = useTheme()
    const dk = theme === 'dark'

    const isGroup = otherPerson?.isGroup
    const groupName = otherPerson?.groupName
    const groupMembers: any[] = otherPerson?.members || []

    const getSenderProfile = useCallback((senderId: string) => {
        return groupMembers.find(m => m.id === senderId)
    }, [groupMembers])

    // Typing indicator
    useEffect(() => {
        if (!conversationId) return
        let timeout: ReturnType<typeof setTimeout> | null = null
        const channel = supabase
            .channel(`typing:${conversationId}`)
            .on('broadcast', { event: 'typing' }, ({ payload }: any) => {
                if (payload?.userId !== currentUserId) {
                    setIsOtherTyping(true)
                    if (timeout) clearTimeout(timeout)
                    timeout = setTimeout(() => setIsOtherTyping(false), 3000)
                }
            })
            .subscribe()
        typingChannelRef.current = channel
        return () => { if (timeout) clearTimeout(timeout); supabase.removeChannel(channel) }
    }, [conversationId, currentUserId])

    const sendTypingEvent = useCallback(() => {
        const now = Date.now()
        if (now - lastTypingSentRef.current < 2000) return
        lastTypingSentRef.current = now
        typingChannelRef.current?.send({ type: 'broadcast', event: 'typing', payload: { userId: currentUserId } }).catch(() => {})
    }, [currentUserId])

    // Auto-scroll
    useEffect(() => {
        const el = scrollRef.current
        if (!el || messages.length === 0) return
        const isNew = messages.length > prevMsgLenRef.current
        const isInitial = prevMsgLenRef.current === 0
        prevMsgLenRef.current = messages.length
        if (!isNew) return
        const dist = el.scrollHeight - el.scrollTop - el.clientHeight
        if (isInitial || dist < 150) { el.scrollTop = el.scrollHeight; setUnreadBadge(0); setShowScrollBtn(false) }
        else { setUnreadBadge(c => c + 1); setShowScrollBtn(true) }
    }, [messages.length])

    const handleScroll = useCallback(() => {
        const el = scrollRef.current; if (!el) return
        const dist = el.scrollHeight - el.scrollTop - el.clientHeight
        if (dist < 60) { setShowScrollBtn(false); setUnreadBadge(0) } else { setShowScrollBtn(true) }
    }, [])

    const scrollToBottom = useCallback(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' })
        setUnreadBadge(0); setShowScrollBtn(false)
    }, [])

    // Paste image
    useEffect(() => {
        const handlePaste = async (e: ClipboardEvent) => {
            const file = e.clipboardData?.files[0]
            if (!file?.type.startsWith('image/') || !onUploadImage) return
            e.preventDefault()
            setIsUploading(true)
            const result = await onUploadImage(file)
            setIsUploading(false)
            if (result.url) onSendMessage('', result.url)
        }
        window.addEventListener('paste', handlePaste)
        return () => window.removeEventListener('paste', handlePaste)
    }, [onUploadImage, onSendMessage])

    // Close emoji
    useEffect(() => {
        if (!showEmoji) return
        const handle = (e: MouseEvent) => {
            const t = e.target as Element
            if (!t.closest('[data-emoji-picker]') && !t.closest('[data-emoji-btn]')) setShowEmoji(false)
        }
        document.addEventListener('mousedown', handle)
        return () => document.removeEventListener('mousedown', handle)
    }, [showEmoji])

    // ── Flying emoji: triggers when new emoji-only message arrives ──────────
    useEffect(() => {
        if (!messages.length) return
        const last = messages[messages.length - 1]
        if (!last?.text || prevMsgIdsRef.current.has(last.id)) return
        prevMsgIdsRef.current.add(last.id)

        // Check for MSN shortcuts first, then plain emoji
        let text = last.text.trim()
        const shortcut = MSN_SHORTCUTS[text]
        if (shortcut) text = shortcut

        if (isEmojiOnly(text)) {
            setFlyingEmoji({ text, key: Date.now() })
            setTimeout(() => setFlyingEmoji(null), 2400)
            // Play the emoji's themed sound
            playEmojiSound(text.trim())
        } else {
            // Regular incoming message sound
            playReceiveSound()
        }

        // Nudge detection: if message is 💥 from other person
        if (last.text === '💥' && last.sender_id !== currentUserId) {
            setNudging(true)
            if ('vibrate' in navigator) navigator.vibrate([60, 40, 60, 40, 120])
            setTimeout(() => setNudging(false), 900)
        }
    }, [messages, currentUserId])

    const sendNudge = useCallback(() => {
        onSendMessage('💥')
        setNudging(true)
        playNudgeSound()
        if ('vibrate' in navigator) navigator.vibrate([60, 40, 60, 40, 120])
        setTimeout(() => setNudging(false), 900)
    }, [onSendMessage])

    const toggleSearch = useCallback(() => {
        setShowSearch(v => {
            if (!v) setTimeout(() => searchInputRef.current?.focus(), 80)
            else setSearchQuery('')
            return !v
        })
    }, [])

    const handleSend = useCallback(() => {
        if (pendingMediaFile) {
            handleSendMedia()
            return
        }
        if (!inputValue.trim()) return
        // Replace MSN shortcuts before sending
        const text = inputValue.trim()
        const words = text.split(' ')
        const converted = words.map(w => MSN_SHORTCUTS[w] || w).join(' ')
        onSendMessage(converted, undefined, undefined, false, undefined, undefined, undefined, replyingTo?.id)
        setInputValue('')
        setReplyingTo(null)
        // Sound: emoji-specific if emoji-only, otherwise send swoosh
        if (isEmojiOnly(converted)) playEmojiSound(converted)
        else playSendSound()
    }, [inputValue, onSendMessage, pendingMediaFile, replyingTo])

    const handleSendMedia = useCallback(async () => {
        if (!pendingMediaFile) return
        setIsUploading(true)
        let result: { url?: string; error?: string } = {}
        if (pendingMediaPreview?.type === 'video') {
            result = await (onUploadVideo?.(pendingMediaFile) || Promise.resolve({ error: 'No video upload' }))
            if (result.url) onSendMessage(inputValue.trim(), undefined, result.url, isViewOnceMode, undefined, undefined, undefined, replyingTo?.id)
        } else {
            result = await (onUploadImage?.(pendingMediaFile) || Promise.resolve({ error: 'No upload' }))
            if (result.url) onSendMessage(inputValue.trim(), result.url, undefined, isViewOnceMode, undefined, undefined, undefined, replyingTo?.id)
        }
        setIsUploading(false)
        setPendingMediaPreview(null)
        setPendingMediaFile(null)
        setInputValue('')
        setIsViewOnceMode(false)
        setReplyingTo(null)
    }, [pendingMediaFile, pendingMediaPreview, inputValue, isViewOnceMode, onUploadImage, onUploadVideo, onSendMessage, replyingTo])

    // Prioriza formatos reproducibles en TODOS los navegadores objetivo. mp4/aac
    // reproduce nativamente en Safari/iOS, Chrome y Firefox; webm/opus solo en
    // Chrome/Firefox (Safari lo rechaza). Si nada de la lista está soportado,
    // se deja que el navegador use su default y esa cadena real se usa en el
    // blob final — nunca se asume 'audio/webm' a ciegas.
    const pickAudioMimeType = () => {
        const candidates = ['audio/mp4', 'audio/aac', 'audio/webm;codecs=opus', 'audio/webm', 'audio/ogg']
        for (const type of candidates) {
            if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported?.(type)) return type
        }
        return ''
    }

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            const preferredType = pickAudioMimeType()
            const mediaRecorder = preferredType ? new MediaRecorder(stream, { mimeType: preferredType }) : new MediaRecorder(stream)
            // mediaRecorder.mimeType es la fuente de verdad: si el navegador no
            // soportó exactamente `preferredType`, ajustó a lo que sí soporta.
            recordedMimeTypeRef.current = mediaRecorder.mimeType || preferredType || 'audio/webm'
            mediaRecorderRef.current = mediaRecorder
            audioChunksRef.current = []

            mediaRecorder.ondataavailable = e => { if (e.data.size > 0) audioChunksRef.current.push(e.data) }
            mediaRecorder.onstop = async () => {
                const actualType = recordedMimeTypeRef.current
                const blob = new Blob(audioChunksRef.current, { type: actualType })
                setPendingAudioBlob(blob)
                setPendingAudioUrl(URL.createObjectURL(blob))
                stream.getTracks().forEach(track => track.stop())

                if (shouldSendAudioRef.current) {
                    shouldSendAudioRef.current = false
                    if (onUploadAudio) {
                        setIsUploading(true)
                        const result = await onUploadAudio(new File([blob], `audio.${audioExtFromMime(actualType)}`, { type: actualType }))
                        setIsUploading(false)
                        if (result.url) {
                            onSendMessage('', undefined, undefined, false, undefined, undefined, result.url, replyingTo?.id)
                            setPendingAudioBlob(null)
                            setPendingAudioUrl(null)
                            setReplyingTo(null)
                        }
                    }
                }
            }

            mediaRecorder.start()
            setIsRecording(true)
            setRecordingDuration(0)
            shouldSendAudioRef.current = false

            recordingIntervalRef.current = setInterval(() => {
                setRecordingDuration(prev => prev + 1)
            }, 1000)
        } catch (error) {
            console.error('Error al acceder al micrófono:', error)
            alert('No se pudo acceder al micrófono. Por favor, verifica los permisos.')
        }
    }

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop()
            setIsRecording(false)
            if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current)
        }
    }

    const stopAndSendRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            shouldSendAudioRef.current = true
            mediaRecorderRef.current.stop()
            setIsRecording(false)
            if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current)
        } else if (pendingAudioBlob) {
            handleSendAudio()
        }
    }

    const cancelRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop()
            setIsRecording(false)
            if (recordingIntervalRef.current) clearInterval(recordingIntervalRef.current)
        }
        shouldSendAudioRef.current = false
        setPendingAudioBlob(null)
        setPendingAudioUrl(null)
    }

    const handleSendAudio = async () => {
        if (!pendingAudioBlob || !onUploadAudio) return
        setIsUploading(true)
        const actualType = pendingAudioBlob.type || recordedMimeTypeRef.current
        const result = await onUploadAudio(new File([pendingAudioBlob], `audio.${audioExtFromMime(actualType)}`, { type: actualType }))
        setIsUploading(false)
        if (result.url) {
            onSendMessage('', undefined, undefined, false, undefined, undefined, result.url, replyingTo?.id)
            setPendingAudioBlob(null)
            setPendingAudioUrl(null)
            setReplyingTo(null)
        }
    }

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault()
            if (editingId) handleSaveEdit()
            else handleSend()
        }
    }

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>, type: 'image' | 'video') => {
        const file = e.target.files?.[0]
        if (!file) return
        e.target.value = ''
        const url = URL.createObjectURL(file)
        setPendingMediaPreview({ url, type })
        setPendingMediaFile(file)
        setShowMediaPicker(false)
    }

    const cancelPendingMedia = () => {
        if (pendingMediaPreview) URL.revokeObjectURL(pendingMediaPreview.url)
        setPendingMediaPreview(null)
        setPendingMediaFile(null)
    }

    const handleStartEdit = (msg: any) => { setEditingId(msg.id); setEditValue(msg.text || ''); setActionSheet(null) }
    const handleSaveEdit = () => {
        if (editingId && editValue.trim()) { onEditMessage?.(editingId, editValue.trim()); setEditingId(null); setEditValue('') }
    }

    const handleMessageTap = (msg: any) => {
        const now = Date.now()
        if (doubleTapRef.current?.id === msg.id && now - (doubleTapRef.current?.time ?? 0) < 350) {
            doubleTapRef.current = null
            if (!msg.is_liked) { onToggleLike?.(msg.id, false); setLikedAnimId(msg.id); setTimeout(() => setLikedAnimId(null), 900) }
        } else { doubleTapRef.current = { id: msg.id, time: now } }
    }

    const handleLongPress = (msg: any, isMine: boolean) => {
        if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current)
        longPressTimerRef.current = setTimeout(() => {
            setActionSheet({ msg, isMine })
            if ('vibrate' in navigator) navigator.vibrate(8)
        }, 450)
    }
    const cancelLongPress = () => { if (longPressTimerRef.current) { clearTimeout(longPressTimerRef.current); longPressTimerRef.current = null } }
    const handleDeleteMsg = async (id: string) => { setDeletingId(null); setActionSheet(null); await onDeleteMessage?.(id) }
    const handleCopy = (text: string) => { navigator.clipboard.writeText(text).catch(() => {}); setActionSheet(null) }

    const handleViewOnce = async (msg: any) => {
        setViewOnceMsg(msg)
        await markViewOnceViewed(msg.id)
        setViewedIds(prev => new Set([...prev, msg.id]))
    }

    if (!otherPerson) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center p-10 text-center relative overflow-hidden"
            style={{ background: dk ? 'radial-gradient(ellipse at center, #1a1a2e 0%, #080810 100%)' : 'radial-gradient(ellipse at center, #fef2f2 0%, #f0f2f5 100%)' }}>
                <div className="absolute inset-0 pointer-events-none opacity-[0.03]"
                    style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 1px)', backgroundSize: '28px 28px' }} />
                <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="text-7xl mb-6 relative"
                >
                    💬
                    <motion.div animate={{ scale: [1, 1.2, 1] }} transition={{ repeat: Infinity, duration: 2.5 }}
                        className="absolute -top-2 -right-2 text-2xl">✨</motion.div>
                </motion.div>
                <h3 className={clsx("text-2xl font-black italic mb-2 uppercase tracking-tighter", dk ? "text-white" : "text-gray-800")}>Selecciona un contacto</h3>
                <p className={clsx("text-xs max-w-xs leading-relaxed font-bold uppercase tracking-widest", dk ? "text-white/25" : "text-gray-400")}>
                    Elige a alguien de tu lista para empezar a chatear
                </p>
            </div>
        )
    }

    // Filter messages by search query
    const filteredMessages = searchQuery.trim()
        ? messages.filter(m => m.text?.toLowerCase().includes(searchQuery.toLowerCase()))
        : messages

    // Highlight search terms in text
    const highlightSearch = (text: string) => {
        if (!searchQuery.trim() || !text) return text
        const regex = new RegExp(`(${searchQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
        return text.replace(regex, '**$1**') // placeholder for highlight
    }

    // Build items with date separators
    type Item = { type: 'date'; date: Date; key: string } | { type: 'msg'; msg: any; key: string }
    const items: Item[] = []
    filteredMessages.forEach((msg, i) => {
        const d = new Date(msg.created_at)
        const prev = messages[i - 1]
        if (!prev || !isSameDay(d, new Date(prev.created_at))) items.push({ type: 'date', date: d, key: `date-${d.toDateString()}-${i}` })
        items.push({ type: 'msg', msg, key: msg.id })
    })

    return (
        // ── MSN TWO-PANEL LAYOUT ────────────────────────────────────────────────
        <div className={`flex-1 flex h-full overflow-hidden relative transition-transform ${nudging ? 'animate-nudge' : ''}`}
            style={{ background: dk ? '#080808' : '#f0f2f5' }}>

            {/* ── Flying emoji overlay ── */}
            <AnimatePresence>
                {flyingEmoji && (
                    <motion.div key={flyingEmoji.key}
                        initial={{ opacity: 0, scale: 0.1, y: 160, rotate: -15 }}
                        animate={{ opacity: 1, scale: 1.9, y: 0, rotate: 0 }}
                        exit={{ opacity: 0, scale: 3, y: -120, filter: 'blur(6px)' }}
                        transition={{ type: 'spring', stiffness: 260, damping: 16 }}
                        className="absolute inset-0 z-[60] flex items-center justify-center pointer-events-none select-none">
                        {[...Array(10)].map((_, i) => (
                            <motion.div key={i} initial={{ opacity: 0, x: 0, y: 0, scale: 0 }}
                                animate={{ opacity: [0, 0.9, 0], x: Math.cos(i * 36 * Math.PI / 180) * 110, y: Math.sin(i * 36 * Math.PI / 180) * 110, scale: [0, 1.4, 0] }}
                                transition={{ delay: 0.3 + i * 0.02, duration: 0.75 }}
                                className="absolute top-1/2 left-1/2 w-3 h-3 rounded-full bg-brand-red/70 -translate-x-1/2 -translate-y-1/2" />
                        ))}
                        <span style={{ fontSize: 88, lineHeight: 1, filter: 'drop-shadow(0 12px 40px rgba(0,0,0,0.6)) drop-shadow(0 0 20px rgba(220,38,38,0.4))' }}>
                            {flyingEmoji.text}
                        </span>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* LEFT PANEL — header + messages + emoji bar + input             */}
            {/* ══════════════════════════════════════════════════════════════ */}
            <div className="flex-1 flex flex-col overflow-hidden min-w-0">

            {/* ── Chat Header ── */}
            <header className={clsx("px-3 sm:px-4 py-2 flex items-center justify-between gap-2 z-30 shrink-0 relative overflow-hidden", dk ? "border-b border-white/[0.06]" : "border-b border-gray-200")}
                style={{ background: dk ? 'linear-gradient(180deg, #1a0808 0%, #110606 100%)' : 'linear-gradient(180deg, #fff5f5 0%, #ffffff 100%)', minHeight: 58 }}>
                <div className="absolute inset-0 bg-gradient-to-r from-brand-red/8 to-transparent pointer-events-none" />
                <div className="flex items-center gap-2.5 min-w-0 relative z-10">

                    {/* Back button (mobile only) */}
                    {onBack && (
                        <button onClick={onBack} aria-label="Volver a conversaciones" className={clsx("md:hidden p-1.5 -ml-1 rounded-xl transition-all active:scale-90 shrink-0", dk ? "text-white/60 hover:text-white hover:bg-white/5" : "text-gray-500 hover:text-gray-900 hover:bg-gray-100")}>
                            <ChevronLeft className="w-5 h-5" />
                        </button>
                    )}

                    {/* Contact avatar — always visible */}
                    <div className="relative shrink-0">
                        <div className={clsx("w-9 h-9 rounded-xl overflow-hidden border relative", isOnline ? "border-green-400/70" : dk ? "border-white/10" : "border-gray-200")}>
                            {isGroup ? (
                                <div className="w-full h-full bg-gradient-to-br from-brand-red/25 to-orange-600/25 flex items-center justify-center">
                                    <Users className="w-4 h-4 text-brand-red" />
                                </div>
                            ) : otherPerson.avatar_url ? (
                                <Image src={otherPerson.avatar_url} alt="" fill className="object-cover" />
                            ) : (
                                <div className="w-full h-full bg-gradient-to-br from-brand-red to-orange-600 flex items-center justify-center">
                                    <span className="text-white font-black text-xs">
                                        {(otherPerson.full_name || otherPerson.username || '?')[0].toUpperCase()}
                                    </span>
                                </div>
                            )}
                        </div>
                        {isOnline && !isGroup && (
                            <span className={clsx("absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-green-400 border-2", dk ? "border-[#110606]" : "border-white")} />
                        )}
                    </div>

                    {/* Contact info */}
                    <div className="min-w-0">
                        <h4 className={clsx("font-black italic uppercase text-sm leading-tight tracking-tight truncate", dk ? "text-white" : "text-gray-900")}>
                            {isGroup ? (groupName || 'Grupo') : (otherPerson.full_name || otherPerson.username)}
                        </h4>
                        <div className="mt-0.5 h-3.5 flex items-center gap-1.5">
                            {isOtherTyping ? (
                                <>
                                    <div className="flex gap-0.5">
                                        {[0,1,2].map(i => (
                                            <motion.div key={i} className="w-1.5 h-1.5 rounded-full bg-brand-red"
                                                animate={{ y: [0, -3, 0] }} transition={{ delay: i * 0.15, duration: 0.6, repeat: Infinity }} />
                                        ))}
                                    </div>
                                    <span className="text-[10px] text-brand-red font-black uppercase tracking-widest">escribiendo</span>
                                </>
                            ) : isOnline ? (
                                <>
                                    <span className="w-2 h-2 rounded-full bg-green-400 shadow-[0_0_5px_rgba(74,222,128,0.8)]" />
                                    <span className="text-[10px] text-green-500 font-bold uppercase tracking-widest">En línea</span>
                                </>
                            ) : isGroup ? (
                                <span className={clsx("text-[10px] font-bold uppercase tracking-wider", dk ? "text-white/40" : "text-gray-500")}>{groupMembers.length + 1} miembros</span>
                            ) : (
                                <>
                                    <span className={clsx("w-2 h-2 rounded-full", dk ? "bg-zinc-600" : "bg-gray-300")} />
                                    <span className={clsx("text-[10px] font-bold uppercase tracking-wider", dk ? "text-white/35" : "text-gray-400")}>
                                        {otherPerson?.last_seen_at
                                            ? (() => {
                                                const diff = Date.now() - new Date(otherPerson.last_seen_at).getTime()
                                                const mins = Math.floor(diff / 60000)
                                                if (mins < 2) return 'Visto hace un momento'
                                                if (mins < 60) return `Visto hace ${mins} min`
                                                const hrs = Math.floor(mins / 60)
                                                if (hrs < 24) return `Visto hace ${hrs}h`
                                                const days = Math.floor(hrs / 24)
                                                return `Visto hace ${days}d`
                                            })()
                                            : 'Desconectado'}
                                    </span>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* Header actions: Search + Delete */}
                <div className="flex items-center gap-1 relative z-10 shrink-0">
                    <button
                        onClick={toggleSearch}
                        title="Buscar en el chat"
                        aria-label="Buscar en el chat"
                        className={clsx(
                            "p-2 rounded-xl transition-all active:scale-95",
                            showSearch
                                ? "bg-brand-red/15 text-brand-red"
                                : dk ? "text-white/40 hover:text-white hover:bg-white/5" : "text-gray-400 hover:text-gray-700 hover:bg-gray-100"
                        )}
                    >
                        <Search className="w-4 h-4" />
                    </button>

                    {onDeleteConversation && (
                        confirmDeleteConv ? (
                            <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                                className="flex items-center gap-1.5 bg-red-500/10 border border-red-500/20 rounded-xl px-2.5 py-1">
                                <span className="text-[10px] text-red-500 font-black uppercase">¿Borrar?</span>
                                <button onClick={() => { setConfirmDeleteConv(false); onDeleteConversation() }} className="p-1 text-red-500 hover:text-red-400" aria-label="Confirmar borrado"><Check className="w-3.5 h-3.5" /></button>
                                <button onClick={() => setConfirmDeleteConv(false)} className={clsx("p-1", dk ? "text-white/40 hover:text-white" : "text-gray-400 hover:text-gray-700")} aria-label="Cancelar"><X className="w-3.5 h-3.5" /></button>
                            </motion.div>
                        ) : (
                            <button onClick={() => setConfirmDeleteConv(true)} title="Eliminar conversación" aria-label="Eliminar conversación" className={clsx("p-2 hover:text-red-500 rounded-xl transition-all", dk ? "text-white/30 hover:bg-white/5" : "text-gray-400 hover:bg-gray-100")}>
                                <Trash2 className="w-4 h-4" />
                            </button>
                        )
                    )}
                </div>
            </header>

            {/* ── Search bar — MSN style, slides in ── */}
            <AnimatePresence>
                {showSearch && (
                    <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.18 }}
                        className={clsx("overflow-hidden shrink-0", dk ? "border-b border-white/[0.05]" : "border-b border-gray-200")}
                        style={{ background: dk ? '#0f0808' : '#fff5f5' }}
                    >
                        <div className="flex items-center gap-2 px-4 py-2">
                            <Search className="w-4 h-4 text-brand-red shrink-0" />
                            <input
                                ref={searchInputRef}
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                                onKeyDown={e => e.key === 'Escape' && toggleSearch()}
                                placeholder="Buscar en la conversación..."
                                className={clsx("flex-1 bg-transparent text-sm focus:outline-none font-medium", dk ? "text-white placeholder:text-white/25" : "text-gray-800 placeholder:text-gray-400")}
                            />
                            {searchQuery && (
                                <span className="text-[10px] text-brand-red font-black uppercase tracking-widest shrink-0">
                                    {filteredMessages.length} resultado{filteredMessages.length !== 1 ? 's' : ''}
                                </span>
                            )}
                            <button onClick={toggleSearch} className={clsx("transition-colors shrink-0", dk ? "text-white/25 hover:text-white" : "text-gray-400 hover:text-gray-700")}>
                                <X className="w-4 h-4" />
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── Messages — MSN chat area ── */}
            <div ref={scrollRef} onScroll={handleScroll}
                className="flex-1 overflow-y-auto px-4 md:px-6 py-6 relative custom-scrollbar"
                style={{ background: dk
                    ? 'radial-gradient(ellipse at 20% 80%, rgba(220,38,38,0.04) 0%, transparent 60%), radial-gradient(ellipse at 80% 20%, rgba(220,38,38,0.03) 0%, transparent 60%), #080808'
                    : 'radial-gradient(ellipse at 20% 80%, rgba(220,38,38,0.03) 0%, transparent 60%), #f0f2f5' }}
            >
                {/* MSN subtle dot pattern */}
                <div className="absolute inset-0 pointer-events-none opacity-[0.025]"
                    style={{ backgroundImage: 'radial-gradient(circle, rgba(255,255,255,0.8) 1px, transparent 1px)', backgroundSize: '24px 24px' }} />
                {isLoading ? (
                    <div className="flex items-center justify-center h-full">
                        <Loader2 className="w-8 h-8 text-brand-red animate-spin" />
                    </div>
                ) : (
                    <div className="max-w-3xl mx-auto flex flex-col gap-px">
                        <AnimatePresence initial={false}>
                            {items.map(item => {
                                if (item.type === 'date') {
                                    return (
                                        <motion.div key={item.key} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
                                            <DateSeparator date={item.date} dk={dk} />
                                        </motion.div>
                                    )
                                }

                                const { msg } = item
                                const isMine = msg.sender_id === currentUserId
                                const isEditing = editingId === msg.id
                                const isDeleting = deletingId === msg.id
                                const msgIdx = filteredMessages.findIndex(m => m.id === msg.id)
                                const prevMsg = filteredMessages[msgIdx - 1]
                                const nextMsg = filteredMessages[msgIdx + 1]
                                const isFirst = !prevMsg || prevMsg.sender_id !== msg.sender_id
                                const isLast = !nextMsg || nextMsg.sender_id !== msg.sender_id
                                const isRead = !!otherParticipantLastRead &&
                                    new Date(msg.created_at).getTime() <= new Date(otherParticipantLastRead).getTime() + 1000

                                const isViewOnce = msg.is_view_once
                                const isViewed = viewedIds.has(msg.id) || !!msg.viewed_at
                                const isVideoMsg = msg.type === 'video' || msg.type === 'view_once_video'
                                const isBigEmoji = !isViewOnce && !msg.image_url && !msg.video_url && !msg.audio_url && !msg.reply_to_message_id && !isEditing && isEmojiOnly(msg.text || '')
                                const sender = isGroup && !isMine ? getSenderProfile(msg.sender_id) : null

                                return (
                                    <motion.div key={item.key} layout="position"
                                        initial={{ opacity: 0, y: 10, scale: 0.96 }}
                                        animate={{ opacity: 1, y: 0, scale: 1 }}
                                        exit={{ opacity: 0, scale: 0.9 }}
                                        transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                                        className={clsx('flex w-full', isMine ? 'justify-end' : 'justify-start', isFirst && 'mt-4')}
                                    >
                                        {/* Group sender avatar */}
                                        {isGroup && !isMine && isFirst && (
                                            <div className="w-8 h-8 rounded-full overflow-hidden shrink-0 mr-2 mt-auto mb-1 border border-white/10 relative">
                                                {sender?.avatar_url
                                                    ? <Image src={sender.avatar_url} alt="" fill className="object-cover" />
                                                    : <div className="w-full h-full bg-zinc-800 flex items-center justify-center text-[10px] font-black text-white/40">
                                                        {(sender?.full_name || '?')[0]}
                                                    </div>
                                                }
                                            </div>
                                        )}
                                        {isGroup && !isMine && !isFirst && <div className="w-10 shrink-0" />}

                                        <div className={clsx('flex flex-col relative group', isMine ? 'items-end' : 'items-start', 'max-w-[80%] sm:max-w-[60%]')}>
                                            {/* Sender name in group */}
                                            {isGroup && !isMine && isFirst && (
                                                <span className="text-[9px] font-black uppercase tracking-widest text-brand-red ml-1 mb-1">
                                                    {sender?.full_name || sender?.username || 'Rival'}
                                                </span>
                                            )}

                                            {/* Desktop hover actions */}
                                            <div className={clsx(
                                                'absolute top-0 flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none group-hover:pointer-events-auto',
                                                isMine ? 'right-full mr-2' : 'left-full ml-2'
                                            )}>
                                                <button onClick={() => { onToggleLike?.(msg.id, !!msg.is_liked); if (!msg.is_liked) { setLikedAnimId(msg.id); setTimeout(() => setLikedAnimId(null), 900) } }}
                                                    title="Reaccionar"
                                                    className={clsx('p-1.5 rounded-xl transition-colors border', dk ? 'bg-white/5 border-white/5' : 'bg-white border-gray-200 shadow-sm', msg.is_liked ? 'text-brand-red' : dk ? 'text-white/30 hover:text-white' : 'text-gray-400 hover:text-gray-700')}>
                                                    <LikeFist active={!!msg.is_liked} size={14} />
                                                </button>
                                                <button onClick={() => setReplyingTo(msg)} title="Responder" className={clsx("p-1.5 rounded-xl border transition-colors", dk ? "bg-white/5 border-white/5 text-white/30 hover:text-white" : "bg-white border-gray-200 shadow-sm text-gray-400 hover:text-gray-700")}>
                                                    <Reply className="w-3.5 h-3.5" />
                                                </button>
                                                {msg.text && (
                                                    <button onClick={() => handleCopy(msg.text)} title="Copiar" className={clsx("p-1.5 rounded-xl border transition-colors", dk ? "bg-white/5 border-white/5 text-white/30 hover:text-white" : "bg-white border-gray-200 shadow-sm text-gray-400 hover:text-gray-700")}>
                                                        <Copy className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                                {isMine && !msg.image_url && !msg.video_url && (
                                                    <button onClick={() => handleStartEdit(msg)} className={clsx("p-1.5 rounded-xl border transition-colors", dk ? "bg-white/5 border-white/5 text-white/30 hover:text-white" : "bg-white border-gray-200 shadow-sm text-gray-400 hover:text-gray-700")}>
                                                        <Edit2 className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                                {isMine && (
                                                    <button onClick={() => setDeletingId(msg.id)} className={clsx("p-1.5 rounded-xl border transition-colors hover:text-red-400", dk ? "bg-white/5 border-white/5 text-white/30" : "bg-white border-gray-200 shadow-sm text-gray-400")}>
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                )}
                                            </div>

                                            {/* Delete confirm */}
                                            <AnimatePresence>
                                                {isDeleting && (
                                                    <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                                                        className={clsx('flex items-center gap-2 mb-1 bg-red-500/10 border border-red-500/20 rounded-full px-3 py-1', isMine ? 'self-end' : 'self-start')}>
                                                        <span className="text-[10px] text-red-400 font-black uppercase">¿Eliminar?</span>
                                                        <button onClick={() => handleDeleteMsg(msg.id)} className="text-red-400 hover:text-red-300"><Check className="w-3.5 h-3.5" /></button>
                                                        <button onClick={() => setDeletingId(null)} className={clsx(dk ? "text-white/30 hover:text-white" : "text-gray-400 hover:text-gray-700")}><X className="w-3.5 h-3.5" /></button>
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>

                                            {/* Bubble */}
                                            <div
                                                className={clsx(
                                                    'relative transition-all select-none',
                                                    isBigEmoji
                                                        ? 'px-1 py-0.5'
                                                        : isViewOnce
                                                            ? 'rounded-[22px] overflow-hidden'
                                                            : (msg.image_url || msg.video_url)
                                                                ? 'rounded-[22px] p-0.5 bg-muted/40 border border-border shadow-sm'
                                                                : clsx(
                                                                    'px-4 py-2.5 shadow-sm border',
                                                                    isMine
                                                                        ? 'bg-brand-red border-brand-red text-white rounded-[22px] shadow-[0_4px_15px_rgba(220,38,38,0.2)]'
                                                                        : dk ? 'bg-muted border-border text-foreground rounded-[22px]' : 'bg-white border-gray-200 shadow-sm text-gray-900 rounded-[22px]',
                                                                    isLast && isMine && 'rounded-br-[4px]',
                                                                    isLast && !isMine && 'rounded-bl-[4px]'
                                                                )
                                                )}
                                                onClick={() => handleMessageTap(msg)}
                                                onTouchStart={() => handleLongPress(msg, isMine)}
                                                onTouchEnd={cancelLongPress}
                                                onTouchMove={cancelLongPress}
                                                onContextMenu={e => { e.preventDefault(); setActionSheet({ msg, isMine }) }}
                                            >
                                                {/* Double-tap heart anim */}
                                                {likedAnimId === msg.id && (
                                                    <motion.div initial={{ scale: 0, opacity: 0 }} animate={{ scale: [1, 1.8, 0], opacity: [1, 1, 0] }}
                                                        transition={{ duration: 0.8 }}
                                                        className="absolute inset-0 flex items-center justify-center z-50 pointer-events-none">
                                                        <LikeFist active size={56} className="drop-shadow-2xl" />
                                                    </motion.div>
                                                )}

                                                {isEditing ? (
                                                    <div className="flex flex-col gap-2 min-w-[200px]">
                                                        <textarea value={editValue} onChange={e => setEditValue(e.target.value)}
                                                            className="bg-background border border-border rounded-xl p-3 text-sm text-foreground focus:ring-2 focus:ring-brand-red/20 outline-none resize-none" rows={3} autoFocus
                                                            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSaveEdit() } if (e.key === 'Escape') { setEditingId(null); setEditValue('') } }} />
                                                        <div className="flex justify-end gap-2">
                                                            <button onClick={() => { setEditingId(null); setEditValue('') }} className="px-3 py-1.5 rounded-lg bg-muted text-muted-foreground hover:text-foreground text-[10px] font-black uppercase">Cancelar</button>
                                                            <button onClick={handleSaveEdit} className="px-3 py-1.5 rounded-lg bg-brand-red text-white text-[10px] font-black uppercase">Guardar</button>
                                                        </div>
                                                    </div>
                                                ) : (
                                                    <>
                                                        {msg.reply_to_message_id && (
                                                            <div className={clsx("mb-2 p-2 rounded-lg border-l-4 border-brand-red text-xs opacity-90", dk ? "bg-black/20" : "bg-black/5")}>
                                                                {(() => {
                                                                    const repliedMsg = messages.find(m => m.id === msg.reply_to_message_id)
                                                                    if (!repliedMsg) return <span className="opacity-50 italic font-medium">Mensaje original no encontrado</span>
                                                                    return <span className="truncate block max-w-[200px] font-medium">{repliedMsg.text || (repliedMsg.image_url ? '📷 Imagen' : repliedMsg.video_url ? '🎬 Video' : repliedMsg.audio_url ? '🎤 Nota de voz' : 'Archivo adjunto')}</span>
                                                                })()}
                                                            </div>
                                                        )}
                                                        {isViewOnce ? (
                                                    // View-once bubble
                                                    isMine ? (
                                                        <div className={clsx("flex items-center gap-4 px-5 py-4 rounded-[22px]", "bg-purple-600/10 border-2 border-dashed border-purple-500/30")}>
                                                            <div className="w-12 h-12 rounded-full bg-purple-500/20 flex items-center justify-center shadow-inner">
                                                                <Eye className="w-6 h-6 text-purple-600" />
                                                            </div>
                                                            <div>
                                                                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-purple-600 italic">
                                                                    {isVideoMsg ? 'Video' : 'Foto'} · 1 VEZ
                                                                </p>
                                                                <p className="text-[10px] text-muted-foreground font-bold mt-0.5">
                                                                    {isViewed ? 'ABIERTO ✓' : 'ENVIADO'}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    ) : isViewed ? (
                                                        <div className="flex items-center gap-4 px-5 py-4 rounded-[22px] bg-muted/60 border border-border">
                                                            <div className="w-12 h-12 rounded-full bg-muted/20 flex items-center justify-center opacity-30">
                                                                <EyeOff className="w-6 h-6" />
                                                            </div>
                                                            <div>
                                                                <p className="text-[11px] font-black uppercase tracking-[0.2em] text-muted-foreground/40 italic">EXPIRADO</p>
                                                                <p className="text-[10px] text-muted-foreground/20 font-bold mt-0.5">ELIMINADO AUTOMÁTICAMENTE</p>
                                                            </div>
                                                        </div>
                                                    ) : (
                                                        <button
                                                            onClick={e => { e.stopPropagation(); handleViewOnce(msg) }}
                                                            className="group flex items-center gap-4 px-5 py-4 rounded-[22px] bg-gradient-to-br from-purple-600 to-brand-red border-none text-white shadow-xl hover:scale-[1.02] active:scale-95 transition-all"
                                                        >
                                                            <div className="w-12 h-12 rounded-full bg-white/20 flex items-center justify-center shadow-inner group-hover:rotate-12 transition-transform">
                                                                <Eye className="w-6 h-6" />
                                                            </div>
                                                            <div className="text-left">
                                                                <p className="text-[11px] font-black uppercase tracking-[0.2em] italic">
                                                                    {isVideoMsg ? 'Video' : 'Foto'} · PULVERIZAR
                                                                </p>
                                                                <p className="text-[10px] text-white/70 font-bold mt-0.5">TOCA PARA VER • 30 SEGUNDOS</p>
                                                            </div>
                                                        </button>
                                                    )
                                                ) : msg.audio_url ? (
                                                    // Audio message
                                                    <div className="relative flex flex-col min-w-[220px]">
                                                        <div className="pt-1 pb-4">
                                                            <VoiceMessagePlayer src={msg.audio_url} isMine={isMine} dk={dk} />
                                                        </div>
                                                        <div className={clsx('absolute bottom-0 right-0 flex items-center gap-1 text-[9px] font-bold', isMine ? 'text-white/40' : dk ? 'text-white/20' : 'text-gray-400')}>
                                                            {msg.is_liked && <LikeFist active size={10} />}
                                                            <span>{format(new Date(msg.created_at), 'HH:mm')}</span>
                                                            {isMine && (isRead
                                                                ? <div className="flex -space-x-1.5"><Check className="w-2.5 h-2.5 text-blue-400 stroke-[3px]" /><Check className="w-2.5 h-2.5 text-blue-400 stroke-[3px]" /></div>
                                                                : <Check className="w-2.5 h-2.5 opacity-40" />
                                                            )}
                                                        </div>
                                                    </div>
                                                ) : msg.video_url ? (
                                                    // Video message
                                                    <div className="relative cursor-pointer" onClick={e => { e.stopPropagation(); setLightboxUrl(msg.video_url); setLightboxIsVideo(true) }}>
                                                        <div className="relative min-w-[180px] max-w-[280px] sm:max-w-[340px] rounded-xl overflow-hidden">
                                                            <video src={msg.video_url} className="w-full object-cover max-h-60" playsInline muted preload="metadata" />
                                                            <div className="absolute inset-0 flex items-center justify-center bg-black/30">
                                                                <div className="w-14 h-14 rounded-full bg-black/60 backdrop-blur border border-white/20 flex items-center justify-center">
                                                                    <Film className="w-6 h-6 text-white" />
                                                                </div>
                                                            </div>
                                                        </div>
                                                        <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/60 backdrop-blur px-1.5 py-0.5 rounded-full">
                                                            {msg.is_liked && <LikeFist active size={10} />}
                                                            <span className="text-[9px] font-bold text-white/80">{format(new Date(msg.created_at), 'HH:mm')}</span>
                                                        </div>
                                                    </div>
                                                ) : msg.image_url ? (
                                                    // Image message
                                                    <div className="relative cursor-pointer" onClick={e => { e.stopPropagation(); setLightboxUrl(msg.image_url); setLightboxIsVideo(false) }}>
                                                        <div className="relative min-w-[150px] max-w-[280px] sm:max-w-[340px]">
                                                            <Image src={msg.image_url} alt="Media" width={340} height={340} className="object-cover rounded-xl" />
                                                        </div>
                                                        {msg.text && (
                                                            <div className="px-2 pt-2 pb-1">
                                                                <MentionText text={msg.text} className={clsx("text-sm font-medium leading-relaxed block", dk ? "text-white" : "text-gray-800")} mentionClassName="text-brand-red underline" />
                                                            </div>
                                                        )}
                                                        <div className="absolute bottom-2 right-2 flex items-center gap-1 bg-black/60 backdrop-blur px-1.5 py-0.5 rounded-full">
                                                            {msg.is_liked && <LikeFist active size={10} />}
                                                            <span className="text-[9px] font-bold text-white/80">{format(new Date(msg.created_at), 'HH:mm')}</span>
                                                            {isMine && (isRead ? <div className="flex -space-x-1"><Check className="w-2.5 h-2.5 text-blue-400 stroke-[3px]" /><Check className="w-2.5 h-2.5 text-blue-400 stroke-[3px]" /></div> : <Check className="w-2.5 h-2.5 text-white/40" />)}
                                                        </div>
                                                    </div>
                                                ) : isBigEmoji ? (
                                                    // Emoji-only message (large, borderless)
                                                    <div className={clsx("flex flex-col", isMine ? "items-end" : "items-start")}>
                                                        <span className="text-4xl sm:text-5xl leading-none tracking-wide drop-shadow-sm py-0.5">
                                                            {msg.text}
                                                        </span>
                                                        <div className={clsx('mt-1 flex items-center gap-1 text-[9px] font-bold px-1.5 py-0.5 rounded-full', dk ? 'text-white/35 bg-white/[0.04]' : 'text-gray-500 bg-black/[0.04]')}>
                                                            {msg.is_liked && <LikeFist active size={10} />}
                                                            <span>{format(new Date(msg.created_at), 'HH:mm')}</span>
                                                            {isMine && (isRead
                                                                ? <div className="flex -space-x-1.5"><Check className="w-2.5 h-2.5 text-blue-400 stroke-[3px]" /><Check className="w-2.5 h-2.5 text-blue-400 stroke-[3px]" /></div>
                                                                : <Check className="w-2.5 h-2.5 opacity-50" />
                                                            )}
                                                        </div>
                                                    </div>
                                                ) : (
                                                    // Text message
                                                    <div className="relative flex flex-col">
                                                        <MentionText text={msg.text || ''} className="text-sm font-medium leading-[1.45] pr-[4.5rem]"
                                                            mentionClassName={clsx('underline', isMine ? 'text-white/70' : 'text-brand-red')} />
                                                        <div className={clsx('absolute bottom-0 right-0 flex items-center gap-1 text-[9px] font-bold', isMine ? 'text-white/55' : dk ? 'text-white/30' : 'text-gray-400')}>
                                                            {msg.is_liked && <LikeFist active size={10} />}
                                                            {msg.updated_at && msg.updated_at !== msg.created_at && <span className="text-[8px] opacity-60">editado</span>}
                                                            <span>{format(new Date(msg.created_at), 'HH:mm')}</span>
                                                            {isMine && (isRead
                                                                ? <div className="flex -space-x-1.5"><Check className="w-2.5 h-2.5 text-blue-400 stroke-[3px]" /><Check className="w-2.5 h-2.5 text-blue-400 stroke-[3px]" /></div>
                                                                : <Check className="w-2.5 h-2.5 opacity-50" />
                                                            )}
                                                        </div>
                                                    </div>
                                                )}
                                                </>
                                                )}
                                            </div>

                                            {/* Heart reaction */}
                                            <AnimatePresence>
                                                {msg.is_liked && !isEditing && !isViewOnce && (
                                                    <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                                                        className={clsx('mt-0.5 px-1.5 py-0.5 rounded-full flex items-center gap-0.5 border', dk ? 'bg-[#1A1A1A] border-white/[0.05]' : 'bg-gray-100 border-gray-200', isMine ? 'self-end' : 'self-start')}>
                                                        <LikeFist active size={10} />
                                                    </motion.div>
                                                )}
                                            </AnimatePresence>
                                        </div>
                                    </motion.div>
                                )
                            })}
                        </AnimatePresence>
                        <div className="h-2" />
                    </div>
                )}
            </div>

            {/* Scroll to bottom */}
            <AnimatePresence>
                {showScrollBtn && (
                    <motion.button initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }}
                        onClick={scrollToBottom}
                        aria-label="Ir al último mensaje"
                        className={clsx(
                            "group absolute bottom-24 right-5 z-30 w-10 h-10 rounded-full shadow-xl flex items-center justify-center hover:bg-brand-red hover:border-brand-red transition-all border",
                            unreadBadge > 0
                                ? "bg-brand-red border-brand-red text-white"
                                : dk ? "bg-[#1A1A1A] border-white/10 text-white" : "bg-white border-gray-200 text-gray-700 hover:text-white"
                        )}>
                        {unreadBadge > 0
                            ? <span className="text-xs font-black text-white">{unreadBadge > 9 ? '9+' : unreadBadge}</span>
                            : <ChevronDown className="w-5 h-5" />}
                    </motion.button>
                )}
            </AnimatePresence>

            {/* Lightbox */}
            <AnimatePresence>
                {lightboxUrl && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        onClick={() => setLightboxUrl(null)}
                        className="fixed inset-0 z-[100] bg-black/97 backdrop-blur-xl flex items-center justify-center p-4 cursor-zoom-out">
                        <button onClick={e => { e.stopPropagation(); setLightboxUrl(null) }}
                            className="absolute top-6 right-6 z-[110] bg-white/10 hover:bg-white/20 text-white p-2.5 rounded-full">
                            <X className="w-6 h-6" />
                        </button>
                        <motion.div initial={{ scale: 0.88 }} animate={{ scale: 1 }} exit={{ scale: 0.88 }} onClick={e => e.stopPropagation()}>
                            {lightboxIsVideo
                                ? <video src={lightboxUrl} controls autoPlay playsInline className="max-w-full max-h-[90vh] rounded-xl shadow-2xl" />
                                : <img src={lightboxUrl} alt="Full" className="max-w-full max-h-[90vh] object-contain rounded-xl shadow-2xl" />
                            }
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* View-once viewer */}
            <AnimatePresence>
                {viewOnceMsg && (
                    <ViewOnceViewer
                        msg={viewOnceMsg}
                        onClose={() => setViewOnceMsg(null)}
                        onViewed={() => {}}
                    />
                )}
            </AnimatePresence>

            {/* Action sheet */}
            <AnimatePresence>
                {actionSheet && (
                    <>
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="fixed inset-0 z-[90] bg-black/70 backdrop-blur-sm" onClick={() => setActionSheet(null)} />
                        <motion.div initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
                            transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                            className={clsx("fixed bottom-0 left-0 right-0 z-[91] rounded-t-[2rem] p-4 pb-10 shadow-2xl", dk ? "bg-[#111] border-t border-white/5" : "bg-white border-t border-gray-200")}>
                            <div className="flex justify-center gap-5 py-3 mb-2">
                                {QUICK_EMOJIS.map(emoji => (
                                    <button key={emoji} onClick={() => { onToggleLike?.(actionSheet.msg.id, !!actionSheet.msg.is_liked); setActionSheet(null) }}
                                        className="text-2xl hover:scale-125 active:scale-90 transition-transform">{emoji}</button>
                                ))}
                            </div>
                            <div className="h-px bg-white/5 mb-2 mx-2" />
                            <div className="space-y-0.5">
                                {actionSheet.msg.text && (
                                    <button onClick={() => handleCopy(actionSheet.msg.text)} className={clsx("w-full flex items-center gap-4 px-4 py-3.5 rounded-xl text-left transition-colors", dk ? "hover:bg-white/5 active:bg-white/10" : "hover:bg-gray-50")}>
                                        <Copy className={clsx("w-5 h-5 shrink-0", dk ? "text-white/30" : "text-gray-400")} />
                                        <span className={clsx("text-sm font-semibold", dk ? "text-white/70" : "text-gray-700")}>Copiar texto</span>
                                    </button>
                                )}
                                <button onClick={() => { setReplyingTo(actionSheet.msg); setActionSheet(null) }} className={clsx("w-full flex items-center gap-4 px-4 py-3.5 rounded-xl text-left transition-colors", dk ? "hover:bg-white/5 active:bg-white/10" : "hover:bg-gray-50")}>
                                    <MessageSquarePlus className={clsx("w-5 h-5 shrink-0", dk ? "text-white/30" : "text-gray-400")} />
                                    <span className={clsx("text-sm font-semibold", dk ? "text-white/70" : "text-gray-700")}>Responder</span>
                                </button>
                                {actionSheet.isMine && !actionSheet.msg.image_url && !actionSheet.msg.video_url && !actionSheet.msg.audio_url && (
                                    <button onClick={() => handleStartEdit(actionSheet.msg)} className={clsx("w-full flex items-center gap-4 px-4 py-3.5 rounded-xl text-left transition-colors", dk ? "hover:bg-white/5 active:bg-white/10" : "hover:bg-gray-50")}>
                                        <Edit2 className={clsx("w-5 h-5 shrink-0", dk ? "text-white/30" : "text-gray-400")} />
                                        <span className={clsx("text-sm font-semibold", dk ? "text-white/70" : "text-gray-700")}>Editar mensaje</span>
                                    </button>
                                )}
                                {actionSheet.isMine && (
                                    <button onClick={() => { setDeletingId(actionSheet.msg.id); setActionSheet(null) }} className="w-full flex items-center gap-4 px-4 py-3.5 rounded-xl hover:bg-red-500/10 text-left">
                                        <Trash2 className="w-5 h-5 text-red-400 shrink-0" />
                                        <span className="text-sm font-semibold text-red-400">Eliminar mensaje</span>
                                    </button>
                                )}
                                <button onClick={() => setActionSheet(null)} className={clsx("w-full flex items-center justify-center px-4 py-3 mt-1 rounded-xl transition-colors", dk ? "hover:bg-white/5" : "hover:bg-gray-50")}>
                                    <span className={clsx("text-sm font-bold", dk ? "text-white/25" : "text-gray-400")}>Cancelar</span>
                                </button>
                            </div>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* Emoji picker */}
            <AnimatePresence>
                {showEmoji && (
                    <motion.div data-emoji-picker initial={{ opacity: 0, y: 8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}
                        className={clsx("absolute bottom-[80px] left-4 md:left-6 rounded-2xl p-1 shadow-2xl z-40 overflow-hidden", dk ? "bg-[#111] border border-white/5" : "bg-white border border-gray-200")}>
                        <EmojiPicker 
                            theme={(dk ? 'dark' : 'light') as Theme} 
                            onEmojiClick={(e: EmojiClickData) => { setInputValue(v => v + e.emoji); setShowEmoji(false) }}
                            autoFocusSearch={false}
                        />
                    </motion.div>
                )}
            </AnimatePresence>

            {/* ── Media picker popup ── */}
            <AnimatePresence>
                {showMediaPicker && (
                    <>
                        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                            className="fixed inset-0 z-40" onClick={() => setShowMediaPicker(false)} />
                        <motion.div initial={{ opacity: 0, y: 8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 8 }}
                            className={clsx("absolute bottom-[80px] left-4 md:left-6 z-50 rounded-2xl shadow-2xl overflow-hidden min-w-[180px]", dk ? "bg-[#111] border border-white/[0.08]" : "bg-white border border-gray-200")}>
                            <button onClick={() => fileInputRef.current?.click()}
                                className={clsx("w-full flex items-center gap-3 px-4 py-3.5 transition-colors text-left", dk ? "hover:bg-white/5 active:bg-white/10" : "hover:bg-gray-50")}>
                                <ImagePlus className="w-5 h-5 text-brand-red shrink-0" />
                                <span className={clsx("text-sm font-black uppercase tracking-wide", dk ? "text-white/70" : "text-gray-700")}>Foto</span>
                            </button>
                            <div className={clsx("h-px", dk ? "bg-white/[0.05]" : "bg-gray-100")} />
                            <button onClick={() => videoInputRef.current?.click()}
                                className={clsx("w-full flex items-center gap-3 px-4 py-3.5 transition-colors text-left", dk ? "hover:bg-white/5 active:bg-white/10" : "hover:bg-gray-50")}>
                                <Video className="w-5 h-5 text-blue-400 shrink-0" />
                                <span className={clsx("text-sm font-black uppercase tracking-wide", dk ? "text-white/70" : "text-gray-700")}>Video</span>
                            </button>
                            <div className={clsx("h-px", dk ? "bg-white/[0.05]" : "bg-gray-100")} />
                            <button onClick={() => { setIsViewOnceMode(v => !v); fileInputRef.current?.click(); setShowMediaPicker(false) }}
                                className={clsx("w-full flex items-center gap-3 px-4 py-3.5 transition-colors text-left", dk ? "hover:bg-white/5 active:bg-white/10" : "hover:bg-gray-50")}>
                                <Eye className="w-5 h-5 text-purple-400 shrink-0" />
                                <div>
                                    <span className={clsx("text-sm font-black uppercase tracking-wide block", dk ? "text-white/70" : "text-gray-700")}>Ver 1 vez</span>
                                    <span className="text-[9px] text-purple-400/60 font-bold">Desaparece en 30s</span>
                                </div>
                            </button>
                        </motion.div>
                    </>
                )}
            </AnimatePresence>

            {/* ── MSN Quick emoji bar ── */}
            <div className={clsx("px-3 sm:px-4 py-1.5 flex items-center gap-1 overflow-x-auto no-scrollbar shrink-0", dk ? "bg-[#0a0a0a] border-t border-white/[0.04]" : "bg-white border-t border-gray-100")}>
                {['😊','😂','❤️','🔥','💪','😎','🥳','😢','😮','👍','🙌','💯','🎉','😘','🤩','💥','⚡','🏆','🎯','✨'].map(e => (
                    <button key={e} onClick={() => { setInputValue(v => v + e); playEmojiSound(e) }}
                        className={clsx("text-xl shrink-0 w-8 h-8 flex items-center justify-center active:scale-90 rounded-lg transition-all hover:scale-125", dk ? "hover:bg-white/10" : "hover:bg-gray-100")}>
                        {e}
                    </button>
                ))}
                {/* Nudge button — MSN iconic */}
                <div className={clsx("w-px h-5 mx-1 shrink-0", dk ? "bg-white/10" : "bg-gray-200")} />
                <button
                    onClick={sendNudge}
                    title="Nudge (sacudir pantalla)"
                    className="shrink-0 w-8 h-8 flex items-center justify-center rounded-lg bg-brand-red/10 border border-brand-red/20 hover:bg-brand-red/20 active:scale-90 transition-all text-base"
                >
                    💥
                </button>
            </div>

            {/* ── Input bar ── */}
            <div className={clsx("px-3 sm:px-4 pb-[calc(0.75rem+env(safe-area-inset-bottom,0px))] sm:pb-3.5 pt-2 backdrop-blur-md relative z-20 shrink-0", dk ? "bg-[#0C0C0C]/90 border-t border-white/[0.05]" : "bg-white/95 border-t border-gray-200")}>
                {/* Pending media preview */}
                <AnimatePresence>
                    {pendingMediaPreview && (
                        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}
                            className="mb-2 relative inline-block">
                            <div className={clsx("relative rounded-xl overflow-hidden border shadow-lg max-w-[120px]", dk ? "border-white/10" : "border-gray-200")}>
                                {pendingMediaPreview.type === 'video'
                                    ? <video src={pendingMediaPreview.url} className="w-full h-20 object-cover" muted playsInline />
                                    : <img src={pendingMediaPreview.url} alt="" className="w-full h-20 object-cover" />
                                }
                                {isViewOnceMode && (
                                    <div className="absolute inset-0 bg-purple-900/50 flex items-center justify-center">
                                        <Eye className="w-6 h-6 text-purple-300" />
                                    </div>
                                )}
                            </div>
                            <button onClick={cancelPendingMedia} className="absolute -top-2 -right-2 w-5 h-5 bg-brand-red rounded-full flex items-center justify-center shadow-lg">
                                <X className="w-3 h-3 text-white" />
                            </button>
                        </motion.div>
                    )}
                </AnimatePresence>

                {/* View-once mode indicator */}
                {isViewOnceMode && !pendingMediaPreview && (
                    <div className="mb-2 flex items-center gap-2 px-3 py-1.5 bg-purple-900/20 border border-purple-500/20 rounded-xl">
                        <Eye className="w-3.5 h-3.5 text-purple-400" />
                        <span className="text-[10px] font-black text-purple-400 uppercase tracking-widest">Modo ver una vez</span>
                        <button onClick={() => setIsViewOnceMode(false)} className="ml-auto text-purple-400/60 hover:text-purple-400"><X className="w-3.5 h-3.5" /></button>
                    </div>
                )}

                <div className="max-w-3xl mx-auto flex items-end gap-2 relative min-w-0">
                    <div className={clsx("min-w-0 flex-1 rounded-[1.5rem] flex items-end px-2.5 sm:px-3 py-1.5 gap-1 shadow-inner transition-colors relative", dk ? "border border-white/[0.07] bg-[#141414]" : "border border-gray-200 bg-gray-100", (replyingTo || isRecording) ? 'rounded-t-none border-t-0' : '')}>
                        
                        <AnimatePresence>
                            {replyingTo && (
                                <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }}
                                    className={clsx("absolute bottom-full left-0 right-0 flex flex-col px-4 py-2 border-l-4 rounded-t-xl z-10 shadow-lg border border-b-0", dk ? "bg-[#1A1A1A] border-white/[0.07] border-l-brand-red" : "bg-white border-gray-200 border-l-brand-red")}>
                                    <div className="flex justify-between items-start gap-2">
                                        <span className="text-[10px] font-black uppercase text-brand-red tracking-widest">
                                            {replyingTo.sender_id === currentUserId ? 'Respondiendo a ti mismo' : 'Respondiendo a ' + (otherPerson?.full_name?.split(' ')[0] || 'usuario')}
                                        </span>
                                        <button onClick={() => setReplyingTo(null)} className={clsx("hover:text-brand-red", dk ? "text-white/30" : "text-gray-400")}><X className="w-3.5 h-3.5" /></button>
                                    </div>
                                    <span className={clsx("text-xs truncate max-w-sm mt-0.5 font-medium", dk ? "text-white/70" : "text-gray-600")}>
                                        {replyingTo.text || (replyingTo.image_url ? '📷 Imagen' : replyingTo.video_url ? '🎬 Video' : replyingTo.audio_url ? '🎤 Nota de voz' : 'Archivo adjunto')}
                                    </span>
                                </motion.div>
                            )}
                        </AnimatePresence>

                        {/* Media picker button */}
                        <button onClick={() => setShowMediaPicker(v => !v)} disabled={isUploading} title="Adjuntar foto o video"
                            className={clsx("p-2 rounded-full transition-colors shrink-0 mb-0.5 hover:text-brand-red", showMediaPicker ? "text-brand-red" : dk ? "text-white/35" : "text-gray-400")}>
                            {isUploading
                                ? <Loader2 className="w-5 h-5 animate-spin text-brand-red" />
                                : <Camera className="w-5 h-5" />
                            }
                        </button>

                        <input type="file" className="hidden" ref={fileInputRef} accept="image/*" onChange={e => handleFileChange(e, 'image')} />
                        <input type="file" className="hidden" ref={videoInputRef} accept="video/*" onChange={e => handleFileChange(e, 'video')} />

                        <MentionInput
                            value={inputValue}
                            onChange={(v: string) => { setInputValue(v); sendTypingEvent() }}
                            onKeyDown={handleKeyDown}
                            placeholder={isRecording ? "Grabando audio..." : "Escribe un mensaje..."}
                            disabled={isRecording}
                            className={clsx("min-w-0 flex-1 bg-transparent border-none py-2 px-1 text-[15px] sm:text-[15px] leading-6 min-h-[42px] focus:outline-none w-full font-medium", dk ? "text-white placeholder:text-white/25" : "text-gray-800 placeholder:text-gray-400")}
                        />

                        {isRecording && (
                            <div className="flex items-center gap-2 px-2 pb-2">
                                <motion.div animate={{ opacity: [1, 0, 1] }} transition={{ repeat: Infinity, duration: 1.5 }} className="w-2 h-2 rounded-full bg-red-500" />
                                <span className={clsx("text-sm font-bold w-12 text-center tabular-nums", dk ? "text-white" : "text-gray-800")}>
                                    {Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, '0')}
                                </span>
                            </div>
                        )}

                        <button data-emoji-btn onClick={() => setShowEmoji(v => !v)} title="Emojis"
                            className={clsx('p-2 rounded-full transition-colors shrink-0 mb-0.5', showEmoji ? 'text-brand-red' : dk ? 'text-white/35 hover:text-brand-red' : 'text-gray-400 hover:text-brand-red')}>
                            <Smile className="w-5 h-5" />
                        </button>

                        {isRecording ? (
                            <div className="flex items-center gap-1 mb-0.5 shrink-0">
                                <button onClick={cancelRecording} title="Cancelar grabación" className="p-2 rounded-full text-red-500 hover:bg-red-500/10 transition-colors">
                                    <Trash2 className="w-5 h-5" />
                                </button>
                                <button onClick={stopAndSendRecording} title="Enviar audio" className="p-2 rounded-full text-brand-red bg-brand-red/10 hover:bg-brand-red/20 transition-colors shadow-sm">
                                    <Send className="w-5 h-5" />
                                </button>
                            </div>
                        ) : pendingAudioBlob ? (
                            <div className="flex items-center gap-1 mb-0.5 shrink-0">
                                <button onClick={cancelRecording} title="Descartar audio" className="p-2 rounded-full text-red-500 hover:bg-red-500/10 transition-colors">
                                    <Trash2 className="w-5 h-5" />
                                </button>
                                <button onClick={handleSendAudio} disabled={isUploading} title="Enviar audio" className="p-2 rounded-full text-brand-red bg-brand-red/10 hover:bg-brand-red/20 transition-colors shadow-sm">
                                    {isUploading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                                </button>
                            </div>
                        ) : !inputValue.trim() && !pendingMediaFile && (
                            <button onClick={startRecording} title="Nota de voz" className={clsx('p-2 rounded-full transition-colors shrink-0 mb-0.5', dk ? 'text-white/35 hover:text-brand-red' : 'text-gray-400 hover:text-brand-red')}>
                                <Mic className="w-5 h-5" />
                            </button>
                        )}
                    </div>

                    {/* ── Primary Send / Stop button ── */}
                    <div className="shrink-0">
                        {isRecording ? (
                            <button onClick={stopRecording}
                                aria-label="Detener grabación"
                                className="w-11 sm:w-auto sm:px-4 h-11 rounded-2xl flex items-center justify-center gap-1.5 transition-all font-black text-[11px] uppercase tracking-widest border bg-brand-red border-red-700 text-white shadow-[0_2px_12px_rgba(220,38,38,0.4)] hover:bg-red-600 active:scale-95">
                                <Square className="w-3.5 h-3.5 fill-current" />
                                <span className="hidden sm:inline">Stop</span>
                            </button>
                        ) : (
                            <button onClick={pendingAudioBlob ? handleSendAudio : handleSend}
                                disabled={(!inputValue.trim() && !pendingMediaFile && !pendingAudioBlob) || isUploading}
                                aria-label="Enviar mensaje"
                                className={clsx(
                                    'w-11 sm:w-auto sm:px-4 h-11 rounded-2xl flex items-center justify-center gap-1.5 transition-all font-black text-[11px] uppercase tracking-widest border',
                                    (inputValue.trim() || pendingMediaFile || pendingAudioBlob)
                                        ? 'bg-brand-red border-red-700 text-white shadow-[0_2px_12px_rgba(220,38,38,0.4)] hover:bg-red-600 active:scale-95'
                                        : dk ? 'bg-[#141414] border-white/[0.07] text-white/25 cursor-not-allowed' : 'bg-gray-100 border-gray-200 text-gray-300 cursor-not-allowed'
                                )}>
                                {isUploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                                <span className={(inputValue.trim() || pendingMediaFile || pendingAudioBlob) ? "inline" : "hidden sm:inline"}>Enviar</span>
                            </button>
                        )}
                    </div>
                </div>
            </div>

            </div>{/* END LEFT PANEL */}

            {/* ══════════════════════════════════════════════════════════════ */}
            {/* RIGHT PANEL — Profile photos (MSN iconic, desktop only)       */}
            {/* ══════════════════════════════════════════════════════════════ */}
            <div className={clsx("hidden lg:flex w-[130px] shrink-0 flex-col", dk ? "border-l border-white/[0.05]" : "border-l border-gray-200")}
                style={{ background: dk ? '#0d0d0d' : '#f9f9f9' }}>

                {/* Contact photo — TOP */}
                <div className={clsx("flex-1 flex flex-col items-center justify-center p-3 gap-2", dk ? "border-b border-white/[0.05]" : "border-b border-gray-200")}>
                    <div className="relative w-full">
                        <div className="w-full aspect-square rounded-2xl overflow-hidden border-2 relative shadow-2xl"
                            style={{ borderColor: isOnline ? 'rgba(74,222,128,0.5)' : 'rgba(255,255,255,0.08)' }}>
                            {isGroup ? (
                                <div className="w-full h-full bg-gradient-to-br from-brand-red/20 to-orange-600/20 flex items-center justify-center">
                                    <Users className="w-10 h-10 text-brand-red/60" />
                                </div>
                            ) : (
                                <Image
                                    src={otherPerson.avatar_url || `https://ui-avatars.com/api/?name=${encodeURIComponent(otherPerson.full_name || 'U')}&background=EF4444&color=fff`}
                                    alt="" fill className="object-cover"
                                />
                            )}
                        </div>
                        {isOnline && !isGroup && (
                            <div className={clsx("absolute -bottom-1 -right-1 w-4 h-4 bg-green-400 rounded-full shadow-[0_0_8px_rgba(74,222,128,0.8)] border-2", dk ? "border-[#0d0d0d]" : "border-[#f9f9f9]")} />
                        )}
                    </div>
                    <p className={clsx("text-[9px] font-black uppercase tracking-widest text-center truncate w-full px-1", dk ? "text-white/40" : "text-gray-400")}>
                        {isGroup ? 'Grupo' : (otherPerson.full_name || otherPerson.username || '').split(' ')[0]}
                    </p>
                    {isOtherTyping && (
                        <div className="flex gap-0.5">
                            {[0,1,2].map(i => (
                                <motion.div key={i} className="w-1.5 h-1.5 rounded-full bg-brand-red"
                                    animate={{ y: [0, -3, 0] }} transition={{ delay: i * 0.15, duration: 0.5, repeat: Infinity }} />
                            ))}
                        </div>
                    )}
                </div>

                {/* My photo — BOTTOM */}
                <div className="flex-1 flex flex-col items-center justify-center p-3 gap-2">
                    <div className="w-full aspect-square rounded-2xl overflow-hidden border-2 border-brand-red/30 relative shadow-lg">
                        {myProfile?.avatar_url ? (
                            <Image src={myProfile.avatar_url} alt="" fill className="object-cover" />
                        ) : (
                            <div className="w-full h-full bg-gradient-to-br from-brand-red to-orange-600 flex items-center justify-center">
                                <span className="text-white font-black text-2xl">
                                    {(myProfile?.full_name || 'Y')[0]}
                                </span>
                            </div>
                        )}
                    </div>
                    <p className="text-[9px] font-black text-brand-red/70 uppercase tracking-widest text-center truncate w-full px-1">
                        {(myProfile?.full_name || 'Tú').split(' ')[0]}
                    </p>
                </div>
            </div>{/* END RIGHT PANEL */}

        </div>
    )
}
