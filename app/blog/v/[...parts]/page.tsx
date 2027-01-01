import React from 'react'
import { Metadata } from 'next'
import { notFound } from 'next/navigation'
import BlogIndexView from '../../BlogIndexView'

// Paged and category-filtered views of the journal. Reached through the
// rewrites in next.config.js so the public URLs stay /blog?page=2 and
// /blog?category=education. No searchParams read here, so the route is
// cacheable (ISR, on-demand for pages that have not been built yet).
export const revalidate = 60

// Nothing is prerendered at build; pages beyond the first are generated on the
// first request and then cached (ISR with fallback: blocking). Declaring this is
// what makes the route statically cacheable instead of rendering on every hit.
export async function generateStaticParams() {
  return []
}

export const metadata: Metadata = {
  title: 'The Journal | High Jewellery Essays & Gemological Perspectives',
  description:
    'Explorations into architectural diamond design, laboratory-grown solitaires, solid 18K gold metallurgy, and private atelier craftsmanship from Surat.',
  alternates: {
    canonical: 'https://shewah.co/blog',
  },
  openGraph: {
    title: 'The Journal | SHEWAH',
    description:
      'Curated essays on high jewellery craftsmanship, diamond silhouettes, and bespoke atelier techniques.',
    url: 'https://shewah.co/blog',
    siteName: 'SHEWAH',
    type: 'website',
  },
}

interface PagedBlogViewProps {
  params: {
    parts: string[]
  }
}

const MAX_PAGE = 500
const CATEGORY_RE = /^[a-z0-9-]{1,40}$/

export default function PagedBlogView({ params }: PagedBlogViewProps) {
  const parts = params.parts || []
  if (parts.length === 0 || parts.length > 3) notFound()

  let category = 'all'
  const rest = [...parts]
  if (rest[0] === 'c') {
    category = rest[1] || 'all'
    rest.splice(0, 2)
  }
  if (rest.length > 1) notFound()

  const rawPage = rest[0] ? parseInt(rest[0], 10) : 1
  const page = Number.isFinite(rawPage) ? Math.min(Math.max(1, rawPage), MAX_PAGE) : 1
  if (!CATEGORY_RE.test(category)) notFound()

  return <BlogIndexView page={page} category={category} />
}
