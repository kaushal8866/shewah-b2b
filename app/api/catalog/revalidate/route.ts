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

  // An address that was answering 404 has a cached miss of its own, which the
  // layout purge does not reliably clear. Purge each former address by name so
  // the redirect is served now rather than up to an hour later.
  for (const oldSlug of renamed?.former || []) {
    revalidatePath(`/cuts/${oldSlug}`)
  }

  return NextResponse.json({ revalidated: true, paths: ['/cuts', '/sitemap.xml'], renamed })
}

/**
 * When a cut is saved under a new name, rewrite its slug from that name and
 * keep every slug it has had in `attributes.former_slugs`, so the old URL can
 * answer with a permanent redirect instead of a 404. The catalog editor sends
 * the product id after a successful save, plus the name and slug it loaded
 * before the edit.
 *
 * The previous name matters more than the previous slug. Most cuts were created
 * without a stored slug, so their address comes from their name via cutSlugs();
 * by the time this runs the editor has already saved the new name, and the old
 * address is only recoverable from what the editor remembers loading.
 */
async function regenerateCutSlug(
  req: NextRequest,
): Promise<{ from: string | null; to: string; former: string[] } | null> {
  let body: any
  try {
    body = await req.json()
  } catch {
    return null
  }

  const productId = body?.productId
  if (typeof productId !== 'string' || !productId) return null

  const previousName = typeof body?.previousName === 'string' ? body.previousName : ''
  const previousSlug = typeof body?.previousSlug === 'string' ? body.previousSlug : ''
  const sentFormer: string[] = Array.isArray(body?.formerSlugs)
    ? (body.formerSlugs as unknown[]).filter((s): s is string => typeof s === 'string')
    : []

  const { data, error } = await supabaseAdmin
    .from('products')
    .select('id, name, slug, category, attributes')
    .eq('id', productId)
    .maybeSingle()

  if (error || !data) return null
  if (String(data.category || '').trim().toLowerCase() !== 'cuts') return null

  const desired = slugify(String(data.name || ''))
  if (!desired) return null

  const stored = String(data.slug || '').trim()
  const attributes =
    data.attributes && typeof data.attributes === 'object'
      ? { ...(data.attributes as Record<string, unknown>) }
      : {}
  const storedFormer = Array.isArray(attributes.former_slugs)
    ? (attributes.former_slugs as unknown[]).filter((s): s is string => typeof s === 'string')
    : []

  // Every address this cut has answered on: the stored slug, the slug of the
  // name it had before this save, whatever the editor remembers, and whatever
  // is already recorded. A save from a stale editor page can rewrite the whole
  // attributes object, so the record is rebuilt from all of these rather than
  // from the database row alone.
  const candidates = [
    ...storedFormer,
    ...sentFormer,
    ...(stored ? [stored] : []),
    ...(previousSlug.trim() ? [slugify(previousSlug)] : []),
    ...(previousName.trim() ? [slugify(previousName)] : []),
  ]
  const former = Array.from(new Set(candidates.filter((s) => s && s !== desired)))

  const unchanged =
    stored === desired &&
    former.length === storedFormer.length &&
    former.every((s) => storedFormer.includes(s))

  if (unchanged) return null

  const { error: updateError } = await supabaseAdmin
    .from('products')
    .update({ slug: desired, attributes: { ...attributes, former_slugs: former } })
    .eq('id', productId)

  if (updateError) return null
  return { from: stored || (previousName ? slugify(previousName) : null), to: desired, former }
}
