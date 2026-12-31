import { Sparkles } from 'lucide-react'

const WORKSPACES = [
  { id: 'copilot', name: 'Founder Copilot', desc: 'Ask questions about your own orders, invoices, quotes, enquiries and partners', icon: Sparkles, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
]

export default function AuroraHubPage() {
  return (
    <div className="p-4 lg:p-8 bg-stone-950 min-h-screen text-stone-100 font-sans">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-stone-900 via-stone-800 to-stone-900 rounded-3xl p-6 lg:p-8 border border-stone-800 shadow-2xl mb-8 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono mb-3">
            <Sparkles className="w-3.5 h-3.5" /> AURORA
          </div>
          <h1 className="text-2xl lg:text-4xl font-serif font-bold text-white tracking-tight">
            Shewah Intelligence Engine
          </h1>
          <p className="text-stone-400 text-sm mt-2 max-w-2xl leading-relaxed">
            The Founder Copilot answers from your own records &mdash; orders, invoices, quotes, enquiries and partners. Open it with the Copilot button at the bottom right of any admin screen.
          </p>
        </div>
      </div>

      {/* Workspaces Grid */}
      <div className="mb-6">
        <h2 className="text-lg font-semibold text-white mb-1 flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-amber-400" /> Intelligence Workspaces
        </h2>
        <p className="text-xs text-stone-400 mb-4">
          Master admin only.
        </p>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {WORKSPACES.map(ws => {
            const Icon = ws.icon
            return (
              <div
                key={ws.id}
                className="bg-stone-900 hover:bg-stone-800 p-5 rounded-2xl border border-stone-800 hover:border-stone-700 transition-all group flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className={`p-2.5 rounded-xl ${ws.bg} border`}>
                      <Icon className={`w-5 h-5 ${ws.color}`} />
                    </div>
                  </div>
                  <h3 className="text-base font-semibold text-white group-hover:text-amber-300 transition-colors">
                    {ws.name}
                  </h3>
                  <p className="text-xs text-stone-400 mt-1 leading-relaxed">
                    {ws.desc}
                  </p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
