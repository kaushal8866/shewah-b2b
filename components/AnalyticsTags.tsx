'use client'

import Script from 'next/script'
import { usePathname } from 'next/navigation'
import ClarityTag from '@/components/ClarityTag'

/**
 * Analytics and marketing tags for the public site, skipped on /editorial routes.
 *
 * This decision used to live in the root layout, which read the x-is-editorial request
 * header. Reading a request header in the root layout opts every page on the site into
 * dynamic rendering, so the sitemap, the blog index and all 298 post pages rebuilt on
 * every request. The middleware sets that header only for paths starting with /editorial,
 * so the same test can be made in the browser with usePathname() and the root layout can
 * go back to being static.
 */
export default function AnalyticsTags({ slot }: { slot: 'head' | 'body' }) {
  const pathname = usePathname()
  const isEditorial = Boolean(pathname && pathname.startsWith('/editorial'))

  if (isEditorial) return null

  if (slot === 'body') {
    return (
          /* Google Tag Manager (noscript) */
          <noscript>
            <iframe
              src="https://www.googletagmanager.com/ns.html?id=GTM-TPKRMF93"
              height="0"
              width="0"
              style={{ display: 'none', visibility: 'hidden' }}
            />
          </noscript>
    )
  }

  return (
    <>
            {/* Google Tag Manager - Base Script */}
            <Script
              id="gtm-base"
              strategy="afterInteractive"
              dangerouslySetInnerHTML={{
                __html: `
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-TPKRMF93');
`,
          }}
        />

        {/* Google Tag (gtag.js) - Google Ads AW-18068366696 */}
        <Script
          id="gtag-src"
          strategy="afterInteractive"
          src="https://www.googletagmanager.com/gtag/js?id=AW-18068366696"
        />
        <Script
          id="gtag-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());

  gtag('config', 'AW-18068366696');
`,
          }}
        />

        {/* Pinterest Tag Base Code */}
        <Script
          id="pintrk-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
!function(e){if(!window.pintrk){window.pintrk = function () {
window.pintrk.queue.push(Array.prototype.slice.call(arguments))};var
  n=window.pintrk;n.queue=[],n.version="3.0";var
  t=document.createElement("script");t.async=!0,t.src=e;var
  r=document.getElementsByTagName("script")[0];
  r.parentNode.insertBefore(t,r)}}("https://s.pinimg.com/ct/core.js");
pintrk('load', '2612734305070');
pintrk('page');
`,
          }}
        />
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: 'none' }}
            alt=""
            src="https://ct.pinterest.com/v3/?event=init&tid=2612734305070&noscript=1"
          />
        </noscript>
        {/* Microsoft Clarity Tag: public pages only, see components/ClarityTag.tsx */}
        <ClarityTag />
        {/* Meta Pixel Base Code */}
        <Script
          id="meta-pixel-init"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '1809742277070832');
fbq('track', 'PageView');
`,
          }}
        />
            <noscript>
              <img
                height="1"
                width="1"
                style={{ display: 'none' }}
                alt=""
                src="https://www.facebook.com/tr?id=1809742277070832&ev=PageView&noscript=1"
              />
            </noscript>
          
    </>
  )
}
