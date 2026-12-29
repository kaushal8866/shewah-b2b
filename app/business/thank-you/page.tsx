import { Metadata } from 'next'
import Link from 'next/link'
import { ArrowLeft, CheckCircle2 } from 'lucide-react'

export const metadata: Metadata = {
  title: 'Trade Enquiry Received | Shewah Business',
  description: 'Your trade enquiry has reached the Shewah atelier.',
  robots: { index: false, follow: false },
}

export default function BusinessThankYouPage() {
  return (
    <div className="min-h-screen bg-stone-900 text-stone-100 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-2xl mx-auto space-y-8">
        <Link
          href="/business"
          className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-amber-500 hover:text-amber-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Business Overview</span>
        </Link>

        <div className="bg-stone-800 border border-stone-700 rounded-2xl p-6 sm:p-8 shadow-2xl">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-6 h-6 mt-0.5 shrink-0 text-emerald-500" />
            <div>
              <span className="text-xs uppercase tracking-[0.25em] text-amber-500 font-mono">
                Enquiry received
              </span>
              <h1 className="font-serif text-2xl sm:text-3xl text-white font-normal mt-1">
                Your trade enquiry is with us
              </h1>
              <p className="text-sm text-stone-400 mt-3">
                A partner manager will contact you on the number or email you gave, so there is nothing else to do now.
              </p>
            </div>
          </div>

          <div className="mt-6 border-t border-stone-700 pt-5">
            <h2 className="text-xs uppercase tracking-[0.2em] text-stone-400 font-mono">What happens next</h2>
            <ol className="mt-3 space-y-2 text-sm text-stone-300 list-decimal pl-5">
              <li>
                A partner manager reads your enquiry and confirms what you need - wholesale, CAD development,
                diamond replenishment or white-label.
              </li>
              <li>You get trade pricing and terms for your market.</li>
              <li>If it is a fit, we open your trade account and you can order through the Trade Portal.</li>
            </ol>
          </div>

          <div className="mt-6 border-t border-stone-700 pt-5">
            <p className="text-xs text-stone-400">
              Anything to add, or need us sooner? Email{' '}
              <a href="mailto:care@shewah.co" className="text-amber-500 underline hover:text-amber-400">
                care@shewah.co
              </a>{' '}
              or WhatsApp{' '}
              <a
                href="https://wa.me/919662266360"
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber-500 underline hover:text-amber-400"
              >
                +91 96622 66360
              </a>
              .
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
