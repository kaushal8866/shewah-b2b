import { NextResponse } from 'next/server'
import { revalidatePath } from 'next/cache'
import { getServerSession } from 'next-auth/next'
import { authOptions } from '@/lib/auth'

// /cuts and every /cuts/[slug] page are cached for an hour and pre-rendered at
// build, so a catalog edit would otherwise take up to an hour to appear in the
// library. The catalog editor calls this after a successful create, update or
// delete. Scoped to the cut library on purpose: nothing here touches the
// jewellery pages, which stay dynamic because their prices depend on market and
// trade session.
export async function POST() {
  const session = await getServerSession(authOptions)
  const user: any = session?.user
  if (!user) return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  if (user.role === 'retailer' || user.role === 'manufacturer') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  // 'layout' busts /cuts and every page beneath it, so a renamed or re-slugged
  // cut is covered without the caller having to know the slug.
  revalidatePath('/cuts', 'layout')
  revalidatePath('/sitemap.xml')

  return NextResponse.json({ revalidated: true, paths: ['/cuts', '/sitemap.xml'] })
}
