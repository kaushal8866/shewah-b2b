import { NextRequest, NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'
import { supabaseAdmin } from '@/lib/supabaseAdmin'
import { slugify } from '@/lib/cutSlug'

// /cuts and every /cuts/[slug] page are cached for an hour and pre-rendered at
// build, so a catalog edit would otherwise take up to an hour to appear in the
// library. The catalog editor calls this after a successful create, update or
// delete. Scoped to the cut library on purpose: nothing here touches the
// jewellery pages, which stay dynamic because their prices depend on market and
// trade session.
export async function POST(req: NextRequest) {
  const session = await getServerSession(authOptions)
  const user: any = session?.user
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  if (user.role === 'retailer' || user.role === 'manufacturer') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // A rename has to move the URL, and the old URL has to keep working. The
  // stored slug wins in cutSlugs(), so without this the old slug keeps winning
  // after a rename and the address never follows the name. Scoped to the Cuts
  // category: the jewellery products keep the slugs they were created with.
  const renamed = await regenerateCutSlug(req)

  // 'layout' busts /cuts and every page beneath it, so a renamed or re-slugged
  // cut is covered without the caller having to know the slug.
  revalidatePath('/cuts', 'layout')
  revalidatePath('/sitemap.xml')

  return NextResponse.json({ revalidated: true, paths: ['/cuts', '/sitemap.xml'], renamed })
}

/**
 * When a cut is saved under a new name, rewrite its slug from that name and
 * keep every slug it has had in `attributes.former_slugs`, so the old URL can
 * answer with a permanent redirect instead of a 404. The catalog editor sends
 * the product id after a successful save.
 */
async function regenerateCutSlug(
  req: NextRequest,
): Promise<{ from: string | null; to: string } | null> {
  let productId: unknown
  try {
    const body = await req.json()
    productId = (body as { productId?: unknown })?.productId
  } catch {
    return null
  }
  if (typeof productId !== 'string' || !productId) return null

  const { data, error } = await supabaseAdmin
    .from('products')
    .select('id, name, slug, category, attributes')
    .eq('id', productId)
    .maybeSingle()

  if (error || !data) return null
  if (String(data.category || '').trim().toLowerCase() !== 'cuts') return null

  const desired = slugify(String(data.name || ''))
  if (!desired) return null
  const current = String(data.slug || '').trim()
  if (current === desired) return null

  const attributes =
    data.attributes && typeof data.attributes === 'object'
      ? { ...(data.attributes as Record<string, unknown>) }
      : {}
  const former = Array.isArray(attributes.former_slugs)
    ? (attributes.former_slugs as unknown[]).filter((s): s is string => typeof s === 'string')
    : []
  const nextFormer = Array.from(
    new Set([...former, ...(current ? [current] : [])].filter((s) => s && s !== desired)),
  )

  const { error: updateError } = await supabaseAdmin
    .from('products')
    .update({ slug: desired, attributes: { ...attributes, former_slugs: nextFormer } })
    .eq('id', productId)

  if (updateError) return null
  return { from: current || null, to: desired }
}
