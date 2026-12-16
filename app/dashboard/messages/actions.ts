'use server'

import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { revalidatePath } from 'next/cache'
import { createNotification } from "@/lib/notifications-server";

export async function getConversations() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return []

    try {
        // Try with new group columns; fall back if migration hasn't run
        let participations: any[] | null = null
        const { data: p1, error: e1 } = await supabase
            .from('conversation_participants')
            .select(`conversation_id, last_read_at, conversations ( id, last_message_text, last_message_at, updated_at, is_group, group_name, group_avatar )`)
            .eq('user_id', user.id)

        if (e1) {
            const { data: p2 } = await supabase
                .from('conversation_participants')
                .select(`conversation_id, last_read_at, conversations ( id, last_message_text, last_message_at, updated_at )`)
                .eq('user_id', user.id)
            participations = p2
        } else {
            participations = p1
        }

        if (!participations?.length) return []

        const convIds = participations.map(p => p.conversation_id)

        // Use admin client for cross-user queries — RLS blocks reading other participants
        const admin = createAdminClient()

        // Step 1: get other participant user_ids per conversation
        const { data: otherParts } = await admin
            .from('conversation_participants')
            .select(`conversation_id, user_id`)
            .in('conversation_id', convIds)
            .neq('user_id', user.id)
        const otherUserIds = [...new Set((otherParts || []).map(p => p.user_id))]
        const { data: profileRows } = otherUserIds.length
            ? await admin
                .from('profiles')
                .select('id, username, full_name, avatar_url, last_seen_at')
                .in('id', otherUserIds)
            : { data: [] }

        const profilesById: Record<string, any> = {}
        for (const prof of profileRows || []) profilesById[prof.id] = prof

        // Build a map: convId → array of profiles (groups have multiple)
        const otherPartsMap: Record<string, any[]> = {}
        for (const p of otherParts || []) {
            if (!otherPartsMap[p.conversation_id]) otherPartsMap[p.conversation_id] = []
            const prof = profilesById[p.user_id]
            if (prof) otherPartsMap[p.conversation_id].push(prof)
        }

        return participations
            .map(p => {
                const conv = p.conversations as any
                if (!conv) return null
                const lastMsgAt = conv.last_message_at || conv.updated_at
                const lastReadAt = p.last_read_at
                const isUnread = !!(lastMsgAt && (!lastReadAt || new Date(lastMsgAt) > new Date(lastReadAt)))
                const members = otherPartsMap[p.conversation_id] || []
                return {
                    id: conv.id,
                    last_message_text: conv.last_message_text,
                    last_message_at: lastMsgAt,
                    is_group: conv.is_group || false,
                    group_name: conv.group_name || null,
                    group_avatar: conv.group_avatar || null,
                    group_members: members,
                    other_person: conv.is_group ? null : (members[0] || { full_name: 'Usuario Rival', username: 'rival' }),
                    unread_count: isUnread ? 1 : 0
                }
            })
            .filter(Boolean)
            .sort((a: any, b: any) => new Date(b.last_message_at || 0).getTime() - new Date(a.last_message_at || 0).getTime())
    } catch (err) {
        console.error("Critical error fetching conversations:", err)
        return []
    }
}

export async function getUnreadMessageCount() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return 0

    const { data: participations } = await supabase
        .from('conversation_participants')
        .select(`conversation_id, last_read_at, conversations ( last_message_at, updated_at )`)
        .eq('user_id', user.id)

    if (!participations) return 0

    return participations.filter(p => {
        const conv = p.conversations as any
        if (!conv) return false
        const lastMsgAt = conv.last_message_at || conv.updated_at
        const lastReadAt = p.last_read_at
        return lastMsgAt && (!lastReadAt || new Date(lastMsgAt) > new Date(lastReadAt))
    }).length
}

export async function getMessages(conversationId: string, limit = 100) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { messages: [], lastReadAt: null }

    const [{ data: messages }, { data: otherParticipant }] = await Promise.all([
        supabase
            .from('messages')
            .select('*')
            .eq('conversation_id', conversationId)
            .order('created_at', { ascending: false })
            .limit(limit),
        supabase
            .from('conversation_participants')
            .select('last_read_at')
            .eq('conversation_id', conversationId)
            .neq('user_id', user.id)
            .maybeSingle(),
    ])

    return {
        messages: (messages || []).reverse(),
        lastReadAt: otherParticipant?.last_read_at || null
    }
}

export async function markConversationAsRead(conversationId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Unauthorized' }

    const futureDate = new Date();
    futureDate.setSeconds(futureDate.getSeconds() + 5);

    const { error } = await supabase
        .from('conversation_participants')
        .update({ last_read_at: futureDate.toISOString() })
        .eq('conversation_id', conversationId)
        .eq('user_id', user.id)

    if (!error) revalidatePath('/dashboard', 'layout')
    return { error: error?.message }
}

export async function uploadChatDocument(file: File) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'No session' }

    const safeExt = file.name.split('.').pop()?.toLowerCase() || 'bin'
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const fileName = `${user.id}/docs/${Date.now()}_${safeName}`

    const { error } = await supabase.storage.from('chat-media').upload(fileName, file, {
        contentType: file.type || 'application/octet-stream'
    })
    if (error) return { error: error.message }

    const { data: { publicUrl } } = supabase.storage.from('chat-media').getPublicUrl(fileName)
    return { url: publicUrl, name: file.name, size: file.size, ext: safeExt }
}

export async function sendMessage(
    conversationId: string,
    text: string,
    imageUrl?: string,
    videoUrl?: string,
    isViewOnce?: boolean,
    documentUrl?: string,
    documentName?: string,
    audioUrl?: string,
    replyToId?: string,
    gifUrl?: string
) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'No user session' }

    let type = 'text'
    if (isViewOnce && imageUrl) type = 'view_once_image'
    else if (isViewOnce && videoUrl) type = 'view_once_video'
    else if (gifUrl) type = 'gif'
    else if (audioUrl) type = 'audio'
    else if (imageUrl) type = 'image'
    else if (videoUrl) type = 'video'
    else if (documentUrl) type = 'document'

    const { data: msgData, error: msgError } = await supabase
        .from('messages')
        .insert({
            conversation_id: conversationId,
            sender_id: user.id,
            text: documentUrl ? (text.trim() || documentName || 'Archivo') : text.trim(),
            image_url: imageUrl || documentUrl || gifUrl || null,
            video_url: videoUrl || null,
            audio_url: audioUrl || null,
            reply_to_message_id: replyToId || null,
            type,
            is_view_once: isViewOnce || false,
        })
        .select()
        .single()

    if (msgError) return { error: msgError.message }

    let lastMsgPreview = text.trim()
    if (isViewOnce) lastMsgPreview = '👁 Ver una vez'
    else if (audioUrl) lastMsgPreview = '🎤 Nota de voz'
    else if (gifUrl) lastMsgPreview = 'GIF'
    else if (videoUrl) lastMsgPreview = '🎬 Video'
    else if (imageUrl) lastMsgPreview = '📷 Imagen'

    supabase
        .from('conversations')
        .update({
            last_message_text: lastMsgPreview,
            last_message_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
        })
        .eq('id', conversationId)
        .then(() => {})

    await markConversationAsRead(conversationId)

    const { data: profile } = await supabase.from('profiles').select('full_name').eq('id', user.id).single()

    // Notify all other participants (supports groups)
    const { data: participants } = await supabase
        .from('conversation_participants')
        .select('user_id')
        .eq('conversation_id', conversationId)
        .neq('user_id', user.id)

    if (participants) {
        await Promise.all(participants.map(p =>
            createNotification({
                userId: p.user_id,
                type: 'message',
                title: 'Nuevo Mensaje',
                content: `${profile?.full_name || 'Alguien'} te ha enviado un mensaje.`,
                link: `/dashboard/messages?id=${conversationId}`
            })
        ))
    }

    return { success: true, message: msgData }
}

export async function uploadChatImage(file: File) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'No session' }

    const fileExt = file.name.split('.').pop()
    const fileName = `${user.id}/${Date.now()}.${fileExt}`

    const { error } = await supabase.storage.from('chat-media').upload(fileName, file)
    if (error) return { error: error.message }

    const { data: { publicUrl } } = supabase.storage.from('chat-media').getPublicUrl(fileName)
    return { url: publicUrl }
}

export async function uploadChatVideo(file: File) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'No session' }

    const fileExt = file.name.split('.').pop() || 'mp4'
    const fileName = `${user.id}/vid_${Date.now()}.${fileExt}`

    const { error } = await supabase.storage.from('chat-media').upload(fileName, file, {
        contentType: file.type || 'video/mp4'
    })
    if (error) return { error: error.message }

    const { data: { publicUrl } } = supabase.storage.from('chat-media').getPublicUrl(fileName)
    return { url: publicUrl }
}

export async function uploadChatAudio(file: File) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'No session' }

    // La extensión real viene del nombre que ya arma el cliente (audio.m4a /
    // audio.webm / audio.ogg según lo que el navegador soportó al grabar) —
    // ya no se asume webm a ciegas, evita el mismatch que rompía la
    // reproducción en Safari/iOS.
    const fileExt = file.name?.split('.').pop() || 'webm'
    const fileName = `${user.id}/audio_${Date.now()}.${fileExt}`

    const { error } = await supabase.storage.from('chat-media').upload(fileName, file, {
        contentType: file.type || 'audio/mp4'
    })
    if (error) return { error: error.message }

    const { data: { publicUrl } } = supabase.storage.from('chat-media').getPublicUrl(fileName)
    return { url: publicUrl }
}

// SECURITY: las acciones con cliente admin deben verificar que el usuario
// participa en la conversación del mensaje.
async function getMessageIfParticipant(messageId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return null
    const admin = createAdminClient()
    const { data: msg } = await admin.from('messages').select('id, conversation_id, sender_id').eq('id', messageId).maybeSingle()
    if (!msg) return null
    const { data: part } = await admin
        .from('conversation_participants')
        .select('conversation_id')
        .eq('conversation_id', msg.conversation_id)
        .eq('user_id', user.id)
        .maybeSingle()
    return part ? { user, msg } : null
}

export async function markViewOnceViewed(messageId: string) {
    const ctx = await getMessageIfParticipant(messageId)
    if (!ctx) return { error: 'No autorizado' }
    // Solo el destinatario consume el "ver una vez"
    if (ctx.msg.sender_id === ctx.user.id) return { error: undefined }
    const supabase = createAdminClient()
    const { error } = await supabase
        .from('messages')
        .update({ viewed_at: new Date().toISOString() })
        .eq('id', messageId)
        .eq('is_view_once', true)
        .is('viewed_at', null)
    return { error: error?.message }
}

export async function deleteMessage(id: string) {
    const supabase = await createClient()
    const { error } = await supabase.from('messages').delete().eq('id', id)
    return { error: error?.message }
}

export async function editMessage(id: string, text: string) {
    const supabase = await createClient()
    const { error } = await supabase.from('messages').update({ text: text.trim(), updated_at: new Date().toISOString() }).eq('id', id)
    return { error: error?.message }
}

export async function deleteConversation(id: string) {
    const supabase = await createClient()
    const { error } = await supabase.from('conversations').delete().eq('id', id)
    if (error) return { error: error.message }
    return { success: true }
}

export async function toggleMessageLike(id: string, currentStatus: boolean) {
    if (!(await getMessageIfParticipant(id))) return { error: 'No autorizado' }
    const supabase = createAdminClient()
    const { error } = await supabase
        .from('messages')
        .update({ is_liked: !currentStatus })
        .eq('id', id)
    return { error: error?.message }
}

export async function getFriendsToChat() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return []

    // People I follow
    const { data: following } = await supabase
        .from('follows')
        .select('profiles!following_id(id, username, full_name, avatar_url)')
        .eq('follower_id', user.id)

    // People who follow me
    const { data: followers } = await supabase
        .from('follows')
        .select('profiles!follower_id(id, username, full_name, avatar_url)')
        .eq('following_id', user.id)

    const followingList = following?.map((f: any) => f.profiles).filter(Boolean) || []
    const followersList = followers?.map((f: any) => f.profiles).filter(Boolean) || []

    // Combine and remove duplicates
    const combined = [...followingList, ...followersList]
    const uniqueMap = new Map()
    combined.forEach(p => uniqueMap.set(p.id, p))

    return Array.from(uniqueMap.values())
}

export async function getOrCreateConversation(otherUserId: string) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Unauthorized' }

    try {
        // 1. Intentar con RPC (más eficiente)
        const { data: existing, error: rpcError } = await supabase.rpc('get_conversation_between_users', {
            user_a: user.id,
            user_b: otherUserId
        })

        if (!rpcError && existing && existing.length > 0) {
            return { conversationId: existing[0].id }
        }

        // 2. Fallback manual si el RPC falla o no devuelve nada
        const { data: myPartics } = await supabase
            .from('conversation_participants')
            .select('conversation_id')
            .eq('user_id', user.id)

        if (myPartics && myPartics.length > 0) {
            const convIds = myPartics.map(p => p.conversation_id)
            const { data: commonPartics } = await supabase
                .from('conversation_participants')
                .select('conversation_id')
                .in('conversation_id', convIds)
                .eq('user_id', otherUserId)
                .limit(1)

            if (commonPartics && commonPartics.length > 0) {
                // Verificar que no sea un grupo
                const { data: convInfo } = await supabase
                    .from('conversations')
                    .select('is_group')
                    .eq('id', commonPartics[0].conversation_id)
                    .single()
                
                if (convInfo && !convInfo.is_group) {
                    return { conversationId: commonPartics[0].conversation_id }
                }
            }
        }

        // 3. Crear nueva si no existe
        const { data: newConv, error: convError } = await supabase
            .from('conversations')
            .insert({ is_group: false })
            .select()
            .single()

        if (convError || !newConv) {
            console.error("Error creating conversation:", convError)
            return { error: `No se pudo crear: ${convError?.message || 'Error desconocido'}` }
        }

        const { error: participantsError } = await supabase
            .from('conversation_participants')
            .insert([
                { conversation_id: newConv.id, user_id: user.id },
                { conversation_id: newConv.id, user_id: otherUserId }
            ])

        if (participantsError) {
            console.error("Error adding participants:", participantsError)
            await supabase.from('conversations').delete().eq('id', newConv.id)
            return { error: `Error participantes: ${participantsError.message}` }
        }

        return { conversationId: newConv.id }
    } catch (err: any) {
        console.error("Critical error in getOrCreateConversation:", err)
        return { error: `Crisis: ${err.message || 'Error crítico'}` }
    }
}

export async function createGroupConversation(name: string, memberIds: string[]) {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return { error: 'Unauthorized' }

    try {
        const { data: newConv, error: convError } = await supabase
            .from('conversations')
            .insert({ is_group: true, group_name: name.trim() })
            .select()
            .single()

        if (convError || !newConv) return { error: 'No se pudo crear el grupo.' }

        const allMembers = Array.from(new Set([user.id, ...memberIds]))
        const { error: participantsError } = await supabase
            .from('conversation_participants')
            .insert(allMembers.map(uid => ({ conversation_id: newConv.id, user_id: uid })))

        if (participantsError) {
            await supabase.from('conversations').delete().eq('id', newConv.id)
            return { error: 'No se pudieron añadir los participantes al grupo.' }
        }

        return { conversationId: newConv.id }
    } catch (err) {
        return { error: 'Error al crear el grupo.' }
    }
}
