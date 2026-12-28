import { NextRequest, NextResponse } from 'next/server'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { notifySizingHelpRequest } from '@/lib/leadNotify'

export const runtime = 'nodejs'

/**
 * Sizing help request from /ring-size-guide.
 *
 * There is no physical sizer kit and nothing is posted: the form asks the concierge for
 * help getting a ring size right. It collects a name, email, phone, the ring style and an
 * optional target date, and nothing else - no postal address, because nothing is shipped.
 *
 * The previous version of this route collected a shipping address for a kit that was never
 * dispatched, and on any failure still answered ok:true with a reference code, which told
 * someone their request had been logged when it had not. Neither of those is coming back.
 */

type Bucket = { minWindowStart: number; minCount: number; hourWindowStart: number; hourCount: number }
const buckets = new Map<string, Bucket>()
const MIN_LIMIT = 5
const HOUR_LIMIT = 20

function rateLimit(ip: string): { ok: boolean } {
  const now = Date.now()
  const b = buckets.get(ip) || {
    minWindowStart: now, minCount: 0,
    hourWindowStart: now, hourCount: 0,
  }
  if (now - b.minWindowStart > 60 * 1000) { b.minWindowStart = now; b.minCount = 0 }
  if (now - b.hourWindowStart > 60 * 60 * 1000) { b.hourWindowStart = now; b.hourCount = 0 }
  b.minCount += 1
  b.hourCount += 1
  buckets.set(ip, b)
  if (b.minCount > MIN_LIMIT || b.hourCount > HOUR_LIMIT) return { ok: false }
  return { ok: true }
}

function clientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for') || ''
  return fwd.split(',')[0].trim() || req.headers.get('x-real-ip') || 'unknown'
}

function clean(v: any, max = 300): string | null {
  if (v === undefined || v === null) return null
  const s = String(v).trim()
  return s ? s.slice(0, max) : null
}

export async function POST(req: NextRequest) {
  const ip = clientIp(req)
  if (!rateLimit(ip).ok) {
    return NextResponse.json({ ok: false, error: 'Too many requests. Please try again in a few minutes.' }, { status: 429 })
  }

  let body: any
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ ok: false, error: 'We could not read that request. Please try again.' }, { status: 400 })
  }

  // Honeypot: a real person never fills a field named "website".
  if (clean(body?.website)) {
    return NextResponse.json({ ok: true, reference: 'SHW-SZ-HONEY' })
  }

  const fullName = clean(body?.fullName, 120)
  const email = clean(body?.email, 200)
  const phoneRaw = clean(body?.phone, 40)
  const ringStyle = clean(body?.ringStyle, 100) || 'Undecided'
  const targetDate = clean(body?.targetDate, 100)

  if (!fullName || !email || !phoneRaw) {
    return NextResponse.json(
      { ok: false, error: 'Please give us your name, email and a phone number we can reach you on.' },
      { status: 400 },
    )
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: 'That email address does not look right. Please check it and try again.' }, { status: 400 })
  }

  const rawDigits = phoneRaw.replace(/\D/g, '')
  if (rawDigits.length < 7) {
    return NextResponse.json({ ok: false, error: 'That phone number does not look complete. Please include the country code.' }, { status: 400 })
  }
  const normalizedPhone = phoneRaw.includes('+') ? '+' + rawDigits : rawDigits

  const referenceCode = `SHW-SZ-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 900 + 100)}`

  try {
    // 1. Find or create the customer, so the enquiry has somewhere to sit.
    let customerId = ''
    const { data: existingByEmail } = await supabaseAdmin
      .from('customers')
      .select('id')
      .eq('email', email.toLowerCase())
      .is('archived_at', null)
      .maybeSingle()

    if (existingByEmail) {
      customerId = existingByEmail.id
    } else {
      const { data: newCust, error: custErr } = await supabaseAdmin
        .from('customers')
        .insert({
          full_name: fullName,
          email: email.toLowerCase(),
          whatsapp: normalizedPhone,
          source: 'd2c_sizing_help',
        })
        .select('id')
        .single()

      if (custErr || !newCust) {
        throw new Error(`customer insert failed: ${custErr?.message || 'no row returned'}`)
      }
      customerId = newCust.id
    }

    // 2. The enquiry itself, which is what the admin inbox shows.
    const { error: enquiryErr } = await supabaseAdmin.from('customer_enquiries').insert({
      customer_id: customerId,
      title: `Sizing help request - ${fullName} (${ringStyle})`,
      product_type: 'ring',
      occasion: 'other',
      description: [
        'RING SIZING HELP REQUEST',
        `Reference: ${referenceCode}`,
        `Ring creation: ${ringStyle}`,
        targetDate ? `Target date: ${targetDate}` : null,
        `Phone: ${normalizedPhone}`,
        `Email: ${email.toLowerCase()}`,
        '',
        'Nothing is posted to the customer. The concierge replies on WhatsApp.',
      ].filter(Boolean).join('\n'),
      status: 'new',
    })

    if (enquiryErr) {
      throw new Error(`enquiry insert failed: ${enquiryErr.message}`)
    }

    // 3. Tell someone. A lead nobody sees is worse than no form at all.
    const notify = await notifySizingHelpRequest({
      reference: referenceCode,
      fullName,
      email: email.toLowerCase(),
      phone: normalizedPhone,
      ringStyle,
      targetDate,
    })

    // Record how the notification went on the enquiry, so a silent failure is visible in the
    // admin rather than only in the logs.
    await supabaseAdmin
      .from('customer_enquiries')
      .update({
        description: [
          'RING SIZING HELP REQUEST',
          `Reference: ${referenceCode}`,
          `Ring creation: ${ringStyle}`,
          targetDate ? `Target date: ${targetDate}` : null,
          `Phone: ${normalizedPhone}`,
          `Email: ${email.toLowerCase()}`,
          '',
          'Nothing is posted to the customer. The concierge replies on WhatsApp.',
          '',
          `Concierge notified - email: ${notify.email.sent ? 'sent' : `FAILED (${notify.email.error})`}; whatsapp: ${notify.whatsapp.sent ? 'sent' : `FAILED (${notify.whatsapp.error})`}`,
        ].filter(Boolean).join('\n'),
      })
      .eq('customer_id', customerId)
      .eq('title', `Sizing help request - ${fullName} (${ringStyle})`)

    return NextResponse.json({
      ok: true,
      reference: referenceCode,
      message:
        'Thank you. Your request is with our concierge, and we will message you on WhatsApp within one working day to help you get the size right.',
    })
  } catch (err: any) {
    console.error('[ring-sizer-request] failed:', err?.message || err)
    // No reference number on failure: the customer is told it did not go through.
    return NextResponse.json(
      {
        ok: false,
        error:
          'We could not send your request just now. Please try again in a moment, or email concierge@shewah.co and we will help you directly.',
      },
      { status: 500 },
    )
  }
}

export async function GET() {
  return NextResponse.json(
    { ok: false, error: 'Use the sizing help form at /ring-size-guide.' },
    { status: 405 },
  )
}
