import { NextRequest, NextResponse } from 'next/server'
import { createHash } from 'crypto'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { notifyNewPartnerLead } from '@/lib/leadNotify'
import { LANDING_VARIANT_COOKIE, isLandingVariant } from '@/lib/landingVariant'
import { sendCapiEvent, fbcFromFbclid } from '@/lib/metaCapi'

export const runtime = 'nodejs'

// ── In-memory rate limiter ──────────────────────────────────────────────
// Per-IP token bucket. Good enough first-pass guard for a low-volume
// public form — the table-level uniqueness check below is the real
// backstop against duplicate spam.
type Bucket = { minWindowStart: number; minCount: number; hourWindowStart: number; hourCount: number }
const buckets = new Map<string, Bucket>()
const MIN_LIMIT = 5
const HOUR_LIMIT = 30

function rateLimit(ip: string): { ok: boolean; reason?: string } {
  const now = Date.now()
  const b = buckets.get(ip) || {
    minWindowStart: now, minCount: 0,
    hourWindowStart: now, hourCount: 0,
  }
  if (now - b.minWindowStart  > 60 * 1000)        { b.minWindowStart  = now; b.minCount  = 0 }
  if (now - b.hourWindowStart > 60 * 60 * 1000)   { b.hourWindowStart = now; b.hourCount = 0 }
  b.minCount  += 1
  b.hourCount += 1
  buckets.set(ip, b)
  if (b.minCount  > MIN_LIMIT)  return { ok: false, reason: 'minute' }
  if (b.hourCount > HOUR_LIMIT) return { ok: false, reason: 'hour' }
  return { ok: true }
}

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for') || ''
  const first = fwd.split(',')[0].trim()
  return first || req.headers.get('x-real-ip') || 'unknown'
}

function hashIp(ip: string): string {
  // No literal fallback: a salt published in the source would let anyone
  // recompute the hash for a given IP and de-anonymise stored lead records.
  const salt = process.env.NEXTAUTH_SECRET
  if (!salt) throw new Error('NEXTAUTH_SECRET is not set — cannot hash lead IPs.')
  return createHash('sha256').update(`${salt}:${ip}`).digest('hex').slice(0, 32)
}

function clean(v: any, max = 500): string | null {
  if (v === undefined || v === null) return null
  const s = String(v).trim()
  if (!s) return null
  return s.slice(0, max)
}

const ALLOWED_VOLUMES = new Set(['', '<5', '5-20', '20-50', '50+'])

export async function POST(req: NextRequest) {
  const ip = clientIp(req)
  const rl = rateLimit(ip)
  if (!rl.ok) {
    return NextResponse.json(
      { ok: false, error: 'Too many requests. Please try again in a few minutes.' },
      { status: 429 },
    )
  }

  let body: any
  try { body = await req.json() }
  catch { return NextResponse.json({ ok: false, error: 'Invalid JSON' }, { status: 400 }) }

  // Honeypot — bots fill this; humans never see it.
  if (clean(body?.website)) {
    // Pretend success so the bot doesn't retry.
    return NextResponse.json({ ok: true })
  }

  const full_name      = clean(body?.full_name,  120)
  const city           = clean(body?.city,       100)
  const whatsapp       = clean(body?.whatsapp,   40)
  const email          = clean(body?.email, 200)
  // Step-2 / optional fields
  const store_name     = clean(body?.store_name, 200)
  const monthly_volume = clean(body?.monthly_volume, 40) || ''

  // The trade page is aimed at jewellers outside India, so a number or an email
  // is enough to reach someone. Before this, a UK or US number was rejected
  // outright and email alone was not a route in at all.
  if (!full_name || !city || (!whatsapp && !email)) {
    return NextResponse.json(
      { ok: false, error: 'Please give us your name, city, and a phone number or an email address.' },
      { status: 400 },
    )
  }

  // A number with its country code, or the plain Indian mobile that worked
  // before. E.164 allows 15 digits; the lower bound keeps obvious typos out
  // without insisting on a particular country's format.
  const validPhone = (raw: string): boolean => {
    const digits = raw.replace(/\D/g, '').replace(/^00/, '')
    if (/^\+/.test(raw.trim())) return digits.length >= 8 && digits.length <= 15
    return digits.length >= 10 && digits.length <= 15
  }
  if (whatsapp && !validPhone(whatsapp)) {
    return NextResponse.json(
      { ok: false, error: 'Please enter the number with its country code, for example +44 20 7946 0958.' },
      { status: 400 },
    )
  }
  // Phone is optional; default to the WhatsApp number when omitted.
  const phoneRaw = clean(body?.phone, 40)
  if (phoneRaw && !validPhone(phoneRaw)) {
    return NextResponse.json(
      { ok: false, error: 'Please enter the phone number with its country code, or leave it blank.' },
      { status: 400 },
    )
  }
  // `phone` is NOT NULL in this table (a probe insert proved it), so an
  // email-only lead stores an empty string rather than null. Nothing reads it
  // as a number when it is empty: the notification payload and the CAPI event
  // both treat '' as absent.
  const phone = phoneRaw || whatsapp || ''

  if (monthly_volume && !ALLOWED_VOLUMES.has(monthly_volume)) {
    return NextResponse.json({ ok: false, error: 'Invalid volume choice.' }, { status: 400 })
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json(
      { ok: false, error: 'That email address doesn\'t look right.' },
      { status: 400 },
    )
  }

  // Task 102 — record the A/B variant the visitor saw. Trust the cookie set
  // by middleware first (server-controlled), fall back to the body field
  // sent by LeadForm if the cookie didn't survive (e.g. some embedded
  // browsers strip cookies on the same request that sets them). A null
  // value means we couldn't attribute — those rows are excluded from the
  // variant counts on /partners/leads.
  const cookieVariant = req.cookies.get(LANDING_VARIANT_COOKIE)?.value
  const bodyVariant   = clean(body?.landing_variant, 40)
  const landing_variant =
    isLandingVariant(cookieVariant) ? cookieVariant
    : isLandingVariant(bodyVariant) ? bodyVariant
    : null

  const row = {
    full_name,
    store_name,
    city,
    phone,
    // Kept as an empty string rather than null: every reader of this column
    // (the lead inbox, the notification payload, the CAPI event) expects text.
    whatsapp: whatsapp || '',
    email,
    gst_number:     clean(body?.gst_number,   40),
    monthly_volume: monthly_volume || null,
    note:           clean(body?.note,         2000),
    utm_source:     clean(body?.utm_source,   120),
    utm_medium:     clean(body?.utm_medium,   120),
    utm_campaign:   clean(body?.utm_campaign, 200),
    utm_content:    clean(body?.utm_content,  200),
    utm_term:       clean(body?.utm_term,     200),
    referrer:       clean(body?.referrer,     500),
    landing_path:   clean(body?.landing_path, 500),
    landing_variant,
    user_agent:     clean(req.headers.get('user-agent'), 500),
    ip_hash:        hashIp(ip),
    status:         'new',
  }

  const { data: inserted, error } = await supabaseAdmin
    .from('partner_signups')
    .insert(row)
    .select('id')
    .single()

  if (error || !inserted) {
    return NextResponse.json(
      {
        ok: false,
        error: error?.message?.includes('relation') && error?.message?.includes('does not exist')
          ? 'Lead capture is not yet provisioned. Please email us directly while we fix this.'
          : 'Could not save your details. Please try again.',
      },
      { status: 500 },
    )
  }

  // Fire-and-await ops notifications. We capture the per-channel outcome
  // back onto the lead row so the inbox can show what got through.
  const notify = await notifyNewPartnerLead({ id: inserted.id, ...row })

  await supabaseAdmin
    .from('partner_signups')
    .update({
      email_dispatch:    notify.email,
      whatsapp_dispatch: notify.whatsapp,
    })
    .eq('id', inserted.id)

  // Meta Conversions API.
  //
  // Deliberately NOT `Lead`. This route is the B2B retailer signup; the D2C
  // bespoke campaign optimises on `Lead`, and mixing retailers into that event
  // would teach Meta to go looking for shop owners instead of people buying an
  // engagement ring. `CompleteRegistration` keeps the two audiences separate
  // so each campaign learns from its own conversions.
  const eventId = `partner_${inserted.id}`
  await sendCapiEvent({
    eventName: 'CompleteRegistration',
    eventId,
    eventSourceUrl: clean(body?.landing_path, 300) || req.headers.get('referer'),
    user: {
      phone: row.whatsapp || null,
      email: row.email || null,
      firstName: row.full_name || null,
      city: row.city || null,
      fbp: req.cookies.get('_fbp')?.value || null,
      fbc: req.cookies.get('_fbc')?.value || fbcFromFbclid(clean(body?.fbclid, 200)) || null,
      clientIp: ip,
      userAgent: req.headers.get('user-agent'),
    },
    customData: { content_name: 'Partner signup', currency: 'INR' },
  })

  return NextResponse.json({ ok: true, id: inserted.id, event_id: eventId })
}
