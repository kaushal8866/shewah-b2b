import { TRADE_ANSWERS, TRADE_ANSWERS_SECTION } from '@/lib/landingCopy'

/**
 * Straight answers for trade buyers.
 *
 * Always visible, never collapsed: these sentences are what an answer engine
 * (and a buyer skimming the page) can quote directly. The same array feeds the
 * FAQPage structured data in app/business/page.tsx, so the markup and the
 * visible copy can never drift apart.
 */
export default function TradeAnswers() {
  return (
    <section id="trade-answers" className="py-20 md:py-24 px-6 bg-slate-50 border-y border-slate-200">
      <div className="max-w-4xl mx-auto">
        <div className="mb-10 md:mb-12">
          <p className="text-xs uppercase tracking-[0.18em] text-stone-800 font-semibold mb-3">
            {TRADE_ANSWERS_SECTION.eyebrow}
          </p>
          <h2 className="text-3xl md:text-4xl font-serif leading-tight">
            {TRADE_ANSWERS_SECTION.heading}
          </h2>
          <p className="mt-4 text-slate-600 leading-relaxed max-w-2xl">
            {TRADE_ANSWERS_SECTION.body}
          </p>
        </div>

        <dl className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          {TRADE_ANSWERS.map((item) => (
            <div key={item.q}>
              <dt className="font-medium text-base md:text-lg text-slate-900 mb-2">{item.q}</dt>
              <dd className="text-slate-600 leading-relaxed text-sm md:text-base">{item.a}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  )
}
