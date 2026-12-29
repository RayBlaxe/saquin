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

/** Redirect that keeps the session cookies updateSession may just have refreshed. */
function redirectWithSession(url: URL, sessionResponse: NextResponse) {
  const response = NextResponse.redirect(url)
  sessionResponse.cookies.getAll().forEach((cookie) => response.cookies.set(cookie))
  return response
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

  // Signed-out pages: the landing page, login and register.
  const isGuestRoute =
    pathname === '/welcome' || pathname === '/login' || pathname === '/register' || pathname === '/kontak'

  if (!user && !isGuestRoute) {
    // The root introduces the product; any other app path asks to sign in.
    const url = request.nextUrl.clone()
    url.pathname = pathname === '/' ? '/welcome' : '/login'
    return NextResponse.redirect(url)
  }

  // The app links signed-in users to the contact page, so that one stays open to them.
  if (user && isGuestRoute && pathname !== '/kontak') {
    // Redirect authenticated users away from the guest pages to dashboard
    const url = request.nextUrl.clone()
    url.pathname = '/'
    return redirectWithSession(url, supabaseResponse)
  }

  // /billing stays open to everyone signed in, which also rules out a redirect loop.
  const isBillingRoute = pathname === '/billing' || pathname.startsWith('/billing/')
  if (user && !isBillingRoute && (await needsPayment(supabase, user.id))) {
    const url = request.nextUrl.clone()
    url.pathname = '/billing'
    url.search = ''
    return redirectWithSession(url, supabaseResponse)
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
     * - robots.txt, sitemap.xml, llms.txt, llms-full.txt (crawlers fetch them
     *   signed out, and must not be redirected to /login)
     * - api/ (API routes might need their own auth checks)
     * - static asset extensions (.svg, .png, .jpg, .jpeg, .gif, .webp, .ico)
     */
    '/((?!_next/static|_next/image|favicon.ico|sw\\.js|manifest\\.json|robots\\.txt$|sitemap\\.xml$|llms\\.txt$|llms-full\\.txt$|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$|api/).*)',
  ],
}
