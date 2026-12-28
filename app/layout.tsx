import './globals.css'
import type { Metadata } from 'next'
import SessionProvider from '@/components/SessionProvider'
import { CartProvider } from '@/components/d2c/CartContext'
import { WishlistProvider } from '@/lib/wishlistStore'
import AppShell from '@/components/AppShell'
import AnalyticsTags from '@/components/AnalyticsTags'
export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://shewah.co'),
  title: {
    default: 'SHEWAH | High Jewellery Atelier & Certified Diamonds',
    template: '%s | SHEWAH',
  },
  description: 'Handcrafted fine jewellery made to order in solid 18K gold and certified diamonds.',
  openGraph: {
    title: 'SHEWAH | High Jewellery Atelier & Certified Diamonds',
    description: 'Handcrafted fine jewellery made to order in solid 18K gold and certified diamonds.',
    url: 'https://shewah.co',
    siteName: 'SHEWAH',
    locale: 'en_US',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SHEWAH | High Jewellery Atelier & Certified Diamonds',
    description: 'Handcrafted fine jewellery made to order in solid 18K gold and certified diamonds.',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        {/* Preconnect and load verified Bijoux typography: Sorts Mill Goudy (headings) & Montserrat (body) */}
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Montserrat:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=Playfair+Display:ital,wght@0,400;0,500;0,600;1,400&family=Plus+Jakarta+Sans:wght@300;400;500;600&family=Sorts+Mill+Goudy:ital@0;1&display=swap"
          rel="stylesheet"
        />
        <AnalyticsTags slot="head" />
      </head>
      <body>
        <AnalyticsTags slot="body" />

        <SessionProvider>
          <CartProvider>
            <WishlistProvider>
              <AppShell>
                {children}
              </AppShell>
            </WishlistProvider>
          </CartProvider>
        </SessionProvider>
      </body>
    </html>
  )
}
