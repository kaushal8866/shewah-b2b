import { Metadata } from 'next'
import LandingPage from '../LandingPage'
import { BRAND, FAQ, TRADE_ANSWERS } from '@/lib/landingCopy'

const SITE = 'https://shewah.co'
const PAGE_URL = `${SITE}/business`
const PHONE = '+91-9662266360'

export const metadata: Metadata = {
  title: 'Made-to-Order Diamond Jewellery for Jewellers & Trade Buyers',
  description:
    'Shewah makes diamond jewellery to order for independent jewellers and trade buyers, produced with its factory partner in Surat. No joining fee, no minimum order, quotes on WhatsApp.',
  alternates: {
    canonical: PAGE_URL,
  },
  openGraph: {
    title: 'Made-to-Order Diamond Jewellery for Jewellers & Trade Buyers',
    description:
      'Made-to-order lab-grown and natural diamond jewellery for the trade. Production at our factory partner in Surat, quotes on WhatsApp.',
    url: PAGE_URL,
    siteName: 'Shewah',
    type: 'website',
  },
}

// Structured data for the trade page. Everything asserted here is already
// stated in the visible copy: the FAQ, the trade answers, the contact details
// in the footer. No prices, no capacity numbers, no certification or shipping
// claims that the page does not make.
const faqEntities = [...FAQ, ...TRADE_ANSWERS].map((f) => ({
  '@type': 'Question',
  name: f.q,
  acceptedAnswer: { '@type': 'Answer', text: f.a },
}))

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE}/#organization`,
      name: 'Shewah',
      url: SITE,
      logo: `${SITE}/logo.png`,
      email: BRAND.contactEmail,
      telephone: PHONE,
      description:
        'Shewah designs made-to-order diamond jewellery for independent jewellers and trade buyers and has it produced by its factory partner in Surat, Gujarat.',
      address: {
        '@type': 'PostalAddress',
        addressLocality: 'Surat',
        addressRegion: 'Gujarat',
        addressCountry: 'IN',
      },
      contactPoint: [
        {
          '@type': 'ContactPoint',
          contactType: 'sales',
          telephone: PHONE,
          email: BRAND.contactEmail,
          availableLanguage: ['en', 'hi'],
        },
      ],
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE}/#website`,
      url: SITE,
      name: 'Shewah',
      publisher: { '@id': `${SITE}/#organization` },
    },
    {
      '@type': 'WebPage',
      '@id': PAGE_URL,
      url: PAGE_URL,
      name: 'Shewah for Business — made-to-order diamond jewellery for the trade',
      description:
        'Trade programme for independent jewellers and trade buyers: made-to-order diamond jewellery, quotes on WhatsApp, no joining fee and no minimum order.',
      isPartOf: { '@id': `${SITE}/#website` },
      about: { '@id': `${SITE}/#organization` },
      breadcrumb: { '@id': `${PAGE_URL}#breadcrumb` },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${PAGE_URL}#breadcrumb`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
        { '@type': 'ListItem', position: 2, name: 'For Business', item: PAGE_URL },
      ],
    },
    {
      '@type': 'Service',
      name: 'Made-to-order diamond jewellery for jewellers and trade buyers',
      serviceType: 'Made-to-order diamond jewellery',
      provider: { '@id': `${SITE}/#organization` },
      description:
        'Made-to-order diamond jewellery for independent jewellers and trade buyers, in solid 18K or 14K gold, with lab-grown diamonds as the core range and natural diamonds on request. Production is placed with Shewah\'s factory partner in Surat; quotes are given per job on WhatsApp.',
    },
    {
      '@type': 'FAQPage',
      '@id': `${PAGE_URL}#faq`,
      isPartOf: { '@id': PAGE_URL },
      mainEntity: faqEntities,
    },
  ],
}

export default function BusinessPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingPage />
    </>
  )
}
