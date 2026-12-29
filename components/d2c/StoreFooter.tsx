'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { ShieldCheck } from 'lucide-react'
import { DEFAULT_NON_EMPTY_CATEGORIES } from '@/lib/categories'

export default function StoreFooter() {
  const [collections, setCollections] = useState(DEFAULT_NON_EMPTY_CATEGORIES)

  useEffect(() => {
    let cancelled = false
    async function loadCategories() {
      try {
        const res = await fetch('/api/d2c/categories')
        if (!res.ok) return
        const data = await res.json()
        if (!cancelled && Array.isArray(data.categories)) {
          const nonEmpties = data.categories.filter((c: any) => c.key !== 'all' && c.count > 0)
          if (nonEmpties.length > 0) {
            setCollections(nonEmpties)
          }
        }
      } catch {
        // Safe fallback already active
      }
    }
    loadCategories()
    return () => { cancelled = true }
  }, [])

  return (
    <footer className="bg-[#051F34] text-[#F6F4F2] border-t border-[#E3DBD4]/20 pt-20 pb-14">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 lg:px-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 pb-16 border-b border-white/10">
          {/* Col 1: Brand & Atelier */}
          <div className="lg:col-span-2 space-y-4">
            <Link href="/" className="inline-block">
              <span className="font-serif text-2xl tracking-[0.2em] font-normal text-white block">
                SHEWAH
              </span>
              <span className="text-[9px] uppercase tracking-[0.3em] text-[#CB9274] block mt-0.5 font-sans font-medium">
                High Jewellery
              </span>
            </Link>
            <p className="text-xs text-stone-300 max-w-sm leading-relaxed font-normal">
              Handcrafted in solid 18K gold and set with certified diamonds.
              Every creation is made individually to order, pairing clean architectural design with dedicated craftsmanship.
            </p>
            <div className="pt-2 flex items-center gap-2.5 text-xs text-[#CB9274]">
              <ShieldCheck className="w-4 h-4 stroke-[1.5]" />
              <span className="tracking-wide">Made to Order • Certified Diamonds</span>
            </div>
            <div className="pt-2 text-[11px] text-stone-400 space-y-0.5 font-light leading-relaxed">
              <p>Atelier Shewah • Second Floor, Harikrishna Kato, Sadhna Society Rd, Mini Bazar, Laxman Nagar, Varachha, Surat, Gujarat 395006, India</p>
              <p>Client Care: <a href="mailto:care@shewah.co" className="hover:text-white underline">care@shewah.co</a> • <a href="https://wa.me/919662266360" target="_blank" rel="noopener noreferrer" className="hover:text-white underline">+91 96622 66360</a></p>
            </div>
          </div>

          {/* Col 2: High Jewellery */}
          <div className="space-y-3">
            <h4 className="font-sans text-[11px] uppercase tracking-[0.16em] font-semibold text-[#CB9274]">
              Collections
            </h4>
            <ul className="space-y-2.5 text-xs text-stone-300">
              {collections.map((c: any) => (
                <li key={c.slug || c.key}>
                  <Link href={`/jewellery?category=${c.slug || c.key}`} className="hover:text-white transition-colors tracking-wide">
                    {c.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/bespoke" className="hover:text-white transition-colors tracking-wide">
                  Bespoke Commissions
                </Link>
              </li>
              <li>
                <Link href="/diamonds" className="hover:text-white transition-colors tracking-wide">
                  Diamond Guide
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-white transition-colors tracking-wide">
                  The Journal
                </Link>
              </li>
            </ul>
          </div>

          {/* Col 3: Client Care & Policies */}
          <div className="space-y-3">
            <h4 className="font-sans text-[11px] uppercase tracking-[0.16em] font-semibold text-[#CB9274]">
              Client Care
            </h4>
            <ul className="space-y-2.5 text-xs text-stone-300">
              <li>
                <Link href="/contact" className="hover:text-white transition-colors tracking-wide">
                  Contact & Concierge
                </Link>
              </li>
              <li>
                <Link href="/consultation" className="hover:text-white transition-colors tracking-wide">
                  Book Consultation
                </Link>
              </li>
              <li>
                <Link href="/ring-size-guide" className="hover:text-white transition-colors tracking-wide">
                  Ring Size Guide & Sizer
                </Link>
              </li>
              <li>
                <Link href="/shipping" className="hover:text-white transition-colors tracking-wide">
                  Shipping & Delivery
                </Link>
              </li>
              <li>
                <Link href="/returns" className="hover:text-white transition-colors tracking-wide">
                  14-Day Return Policy
                </Link>
              </li>
              <li>
                <Link href="/care" className="hover:text-white transition-colors tracking-wide">
                  Jewellery Care
                </Link>
              </li>
            </ul>
          </div>

        </div>

        {/* Bottom Bar: Copyright & Discrete Trade Access */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-stone-400">
          <p>© {new Date().getFullYear()} SHEWAH High Jewellery. All rights reserved.</p>
          <div className="flex items-center gap-4 text-[11px]">
            <Link href="/privacy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <span className="text-white/20 select-none">•</span>
            <Link href="/terms" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
            <span className="text-white/20 select-none">•</span>
            <Link href="/business" className="hover:text-[#CB9274] transition-colors tracking-widest uppercase font-medium">
              Trade / B2B Portal
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
