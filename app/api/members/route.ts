import { NextResponse } from 'next/server'

// Endpoint legado retirado (auditoría 2026-10-22): no lo usaba ninguna pantalla
// y dependía de la tabla `org_members`, que no existe. La gestión real vive en
// las server actions de app/dashboard/gyms/*, que comprueban permisos de staff.
function gone() {
  return NextResponse.json({ error: 'Endpoint retirado' }, { status: 410 })
}

export const GET = gone
export const POST = gone
