import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { DEFAULT_AI_RULES } from '@/lib/constants'
import { requireEntitlement } from '@/lib/entitlements'
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY } from '@/lib/supabase/config'

/** The rules go into every advisor prompt, so their length is capped. */
const MAX_RULES_CHARS = 4000

async function getAuthUser() {
  const cookieStore = await cookies()
  const sb = createServerClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {}
      }
    }
  )
  const { data: { user } } = await sb.auth.getUser()
  return user
}

function getAdmin() {
  return createClient(
    SUPABASE_URL,
    SUPABASE_SERVICE_ROLE_KEY
  )
}

// GET: Ambil aturan AI pengguna
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ rules_text: DEFAULT_AI_RULES })
    }
    const denied = await requireEntitlement(user.id)
    if (denied) return denied

    const admin = getAdmin()
    const { data, error } = await admin
      .from('user_ai_rules')
      .select('rules_text')
      .eq('user_id', user.id)
      .maybeSingle()
    if (error) {
      // Not the defaults: saving those from the editor would erase the user's rules.
      console.error('[ai-rules] read failed', error.message)
      return NextResponse.json({ error: 'Aturan AI gagal dimuat. Coba lagi.' }, { status: 500 })
    }

    return NextResponse.json({ rules_text: data?.rules_text || DEFAULT_AI_RULES })
  } catch {
    return NextResponse.json({ rules_text: DEFAULT_AI_RULES })
  }
}

// POST: Simpan aturan AI kustom
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const denied = await requireEntitlement(user.id)
    if (denied) return denied

    const body = await request.json().catch(() => null)
    const rules_text = body?.rules_text ?? ''
    if (typeof rules_text !== 'string') {
      return NextResponse.json({ error: 'Format aturan tidak valid.' }, { status: 422 })
    }
    if (rules_text.length > MAX_RULES_CHARS) {
      return NextResponse.json(
        { error: `Aturan terlalu panjang. Maksimal ${MAX_RULES_CHARS} karakter.` },
        { status: 422 }
      )
    }

    const { error } = await getAdmin()
      .from('user_ai_rules')
      .upsert({
        user_id: user.id,
        rules_text,
        updated_at: new Date().toISOString()
      }, { onConflict: 'user_id' })
    if (error) {
      console.error('[ai-rules] save failed', error.message)
      return NextResponse.json({ error: 'Aturan AI gagal disimpan. Coba lagi.' }, { status: 500 })
    }

    return NextResponse.json({ success: true, rules_text })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
