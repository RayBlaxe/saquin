import { type NextRequest, NextResponse } from 'next/server'
import { isEntitlementActive } from '@/lib/billing'
import { updateSession } from '@/lib/supabase/middleware'

type SessionClient = Awaited<ReturnType<typeof updateSession>>['supabase']

/**
 * True only when the user certainly has no active entitlement. A failed query
 * lets them through: a paying user must not land on the paywall because of a
 * hiccup, and the feature APIs check again anyway.
 */
async function needsPayment(supabase: SessionClient, userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('entitlements')
      .select('user_id, expires_at')
      .eq('user_id', userId)
      .maybeSingle()
    if (error) throw error
    return !isEntitlementActive(data)
  } catch (error) {
    console.error('[proxy] entitlement check failed', error)
    return false
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Explicitly bypass static PWA files and public assets from auth redirection
  if (
    pathname === '/manifest.json' ||
    pathname === '/sw.js' ||
    pathname === '/favicon.ico' ||
    pathname.startsWith('/icons/')
  ) {
    return NextResponse.next()
  }

  const { supabase, supabaseResponse, user } = await updateSession(request)

  const isAuthRoute = pathname === '/login' || pathname === '/register'

  if (!user && !isAuthRoute) {
    // Redirect unauthenticated users to login page
    const url = request.nextUrl.clone()
    url.pathname = '/login'
    return NextResponse.redirect(url)
  }

  if (user && isAuthRoute) {
    // Redirect authenticated users away from login/register to dashboard
    const url = request.nextUrl.clone()
    url.pathname = '/'
    return NextResponse.redirect(url)
  }

  // /billing stays open to everyone signed in, which also rules out a redirect loop.
  const isBillingRoute = pathname === '/billing' || pathname.startsWith('/billing/')
  if (user && !isBillingRoute && (await needsPayment(supabase, user.id))) {
    const url = request.nextUrl.clone()
    url.pathname = '/billing'
    url.search = ''
    const response = NextResponse.redirect(url)
    // Keep the session cookies updateSession may just have refreshed.
    supabaseResponse.cookies.getAll().forEach((cookie) => response.cookies.set(cookie))
    return response
  }

  return supabaseResponse
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - sw.js, manifest.json (PWA files)
     * - icons/ (PWA icons)
     * - api/ (API routes might need their own auth checks)
     * - static asset extensions (.svg, .png, .jpg, .jpeg, .gif, .webp, .ico)
     */
    '/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.json|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$|api/).*)',
  ],
}
