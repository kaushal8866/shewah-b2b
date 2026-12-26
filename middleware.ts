import { withAuth } from 'next-auth/middleware'
import { NextResponse } from 'next/server'
import {
  LANDING_VARIANT_COOKIE, LANDING_VARIANT_COOKIE_MAX_AGE, LANDING_VARIANT_HEADER,
  isLandingVariant, pickRandomVariant, readKillSwitch,
} from '@/lib/landingVariant'
import { canAccessPath } from '@/lib/authz'

// Public marketing surfaces — anyone can hit them, logged in or not.
function isPublicMarketing(pathname: string): boolean {
  return (
    pathname === '/' ||
    pathname.startsWith('/apply') ||
    pathname.startsWith('/partner-signup') ||
    pathname.startsWith('/consultation') ||
    pathname.startsWith('/bespoke') ||
    pathname.startsWith('/thank-you') ||
    pathname.startsWith('/frames') ||
    pathname.startsWith('/jewellery') ||
    pathname.startsWith('/collections') ||
    pathname.startsWith('/cart') ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/order-confirmation') ||
    pathname.startsWith('/business') ||
    pathname.startsWith('/learn') ||
    pathname.startsWith('/cuts') ||
    pathname.startsWith('/about') ||
    pathname.startsWith('/craftsmanship') ||
    pathname.startsWith('/diamonds') ||
    pathname.startsWith('/shipping') ||
    pathname.startsWith('/returns') ||
    pathname.startsWith('/warranty') ||
    pathname.startsWith('/care') ||
    pathname.startsWith('/contact') ||
    pathname.startsWith('/privacy') ||
    pathname.startsWith('/terms') ||
    pathname.startsWith('/wishlist') ||
    pathname.startsWith('/ring-size-guide') ||
    pathname.startsWith('/pages') ||
    pathname.startsWith('/blog') ||
    pathname.startsWith('/editorial') ||
    pathname.startsWith('/api/d2c') ||
    pathname.startsWith('/api/public/')
  )
}

// Public white-labeled storefront and reseller invitation acceptance routes.
function isPublicStorefront(pathname: string): boolean {
  return (
    pathname.startsWith('/r/') ||
    pathname.startsWith('/api/r/') ||
    pathname.startsWith('/accept-invite/') ||
    pathname.startsWith('/api/public/invite')
  )
}

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl
    const token = req.nextauth.token

    if (isPublicStorefront(pathname)) {
      return NextResponse.next()
    }

    if (pathname.startsWith('/editorial')) {
      const requestHeaders = new Headers(req.headers)
      requestHeaders.set('x-is-editorial', '1')
      const res = NextResponse.next({ request: { headers: requestHeaders } })
      res.headers.set('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0')
      res.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive')
      res.headers.set('Referrer-Policy', 'no-referrer')
      return res
    }

    if (isPublicMarketing(pathname)) {
      if (pathname === '/') {
        const override = readKillSwitch()
        const existing = req.cookies.get(LANDING_VARIANT_COOKIE)?.value
        const desired  = override || (isLandingVariant(existing) ? existing : pickRandomVariant())

        const requestHeaders = new Headers(req.headers)
        requestHeaders.set(LANDING_VARIANT_HEADER, desired)
        const res = NextResponse.next({ request: { headers: requestHeaders } })
        if (desired !== existing) {
          res.cookies.set(LANDING_VARIANT_COOKIE, desired, {
            path: '/',
            maxAge: LANDING_VARIANT_COOKIE_MAX_AGE,
            sameSite: 'lax',
          })
        }
        return res
      }
      return NextResponse.next()
    }

    // STRICT UNAUTHENTICATED GUARD: redirect any unauthenticated user to /login
    if (!token) {
      const loginUrl = new URL('/login', req.url)
      loginUrl.searchParams.set('callbackUrl', pathname)
      return NextResponse.redirect(loginUrl)
    }

    const role = token.role as string

    const isMfgPortal      = pathname.startsWith('/portal/manufacturer')
    const isMfgApi         = pathname.startsWith('/api/portal/manufacturer')
    const isRetailerPortal = pathname.startsWith('/portal/retailer')
    const isRetailerApi    = pathname.startsWith('/api/portal/retailer')
    const isResellerPortal = pathname.startsWith('/portal/reseller')
    const isResellerApi    = pathname.startsWith('/api/portal/reseller')

    // Manufacturer-only namespaces (page + API).
    if (isMfgPortal || isMfgApi) {
      if (role !== 'manufacturer') {
        if (isMfgApi) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        return NextResponse.redirect(new URL('/', req.url))
      }
      return NextResponse.next()
    }

    // Retailer-only namespaces (page + API).
    if (isRetailerPortal || isRetailerApi) {
      if (role !== 'retailer') {
        if (isRetailerApi) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        return NextResponse.redirect(new URL('/', req.url))
      }
      return NextResponse.next()
    }

    // Reseller-only namespaces (page + API).
    if (isResellerPortal || isResellerApi) {
      if (role !== 'reseller') {
        if (isResellerApi) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
        return NextResponse.redirect(new URL('/', req.url))
      }
      return NextResponse.next()
    }

    // Shared infrastructure endpoints any authenticated user can hit.
    if (
      pathname === '/api/upload' ||
      pathname.startsWith('/api/upload/') ||
      pathname.startsWith('/api/diamonds/')
    ) {
      return NextResponse.next()
    }

    // The generic DB proxy authorizes itself per table + op against the
    // caller's permissions (see canAccessTable). A blanket module check here
    // would be wrong — one endpoint serves every module.
    if (pathname === '/api/db') {
      return NextResponse.next()
    }

    // Manufacturers are sandboxed to their portal — block every other admin URL/API.
    if (role === 'manufacturer') {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
      return NextResponse.redirect(new URL('/portal/manufacturer', req.url))
    }

    // Retailers are sandboxed to their portal — block every other admin URL/API.
    if (role === 'retailer') {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
      return NextResponse.redirect(new URL('/portal/retailer', req.url))
    }

    // Resellers are sandboxed to their portal — block every other admin URL/API.
    if (role === 'reseller') {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
      return NextResponse.redirect(new URL('/portal/reseller', req.url))
    }

    // ── Module permission gate (master / sub admins) ────────────────────
    // Every admin page and API namespace is resolved through the single map in
    // lib/authz.ts, which the nav also consumes. Fail-closed: a path the map
    // does not recognise is denied, so a new screen is unreachable until it is
    // registered. Previously only /settings and /profitability were checked
    // here and everything else was reachable by typing the URL.
    const verdict = canAccessPath(
      { role, permissions: token.permissions as string[] | undefined },
      pathname,
    )
    if (!verdict.allowed) {
      if (pathname.startsWith('/api/')) {
        return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
      }
      return NextResponse.redirect(new URL('/dashboard', req.url))
    }

    // Material ledger / float pages are master-only
    if (/^\/manufacturing\/partners\/[^/]+\/float/.test(pathname) && token.role !== 'master') {
      return NextResponse.redirect(new URL('/manufacturing', req.url))
    }

    // Gold reconciliation report is master-only
    if (/^\/manufacturing\/partners\/[^/]+\/reconciliation/.test(pathname) && token.role !== 'master') {
      return NextResponse.redirect(new URL('/manufacturing', req.url))
    }

    // Reconciliation digest dashboard is master-only
    if (pathname.startsWith('/manufacturing/reconciliation-alerts') && token.role !== 'master') {
      return NextResponse.redirect(new URL('/manufacturing', req.url))
    }

    return NextResponse.next()
  },
  {
    secret: process.env.NEXTAUTH_SECRET || 'shewah-nextauth-fallback-secret',
    pages: {
      signIn: '/login',
    },
    callbacks: {
      authorized: ({ token, req }) => {
        const path = req.nextUrl.pathname
        if (isPublicMarketing(path) || isPublicStorefront(path)) return true
        return !!token
      },
    },
  }
)

export const config = {
  matcher: [
    // SECURITY: anything matched here is excluded from NextAuth middleware.
    '/((?!login|apply|partner-signup|consultation|bespoke|jewellery|collections|cart|checkout|order-confirmation|thank-you|business|about|craftsmanship|diamonds|shipping|returns|warranty|care|contact|privacy|terms|wishlist|ring-size-guide|pages|blog|frames/|setup|showcase|track|m/|cad-share/|q/|c/|accept-invite/|r/|api/r/|api/d2c|api/blog|api/auth|api/setup|api/showcase|api/track|api/cron|api/whatsapp|api/m/|api/cad-share/|api/quotes/share/|api/c/|api/public|api/upload|_next|_vercel|favicon\\.ico|opengraph-image|.*\\.).*)',
  ],
}
