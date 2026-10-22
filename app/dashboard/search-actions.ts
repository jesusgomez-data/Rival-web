'use server'

import { createClient } from "@/utils/supabase/server";
import { createAdminClient } from "@/utils/supabase/admin";
import { sanitizeSearchTerm } from "@/lib/query-sanitize";

export async function searchGlobal(query: string) {
    query = sanitizeSearchTerm(query);
    if (!query || query.length < 2) return [];

    const supabase = await createClient();
    // SECURITY: requiere sesión — las búsquedas de perfiles usan el cliente admin.
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];
    const limit = 5;

    const admin = createAdminClient();
    const cleanQuery = query.trim().replace(/^#/, '');
    const isIdSearch = cleanQuery.toUpperCase().startsWith('RF-') || cleanQuery.toUpperCase().startsWith('RF');

    let users: any[] | null = null;

    if (isIdSearch) {
        const parts = cleanQuery.toUpperCase().split('-').filter(Boolean);
        const namePart = parts[1] || '';
        const uuidPart = parts[2] || '';

        let queryBuilder = admin
            .from('profiles')
            .select('id, username, full_name, avatar_url')
            .neq('username', 'rivalfit');

        if (namePart) {
            queryBuilder = queryBuilder.ilike('username', `${namePart.toLowerCase()}%`);
        }

        const res = await queryBuilder.limit(30);
        if (res.data && res.data.length > 0) {
            if (uuidPart) {
                const filtered = res.data.filter((u: any) => (u.id || '').toLowerCase().startsWith(uuidPart.toLowerCase()));
                if (filtered.length > 0) users = filtered;
            }
            if (!users) users = res.data;
        }
    }

    // If not found by ID or standard search
    if (!users || users.length === 0) {
        const res = await admin
            .from('profiles')
            .select('id, username, full_name, avatar_url')
            .or(`username.ilike.%${cleanQuery}%,full_name.ilike.%${cleanQuery}%`)
            .neq('username', 'rivalfit')
            .limit(20);
        users = res.data;
    }

    // 2. Search Gyms
    const { data: gyms } = await supabase
        .from('organizations')
        .select('id, name, city, logo_url, center_type')
        .or(`name.ilike.%${query}%,city.ilike.%${query}%`)
        .limit(20);

    // Prioritize results that start with the query
    const sortedUsers = (users || []).sort((a, b) => {
        const aTitle = (a.full_name || a.username).toLowerCase();
        const bTitle = (b.full_name || b.username).toLowerCase();
        const aStarts = aTitle.startsWith(query.toLowerCase()) || a.username.toLowerCase().startsWith(query.toLowerCase());
        const bStarts = bTitle.startsWith(query.toLowerCase()) || b.username.toLowerCase().startsWith(query.toLowerCase());

        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return 0;
    }).slice(0, 5);

    const sortedGyms = (gyms || []).sort((a, b) => {
        const aName = a.name.toLowerCase();
        const bName = b.name.toLowerCase();
        const aStarts = aName.startsWith(query.toLowerCase());
        const bStarts = bName.startsWith(query.toLowerCase());

        if (aStarts && !bStarts) return -1;
        if (!aStarts && bStarts) return 1;
        return 0;
    }).slice(0, 5);

    // Format Results
    const userResults = sortedUsers.map(u => ({
        type: 'user',
        id: u.id,
        title: u.full_name || u.username,
        subtitle: `@${u.username} • #RF-${(u.username || 'ATHL').slice(0, 4).toUpperCase()}-${(u.id || '2026').slice(0, 4).toUpperCase()}`,
        image: u.avatar_url,
        url: `/dashboard/profile/${u.username}`
    }));

    const gymResults = sortedGyms.map(g => ({
        type: 'gym',
        id: g.id,
        title: g.name,
        subtitle: g.city,
        image: g.logo_url,
        url: g.center_type === 'personal_trainer' ? `/trainer/${g.id}` : `/gym/${g.id}`
    }));

    return [...userResults, ...gymResults];
}
