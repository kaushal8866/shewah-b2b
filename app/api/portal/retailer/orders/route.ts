import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { safeDbError } from '@/lib/sanitizeDbError'
import { KARAT_FACTORS, SELLABLE_KARATS, type SellableKarat } from '@/lib/karat'

type LatestGoldRateRow = {
  rate_24k: number
  retail_labour_22k: number | null
  retail_labour_18k: number | null
  retail_labour_14k: number | null
  retail_labour_10k: number | null
  retail_labour_9k:  number | null
}

// Fields the retailer is allowed to see. Internal financials (gold weights, COGS,
// margin, manufacturer assignment, internal notes, locked gold rate) are excluded.
const LIST_COLS = `
  id, order_number, status, type, model, quantity, ring_size, special_notes, brief_text,
  trade_price, total_amount, advance_paid, balance_due,
  order_date, expected_delivery, dispatch_date, actual_delivery,
  courier, tracking_number, brief_images, product_id,
  product:products ( id, code, name, photo_urls )
`

async function getRetailerUser() {
  const session = await getServerSession(authOptions)
  const user: any = session?.user
  if (!user || user.role !== 'retailer' || !user.partnerId) return null
  return user
}

export async function GET(req: Request) {
  const user = await getRetailerUser()
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  const { searchParams } = new URL(req.url)
  const limit = Math.min(parseInt(searchParams.get('limit') || '100') || 100, 200)

  const { data, error } = await supabaseAdmin
    .from('orders')
    .select(LIST_COLS)
    .eq('partner_id', user.partnerId)
    .order('order_date', { ascending: false })
    .limit(limit)

  if (error) {
    return NextResponse.json(
      { error: safeDbError(error, 'retailer.orders.list', 'Could not load your orders.') },
      { status: 500 },
    )
  }
  return NextResponse.json({ orders: data || [] })
}

export async function POST(req: Request) {
  const user = await getRetailerUser()
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })

  let body: any
  try { body = await req.json() } catch { return NextResponse.json({ error: 'Invalid body' }, { status: 400 }) }

  const type = body.type === 'custom' ? 'custom' : 'catalog'
  const quantity = Math.max(parseInt(body.quantity) || 1, 1)
  const ringSize = typeof body.ring_size === 'string' && body.ring_size.trim() ? body.ring_size.trim() : null
  const specialNotes = typeof body.special_notes === 'string' && body.special_notes.trim() ? body.special_notes.trim() : null
  const briefText = type === 'custom' && typeof body.brief_text === 'string' ? body.brief_text.trim() : null
  // Accept both `reference_images` (HEAD UI) and `brief_images` (incoming UI).
  const rawImages = Array.isArray(body.reference_images)
    ? body.reference_images
    : Array.isArray(body.brief_images) ? body.brief_images : []
  const briefImages = rawImages.filter((u: any) => typeof u === 'string').slice(0, 20)
  // External-piece comparison snapshot (Task #82). Free-form jsonb so the
  // retailer-side quote preview can be inspected later without a schema
  // change. Capped at ~32k serialized chars as a defensive guard.
  let comparisonPayload: any = null
  if (body.comparison_payload && typeof body.comparison_payload === 'object') {
    try {
      const s = JSON.stringify(body.comparison_payload)
      if (s.length <= 32000) comparisonPayload = body.comparison_payload
    } catch { /* ignore malformed payload */ }
  }

  if (type === 'catalog' && !body.product_id) {
    return NextResponse.json({ error: 'Pick a product' }, { status: 400 })
  }
  if (type === 'custom' && !briefText) {
    return NextResponse.json({ error: 'Please describe what you need' }, { status: 400 })
  }

  // Pick the karat the retailer chose, falling back to 22kt — the catalog default.
  const requestedKarat = parseInt(body.selected_karat) || 22
  const isSellable = (n: number): n is SellableKarat =>
    (SELLABLE_KARATS as readonly number[]).includes(n)
  const selectedKarat: SellableKarat = isSellable(requestedKarat) ? requestedKarat : 22

  // Pull product info for catalog orders to derive per-karat trade_price + weight + delivery.
  let productRow: any = null
  if (type === 'catalog') {
    const { data: p, error: pe } = await supabaseAdmin
      .from('products')
      .select('id, category, trade_price, delivery_days, gold_karat, gold_weight_g, gold_weight_22k, gold_weight_18k, gold_weight_14k, gold_weight_10k, gold_weight_9k, karat_pricing, making_charges, diamond_cost, is_active')
      .eq('id', body.product_id)
      .maybeSingle()
    if (pe) return NextResponse.json({ error: pe.message }, { status: 500 })
    if (!p || !p.is_active) return NextResponse.json({ error: 'Product not available' }, { status: 400 })

    // A shape with no price is not an order. The catalog hides the button, but a
    // posted request must be refused too, or an order can be created at zero and
    // then cannot be fulfilled.
    if (String(p.category || '').trim().toLowerCase() === 'cuts') {
      return NextResponse.json(
        { error: 'This is a cut reference, not an orderable piece. Ask us about this shape instead.' },
        { status: 400 },
      )
    }
    const hasPricedKarat = Object.values((p.karat_pricing || {}) as Record<string, any>)
      .some((row) => Number(row?.trade) > 0)
    if (!hasPricedKarat && !(Number(p.trade_price) > 0)) {
      return NextResponse.json(
        { error: 'This piece has no price yet, so it cannot be ordered. Ask us for a quote.' },
        { status: 400 },
      )
    }
    productRow = p
  }

  // Latest gold rate + per-karat retail labour (locked at order time).
  let goldRate: number | null = null
  let retailLabourAtOrder: number | null = null
  const { data: g } = await supabaseAdmin
    .from('gold_rates')
    .select('rate_24k, retail_labour_22k, retail_labour_18k, retail_labour_14k, retail_labour_10k, retail_labour_9k')
    .order('recorded_at', { ascending: false })
    .limit(1)
    .returns<LatestGoldRateRow[]>()
  const latestRate = g?.[0]
  if (latestRate) {
    goldRate = latestRate.rate_24k
    const labourCol = `retail_labour_${selectedKarat}k` as keyof LatestGoldRateRow
    const v = latestRate[labourCol]
    if (v != null) retailLabourAtOrder = Number(v)
  }

  const year = new Date().getFullYear()
  const { data: lastRow } = await supabaseAdmin
    .from('orders')
    .select('order_number')
    .ilike('order_number', `SH-ORD-${year}-%`)
    .order('order_number', { ascending: false })
    .limit(1)
  let seq = 1
  if (lastRow?.[0]?.order_number) {
    const m = String(lastRow[0].order_number).match(/(\d+)$/)
    if (m) seq = (parseInt(m[1]) || 0) + 1
  }
  const orderDate = new Date().toISOString().slice(0, 10)

  // SET CHECK
  if (type === 'catalog' && productRow.sell_mode && productRow.sell_mode !== 'single') {
    const reqComponents = Array.isArray(body.components) ? body.components : []
    const selectedCompIds = reqComponents.filter((c: any) => c.selected).map((c: any) => c.id)
    if (selectedCompIds.length === 0) {
      return NextResponse.json({ error: 'Select at least one component' }, { status: 400 })
    }

    const { data: kids, error: kidsErr } = await supabaseAdmin
      .from('products')
      .select('*')
      .in('id', selectedCompIds)
    if (kidsErr) return NextResponse.json({ error: kidsErr.message }, { status: 500 })
    if (!kids || kids.length === 0) return NextResponse.json({ error: 'Components not found' }, { status: 400 })

    const setGroupId = crypto.randomUUID()
    const createdOrders: any[] = []

    for (let idx = 0; idx < kids.length; idx++) {
      const comp = kids[idx]
      const compKarat = selectedKarat
      const compPricing = comp.karat_pricing || {}
      const compKaratRow = compPricing[String(compKarat)] || compPricing['Silver']
      const compWeight = compKaratRow?.weight || Number(comp[`gold_weight_${compKarat}k`]) || comp.gold_weight_g || 0
      const compPure = compWeight * (KARAT_FACTORS[compKarat] || 0)
      const compTrade = Number(compKaratRow?.trade) || comp.trade_price || 0
      const compTotal = compTrade * quantity
      const compDelivery = comp.delivery_days || 21
      const compExpected = new Date(Date.now() + compDelivery * 86400000).toISOString().slice(0, 10)

      // order_number is assigned per attempt in the retry loop below, so it
      // must be part of the literal's inferred shape.
      const compInsert: Record<string, any> = {
        partner_id: user.partnerId,
        product_id: comp.id,
        type: 'catalog',
        model: 'wholesale',
        quantity,
        ring_size: ringSize,
        special_notes: specialNotes,
        gold_rate_at_order: goldRate,
        trade_price: compTrade,
        total_amount: compTotal,
        advance_paid: 0,
        balance_due: compTotal,
        order_date: orderDate,
        expected_delivery: compExpected,
        status: 'brief_received',
        gold_source: 'self',
        gold_karat: compKarat,
        selected_karat: compKarat,
        gross_weight_at_karat: compWeight || null,
        gold_pure_24kt_g: compPure || null,
        retail_labour_at_order: retailLabourAtOrder,
        gold_weight_estimated: compWeight || null,
        making_charges: comp.making_charges || null,
        cad_cost: 0,
        stone_cost: comp.diamond_cost || 0,
        internal_notes: `Placed via retailer portal set checkout by ${user.username}`,
        set_order_group_id: setGroupId,
        component_label: comp.component_label || comp.category,
      }

      let attemptCreated: any = null
      let attemptError: any = null
      for (let attempt = 0; attempt < 5; attempt++) {
        compInsert.order_number = `SH-ORD-${year}-${String(seq).padStart(3, '0')}`
        const r = await supabaseAdmin
          .from('orders')
          .insert([compInsert])
          .select('id, order_number, status')
          .single()
        if (!r.error) { attemptCreated = r.data; attemptError = null; seq += 1; break }
        attemptError = r.error
        if ((r.error as any).code === '23505' && r.error.message?.includes('order_number')) {
          seq += 1
          continue
        }
        break
      }

      if (attemptError) {
        const minimal = {
          order_number: `SH-ORD-${year}-${String(seq).padStart(3, '0')}`,
          partner_id: compInsert.partner_id,
          product_id: compInsert.product_id,
          type: compInsert.type,
          model: compInsert.model,
          quantity: compInsert.quantity,
          ring_size: compInsert.ring_size,
          special_notes: compInsert.special_notes,
          gold_rate_at_order: compInsert.gold_rate_at_order,
          trade_price: compInsert.trade_price,
          total_amount: compInsert.total_amount,
          advance_paid: compInsert.advance_paid,
          balance_due: compInsert.balance_due,
          order_date: compInsert.order_date,
          expected_delivery: compInsert.expected_delivery,
          status: compInsert.status,
          internal_notes: compInsert.internal_notes,
          set_order_group_id: setGroupId,
          component_label: compInsert.component_label,
        }
        const retry = await supabaseAdmin
          .from('orders')
          .insert([minimal])
          .select('id, order_number, status')
          .single()
        if (retry.error) return NextResponse.json({ error: retry.error.message }, { status: 500 })
        attemptCreated = retry.data
        seq += 1
      }
      createdOrders.push(attemptCreated)
    }

    return NextResponse.json({ order: createdOrders[0], orders: createdOrders })
  }

  // Resolve single product details for default flow
  type KaratPricingRow = { karat: number; weight: number; trade: number; mrp: number }
  const karatPricing: Record<string, KaratPricingRow> | null = productRow?.karat_pricing || null
  const karatRow = karatPricing ? karatPricing[String(selectedKarat)] : null
  const weightCol = `gold_weight_${selectedKarat}k` as const
  const grossWeight: number = karatRow?.weight
    || Number(productRow?.[weightCol])
    || Number(productRow?.gold_weight_g)
    || 0
  const pure24kt = grossWeight * (KARAT_FACTORS[selectedKarat] || 0)
  const tradePrice = Number(karatRow?.trade) || Number(productRow?.trade_price) || 0
  const totalAmount = tradePrice * quantity
  const deliveryDays = productRow?.delivery_days || 21
  const expectedDelivery = new Date(Date.now() + deliveryDays * 86400000).toISOString().slice(0, 10)



  const insert: any = {
    order_number: `SH-ORD-${year}-${String(seq).padStart(3, '0')}`,
    partner_id: user.partnerId,
    product_id: type === 'catalog' ? body.product_id : null,
    type,
    model: 'wholesale',
    quantity,
    ring_size: ringSize,
    special_notes: specialNotes,
    brief_text: briefText,
    brief_images: briefImages,
    gold_rate_at_order: goldRate,
    trade_price: tradePrice,
    total_amount: totalAmount,
    advance_paid: 0,
    balance_due: totalAmount,
    order_date: orderDate,
    expected_delivery: expectedDelivery,
    status: 'brief_received',
    gold_source: 'self',
    // Snapshot the karat the retailer actually picked, plus its physical weight
    // and the 24kt-pure equivalent that the float ledger settles on.
    gold_karat: selectedKarat,
    selected_karat: selectedKarat,
    gross_weight_at_karat: grossWeight || null,
    gold_pure_24kt_g: pure24kt || null,
    retail_labour_at_order: retailLabourAtOrder,
    gold_weight_estimated: grossWeight || productRow?.gold_weight_g || null,
    // Pull labour (making_charges) and diamond cost straight from the catalog
    // so the admin's COGS view is populated the moment the portal order lands.
    // Admin can still edit these before/at QC stage if the actual differs.
    making_charges: productRow?.making_charges || null,
    cad_cost: 0,
    stone_cost: productRow?.diamond_cost || 0,
    internal_notes: `Placed via retailer portal by ${user.username}`,
    comparison_payload: comparisonPayload,
  }

  let created: any = null
  let error: any = null
  for (let attempt = 0; attempt < 5; attempt++) {
    insert.order_number = `SH-ORD-${year}-${String(seq).padStart(3, '0')}`
    const r = await supabaseAdmin
      .from('orders')
      .insert([insert])
      .select('id, order_number, status')
      .single()
    if (!r.error) { created = r.data; error = null; break }
    error = r.error
    // Postgres unique-violation -> bump sequence and retry.
    if ((r.error as any).code === '23505' && r.error.message?.includes('order_number')) {
      seq += 1
      continue
    }
    break
  }

  if (error) {
    // The COGS columns from Task #5 may not be present in every environment.
    // Retry without those optional columns so the portal still works.
    if (error.message?.match(/gold_source|gold_weight_estimated|making_charges|cad_cost|stone_cost|gold_karat|brief_images|selected_karat|gross_weight_at_karat|gold_pure_24kt_g|retail_labour_at_order|comparison_payload/)) {
      const minimal = {
        order_number: insert.order_number,
        partner_id: insert.partner_id,
        product_id: insert.product_id,
        type: insert.type,
        model: insert.model,
        quantity: insert.quantity,
        ring_size: insert.ring_size,
        special_notes: insert.special_notes,
        brief_text: insert.brief_text,
        gold_rate_at_order: insert.gold_rate_at_order,
        trade_price: insert.trade_price,
        total_amount: insert.total_amount,
        advance_paid: insert.advance_paid,
        balance_due: insert.balance_due,
        order_date: insert.order_date,
        expected_delivery: insert.expected_delivery,
        status: insert.status,
        internal_notes: insert.internal_notes,
        // Karat snapshot fields are intentionally excluded here — this retry
        // path runs only when the DB rejected one of the optional columns,
        // which on a partial deployment may include selected_karat itself.
      }
      const retry = await supabaseAdmin
        .from('orders')
        .insert([minimal])
        .select('id, order_number, status')
        .single()
      if (retry.error) return NextResponse.json({ error: retry.error.message }, { status: 500 })
      return NextResponse.json({ order: retry.data })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ order: created })
}
