import { NextResponse } from 'next/server'

// Instagram webhook integration is currently disabled.
// To re-enable, restore the full handler with HMAC-SHA256 signature verification.
export async function GET() {
  return NextResponse.json({ error: 'Not implemented' }, { status: 404 })
}

export async function POST() {
  return NextResponse.json({ error: 'Not implemented' }, { status: 404 })
}
