'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { KARAT_FACTORS, SELLABLE_KARATS, pureMassByKarat, computeKaratPricing, getMetalWeight, pureGoldMass, computeAllMetalWeights } from '@/lib/karat'
import { ArrowLeft, Save, Calculator, Plus, X, Upload, Trash2, ChevronDown, ChevronUp } from 'lucide-react'
import { DiamondCatalogPicker } from '@/components/DiamondCatalogPicker'
import Link from 'next/link'
import MetalWeightCalculator from '@/components/MetalWeightCalculator'
import { DynamicField, validateAttributes } from '@/lib/catalogAttributes'
import ProductIntelligenceWidget from '@/components/aurora/ProductIntelligenceWidget'
import { ProductPhotoUploader } from '@/components/ProductPhotoUploader'
import { formatRowTotalCarats, computeProductDiamondCarats } from '@/lib/diamondSpecs'

type DiamondRow = {
  id: string
  role: string
  shape: string
  weight: string
  quality: string
  color: string
  type: string
  pieces: string
  cost: string
  // Task #76: link to the shared diamond catalog so stock matching works.
  shape_id: string
  size_id: string
  size_label: string
  weight_basis?: 'group' | 'per_stone' | ''
  // True when this row was loaded from a product saved before the shared
  // catalog existed. Such rows render read-only with a "Legacy" badge
  // + "Upgrade" affordance — clicking Upgrade unlocks editing and
  // surfaces the picker so the master can re-pick deliberately.
  legacy_locked: boolean
}

const SHAPES = ['round','oval','pear','cushion','princess','marquise','emerald','radiant','heart','asscher']
const ROLES = ['center','side','accent','other']

function newDiamondRow(): DiamondRow {
  return {
    id: Math.random().toString(36).slice(2),
    role: 'center', shape: 'round', weight: '', quality: 'VS',
    color: 'GH', type: 'lgd', pieces: '1', cost: '',
    shape_id: '', size_id: '', size_label: '',
    weight_basis: '',
    legacy_locked: false,
  }
}

export default function CatalogProductEditPage() {
  const params = useParams()
  const router = useRouter()
  const id = params.id as string
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [goldRate, setGoldRate] = useState(0)
  const [retailLabour, setRetailLabour] = useState<Record<number, number>>({ 22: 0, 18: 0, 14: 0, 10: 0, 9: 0 })
  const [photoUrls, setPhotoUrls] = useState<string[]>([])
  const [diamonds, setDiamonds] = useState<DiamondRow[]>([newDiamondRow()])
  const [showBreakdown, setShowBreakdown] = useState(false)
  const [loading, setLoading] = useState(true)
  const [pricedAt, setPricedAt] = useState<{ rate: number | null; at: string | null }>({ rate: null, at: null })
  const [silverRateB2B, setSilverRateB2B] = useState(80)
  const [silverRateD2C, setSilverRateD2C] = useState(120)
  // Pre-#81 products may have non-null gross_weight / making_charges in the
  // database. We never expose those inputs on this form anymore, but we hold
  // the originally-loaded values here so save() can pass them through
  // unchanged instead of clobbering them.
  const [legacy, setLegacy] = useState<{ gross_weight: number | null; making_charges: number | null }>({ gross_weight: null, making_charges: null })
  const [metalWeights, setMetalWeights] = useState<any>({})
  const [refKarat, setRefKarat] = useState<string>('22K')
  const [refColor, setRefColor] = useState<string>('yellow')
  const [categories, setCategories] = useState<any[]>([])
  const [attributes, setAttributes] = useState<Record<string, any>>({})
  // The name, slug and slug history this record had when it was opened. A cut's
  // address follows its name, so the save has to tell the revalidate route what
  // the address was before the edit — after the save that value is gone.
  const [slugSource, setSlugSource] = useState<{ name: string; slug: string; formerSlugs: string[] }>({ name: '', slug: '', formerSlugs: [] })
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [floorMarkupPercent, setFloorMarkupPercent] = useState('10')
  const [savedFloorPricePaise, setSavedFloorPricePaise] = useState<number | null>(null)
  const [hasLoadedSavedPrice, setHasLoadedSavedPrice] = useState(false)

  // Set Builder / Edit states
  const [isSet, setIsSet] = useState(false)
  const [sellMode, setSellMode] = useState<string>('set_only')
  const [setDiscountPct, setSetDiscountPct] = useState(0)
  const [components, setComponents] = useState<any[]>([])
  const [parentSetId, setParentSetId] = useState<string | null>(null)

  const [isReadyToShip, setIsReadyToShip] = useState(false)
  const [rtsGrossWeight, setRtsGrossWeight] = useState('')
  const [rtsListPrice, setRtsListPrice] = useState('')
  const [rtsInternalNotes, setRtsInternalNotes] = useState('')

  const handleToggleReadyToShip = (checked: boolean) => {
    setIsReadyToShip(checked)
    if (checked) {
      const activeWeight = getMetalWeight(metalWeights, refKarat, 'default') || weight22 || 0
      setRtsGrossWeight(activeWeight > 0 ? String(activeWeight.toFixed(3)) : '')
      setRtsListPrice(tradePrice > 0 ? String(tradePrice) : '')
    }
  }

  const [form, setForm] = useState({
    code: '', name: '', description: '', category: 'Ring',
    metal_type: 'gold',
    gold_weight_22k: '',
    gross_weight: '',
    making_charges: '2500', igi_cert_cost: '1500',
    delivery_days: '',
    models_available: ['wholesale', 'design_make'],
  })

  const [qualityBuckets, setQualityBuckets] = useState<any[]>([])
  const [colorBuckets, setColorBuckets] = useState<any[]>([])
  const [d2cStatus, setD2cStatus] = useState<string>('draft')
  const [zeroExtraMargin, setZeroExtraMargin] = useState<boolean>(false)
  const [d2cDetails, setD2cDetails] = useState<Record<string, any>>({})

  useEffect(() => {
    Promise.all([
      supabase.from('gold_rates')
        .select('rate_24k, retail_labour_22k, retail_labour_18k, retail_labour_14k, retail_labour_10k, retail_labour_9k')
        .order('recorded_at', { ascending: false }).limit(1),
      supabase.from('products').select('*').eq('id', id).single(),
      supabase.from('settings').select('key, value').in('key', ['silver_rate_b2b', 'silver_rate_d2c']),
      supabase.from('product_categories').select('*').eq('is_active', true).order('sort_order', { ascending: true }),
      supabase.from('reseller_product_prices').select('floor_price_paise').eq('product_id', id).maybeSingle(),
      fetch('/api/diamonds/quality-buckets').then(r => r.json()),
      fetch('/api/diamonds/color-buckets').then(r => r.json())
    ]).then(([{ data: gr }, { data }, { data: sd }, { data: catData }, { data: resellerPrice }, qbData, cbData]: any) => {
      if (catData) setCategories(catData)
      if (qbData?.buckets) setQualityBuckets(qbData.buckets)
      if (cbData?.buckets) setColorBuckets(cbData.buckets)

      if (resellerPrice?.floor_price_paise) {
        setSavedFloorPricePaise(Number(resellerPrice.floor_price_paise))
      }
      const r = gr?.[0]
      if (r) {
        setGoldRate(Number(r.rate_24k) || 0)
        setRetailLabour({
          22: Number(r.retail_labour_22k) || 0,
          18: Number(r.retail_labour_18k) || 0,
          14: Number(r.retail_labour_14k) || 0,
          10: Number(r.retail_labour_10k) || 0,
          9:  Number(r.retail_labour_9k)  || 0,
        })
      }
      if (sd) {
        const b2b = sd.find((s: any) => s.key === 'silver_rate_b2b')?.value
        const d2c = sd.find((s: any) => s.key === 'silver_rate_d2c')?.value
        if (b2b) setSilverRateB2B(Number(b2b))
        if (d2c) setSilverRateD2C(Number(d2c))
      }
      if (data) {
        setD2cStatus(data.d2c_status || 'draft')
        setZeroExtraMargin(Boolean(data.zero_extra_margin ?? data.d2c_details?.zero_extra_margin))
        setD2cDetails(data.d2c_details || {})
        setPricedAt({
          rate: data.priced_at_rate != null ? Number(data.priced_at_rate) : null,
          at: data.priced_at || null,
        })
        // Prefer the new 22kt column. For pre-#71 products, treat the legacy
        // gold_weight_g directly as the 22kt input — matches the migration
        // backfill so what the form shows equals what is stored.
        let w22 = Number(data.gold_weight_22k) || 0
        if (!w22 && data.gold_weight_g) {
          w22 = Number(data.gold_weight_g) || 0
        }
        
        const isSil = data.metal_type === 'silver'
        const initKarat = data.ref_karat || (isSil ? 'silver_925' : '22K')
        const initColor = data.ref_color || (isSil ? 'default' : 'yellow')
        let initWeights = data.metal_weights || {}

        if (Object.keys(initWeights).length === 0 && w22 > 0) {
          initWeights = computeAllMetalWeights(w22, initKarat, initColor)
        }

        setRefKarat(initKarat)
        setRefColor(initColor)
        setMetalWeights(initWeights)

        setForm({
          code: data.code || '',
          name: data.name || '',
          description: data.description || '',
          category: data.category || 'Ring',
          metal_type: data.metal_type || 'gold',
          gold_weight_22k: w22 ? String(w22) : '',
          gross_weight: data.gross_weight ? String(data.gross_weight) : '',
          making_charges: String(data.making_charges ?? '0'),
          igi_cert_cost: String(data.igi_cert_cost ?? '1500'),
          delivery_days: data.d2c_crafting_lead_days != null
            ? String(data.d2c_crafting_lead_days)
            : (data.delivery_days != null ? String(data.delivery_days) : ''),
          models_available: data.models_available || ['wholesale', 'design_make'],
        })
        setAttributes(data.attributes || {})
        setSlugSource({
          name: data.name || '',
          slug: data.slug || '',
          formerSlugs: Array.isArray(data.attributes?.former_slugs)
            ? data.attributes.former_slugs.filter((s: unknown): s is string => typeof s === 'string')
            : [],
        })
        setLegacy({
          gross_weight: data.gross_weight != null ? Number(data.gross_weight) : null,
          making_charges: data.making_charges != null ? Number(data.making_charges) : null,
        })
        setPhotoUrls(data.photo_urls || [])
        if (Array.isArray(data.diamond_specs) && data.diamond_specs.length > 0) {
          const mapped = data.diamond_specs.map((d: any) => ({
            id: Math.random().toString(36).slice(2),
            role: d.role || 'center',
            shape: d.shape || 'round',
            weight: String(d.weight ?? ''),
            quality: d.quality || 'VS',
            color: d.color || 'GH',
            type: d.type || 'lgd',
            pieces: String(d.pieces ?? '1'),
            cost: String(d.cost ?? ''),
            shape_id: d.shape_id || '',
            size_id: d.size_id || '',
            size_label: d.size_label || '',
            weight_basis: d.weight_basis || '',
            // Lock pre-catalog rows so a master can't unintentionally
            // mutate an old free-text spec — they have to "Upgrade" first.
            legacy_locked: !(d.shape_id && d.size_id),
          }))
          setDiamonds(mapped)
          mapped.forEach((row: any) => {
            if (row.shape_id && row.size_id) {
              autofillCostFor(row.id, row.shape_id, row.size_id, row.type)
            }
          })
        }
        
        // Fetch set information
        const isProdSet = data.sell_mode && data.sell_mode !== 'single'
        setIsSet(isProdSet)
        if (isProdSet) {
          setSellMode(data.sell_mode)
          setSetDiscountPct(data.set_discount_pct || 0)
          supabase.from('products')
            .select('*')
            .eq('set_parent_id', data.id)
            .order('component_sort_order', { ascending: true })
            .then(({ data: kids }: any) => {
              setComponents(kids || [])
            })
        }
        setParentSetId(data.set_parent_id || null)
      }
      setLoading(false)
    })
  }, [id])

  const isSilver = form.metal_type === 'silver'
  // Cuts are shapes, not pieces: no metal, no labour, no certificate, so they reopen and
  // save without a weight and without a price.
  const isCut = form.category.trim().toLowerCase() === 'cuts'
  const weight22 = isSilver
    ? (getMetalWeight(metalWeights, refKarat, 'default') || 0)
    : (getMetalWeight(metalWeights, '22K', refColor) || 0)

  const totalDiamondCost = diamonds.reduce((sum, d) => sum + (parseFloat(d.cost) || 0) * (parseFloat(d.pieces) || 1), 0)
  const makingCharges = legacy.making_charges ?? 0
  const igiCost = parseFloat(form.igi_cert_cost) || 0

  const silverB2BCost = weight22 * silverRateB2B
  const silverB2B_cogs = silverB2BCost + totalDiamondCost + makingCharges + igiCost

  const silverTrade = zeroExtraMargin ? silverB2B_cogs : Math.round(silverB2BCost + (totalDiamondCost * 1.28) + makingCharges + igiCost)
  const silverMrp = zeroExtraMargin ? silverB2B_cogs : Math.round(silverB2BCost + (totalDiamondCost * 1.28 * 1.40) + makingCharges + igiCost)

  const pricing: any[] = isCut ? [] : isSilver ? [
    {
      karat: 'Silver',
      weight: weight22,
      goldCost: silverB2BCost,
      labourCost: 0,
      cogs: silverB2B_cogs,
      trade: silverTrade,
      mrp: silverMrp
    }
  ] : computeKaratPricing({
    netGoldWeight: weight22, rate24k: goldRate, retailLabour,
    diamondCost: totalDiamondCost, makingCharges, igiCost,
    metalWeights: metalWeights && Object.keys(metalWeights).length > 0 ? metalWeights : undefined,
    color: refColor,
    zeroExtraMargin: zeroExtraMargin,
  })

  const default22 = pricing.find(p => p.karat === 22)
  const tradePrice = isSilver ? silverTrade : (default22?.trade || 0)
  const mrp = isSilver ? silverMrp : (default22?.mrp || 0)
  const cogs22 = isSilver ? silverB2B_cogs : (default22?.cogs || 0)
  const yourMargin = tradePrice - cogs22
  const jewelerMargin = mrp - tradePrice

  useEffect(() => {
    if (!hasLoadedSavedPrice && savedFloorPricePaise !== null && cogs22 > 0) {
      const savedFloor = savedFloorPricePaise / 100
      const markup = ((savedFloor / cogs22) - 1) * 100
      setFloorMarkupPercent(String(Math.round(markup * 100) / 100))
      setHasLoadedSavedPrice(true)
    }
  }, [savedFloorPricePaise, cogs22, hasLoadedSavedPrice])

  function addDiamondRow() { setDiamonds(prev => [...prev, newDiamondRow()]) }
  function removeDiamondRow(id2: string) { if (diamonds.length > 1) setDiamonds(prev => prev.filter(d => d.id !== id2)) }
  function updateDiamond(id2: string, key: keyof DiamondRow, val: string) {
    setDiamonds(prev => prev.map(d => d.id === id2 ? { ...d, [key]: val } : d))
    if (key === 'type' || key === 'quality' || key === 'color') {
      const row = diamonds.find(x => x.id === id2)
      if (row) {
        const nextRow = { ...row, [key]: val }
        if (nextRow.shape_id && nextRow.size_id) {
          autofillCostFor(id2, nextRow.shape_id, nextRow.size_id, nextRow.type, true)
        }
      }
    }
  }

  // Mirrors the helper on the create page — fetches both the central
  // diamond price matrix (Task #82, source of truth) and the legacy
  // product/inventory history price. Renders both as clickable chips so
  // the operator can pick or override at deal-close time.
  type CostSuggestion = {
    matrix: Array<{ quality_label: string; color_label: string; price: number }>
    history: { cost: number; source_label: string } | null
  }
  const [costSuggestions, setCostSuggestions] = useState<Record<string, CostSuggestion>>({})

  async function autofillCostFor(rowId: string, shape_id: string, size_id: string, type: string, forceOverwrite?: boolean) {
    if (!shape_id || !size_id) return
    try {
      const url = new URL('/api/diamonds/latest-cost', window.location.origin)
      url.searchParams.set('shape_id', shape_id)
      url.searchParams.set('size_id', size_id)
      if (type) url.searchParams.set('type', type)
      const r = await fetch(url.toString())
      if (!r.ok) return
      const d = await r.json()
      const matrix = Array.isArray(d.matrix_options) ? d.matrix_options.map((m: any) => ({
        quality_label: m.quality_label, color_label: m.color_label, price: Number(m.price) || 0,
      })) : []
      const history = (d.cost != null && Number.isFinite(Number(d.cost)))
        ? { cost: Number(d.cost), source_label: String(d.source_label || 'History') }
        : null
      setCostSuggestions(prev => ({ ...prev, [rowId]: { matrix, history } }))
      setDiamonds(prev => prev.map(row => {
        if (row.id !== rowId) return row
        if (!forceOverwrite && row.cost && row.cost !== '') return row
        const qMatch = matrix.find((m: any) => m.quality_label.toLowerCase() === (row.quality || '').toLowerCase())
          || matrix.find((m: any) => m.quality_label.toLowerCase().includes((row.quality || '').toLowerCase().slice(0, 2)))
        const cMatch = qMatch && (
          matrix.find((m: any) => m.quality_label === qMatch.quality_label && m.color_label.toLowerCase() === (row.color || '').toLowerCase())
          || matrix.find((m: any) => m.quality_label === qMatch.quality_label && m.color_label.toLowerCase().includes((row.color || '').toLowerCase().slice(0, 1)))
        )
        const pick = cMatch?.price ?? qMatch?.price ?? matrix[0]?.price ?? history?.cost
        let costVal = ''
        if (pick != null) {
          if (pick === history?.cost) {
            costVal = String(pick)
          } else {
            const wt = parseFloat(row.weight) || 0
            const isLgd = row.type === 'lgd'
            costVal = isLgd ? String(pick) : String(Math.round(wt * pick))
          }
        }
        return costVal ? { ...row, cost: costVal } : row
      }))
    } catch { /* silent — auto-fill is best-effort */ }
  }
  function set(k: string, v: string | string[]) { setForm(prev => ({ ...prev, [k]: v })) }
  
  function handleCategoryChange(catName: string) {
    setForm(prev => ({ ...prev, category: catName }))
    setAttributes({})
    setValidationErrors([])
  }

  function toggleModel(model: string) {
    const current = form.models_available
    set('models_available', current.includes(model) ? current.filter(m => m !== model) : [...current, model])
  }

  async function syncParentSet(parentSetId: string) {
    // 1. Fetch parent set details
    const { data: parent } = await supabase.from('products').select('*').eq('id', parentSetId).single()
    if (!parent) return

    // 2. Fetch all component child products of this parent set
    const { data: kids } = await supabase
      .from('products')
      .select('*')
      .eq('set_parent_id', parentSetId)
      .order('component_sort_order', { ascending: true })
    
    if (!kids || kids.length === 0) return

    // 3. Compute aggregated weights
    const aggregatedWeights: Record<string, number> = {}
    kids.forEach((comp: any) => {
      if (comp.metal_weights) {
        Object.entries(comp.metal_weights).forEach(([key, val]) => {
          const w = parseFloat(val as string) || 0
          if (w > 0) {
            aggregatedWeights[key] = (aggregatedWeights[key] || 0) + w
          }
        })
      }
    })
    Object.keys(aggregatedWeights).forEach(key => {
      aggregatedWeights[key] = parseFloat(aggregatedWeights[key].toFixed(3))
    })

    // 4. Compute aggregated pricing
    const parentPricing = SELLABLE_KARATS.map(k => {
      let weightSum = 0
      let goldCostSum = 0
      let labourCostSum = 0
      let cogsSum = 0
      let tradeSum = 0
      let mrpSum = 0

      kids.forEach((comp: any) => {
        const compKaratPricing = comp.karat_pricing || {}
        const match = compKaratPricing[String(k)] || compKaratPricing['Silver']
        if (match) {
          if (match.karat === k || !match.karat) {
            weightSum += match.weight || 0
          }
          goldCostSum += match.goldCost || 0
          labourCostSum += match.labourCost || 0
          cogsSum += match.cogs || 0
          tradeSum += match.trade || 0
          mrpSum += match.mrp || 0
        }
      })

      const factor = 1 - (parent.set_discount_pct || 0) / 100
      const discountedTrade = Math.round(tradeSum * factor)
      const discountedMrp = Math.round(mrpSum * factor)

      return {
        karat: k,
        weight: weightSum,
        goldCost: goldCostSum,
        labourCost: labourCostSum,
        cogs: cogsSum,
        trade: discountedTrade,
        mrp: discountedMrp
      }
    })

    const parentKaratPricing: Record<string, any> = {}
    for (const row of parentPricing) {
      parentKaratPricing[String(row.karat)] = row
    }

    const combinedPhotos = Array.from(new Set([
      ...(parent.photo_urls || []),
      ...kids.flatMap((comp: any) => comp.photo_urls || [])
    ]))

    const combinedDiamondSpecs = kids.flatMap((comp: any) => (comp.diamond_specs || []).map((d: any) => ({
      ...d,
      component_label: comp.component_label
    })))

    const totalParentDiamondCost = combinedDiamondSpecs.reduce((sum: any, d: any) => sum + ((parseFloat(d.cost) || 0) * (parseInt(d.pieces) || 1)), 0)
    const firstDiamond = combinedDiamondSpecs[0] || null

    const firstComp = kids[0] || null
    const computedRefKarat = firstComp?.ref_karat || '22K'
    const computedGoldKarat = firstComp?.gold_karat || 22
    const computedRefColor = firstComp?.ref_color || 'Yellow'

    const default22 = parentPricing.find(p => p.karat === 22)
    const isParentSilver = parent.metal_type === 'silver'
    
    const targetKaratPricing = isParentSilver 
      ? parentPricing[0] 
      : (parentPricing.find(p => p.karat === computedGoldKarat) || default22)
      
    const parentTradePrice = targetKaratPricing?.trade || 0
    const parentMrp = targetKaratPricing?.mrp || 0
    const parentWeight = targetKaratPricing?.weight || null

    // 5. Update parent product row
    await supabase.from('products').update({
      gold_karat: isParentSilver ? null : computedGoldKarat,
      ref_karat: computedRefKarat,
      ref_color: computedRefColor,
      gold_weight_g: parentWeight,
      gold_weight_22k: default22?.weight || null,
      gold_weight_18k: parentPricing.find(p => p.karat === 18)?.weight || null,
      gold_weight_14k: parentPricing.find(p => p.karat === 14)?.weight || null,
      gold_weight_10k: parentPricing.find(p => p.karat === 10)?.weight || null,
      gold_weight_9k:  parentPricing.find(p => p.karat === 9)?.weight || null,
      metal_weights: aggregatedWeights,
      karat_pricing: parentKaratPricing,
      igi_cert_cost: kids.reduce((sum: any, comp: any) => sum + (parseFloat(comp.igi_cert_cost) || 0), 0),
      trade_price: parentTradePrice,
      mrp_suggested: parentMrp,
      photo_urls: combinedPhotos,
      diamond_weight: firstDiamond ? parseFloat(firstDiamond.weight) : null,
      diamond_shape: firstDiamond ? firstDiamond.shape : null,
      diamond_quality: firstDiamond ? firstDiamond.quality : null,
      diamond_color: firstDiamond ? firstDiamond.color : null,
      diamond_type: firstDiamond ? firstDiamond.type : null,
      diamond_cost: totalParentDiamondCost || null,
      diamond_specs: combinedDiamondSpecs,
    }).eq('id', parentSetId)
  }

  async function handleSave() {
    if (uploading) {
      alert('Please wait for photos to finish uploading before saving.')
      return
    }
    if (!form.code || !form.name) { alert('Product code and name are required'); return }
    if (!isCut && !weight22) { alert('Net weight is required'); return }
    
    // Validate dynamic attributes
    const selectedCategory = categories.find(c => c.name.toLowerCase() === form.category.toLowerCase())
    const schema = selectedCategory?.attribute_schema || []
    const errors = validateAttributes(attributes, schema)
    if (errors.length > 0) {
      setValidationErrors(errors)
      alert('Please fix the validation errors: ' + errors.join(' '));
      return
    }

    // Weight basis validation: non-legacy / edited multi-piece rows require explicit basis selection
    for (let i = 0; i < diamonds.length; i++) {
      const d = diamonds[i]
      const pieces = parseInt(d.pieces) || 1
      if (pieces > 1 && !d.weight_basis && !d.legacy_locked) {
        alert(`Please select the Weight Basis (Combined Total vs Per Stone) for diamond row ${i + 1} (${d.role} ${d.shape}).`)
        return
      }
    }

    setSaving(true)

    // Save/upsert Reseller floor price using markup percentage over cogs.
    //
    // A product with no cost basis has no floor price to publish. Writing a row
    // at zero is not a zero price, it is the absence of one being read as a
    // price, and the row itself is what lists the product in the reseller
    // catalog - so creating one is a publishing decision, not a side effect of
    // pressing Save. Products that do have a cost basis keep the old behaviour.
    const markupVal = parseFloat(floorMarkupPercent)
    const hasCostBasis = cogs22 > 0
    if (!isNaN(markupVal) && markupVal >= 0 && hasCostBasis) {
      const calculatedFloorRupees = cogs22 * (1 + markupVal / 100)
      const floorPaiseExact = Math.round(calculatedFloorRupees * 100)
      const { error: floorErr } = await supabase.from('reseller_product_prices').upsert({
        product_id: id,
        floor_price_paise: floorPaiseExact,
        updated_at: new Date().toISOString()
      }, { onConflict: 'product_id' })
      if (floorErr) {
        console.error('Failed to save reseller floor price:', floorErr.message)
      }
    } else if (!isNaN(markupVal) && markupVal >= 0) {
      // No cost basis: publish nothing and leave any existing row untouched.
      // Clearing the markup field still removes the row below.
    } else {
      await supabase.from('reseller_product_prices').delete().eq('product_id', id)
    }

    const primary = diamonds[0]
    const karat_pricing: Record<string, any> = {}
    for (const row of pricing) karat_pricing[String(row.karat)] = row
    const updatePayload: Record<string, any> = {
      code: form.code, name: form.name, description: form.description, category: form.category,
      metal_type: form.metal_type,
      gold_karat: isSilver ? null : (parseInt(refKarat.replace(/[^\d]/g, '')) || 22),
      gold_weight_g: weight22 || null,
      gold_weight_22k: isSilver ? null : (weight22 || null),
      gold_weight_18k: isSilver ? null : (getMetalWeight(metalWeights, '18K', refColor) || null),
      gold_weight_14k: isSilver ? null : (getMetalWeight(metalWeights, '14K', refColor) || null),
      gold_weight_10k: isSilver ? null : (getMetalWeight(metalWeights, '10K', refColor) || null),
      gold_weight_9k:  isSilver ? null : (getMetalWeight(metalWeights, '9K', refColor)  || null),
      metal_weights: metalWeights,
      ref_karat: refKarat,
      ref_color: refColor,
      karat_pricing: isCut ? {} : karat_pricing,
      making_charges: legacy.making_charges, igi_cert_cost: isCut ? null : igiCost,
      trade_price: isCut ? null : tradePrice, mrp_suggested: isCut ? null : mrp,
      priced_at_rate: isCut || isSilver ? null : (goldRate || null),
      priced_at: isCut ? null : new Date().toISOString(),
      delivery_days: form.delivery_days && !isNaN(parseInt(form.delivery_days, 10)) ? parseInt(form.delivery_days, 10) : null,
      d2c_crafting_lead_days: form.delivery_days && !isNaN(parseInt(form.delivery_days, 10)) ? parseInt(form.delivery_days, 10) : null,
      models_available: form.models_available, photo_urls: photoUrls,
      diamond_weight: parseFloat(primary.weight) || null, diamond_shape: primary.shape,
      diamond_quality: primary.quality, diamond_color: primary.color,
      diamond_type: primary.type, diamond_cost: totalDiamondCost || null,
      diamond_specs: diamonds.map(d => ({
        role: d.role, shape: d.shape, weight: parseFloat(d.weight) || 0,
        quality: d.quality, color: d.color, type: d.type,
        pieces: parseInt(d.pieces) || 1, cost: parseFloat(d.cost) || 0,
        shape_id: d.shape_id || null,
        size_id: d.size_id || null,
        size_label: d.size_label || null,
        weight_basis: d.weight_basis || null,
      })),
      detailed_pricing: isSilver ? { karat_pricing, silver_rate_b2b_used: silverRateB2B, silver_rate_d2c_used: silverRateD2C } : { karat_pricing, gold_rate_used: goldRate, retail_labour_used: retailLabour },
      attributes,
      d2c_status: d2cStatus,
      d2c_details: {
        ...(d2cDetails || {}),
        zero_extra_margin: zeroExtraMargin,
      },
    }
    let { error } = await supabase.from('products').update(updatePayload).eq('id', id)
    if (error && /priced_at|column .* does not exist|metal_weights|attributes|d2c_crafting_lead_days/i.test(error.message || '')) {
      // Migration not yet applied — drop the new columns and retry so
      // editing keeps working until the operator runs task-72 SQL.
      delete updatePayload.priced_at_rate
      delete updatePayload.priced_at
      delete updatePayload.metal_weights
      delete updatePayload.ref_karat
      delete updatePayload.ref_color
      delete updatePayload.attributes
      delete updatePayload.d2c_crafting_lead_days
      ;({ error } = await supabase.from('products').update(updatePayload).eq('id', id))
    }
    setSaving(false)
    if (error) { alert('Error: ' + error.message); return }

    if (isReadyToShip) {
      try {
        const karatNum = parseInt(refKarat.replace(/[^\d]/g, '')) || 22
        const rtsRes = await fetch('/api/ready-to-ship', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            product_id: id,
            karat: karatNum,
            gross_weight: parseFloat(rtsGrossWeight) || 0,
            list_price: parseFloat(rtsListPrice) || 0,
            diamond_specs: updatePayload.diamond_specs,
            photos: updatePayload.photo_urls || [],
            internal_notes: rtsInternalNotes || null
          })
        })
        if (!rtsRes.ok) {
          const rtsData = await rtsRes.json()
          alert('Product updated, but failed to create stock/ready-to-ship item: ' + rtsData.error)
        }
      } catch (err: any) {
        alert('Product updated, but failed to create stock/ready-to-ship item: ' + err.message)
      }
    }

    if (parentSetId) {
      await syncParentSet(parentSetId)
    } else if (isSet) {
      await syncParentSet(id)
    }

    // The cut library is cached for an hour; refresh it now that the catalog changed.
    try {
      await fetch('/api/catalog/revalidate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // The id lets the route regenerate a renamed cut's slug and keep the
        // old one redirecting. Other catalog saves simply ignore it. The loaded
        // name, slug and history are what the old address is rebuilt from,
        // because the new name is already saved by the time this runs.
        body: JSON.stringify({
          productId: id,
          previousName: slugSource.name,
          previousSlug: slugSource.slug,
          formerSlugs: slugSource.formerSlugs,
        }),
      })
    } catch {
      // The edit is saved either way. A missed revalidate only means /cuts
      // catches up on its own hourly refresh.
    }

    router.push('/catalog')
  }

  if (loading) return <div className="p-4 lg:p-7 text-stone-400 text-sm">Loading...</div>

  const inp = "w-full border border-stone-200 rounded-lg px-3 py-2 text-sm focus:border-stone-800 outline-none bg-white"
  const lbl = "block text-xs font-medium text-stone-500 mb-1"

  return (
    <div className="p-4 lg:p-7 max-w-3xl pb-10">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/catalog" className="text-stone-400 hover:text-stone-600"><ArrowLeft className="w-5 h-5" /></Link>
        <div>
          <h1 className="text-xl lg:text-2xl font-semibold text-stone-900">Edit product</h1>
          <p className="text-stone-500 text-sm">
            Update catalog entry
            {pricedAt.rate && pricedAt.at && (
              <span className="ml-2 text-stone-400">
                · Last priced at ₹{pricedAt.rate.toLocaleString('en-IN')}/g on {new Date(pricedAt.at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </span>
            )}
          </p>
        </div>
      </div>

      {/* Embedded AURORA Product Intelligence Widget */}
      <ProductIntelligenceWidget productId={id} />

      {parentSetId && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-4 flex items-center justify-between">
          <div className="text-sm text-stone-700">
            This product is a component of a set. Saving changes here will automatically recalculate the parent set's weights and prices.
          </div>
          <Link href={`/catalog/${parentSetId}`} className="text-sm font-semibold text-stone-800 hover:underline whitespace-nowrap">
            View Parent Set →
          </Link>
        </div>
      )}

      <div className="space-y-4">
        <div className="bg-white rounded-xl border border-stone-200 p-4 lg:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-stone-100">
            <h2 className="font-medium text-stone-900">Basic information</h2>
            <div className="flex items-center gap-3 bg-stone-50 border border-stone-200 px-3 py-1.5 rounded-lg">
              <span className="text-xs font-medium text-stone-700">Show on public shop</span>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  className="sr-only peer"
                  checked={d2cStatus === 'published'}
                  onChange={e => setD2cStatus(e.target.checked ? 'published' : 'draft')}
                />
                <div className="w-9 h-5 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
              <span className={`text-[10px] px-2 py-0.5 rounded font-medium ${d2cStatus === 'published' ? 'bg-emerald-100 text-emerald-800' : 'bg-stone-200 text-stone-600'}`}>
                {d2cStatus === 'published' ? 'Published' : d2cStatus}
              </span>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div><label className={lbl}>Product code *</label><input className={inp} value={form.code} onChange={e => set('code', e.target.value.toUpperCase())} /></div>
            <div><label className={lbl}>Product name *</label><input className={inp} value={form.name} onChange={e => set('name', e.target.value)} /></div>
            <div>
              <label className={lbl}>Category *</label>
              <select className={inp} value={form.category} onChange={e => handleCategoryChange(e.target.value)}>
                {categories.length > 0 ? (
                  categories.map(c => (
                    <option key={c.name} value={c.name}>{c.name}</option>
                  ))
                ) : (
                  ['Ring', 'Necklace', 'Earring', 'Bracelet'].map(c => (
                    <option key={c} value={c}>{c}</option>
                  ))
                )}
              </select>
            </div>
            <div className="sm:col-span-2 lg:col-span-3"><label className={lbl}>Description</label><textarea className={`${inp} resize-none`} rows={2} value={form.description} onChange={e => set('description', e.target.value)} /></div>
          </div>
        </div>

        {/* SET COMPONENTS LIST */}
        {isSet && (
          <div className="bg-white rounded-xl border border-stone-200 p-4 lg:p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-stone-900">Components in this Set</h2>
              <Link
                href={`/catalog/new`}
                className="text-xs text-stone-800 border border-stone-800 px-3 py-1.5 rounded-lg hover:bg-yellow-50 font-medium transition-colors"
              >
                + Add Component
              </Link>
            </div>
            {components.length === 0 ? (
              <p className="text-sm text-stone-400">No components found in this set.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {components.map((comp) => {
                  const compSummary = computeProductDiamondCarats(comp)
                  const compDiamondsStr = compSummary.totalCarats ? compSummary.displayTotal : 'N/A'
                  
                  return (
                    <div key={comp.id} className="border border-stone-200 rounded-xl p-3.5 flex flex-col justify-between hover:shadow-sm transition-all bg-stone-50">
                      <div>
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-bold text-stone-800 text-sm">
                            {comp.component_label || 'Unnamed component'}
                          </span>
                          <span className="bg-stone-200 text-stone-600 text-[10px] px-2 py-0.5 font-semibold">
                            {comp.category}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-500 mb-2">Code: {comp.code}</p>
                        <p className="text-xs text-stone-600 mb-1">
                          Metal: {comp.metal_type} ({comp.gold_weight_22k ? `${comp.gold_weight_22k}g` : 'N/A'})
                        </p>
                        <p className="text-xs text-stone-600 mb-2">
                          Diamonds: {compDiamondsStr}
                        </p>
                      </div>
                      <div className="flex items-center justify-between mt-3 pt-2.5 border-t border-stone-200/60">
                        <span className="font-bold text-stone-900 text-xs sm:text-sm">
                          ₹{(comp.trade_price || 0).toLocaleString('en-IN')}
                        </span>
                        <Link
                          href={`/catalog/${comp.id}`}
                          className="text-xs font-semibold text-stone-800 hover:underline"
                        >
                          Edit Component →
                        </Link>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* DYNAMIC PRODUCT ATTRIBUTES */}
        {!isSet && (() => {
          const selectedCategory = categories.find(c => c.name.toLowerCase() === form.category.toLowerCase())
          const schema = selectedCategory?.attribute_schema || []
          if (schema.length === 0) return null
          return (
            <div className="bg-white rounded-xl border border-stone-200 p-4 lg:p-5">
              <h2 className="font-medium text-stone-900 mb-1">Specifications for {form.category}</h2>
              <p className="text-xs text-stone-400 mb-4">
                Provide the specific dimensions and specifications for this category.
              </p>
              {validationErrors.length > 0 && (
                <div className="mb-4 bg-red-50 text-red-600 border border-red-200 rounded-xl p-3 text-xs space-y-1">
                  {validationErrors.map((err, i) => (
                    <div key={i}>{err}</div>
                  ))}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {schema.map((field: any) => (
                  <DynamicField
                    key={field.key}
                    field={field}
                    value={attributes[field.key]}
                    onChange={(key, val) => setAttributes(prev => ({ ...prev, [key]: val }))}
                  />
                ))}
              </div>
            </div>
          )
        })()}

        <ProductPhotoUploader
          photos={photoUrls}
          onChange={setPhotoUrls}
          onUploadingChange={setUploading}
        />

        {!isSet && (
        <div className="bg-white rounded-xl border border-stone-200 p-4 lg:p-5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="font-medium text-stone-900">Diamond specifications</h2>
            <button onClick={addDiamondRow} className="flex items-center gap-1.5 text-xs text-stone-800 border border-stone-800 px-3 py-1.5 rounded-lg hover:bg-yellow-50">
              <Plus className="w-3.5 h-3.5" /> Add row
            </button>
          </div>
          <div className="space-y-3">
            {diamonds.map((d, idx) => {
              // Legacy rows (saved before Task #76) are read-only with a
              // "Legacy" badge. The "Upgrade" button just clears the lock
              // — the master then explicitly re-picks from the catalog.
              const locked = d.legacy_locked
              const roInp = locked ? `${inp} bg-stone-100 text-stone-500 cursor-not-allowed` : inp
              return (
              <div key={d.id} className={`border rounded-xl p-3 ${locked ? 'border-amber-200 bg-amber-50/50' : 'border-stone-100 bg-stone-50'}`}>
                <div className="flex items-center justify-between mb-3 gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-stone-500">{idx === 0 ? 'Primary diamond' : `Diamond ${idx + 1}`}</span>
                    {locked && (
                      <span className="text-[10px] font-semibold uppercase tracking-wide bg-amber-100 text-amber-800 border border-amber-200 px-1.5 py-0.5 rounded">Legacy</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    {locked && (
                      <button
                        type="button"
                        onClick={() => setDiamonds(prev => prev.map(row => row.id === d.id ? { ...row, legacy_locked: false } : row))}
                        className="text-xs px-2 py-1 rounded-lg border border-amber-400 text-amber-800 hover:bg-amber-100">
                        Upgrade to catalog
                      </button>
                    )}
                    {diamonds.length > 1 && <button onClick={() => removeDiamondRow(d.id)} className="text-red-400 hover:text-red-600 p-1"><Trash2 className="w-3.5 h-3.5" /></button>}
                  </div>
                </div>
                {locked ? (
                  <p className="text-xs text-amber-800 mb-3">
                    This row pre-dates the shared diamond catalog. Click <strong>Upgrade to catalog</strong> to re-pick its shape and size — only then will it appear in availability badges and stock matching.
                  </p>
                ) : (
                  <div className="mb-3">
                    <DiamondCatalogPicker
                      shapeId={d.shape_id || null}
                      sizeId={d.size_id || null}
                      onChange={picked => {
                        setDiamonds(prev => prev.map(row => row.id !== d.id ? row : ({
                          ...row,
                          shape_id: picked.shape_id,
                          size_id: picked.size_id,
                          size_label: picked.size_label,
                          shape: picked.shape_name ? picked.shape_name.toLowerCase() : row.shape,
                          // Always sync weight with the picked catalog size's approx carats
                          weight: picked.approx_carats != null
                            ? String(picked.approx_carats)
                            : row.weight,
                        })))
                        autofillCostFor(d.id, picked.shape_id, picked.size_id, d.type, true)
                      }}
                    />
                  </div>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  <div><label className={lbl}>Role</label><select disabled={locked} className={roInp} value={d.role} onChange={e => updateDiamond(d.id, 'role', e.target.value)}>{ROLES.map(r => <option key={r} value={r}>{r.charAt(0).toUpperCase() + r.slice(1)}</option>)}</select></div>
                  <div><label className={lbl}>Weight (ct)</label><input readOnly={locked} type="number" inputMode="decimal" step="0.01" className={roInp} value={d.weight} onChange={e => updateDiamond(d.id, 'weight', e.target.value)} /></div>
                  <div><label className={lbl}>Pieces</label><input readOnly={locked} type="number" inputMode="decimal" min="1" className={roInp} value={d.pieces} onChange={e => updateDiamond(d.id, 'pieces', e.target.value)} /></div>
                  <div><label className={lbl}>Quality</label><select disabled={locked} className={roInp} value={d.quality} onChange={e => updateDiamond(d.id, 'quality', e.target.value)}>{qualityBuckets.map(q => <option key={q.label} value={q.label}>{q.label}</option>)}{qualityBuckets.length === 0 && <option value={d.quality}>{d.quality}</option>}</select></div>
                  <div><label className={lbl}>Color</label><select disabled={locked} className={roInp} value={d.color} onChange={e => updateDiamond(d.id, 'color', e.target.value)}>{colorBuckets.map(c => <option key={c.label} value={c.label}>{c.label}</option>)}{colorBuckets.length === 0 && <option value={d.color}>{d.color}</option>}</select></div>
                  <div><label className={lbl}>Type</label><select disabled={locked} className={roInp} value={d.type} onChange={e => updateDiamond(d.id, 'type', e.target.value)}><option value="lgd">LGD</option><option value="natural">Natural</option></select></div>
                  <div><label className={lbl}>Cost/pc (₹)</label><input readOnly={locked} type="number" inputMode="decimal" className={roInp} value={d.cost} onChange={e => updateDiamond(d.id, 'cost', e.target.value)} /></div>
                </div>

                {/* Weight basis selection and live row total */}
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 p-2 bg-stone-100/70 rounded-lg text-xs">
                  {(parseInt(d.pieces) || 1) > 1 ? (
                    <div className="flex items-center gap-2">
                      <label className="font-medium text-stone-700">Weight Basis <span className="text-amber-600">*</span>:</label>
                      <select
                        disabled={locked}
                        className={`bg-white border ${!d.weight_basis && !locked ? 'border-amber-400 ring-1 ring-amber-300' : 'border-stone-200'} rounded px-2 py-1 text-xs text-stone-800 font-medium`}
                        value={d.weight_basis || ''}
                        onChange={e => updateDiamond(d.id, 'weight_basis', e.target.value)}
                      >
                        <option value="">Select basis...</option>
                        <option value="group">Group Total (Combined Carats)</option>
                        <option value="per_stone">Per-Stone (Weight × Pieces)</option>
                      </select>
                    </div>
                  ) : (
                    <div className="text-stone-500">
                      Single stone (weight = total)
                    </div>
                  )}
                  <div className="text-stone-600 font-mono text-xs">
                    <span className="text-stone-400 mr-1.5">Row Total:</span>
                    <span className="font-semibold text-stone-800">{formatRowTotalCarats(d)}</span>
                  </div>
                </div>
                {!locked && (() => {
                  const sug = costSuggestions[d.id]
                  if (!sug || (sug.matrix.length === 0 && !sug.history)) return null
                  return (
                    <div className="mt-3 border-t border-stone-200 pt-2.5">
                      <p className="text-[11px] font-medium text-stone-500 mb-1.5">Cost suggestions — click to use</p>
                      <div className="flex flex-wrap gap-1.5">
                        {sug.matrix.map((m, i) => {
                          const wt = parseFloat(d.weight) || 0
                          const isLgd = d.type === 'lgd'
                          const pcCost = isLgd ? Math.round(m.price) : Math.round(wt * m.price)
                          const active = Math.abs((parseFloat(d.cost) || 0) - pcCost) < 0.01
                          return (
                            <button key={`m-${i}`} type="button"
                              onClick={() => updateDiamond(d.id, 'cost', String(pcCost))}
                              className={'text-xs px-2 py-1 rounded-md border transition-colors ' +
                                (active ? 'border-stone-800 bg-stone-800/5 text-stone-800'
                                        : 'border-stone-200 bg-white text-stone-600 hover:border-stone-800/40')}
                              title={`Matrix · ${m.quality_label} · ${m.color_label} · Rate: ₹${m.price.toLocaleString('en-IN')}${isLgd ? '/pc' : '/ct'}`}>
                              <span className="text-stone-400 mr-1">{m.quality_label}·{m.color_label}</span>
                              ₹{pcCost.toLocaleString('en-IN')}
                              <span className="text-[10px] text-stone-400 ml-1">({m.price.toLocaleString('en-IN')}{isLgd ? '/pc' : '/ct'})</span>
                            </button>
                          )
                        })}
                        {sug.history && (
                          <button type="button"
                            onClick={() => updateDiamond(d.id, 'cost', String(sug.history!.cost))}
                            className={'text-xs px-2 py-1 rounded-md border transition-colors ' +
                              (parseFloat(d.cost) === sug.history.cost
                                ? 'border-amber-500 bg-amber-50 text-amber-800'
                                : 'border-stone-200 bg-white text-stone-600 hover:border-amber-400')}
                            title={sug.history.source_label}>
                            <span className="text-stone-400 mr-1">Last</span>
                            ₹{sug.history.cost.toLocaleString('en-IN')}
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })()}
              </div>
            )})}
          </div>
        </div>
        )}

        {/* METAL SPECIFICATIONS */}
        {!isSet && (
        <div className="bg-white rounded-xl border border-stone-200 p-4 lg:p-5">
          <h2 className="font-medium text-stone-900 mb-1">Metal specifications</h2>
          <p className="text-xs text-stone-400 mb-4">
            Configure the metal type and net weight specifications.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className={lbl}>Metal Type *</label>
              <select className={inp} value={form.metal_type} onChange={e => set('metal_type', e.target.value)}>
                <option value="gold">Gold</option>
                <option value="silver">Silver</option>
              </select>
            </div>
            <div>
              <label className={lbl}>IGI cert cost (₹)</label>
              <input type="number" inputMode="decimal" className={inp} value={form.igi_cert_cost} onChange={e => set('igi_cert_cost', e.target.value)} />
            </div>
          </div>

          <MetalWeightCalculator
            metalType={form.metal_type as 'gold' | 'silver'}
            initialRefKarat={refKarat}
            initialRefColor={refColor}
            initialWeights={metalWeights}
            onChange={({ metalWeights: mw, refKarat: rk, refColor: rc }) => {
              setMetalWeights(mw)
              setRefKarat(rk)
              setRefColor(rc)
            }}
          />
        </div>
        )}

        {/* PRICING */}
        <div className="bg-white rounded-xl border border-stone-200 p-4 lg:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
            <h2 className="font-medium text-stone-900 flex items-center gap-2">
              <Calculator className="w-4 h-4 text-stone-800" />
              {isSilver ? 'Silver pricing' : 'Per-karat pricing'}
            </h2>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 bg-stone-50 border border-stone-200 px-3 py-1.5 rounded-lg">
                <span className="text-xs font-medium text-stone-700">Zero extra margin</span>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={zeroExtraMargin}
                    onChange={e => setZeroExtraMargin(e.target.checked)}
                  />
                  <div className="w-9 h-5 bg-stone-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-stone-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-600"></div>
                </label>
              </div>
              <div>
                <label className={lbl + ' inline-block mr-2'}>Delivery (days)</label>
                <input type="number" inputMode="decimal" className={`${inp} inline-block w-20`} value={form.delivery_days} onChange={e => set('delivery_days', e.target.value)} />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4 border-t border-stone-100 pt-3">
            <div>
              <label className={lbl}>Reseller Floor Markup (%)</label>
              <div className="relative font-mono">
                <input
                  type="number"
                  step="0.01"
                  className={`${inp} pr-7 font-bold text-amber-700`}
                  value={floorMarkupPercent}
                  onChange={e => setFloorMarkupPercent(e.target.value)}
                  placeholder="Enter floor markup percentage..."
                />
                <span className="absolute right-3 top-2.5 text-stone-400 text-sm font-semibold">%</span>
              </div>
              <p className="text-[10px] text-stone-400 mt-1">
                Calculated Reseller Floor Price: <span className="font-bold text-stone-700">₹{Math.round(cogs22 * (1 + (parseFloat(floorMarkupPercent) || 0) / 100)).toLocaleString('en-IN')}</span>
                {cogs22 > 0 && ` (COGS: ₹${Math.round(cogs22).toLocaleString('en-IN')} | Trade: ₹${Math.round(tradePrice).toLocaleString('en-IN')})`}
              </p>
            </div>
          </div>

          {!isSilver && goldRate === 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700 mb-3">
              No gold rate. <Link href="/gold-rates" className="underline">Set today's rate &amp; retail labour</Link> to see prices.
            </div>
          )}
          <div className="overflow-x-auto rounded-xl border border-stone-100">
            <table className="w-full text-sm">
              <thead className="bg-stone-50 text-xs text-stone-500 uppercase tracking-wide">
                {isSilver ? (
                  <tr>
                    <th className="px-3 py-2 text-left">Metal</th>
                    <th className="px-3 py-2 text-right">Weight (g)</th>
                    <th className="px-3 py-2 text-right">B2B Rate ₹/g</th>
                    <th className="px-3 py-2 text-right">D2C Rate ₹/g</th>
                    <th className="px-3 py-2 text-right">COGS (B2B) ₹</th>
                    <th className="px-3 py-2 text-right">Trade ₹</th>
                    <th className="px-3 py-2 text-right">MRP ₹</th>
                  </tr>
                ) : (
                  <tr>
                    <th className="px-3 py-2 text-left">Karat</th>
                    <th className="px-3 py-2 text-right">24kt-pure (g)</th>
                    <th className="px-3 py-2 text-right">Gold ₹</th>
                    <th className="px-3 py-2 text-right">Labour ₹</th>
                    <th className="px-3 py-2 text-right">COGS ₹</th>
                    <th className="px-3 py-2 text-right">Trade ₹</th>
                    <th className="px-3 py-2 text-right">MRP ₹</th>
                  </tr>
                )}
              </thead>
              <tbody>
                {isSilver ? (
                  <tr className="border-t border-stone-100 bg-yellow-50/40">
                    <td className="px-3 py-2 font-medium text-stone-700">Silver</td>
                    <td className="px-3 py-2 text-right text-stone-600">{weight22.toFixed(3)}</td>
                    <td className="px-3 py-2 text-right text-stone-600">₹{silverRateB2B}</td>
                    <td className="px-3 py-2 text-right text-stone-600">₹{silverRateD2C}</td>
                    <td className="px-3 py-2 text-right text-stone-750">₹{silverB2B_cogs.toLocaleString('en-IN')}</td>
                    <td className="px-3 py-2 text-right font-semibold text-stone-800">₹{silverTrade.toLocaleString('en-IN')}</td>
                    <td className="px-3 py-2 text-right font-medium text-stone-800">₹{silverMrp.toLocaleString('en-IN')}</td>
                  </tr>
                ) : (
                  pricing.map(row => (
                    <tr key={row.karat} className={`border-t border-stone-100 ${row.karat === 22 ? 'bg-yellow-50' : ''}`}>
                      <td className="px-3 py-2 font-medium text-stone-700">{row.karat}kt {row.karat === 22 && <span className="text-[10px] text-yellow-700 ml-1">default</span>}</td>
                      <td className="px-3 py-2 text-right text-stone-600">{row.weight.toFixed(4)}</td>
                      <td className="px-3 py-2 text-right text-stone-600">{row.goldCost.toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2 text-right text-stone-600">
                        {row.labourCost.toLocaleString('en-IN')}
                        {(retailLabour[Number(row.karat)] || 0) === 0 && <span className="text-[10px] text-amber-600 ml-1">(no rate)</span>}
                      </td>
                      <td className="px-3 py-2 text-right text-stone-700">{row.cogs.toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2 text-right font-semibold text-stone-800">{row.trade.toLocaleString('en-IN')}</td>
                      <td className="px-3 py-2 text-right font-medium text-stone-800">{row.mrp.toLocaleString('en-IN')}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          <button onClick={() => setShowBreakdown(!showBreakdown)}
            className="w-full flex items-center justify-between text-sm text-stone-500 hover:text-stone-700 py-2 mt-3 border-t border-stone-100">
            <span className="font-medium">{isSilver ? 'Silver breakdown & margin analysis' : '22kt breakdown & margin analysis'}</span>
            {showBreakdown ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          {showBreakdown && (isSilver || default22) && (
            <div className="mt-3 rounded-xl border border-stone-100 px-4 py-3 space-y-2 bg-stone-50">
              {isSilver ? (
                <>
                  <div className="flex justify-between text-sm"><span className="text-stone-500">Silver B2B Metal ({weight22.toFixed(3)}g @ ₹{silverRateB2B}/g)</span><span className="text-stone-700">₹{silverB2BCost.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-stone-500">Diamonds (all rows)</span><span className="text-stone-700">₹{totalDiamondCost.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-stone-500">Making / Labour charges</span><span className="text-stone-700">₹{makingCharges.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between text-sm"><span className="text-stone-500">IGI certification</span><span className="text-stone-700">₹{igiCost.toLocaleString('en-IN')}</span></div>
                  <div className="flex justify-between text-sm font-semibold text-stone-800 pt-2 border-t border-stone-200"><span>Total B2B COGS</span><span>₹{silverB2B_cogs.toLocaleString('en-IN')}</span></div>
                </>
              ) : (
                <>
                  <div className="flex justify-between text-sm"><span className="text-stone-500">Trade price (22K)</span><span className="font-medium">₹{tradePrice.toLocaleString('en-IN')}</span></div>
                </>
              )}
              <div className="flex justify-between text-sm">
                <span className="text-stone-500">Your margin</span>
                <span className={`font-medium ${yourMargin >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                  ₹{yourMargin.toLocaleString('en-IN')} ({tradePrice > 0 ? Math.round((yourMargin / tradePrice) * 100) : 0}%)
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-stone-500">Jeweler margin</span>
                <span className="font-medium text-blue-600">₹{jewelerMargin.toLocaleString('en-IN')} ({mrp > 0 ? Math.round((jewelerMargin / mrp) * 100) : 0}%)</span>
              </div>
            </div>
          )}
        </div>

        {/* READ-ONLY SPECIFICATIONS SUMMARY */}
        {(() => {
          const selectedCategory = categories.find(c => c.name.toLowerCase() === form.category.toLowerCase())
          const schema = selectedCategory?.attribute_schema || []
          const activeAttributes = Object.entries(attributes).filter(([_, val]) => val !== null && val !== undefined && val !== '')
          if (activeAttributes.length === 0) return null
          return (
            <div className="bg-white rounded-xl border border-stone-200 p-4 lg:p-5">
              <h2 className="font-medium text-stone-900 mb-1">Specifications summary</h2>
              <p className="text-xs text-stone-400 mb-4">Read-only overview of current product attributes.</p>
              <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {activeAttributes.map(([key, val]) => {
                  const field = schema.find((f: any) => f.key === key)
                  const label = field ? field.label : key
                  const unit = field?.unit ? ` ${field.unit}` : ''
                  let displayVal = String(val)
                  if (typeof val === 'boolean') {
                    displayVal = val ? 'Yes' : 'No'
                  } else if (Array.isArray(val)) {
                    displayVal = val.join(', ')
                  }
                  return (
                    <div key={key} className="border-b border-stone-100 pb-2">
                      <dt className="text-xs text-stone-500 font-medium">{label}</dt>
                      <dd className="text-sm font-semibold text-stone-850">{displayVal}{unit}</dd>
                    </div>
                  )
                })}
              </dl>
            </div>
          )
        })()}

        {/* READY-TO-SHIP STOCK OPTION */}
        <div className="bg-white rounded-xl border border-stone-200 p-4 lg:p-5 space-y-4">
          <div className="flex items-start gap-3">
            <input
              type="checkbox"
              id="readyToShip"
              className="mt-1 w-4 h-4 rounded text-stone-800 border-stone-300 focus:ring-stone-800"
              checked={isReadyToShip}
              onChange={e => handleToggleReadyToShip(e.target.checked)}
            />
            <div>
              <label htmlFor="readyToShip" className="font-medium text-stone-900 block cursor-pointer">
                Add a new finished piece of this product to Ready-to-Ship stock
              </label>
              <p className="text-stone-500 text-xs mt-0.5">
                Check this if you have a physical piece of this item ready in your inventory right now. It will appear in the Ready Now section.
              </p>
            </div>
          </div>

          {isReadyToShip && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-stone-100">
              <div>
                <label className="block text-xs font-semibold text-stone-500 mb-1.5 uppercase tracking-wider">Stock Karat</label>
                <select
                  className="w-full text-sm border-stone-200 rounded-xl focus:border-stone-800 focus:ring-stone-800 bg-stone-50"
                  value={refKarat}
                  disabled
                >
                  <option value={refKarat}>{refKarat}</option>
                </select>
                <p className="text-[10px] text-stone-400 mt-1">Matched to the reference karat of this product.</p>
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-500 mb-1.5 uppercase tracking-wider">Gross Weight (g)</label>
                <input
                  type="number"
                  step="0.001"
                  className="w-full text-sm border-stone-200 rounded-xl focus:border-stone-800 focus:ring-stone-800"
                  placeholder="e.g. 5.230"
                  value={rtsGrossWeight}
                  onChange={e => setRtsGrossWeight(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-500 mb-1.5 uppercase tracking-wider">List Price (₹)</label>
                <input
                  type="number"
                  className="w-full text-sm border-stone-200 rounded-xl focus:border-stone-800 focus:ring-stone-800"
                  placeholder="e.g. 45000"
                  value={rtsListPrice}
                  onChange={e => setRtsListPrice(e.target.value)}
                />
              </div>
              <div className="sm:col-span-3">
                <label className="block text-xs font-semibold text-stone-500 mb-1.5 uppercase tracking-wider">Internal / Stock Notes</label>
                <input
                  type="text"
                  className="w-full text-sm border-stone-200 rounded-xl focus:border-stone-800 focus:ring-stone-800"
                  placeholder="e.g. Size 12 ring, ready at counter 1"
                  value={rtsInternalNotes}
                  onChange={e => setRtsInternalNotes(e.target.value)}
                />
              </div>
            </div>
          )}
        </div>

        {/* MODELS */}
        <div className="bg-white rounded-xl border border-stone-200 p-4 lg:p-5">
          <h2 className="font-medium text-stone-900 mb-3">Available for models</h2>
          <div className="flex flex-wrap gap-2">
            {[
              { id: 'wholesale', label: 'Wholesale catalog' },
              { id: 'design_make', label: 'Design + Make' },
              { id: 'white_label', label: 'White Label OEM' },
            ].map(m => (
              <button key={m.id} onClick={() => toggleModel(m.id)}
                className={`px-4 py-2 rounded-xl text-sm font-medium border transition-colors ${
                  form.models_available.includes(m.id)
                    ? 'bg-stone-800 text-white border-stone-800'
                    : 'bg-white text-stone-600 border-stone-200 hover:border-stone-800'
                }`}>{m.label}</button>
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-3 pt-2">
          <Link href="/catalog" className="px-5 py-2.5 text-sm text-stone-600 border border-stone-200 rounded-xl hover:bg-stone-50">Cancel</Link>
          <button onClick={handleSave} disabled={saving || uploading} className="flex items-center gap-2 bg-stone-800 text-white px-6 py-2.5 rounded-xl text-sm font-medium hover:bg-stone-900 disabled:opacity-50 transition-colors">
            <Save className="w-4 h-4" /> {uploading ? 'Uploading photos...' : saving ? 'Saving...' : 'Save product'}
          </button>
        </div>
      </div>
    </div>
  )
}
