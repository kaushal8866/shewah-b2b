import React from 'react'
import { Metadata } from 'next'
import BlogIndexView from './BlogIndexView'

// Static shell: page 1 of the journal, prerendered and revalidated.
// Paged and filtered views are served by app/blog/v/[...parts] via rewrites
// in next.config.js, so this route never reads searchParams and stays cacheable.
export const revalidate = 60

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

export default function BlogIndexPage() {
  return <BlogIndexView page={1} category="all" />
}
