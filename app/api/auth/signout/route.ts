import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export const dynamic = 'force-dynamic'

export async function POST() {
  const supabase = await createClient()
  await supabase.auth.signOut()

  // 303 turns the form POST into a GET of the login page. The Location is
  // relative on purpose: behind a reverse proxy the server does not reliably
  // know its public host name.
  return new NextResponse(null, { status: 303, headers: { Location: '/login' } })
}
