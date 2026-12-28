import { timingSafeEqual } from 'node:crypto'
import { NextRequest, NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase/admin'

const REGISTRATION_FORBIDDEN_MESSAGE = 'Registrasi akun baru saat ini tidak diizinkan.'
const REGISTRATION_FAILED_MESSAGE = 'Gagal membuat akun. Coba lagi sebentar lagi.'

const USERNAME_PATTERN = /^[a-z0-9][a-z0-9._-]{2,29}$/
const MIN_PASSWORD_LENGTH = 8
const DEFAULT_ACCOUNTS = ['BCA', 'CASH', 'GOPAY', 'SHOPEEPAY', 'DANA', 'OTHER']

const RATE_LIMIT_MAX = 5
const RATE_LIMIT_WINDOW_MS = 10 * 60_000
/** Recent attempts per IP. In memory, so the limit is per server instance. */
const attemptsByIp = new Map<string, number[]>()

/** Count one attempt from this address; true when it has used up its share. */
function isRateLimited(request: NextRequest): boolean {
  const ip =
    request.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    request.headers.get('x-real-ip')?.trim() ||
    'unknown'
  const since = Date.now() - RATE_LIMIT_WINDOW_MS
  for (const [key, times] of attemptsByIp) {
    const recent = times.filter((time) => time > since)
    if (recent.length > 0) attemptsByIp.set(key, recent)
    else attemptsByIp.delete(key)
  }

  const attempts = attemptsByIp.get(ip) ?? []
  if (attempts.length >= RATE_LIMIT_MAX) return true
  attemptsByIp.set(ip, [...attempts, Date.now()])
  return false
}

function isMatchingInviteCode(provided: string, expected: string): boolean {
  if (!provided || !expected) return false
  const providedBuf = Buffer.from(provided, 'utf8')
  const expectedBuf = Buffer.from(expected, 'utf8')
  if (providedBuf.length !== expectedBuf.length) return false
  return timingSafeEqual(providedBuf, expectedBuf)
}

/** Supabase's own message stays in the log; the user gets one they can act on. */
function createUserError(error: { code?: string; message: string }): NextResponse {
  if (error.code === 'email_exists' || error.code === 'user_already_exists' || /already.*registered/i.test(error.message)) {
    return NextResponse.json({ error: 'Username sudah terdaftar.' }, { status: 409 })
  }
  if (error.code === 'weak_password') {
    return NextResponse.json({ error: 'Password terlalu mudah ditebak. Pakai password lain.' }, { status: 422 })
  }
  console.error('[register] create user failed', error.code, error.message)
  return NextResponse.json({ error: REGISTRATION_FAILED_MESSAGE }, { status: 500 })
}

export async function POST(request: NextRequest) {
  try {
    if (isRateLimited(request)) {
      return NextResponse.json(
        { error: 'Terlalu banyak percobaan daftar. Coba lagi dalam 10 menit.' },
        { status: 429 }
      )
    }

    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Format data registrasi tidak valid.' }, { status: 400 })
    }

    const allowRegistration = process.env.ALLOW_REGISTRATION === 'true'
    const configuredInviteCode = process.env.INVITE_CODE?.trim() ?? ''
    const rawInvite =
      typeof body.inviteCode === 'string'
        ? body.inviteCode
        : typeof body.invite_code === 'string'
          ? body.invite_code
          : ''
    const hasValidInvite = isMatchingInviteCode(rawInvite.trim(), configuredInviteCode)

    if (!allowRegistration && !hasValidInvite) {
      return NextResponse.json({ error: REGISTRATION_FORBIDDEN_MESSAGE }, { status: 403 })
    }

    const username = typeof body.username === 'string' ? body.username.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''

    if (!username || !password) {
      return NextResponse.json({ error: 'Data registrasi tidak lengkap' }, { status: 400 })
    }
    if (!USERNAME_PATTERN.test(username)) {
      return NextResponse.json(
        { error: 'Username harus 3–30 karakter: huruf kecil, angka, titik, strip, atau garis bawah, diawali huruf atau angka.' },
        { status: 422 }
      )
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      return NextResponse.json({ error: `Password minimal ${MIN_PASSWORD_LENGTH} karakter.` }, { status: 422 })
    }

    // Selalu diturunkan dari username; email dari body diabaikan.
    const email = `${username}@saquin.local`
    // Service role, untuk melewati konfirmasi email
    const supabaseAdmin = getSupabaseAdmin()

    // 1. Buat user langsung terverifikasi (email_confirm: true)
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username }
    })
    if (error) return createUserError(error)

    // 2. Insert row ke tabel profiles
    const { error: profileError } = await supabaseAdmin
      .from('profiles')
      .upsert({
        id: data.user.id,
        username,
        email,
        created_at: new Date().toISOString()
      })

    if (profileError) {
      console.error('[register] create profile failed', profileError.message)
      // Tanpa ini username-nya terkunci oleh akun yang tidak pernah jadi.
      const { error: deleteError } = await supabaseAdmin.auth.admin.deleteUser(data.user.id)
      if (deleteError) console.error('[register] cleanup failed', data.user.id, deleteError.message)
      return NextResponse.json({ error: REGISTRATION_FAILED_MESSAGE }, { status: 500 })
    }

    // 3. Akun default. RLS menolak insert dari user yang belum membayar, jadi dibuat di sini.
    const { error: seedError } = await supabaseAdmin
      .from('accounts')
      .insert(DEFAULT_ACCOUNTS.map((account_name) => ({ user_id: data.user.id, account_name, current_balance: 0 })))
    // Tidak menggagalkan pendaftaran: dompet bisa ditambah sendiri nanti.
    if (seedError) console.error('[register] seed accounts failed', seedError.message)

    return NextResponse.json({ user: data.user }, { status: 200 })
  } catch (error) {
    console.error('[register]', error)
    return NextResponse.json({ error: REGISTRATION_FAILED_MESSAGE }, { status: 500 })
  }
}
