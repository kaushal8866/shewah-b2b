// Single source of truth for every word and number on the public landing
// page. Keep components dumb and edit copy here — no need to touch JSX
// for a typo fix or a stat refresh.

export const BRAND = {
  name: 'Shewah',
  tagline: 'Diamond jewellery, the way Indian retailers actually want it.',
  primaryColor: '#1E3A5F',
  whatsappE164: '919662266360',   // operator-editable; used for the floating WA button
  contactEmail: 'care@shewah.co',
}

export const HERO = {
  eyebrow: 'For independent jewellers & growing chains',
  headline: 'Stock the diamond pieces your customers ask for — without the import drama.',
  subhead:
    'Shewah is the back-office your store doesn\'t have. Live catalog, transparent gold + labour costs, real-time order tracking on WhatsApp, and a Ready-to-Ship marketplace when you need a piece tomorrow.',
  primaryCta: 'Request trade access',
  secondaryCta: 'See how it works',
  trustLine: 'No joining fee · No exclusivity · WhatsApp-first onboarding',
}

export const STATS = [
  { value: '100% Solid', label: '18K & 14K Gold Hallmark' },
  { value: 'Certified',  label: 'Natural & Lab-Grown Diamonds' },
  { value: 'Surat',      label: 'Factory partner base' },
  { value: '48h',        label: 'Custom CAD Turnaround' },
]

export const VALUE_PROPS = [
  {
    title: 'A live catalog you can show right at the counter',
    metric: 'Today\'s 24K rate',
    body:
      'Browse hundreds of diamond and gold designs with photos, weights, and a price quoted at TODAY\'s 24K rate. Shortlist on your phone, share with the customer over WhatsApp, place the order in seconds.',
  },
  {
    title: 'Honest pricing, broken down line by line',
    metric: 'Zero hidden fees',
    body:
      'Every quote shows the gold cost (at 24kt-pure rate, the way the trade actually works), the karigar\'s labour, the diamond cost, and our margin. No hidden multipliers, no "billing weight" games.',
  },
  {
    title: 'Custom design without losing a week',
    metric: '48h CAD turnaround',
    body:
      'Send a brief or a reference photo. Our CAD team turns around renders in 48 hours. Approve on WhatsApp, and our factory partner in Surat produces the piece — we QC it and ship it, with a tracking link your customer can open.',
  },
  {
    title: 'Ready-to-Ship for the urgent customer',
    metric: 'Next-day dispatch',
    body:
      'When a customer wants a piece tomorrow, browse cancelled-but-finished inventory and bid for the ones that fit. Pay the agreed price, we ship. No making-time, no excuses.',
  },
  {
    title: 'WhatsApp-native, not yet-another-portal',
    metric: 'Your phone is the dashboard',
    body:
      'Order updates, dispatch alerts, payment reminders, even CAD approvals — all on the WhatsApp number you already use. Your phone is the dashboard.',
  },
  {
    title: 'A partner team that picks up the phone',
    metric: 'A name, not a ticket queue',
    body:
      'You\'re assigned a real human who knows your store, your karigar relationships, your customers\' tastes. Not a ticket queue — a name and a number.',
  },
]

export const HOW_IT_WORKS = [
  {
    step: '01',
    title: 'Tell us about your store',
    body: 'Share your basics on the form below. A partner manager reviews them and gets back to you.',
  },
  {
    step: '02',
    title: 'Get onboarded in a 20-minute call',
    body: 'We understand your customer profile, set your trade pricing, and unlock catalog + Ready-to-Ship access on your phone.',
  },
  {
    step: '03',
    title: 'Place your first order',
    body: 'Pick from the catalog, request a custom CAD, or bid on a Ready-to-Ship piece. Pay an advance, the rest on dispatch.',
  },
  {
    step: '04',
    title: 'Track it on WhatsApp until your customer holds it',
    body: 'Production updates, photos at QC, and a tracking link the moment we hand it to the courier — all on WhatsApp.',
  },
]

export const FAQ = [
  {
    q: 'Is there a joining fee or a monthly subscription?',
    a: 'No. There is no joining fee, no annual fee, no subscription. You pay only for the orders you place, at the trade price quoted upfront.',
  },
  {
    q: 'Do I have to commit to exclusivity or volume?',
    a: 'No. Shewah is non-exclusive — you keep your existing vendors and customer relationships. Order one piece a month or fifty; we don\'t set a floor or a ceiling.',
  },
  {
    q: 'What payment terms do you offer?',
    a: 'Standard terms are a 25% advance to start production, balance on dispatch (we share the tracking number). For Ready-to-Ship pieces, payment is on confirmation. Custom terms can be discussed once you\'ve completed a few orders.',
  },
  {
    q: 'How long do orders take?',
    a: 'The order runs in four steps: brief, CAD approval, production and QC, then dispatch. Dispatch is 7–10 working days for catalogue designs, 14–21 working days end to end for custom CAD orders, and the next working day after payment for Ready-to-Ship pieces. Delivery is a separate step that follows dispatch: the piece leaves us by insured express courier, with a tracking link on WhatsApp.',
  },
  {
    q: 'Where do you ship?',
    a: 'Worldwide. Every order ships free and fully insured by express courier, with a tracking link on WhatsApp and a signature on delivery. Send the destination with your enquiry and we confirm the courier and transit time for it.',
  },
  {
    q: 'What if my customer wants to return or modify a piece?',
    a: 'Manufacturing defects are reworked or replaced free of cost. Customer-driven changes (size, design tweaks) are quoted on a case-by-case basis at our karigar\'s labour rate — no surprise markups.',
  },
  {
    q: 'How do I see prices and place orders day-to-day?',
    a: 'Once onboarded, you log in to a private portal on your phone or laptop. Catalog, your orders, payment ledger, and CAD requests all live there. Notifications come on WhatsApp on the number you sign up with.',
  },
  {
    q: 'I\'m not ready to sign up yet — can I still see the catalog?',
    a: 'Yes. After we speak, we can share a view-only design showcase link. Browse, shortlist, and come back when you\'re ready to order.',
  },
]

// ---------------------------------------------------------------------------
// Testimonials, founder photo, and partner-jeweller logos
// ---------------------------------------------------------------------------
// Real assets have NOT been collected yet. The structure below is wired into
// the landing page so that, once consent + assets are in hand, swapping the
// values here is the only edit required to ship them.
//
// To go live with real data:
//   1. Replace the TESTIMONIALS entries with named quotes (collect written
//      consent first — store the consent record per the link in replit.md).
//      Add `photoUrl` (Cloudinary or /public path) when available; the page
//      falls back to an initials avatar when it's empty.
//   2. Fill FOUNDER.photoUrl with the uploaded headshot URL. The founder
//      block on the page hides itself entirely while photoUrl is empty.
//   3. Add real partners to PARTNER_LOGOS. The trust band hides itself
//      entirely while the array is empty. `logoUrl` is optional — when it's
//      empty an initials chip is rendered instead (matches "initials-only is
//      fine if naming is sensitive" in the brief).
// ---------------------------------------------------------------------------

export type Testimonial = {
  quote: string
  name: string
  location: string
  photoUrl?: string
}

export const TESTIMONIALS: Testimonial[] = [
  // Intentionally empty until real, consented quotes are collected.
  // Example shape (do NOT ship until the quote, name, and consent are real):
  //   { quote: '…', name: 'Firstname Lastname', location: 'City, State',
  //     photoUrl: 'https://res.cloudinary.com/…/headshot.jpg' },
]

export type Founder = {
  name: string
  title: string
  note: string
  photoUrl: string
}

export const FOUNDER: Founder = {
  name: '',
  title: '',
  note: '',
  // Empty until a real headshot is uploaded to Cloudinary (or /public).
  // While empty, the founder block on the landing page is not rendered.
  photoUrl: '',
}

export type PartnerLogo = {
  // Display name (or initials, if the partner asked to stay anonymous).
  name: string
  city: string
  // Optional logo image. When empty, an initials chip is rendered.
  logoUrl?: string
}

export const PARTNER_LOGOS: PartnerLogo[] = [
  // Intentionally empty until real partner names + cities are collected.
  // Aim for 6–10 entries. Example shape:
  //   { name: 'Partner Jeweller', city: 'Jaipur, Rajasthan',
  //     logoUrl: 'https://res.cloudinary.com/…/partner.png' },
]

export const PARTNER_BAND = {
  eyebrow: 'Partner jewellers',
  heading: 'Independent stores already selling Shewah pieces.',
}

export const VOLUME_OPTIONS = [
  { value: '',       label: 'Select your monthly volume' },
  { value: '<5',     label: 'Under 5 pieces / month' },
  { value: '5-20',   label: '5–20 pieces / month' },
  { value: '20-50',  label: '20–50 pieces / month' },
  { value: '50+',    label: '50+ pieces / month' },
]

export const NAV = {
  links: [
    { href: '#what-you-get', label: 'What you get' },
    { href: '#how-it-works', label: 'How it works' },
    { href: '#faq',          label: 'FAQ' },
  ],
  partnerSignIn: 'Partner sign in',
  whatsappCta:   'Chat on WhatsApp',
}

export const FORM_PANEL = {
  title: 'Get trade access',
  subtitle: 'A partner manager reviews your request and gets back to you.',
}

export const SECTIONS = {
  whatYouGet: {
    eyebrow: 'What you get',
    heading: 'A complete back-office for the diamond side of your store.',
    body:
      'No new software to learn. No setup fee. No exclusivity. Just the catalog, the tooling and the team you wish your existing manufacturer had.',
  },
  howItWorks: {
    eyebrow: 'How it works',
    heading: 'From hello to your first order in a week.',
  },
  socialProof: {
    heading: 'Trusted by independent jewellers',
  },
  faq: {
    eyebrow: 'FAQ',
    heading: 'Questions retailers usually ask first.',
  },
}

export const FINAL_CTA = {
  heading: `Ready to add the ${BRAND.name} catalog to your store?`,
  body: 'Tell us a bit about your store and a partner manager will get back to you.',
}

export const FOOTER = {
  blurb:
    'Made-to-order diamond jewellery for independent jewellers and trade buyers, produced with our factory partner in Surat.',
  contactHeading: 'Get in touch',
  partnerHeading: 'Already a partner?',
  partnerLinkLabel: 'Sign in to your portal →',
  whatsappLabel: 'WhatsApp',
  copyright: (year: number) => `© ${year} ${BRAND.name}. All rights reserved.`,
}

export const MOBILE_BAR = {
  primaryCta: 'Request trade access',
  whatsappAria: 'Chat on WhatsApp',
}

export const WHATSAPP_INTRO_MESSAGE =
  'Hi Shewah, I run a jewellery store and would like to learn more about partnering.'

export const SEO = {
  title: 'Shewah — Made-to-order diamond jewellery for jewellers and trade buyers',
  description:
    'Shewah makes diamond jewellery to order for independent jewellers and trade buyers, produced with its factory partner in Surat. No joining fee, no minimum order, quotes on WhatsApp.',
  ogImageAlt: 'Shewah — made-to-order diamond jewellery for jewellers and trade buyers',
}

// ---------------------------------------------------------------------------
// Straight answers for trade buyers (AEO)
// ---------------------------------------------------------------------------
// Always-visible prose, written as direct answers to the questions a jeweller
// or trade buyer actually types. These render on the page and feed the
// FAQPage structured data in app/business/page.tsx, so keep every sentence
// literally true: an answer engine will quote it verbatim.
//
// Facts here come from what the business publishes elsewhere on this page and
// from what the owner has confirmed. Do not add capacity, certification,
// customer or shipping claims without his confirmation.

export type TradeAnswer = { q: string; a: string }

export const TRADE_ANSWERS: TradeAnswer[] = [
  {
    q: 'Who does Shewah sell to?',
    a: 'Shewah supplies independent jewellers, retail stores and trade buyers. It sells made-to-order diamond jewellery at trade prices quoted privately for each job; no prices are published on this page.',
  },
  {
    q: 'Does Shewah manufacture its own jewellery?',
    a: 'No. Shewah is not a manufacturer. It designs each piece, places the order with its factory partner in Surat, Gujarat, and then handles quality checks and dispatch. Working through the factory rather than owning one is what keeps the trade price down.',
  },
  {
    q: 'Is there a minimum order or a joining fee?',
    a: 'There is no joining fee, no subscription, no exclusivity clause and no volume floor. A jeweller can start with a single piece, and order as few or as many as they like after that.',
  },
  {
    q: 'How long does a made-to-order piece take?',
    a: 'Shewah publishes 7 to 10 working days for catalogue designs and 14 to 21 working days end to end for custom CAD orders, which covers CAD approval, production and quality check. Ready-to-ship pieces dispatch the next working day after payment.',
  },
  {
    q: 'Can I order a custom design?',
    a: 'Yes. Send a sketch, a reference photo or a CAD brief. Shewah produces CAD renders for approval, then has the piece made to that approved design. Custom work covers rings, tennis bracelets and necklaces, studs, pendants and sets, in lab-grown or natural diamonds.',
  },
  {
    q: 'What stones and metals does Shewah work in?',
    a: 'Lab-grown diamonds are the core range, with natural diamonds available on request. Pieces are made in solid 18K or 14K gold.',
  },
  {
    q: 'How do I see prices?',
    a: 'Trade prices are shown in the Trade Portal once your access is approved. For a piece that is not in the catalogue, send the design, SKU or reference photo on WhatsApp and Shewah replies with a quote that breaks out the gold cost, the labour, the diamond cost and the margin, so a jeweller can compare it against another supplier line by line.',
  },
  {
    q: 'How do I open a trade account?',
    a: 'Submit the trade access form on this page with your store name, city and a contact number, or message Shewah on WhatsApp at +91 96622 66360. A partner manager reviews the request and gets back to you.',
  },
]

/**
 * The three things a trade buyer asks first, answered above the enquiry form.
 * Deliberately no figures, no timeframe and no hint of self-serve signup: the
 * account is created by a partner manager after the request is reviewed.
 */
export const TRADE_ESSENTIALS = {
  items: [
    {
      label: 'Prices',
      body: 'Trade prices are shown in the Trade Portal once your access is approved. Send a design, SKU or photo and we quote that piece in writing.',
    },
    {
      label: 'Ordering',
      body: 'Request access with the form, a partner manager reviews it and sets up your account, then you order in the portal by picking the piece, the gold karat and the quantity.',
    },
    {
      label: 'Diamonds',
      body: 'Lab-grown and made to order, so you order the shape and size you need rather than what happens to be held. Natural stones on request.',
    },
  ],
}

export const TRADE_ANSWERS_SECTION = {
  eyebrow: 'Trade questions',
  heading: 'What a jeweller asks before the first order.',
  body:
    'Short, direct answers about how Shewah works with the trade. Anything specific to your store or your customer, send on WhatsApp and you will get a written answer.',
}
