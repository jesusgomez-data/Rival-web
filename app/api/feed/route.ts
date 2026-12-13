import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';

export const dynamic = 'force-dynamic';

// Map Vercel/browser country codes to our DB region slugs
function countryToRegion(cc: string): string {
  const map: Record<string, string> = {
    VE: 've', ES: 'es', MX: 'mx', CO: 'co', AR: 'ar',
    PE: 'latam', CL: 'latam', EC: 'latam', BO: 'latam',
    PY: 'latam', UY: 'latam', CR: 'latam', PA: 'latam',
    DO: 'latam', CU: 'latam', GT: 'latam', HN: 'latam',
    SV: 'latam', NI: 'latam',
  };
  return map[cc.toUpperCase()] ?? 'global';
}

export async function GET(req: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  // ── Detect country ─────────────────────────────────────────────────────────
  // 1. Query param (client sends timezone-derived country)
  const { searchParams } = new URL(req.url);
  const clientCountry = searchParams.get('country')?.toUpperCase() ?? '';

  // 2. Vercel geo header (most reliable on prod)
  const ipCountry = req.headers.get('x-vercel-ip-country')?.toUpperCase() ?? '';

  // 3. User's org country as fallback
  let orgCountry = '';
  const { data: orgData } = await supabase
    .from('center_roles')
    .select('organizations(country)')
    .eq('user_id', user.id)
    .limit(1)
    .maybeSingle();

  if (orgData?.organizations) {
    const org = Array.isArray(orgData.organizations)
      ? orgData.organizations[0]
      : orgData.organizations;
    orgCountry = (org as any)?.country?.toUpperCase()?.slice(0, 2) ?? '';
  }

  const countryCode = clientCountry || ipCountry || orgCountry || 'US';
  const userRegion = countryToRegion(countryCode);

  // ── Query feed_items: global + region-specific ─────────────────────────────
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: feedItems } = await supabase
    .from('feed_items')
    .select('id, category, title, content, source_url, source_name, region, country_codes, published_at')
    .or(`region.eq.global,region.eq.${userRegion},region.eq.latam,country_codes.cs.{${countryCode}}`)
    .gte('published_at', cutoff)
    .order('published_at', { ascending: false })
    .limit(60);

  return NextResponse.json({
    items: feedItems ?? [],
    meta: { countryCode, userRegion },
  });
}
