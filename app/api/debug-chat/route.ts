import { NextResponse } from 'next/server'
import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'

export async function GET() {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return NextResponse.json({ error: 'no session' })

    const admin = createAdminClient()

    // Step 1: participations
    const { data: participations, error: e1 } = await supabase
        .from('conversation_participants')
        .select(`conversation_id, conversations(id)`)
        .eq('user_id', user.id)

    const convIds = (participations || []).map((p: any) => p.conversation_id)

    // Step 2: other participants (admin)
    const { data: otherParts, error: e2 } = await admin
        .from('conversation_participants')
        .select(`conversation_id, user_id`)
        .in('conversation_id', convIds.length ? convIds : ['none'])
        .neq('user_id', user.id)

    const otherUserIds = [...new Set((otherParts || []).map((p: any) => p.user_id))]

    // Step 3: profiles (admin)
    const { data: profiles, error: e3 } = otherUserIds.length
        ? await admin.from('profiles').select('id, username, full_name, avatar_url').in('id', otherUserIds)
        : { data: [], error: null }

    return NextResponse.json({
        userId: user.id,
        convIds,
        otherParts: otherParts || [],
        otherUserIds,
        profiles: profiles || [],
        errors: { e1: e1?.message, e2: e2?.message, e3: e3?.message }
    })
}
