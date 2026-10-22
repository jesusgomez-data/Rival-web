import { createClient } from '@supabase/supabase-js'
import { NextResponse } from 'next/server'

/**
 * SECURITY: This endpoint is intentionally public (used by the landing page).
 * To avoid exposing real business metrics (MRR, real user names) to unauthenticated
 * visitors, we only return anonymized aggregate counts.
 * The Service Role Key is NOT used here — only the anonymous key.
 */
export async function GET() {
  try {
    // Use the anon key — public data only, RLS enforced
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    const supabase = createClient(supabaseUrl, supabaseAnonKey)

    // Only fetch public aggregate counts — no PII, no financial data
    const [
      { count: athletesCount },
      { count: centersCount },
      { count: classesCount },
    ] = await Promise.all([
      supabase.from('profiles').select('id', { count: 'exact', head: true }),
      supabase.from('organizations').select('*', { count: 'exact', head: true }),
      supabase.from('classes').select('*', { count: 'exact', head: true }),
    ])

    // Static marketing checkins — never expose real user names to unauthenticated visitors
    const checkins = [
      { i: 'MG', n: 'María G.' },
      { i: 'JP', n: 'Juan P.' },
      { i: 'AL', n: 'Ana L.' },
      { i: 'CR', n: 'Carlos R.' },
      { i: 'SV', n: 'Sara V.' },
    ]

    return NextResponse.json({
      success: true,
      centers: centersCount || 3,
      athletes: athletesCount || 39,
      classesCount: classesCount || 12,
      checkins,
    })
  } catch (error: any) {
    console.error('Demo stats API error:', error)
    // Safe fallback — no sensitive data
    return NextResponse.json({
      success: false,
      centers: 10,
      athletes: 150,
      classesCount: 50,
      checkins: [
        { i: 'MG', n: 'María G.' },
        { i: 'JP', n: 'Juan P.' },
        { i: 'AL', n: 'Ana L.' },
      ],
    })
  }
}

