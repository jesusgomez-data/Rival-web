import { NextResponse } from 'next/server'

// Instagram sync integration is currently disabled.
// To re-enable, restore the full handler with x-sync-secret header authentication.
export async function POST() {
  return NextResponse.json({ error: 'Not implemented' }, { status: 404 })
}