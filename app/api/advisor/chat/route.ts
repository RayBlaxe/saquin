import { NextRequest, NextResponse } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import { enforceAiQuota } from '@/lib/aiQuota'
import { requireEntitlement } from '@/lib/entitlements'
import { SUPABASE_URL, SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY } from '@/lib/supabase/config'

/** Each exchange stores two messages (question and answer), so twice the advisor's own limit. */
const DAILY_MESSAGE_LIMIT = 160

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

// GET: Ambil riwayat chat pengguna dari cloud
export async function GET() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const denied = await requireEntitlement(user.id)
    if (denied) return denied

    const admin = getAdmin()
    const { data, error } = await admin
      .from('chat_messages')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })

    if (error) throw error

    return NextResponse.json({ messages: data })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// POST: Simpan satu pesan atau migrasi banyak pesan
export async function POST(request: NextRequest) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const denied = await requireEntitlement(user.id)
    if (denied) return denied

    const overQuota = await enforceAiQuota(user.id, 'chat', DAILY_MESSAGE_LIMIT)
    if (overQuota) return overQuota

    const body = await request.json()
    const admin = getAdmin()

    // Mode migrasi bulk pesan dari localStorage
    if (body.bulk && Array.isArray(body.messages)) {
      const rows = body.messages.map((m: any) => ({
        user_id: user.id,
        role: m.role,
        type: m.type || 'TEXT',
        content: m.content || '',
        draft: m.draft || null,
        drafts: Array.isArray(m.drafts) ? m.drafts : null,
        drafts_saved: Array.isArray(m.drafts_saved) ? m.drafts_saved.map(Boolean) : null,
        saved: m.saved || false,
        created_at: m.timestamp ? new Date(m.timestamp).toISOString() : new Date().toISOString()
      }))

      const { error } = await admin.from('chat_messages').insert(rows)
      if (error) throw error
      return NextResponse.json({ success: true, count: rows.length })
    }

    // Simpan single message
    const { message } = body
    if (!message) {
      return NextResponse.json({ error: 'Missing message' }, { status: 400 })
    }

    const row = {
      user_id: user.id,
      role: message.role,
      type: message.type || 'TEXT',
      content: message.content || '',
      draft: message.draft || null,
      drafts: Array.isArray(message.drafts) ? message.drafts : null,
      drafts_saved: Array.isArray(message.drafts_saved) ? message.drafts_saved.map(Boolean) : null,
      saved: message.saved || false,
      created_at: message.timestamp ? new Date(message.timestamp).toISOString() : new Date().toISOString()
    }

    const { data, error } = await admin.from('chat_messages').insert(row).select().single()
    if (error) throw error

    return NextResponse.json({ message: data })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// PATCH: Perbarui status simpan (dan hasil edit draft) pada satu pesan milik pengguna
export async function PATCH(request: NextRequest) {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const denied = await requireEntitlement(user.id)
    if (denied) return denied

    const body = await request.json()
    const id = typeof body.id === 'string' ? body.id.trim() : ''
    if (!id) {
      return NextResponse.json({ error: 'Missing message id' }, { status: 400 })
    }

    const updates: Record<string, unknown> = {}
    if (typeof body.saved === 'boolean') {
      updates.saved = body.saved
    }
    if (Array.isArray(body.drafts_saved)) {
      updates.drafts_saved = body.drafts_saved.map(Boolean)
    }
    if (Array.isArray(body.drafts)) {
      updates.drafts = body.drafts
    }
    if (body.draft && typeof body.draft === 'object' && !Array.isArray(body.draft)) {
      updates.draft = body.draft
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: 'No fields to update' }, { status: 400 })
    }

    const admin = getAdmin()
    const { data, error } = await admin
      .from('chat_messages')
      .update(updates)
      .eq('id', id)
      .eq('user_id', user.id)
      .select()
      .single()

    if (!error && data) {
      return NextResponse.json({ message: data })
    }

    return NextResponse.json({ error: error?.message || 'Message not found' }, { status: 404 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

// DELETE: Hapus seluruh riwayat chat untuk pengguna aktif
export async function DELETE() {
  try {
    const user = await getAuthUser()
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }
    const denied = await requireEntitlement(user.id)
    if (denied) return denied

    const admin = getAdmin()
    await admin.from('chat_messages').delete().eq('user_id', user.id)

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
