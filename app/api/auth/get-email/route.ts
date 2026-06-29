import { createClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SECRET_KEY!
)

export async function POST(req: NextRequest) {
  const { username } = await req.json()
  if (!username) return NextResponse.json({ error: '아이디를 입력하세요' }, { status: 400 })

  const { data, error } = await supabaseAdmin
    .from('profiles')
    .select('email')
    .eq('username', username)
    .single()

  if (error || !data) return NextResponse.json({ error: '존재하지 않는 아이디입니다' }, { status: 404 })
  return NextResponse.json({ email: data.email })
}
