import { NextRequest, NextResponse } from 'next/server'

// Instagram auto-publish is currently disabled.
// To re-enable, restore the full handler and re-add the cron in vercel.json.
export async function GET(_req: NextRequest) {
  return NextResponse.json({ error: 'Not implemented' }, { status: 404 })
}
