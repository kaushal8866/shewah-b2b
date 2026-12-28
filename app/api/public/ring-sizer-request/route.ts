import { NextRequest, NextResponse } from 'next/server'

export const runtime = 'nodejs'

/**
 * The complimentary physical ring sizer kit was withdrawn on 2026-12-28: it was never
 * dispatched, so the request form that collected a postal address for it was removed from
 * /ring-size-guide on the same day.
 *
 * The endpoint stays in place rather than being deleted, so an old link or a cached page
 * cannot 404 into a broken form. It now stores nothing at all: no customer, no enquiry, no
 * address, no reference number. It previously created both a customer and an enquiry row
 * and, on any failure, still answered ok:true with a reference code, which told someone
 * their address had been logged when it had not.
 */
export async function POST(_req: NextRequest) {
  return NextResponse.json(
    {
      ok: false,
      error:
        'The complimentary ring sizer kit is no longer available. For sizing help, use the free printable chart and the interactive converter at /ring-size-guide, or message our concierge on WhatsApp.',
    },
    { status: 410 },
  )
}

export async function GET() {
  return NextResponse.json(
    { ok: false, error: 'The complimentary ring sizer kit is no longer available.' },
    { status: 410 },
  )
}
