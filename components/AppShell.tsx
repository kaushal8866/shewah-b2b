'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import { cn } from '@/lib/utils'
import { canAccessModule, type ModuleId } from '@/lib/authz'
import {
  LayoutDashboard, Users, ShoppingBag, Package,
  TrendingUp, Pen, Map, BarChart2, Settings, Diamond,
  Factory, Store, Menu, X, LogOut, ChevronDown, ChevronRight, Coins, BookUser, MessageSquare, Boxes,
  Heart, Inbox as InboxIcon, FileText, Wallet, Layers, Sparkles
} from 'lucide-react'
import { useEffect, useState } from 'react'
import FounderCopilotFloating from '@/components/aurora/FounderCopilotFloating'

const navSections = [
  {
    title: 'Core',
    items: [
      { href: '/dashboard',       icon: LayoutDashboard, label: 'Dashboard',     module: 'dashboard'     },
    ]
  },
  {
    title: 'Sales & CRM',
    items: [
      { href: '/partners',        icon: Users,           label: 'Partners',      module: 'partners'      },
      { href: '/resellers',       icon: Store,           label: 'Resellers',     module: 'resellers'     },
      { href: '/customers',       icon: Heart,           label: 'Customers',     module: 'customers'     },
      { href: '/enquiries',       icon: InboxIcon,       label: 'Enquiries',     module: 'enquiries'     },
      { href: '/quotes',          icon: FileText,        label: 'Quotes',        module: 'orders'        },
      { href: '/diamond-asks',    icon: Diamond,         label: 'Diamond Asks',  module: 'diamond_procurement' },
    ]
  },
  {
    title: 'Fulfillment & Mfg',
    items: [
      { href: '/orders',          icon: ShoppingBag,     label: 'Orders',        module: 'orders'        },
      { href: '/invoices',        icon: FileText,        label: 'Invoices',      module: 'orders'        },
      { href: '/order-change-requests', icon: MessageSquare, label: 'Change Requests', module: 'orders'  },
      { href: '/cad-requests',    icon: Pen,             label: 'CAD Requests',  module: 'cad_requests'  },
      { href: '/cad-partners',    icon: BookUser,        label: 'CAD Partners',  module: 'cad_partners'  },
      { href: '/manufacturing',   icon: Factory,         label: 'Manufacturing', module: 'manufacturing' },
      { href: '/ready-to-ship',   icon: Package,         label: 'Ready to Ship', module: 'manufacturing' },
      { href: '/circuits',        icon: Map,             label: 'Circuits',      module: 'circuits'      },
    ]
  },
  {
    title: 'Inventory & Rates',
    items: [
      { href: '/catalog',         icon: Package,         label: 'Catalog',       module: 'catalog'       },
      { href: '/catalog/categories', icon: Layers,       label: 'Categories',    module: 'catalog'       },
      { href: '/gold-rates',      icon: TrendingUp,      label: 'Gold Rates',    module: 'gold_rates'    },
      { href: '/stock',           icon: Boxes,           label: 'Stock',         module: 'vendors'       },
      { href: '/diamonds/catalog', icon: Diamond,        label: 'Diamonds',      module: 'vendors'       },
      { href: '/configurator/stone-prices', icon: Diamond,        label: 'Stone Prices', module: 'vendors', masterOnly: true },
      { href: '/vendors',         icon: Store,           label: 'Vendors',       module: 'vendors'       },
      { href: '/purchase-lots',   icon: Layers,          label: 'Purchase Lots', module: 'gold_rates'    },
    ]
  },
  {
    title: 'Finance & Analytics',
    items: [
      { href: '/analytics',       icon: BarChart2,       label: 'Analytics',     module: 'analytics'     },
      { href: '/profitability',   icon: Coins,           label: 'Profitability', module: 'profitability' },
      { href: '/cash',            icon: Wallet,          label: 'Cash Book',     module: 'cash'          },
      { href: '/cash/pnl',        icon: BarChart2,       label: 'P&L Statement', module: 'cash', masterOnly: true },
    ]
  },
  {
    title: 'Intelligence Operating System',
    items: [
      { href: '/aurora',          icon: Sparkles,        label: 'AURORA Intelligence', module: 'aurora' },
    ]
  },
  {
    title: 'System',
    items: [
      { href: '/settings',        icon: Settings,        label: 'Settings',      module: 'settings'      },
      { href: '/admin/blog',      icon: FileText,        label: 'Editorial Blog', module: 'blog'         },
    ]
  }
]

const bottomNav = [
  { href: '/dashboard',     icon: LayoutDashboard, short: 'Home',     module: 'dashboard'     },
  { href: '/partners',      icon: Users,           short: 'Partners', module: 'partners'      },
  { href: '/orders',        icon: ShoppingBag,     short: 'Orders',   module: 'orders'        },
  { href: '/manufacturing', icon: Factory,         short: 'Mfg',      module: 'manufacturing' },
  { href: '/gold-rates',    icon: TrendingUp,      short: 'Gold',     module: 'gold_rates'    },
]

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const { data: session, status } = useSession()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const [pendingChangeRequests, setPendingChangeRequests] = useState<number>(0)
  const [newLeadCount, setNewLeadCount] = useState<number>(0)
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({
    'System': true // Collapse settings by default
  })

  const toggleSection = (title: string) => {
    setCollapsedSections(prev => ({ ...prev, [title]: !prev[title] }))
  }

  useEffect(() => {
    if (!session) return
    const role = session.user?.role
    if (role !== 'master' && role !== 'sub') return
    let cancelled = false
    async function load() {
      try {
        const r = await fetch('/api/order-change-requests?status=pending')
        if (!r.ok) return
        const d = await r.json()
        if (!cancelled) setPendingChangeRequests((d.requests || []).length)
      } catch {}
      // New-lead count for the Partners nav badge — silently 0 if the
      // partner_signups table isn't migrated yet.
      try {
        const r2 = await fetch('/api/db', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            table: 'partner_signups',
            op: 'select',
            select: 'id',
            filters: [{ type: 'eq', col: 'status', val: 'new' }],
            count: 'exact',
            head: true,
          }),
        })
        if (!r2.ok) return
        const d = await r2.json()
        if (!cancelled) setNewLeadCount(typeof d?.count === 'number' ? d.count : 0)
      } catch {}
    }
    load()
    const t = setInterval(load, 60000)
    return () => { cancelled = true; clearInterval(t) }
  }, [session, pathname])

  const isPublic =
    pathname === '/' ||
    pathname === '/login' ||
    pathname.startsWith('/partner-signup') ||
    pathname.startsWith('/consultation') ||
    pathname.startsWith('/bespoke') ||
    pathname.startsWith('/thank-you') ||
    pathname.startsWith('/apply') ||
    pathname.startsWith('/setup') ||
    pathname.startsWith('/showcase') ||
    pathname.startsWith('/track') ||
    pathname.startsWith('/portal') ||
    pathname.startsWith('/c/') ||
    pathname.startsWith('/q/') ||
    pathname.startsWith('/r/') ||
    pathname.startsWith('/accept-invite/') ||
    pathname.startsWith('/cad-share/') ||
    pathname.startsWith('/jewellery') ||
    pathname.startsWith('/collections') ||
    pathname.startsWith('/cart') ||
    pathname.startsWith('/checkout') ||
    pathname.startsWith('/order-confirmation') ||
    pathname.startsWith('/business') ||
    pathname.startsWith('/learn') ||
    pathname.startsWith('/cuts') ||
    pathname.startsWith('/about') ||
    pathname.startsWith('/craftsmanship') ||
    pathname.startsWith('/diamonds') ||
    pathname.startsWith('/shipping') ||
    pathname.startsWith('/returns') ||
    pathname.startsWith('/warranty') ||
    pathname.startsWith('/care') ||
    pathname.startsWith('/contact') ||
    pathname.startsWith('/privacy') ||
    pathname.startsWith('/terms') ||
    pathname.startsWith('/wishlist') ||
    pathname.startsWith('/ring-size-guide') ||
    pathname.startsWith('/pages') ||
    pathname.startsWith('/blog') ||
    pathname.startsWith('/editorial') ||
    pathname.startsWith('/m/') ||
    pathname.startsWith('/frames') ||
    pathname.startsWith('/shared-design')

  // Client-side authentication guard for private admin pages
  useEffect(() => {
    if (status === 'unauthenticated' && !isPublic) {
      router.replace(`/login?callbackUrl=${encodeURIComponent(pathname)}`)
    }
  }, [status, isPublic, router, pathname])

  if (isPublic) return <>{children}</>

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-stone-900 flex flex-col items-center justify-center">
        <div className="w-10 h-10 rounded-xl bg-stone-800 flex items-center justify-center mb-3">
          <Diamond className="w-5 h-5 text-white animate-pulse" />
        </div>
        <p className="text-xs font-mono text-white/60 uppercase tracking-widest">Verifying Authorization...</p>
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return null
  }

  const role = session?.user?.role || 'sub'
  const permissions = session?.user?.permissions || []

  // Nav visibility resolves through the same authority the middleware and the
  // /api/db proxy use, so a link is shown if and only if the server would
  // actually serve it. This used to be a local re-implementation that
  // disagreed with lib/modules.ts on several routes.
  function hasAccess(module: string): boolean {
    if (!session) return false
    return canAccessModule({ role, permissions }, module as ModuleId)
  }

  const visibleSections = navSections.map(sec => ({
    title: sec.title,
    items: sec.items.filter(item => hasAccess(item.module) && (!('masterOnly' in item && item.masterOnly) || role === 'master'))
  })).filter(sec => sec.items.length > 0)
  const visibleBottom = bottomNav.filter(item => hasAccess(item.module))

  async function handleLogout() {
    await signOut({ callbackUrl: '/login' })
  }

  const displayName = session?.user?.displayName || session?.user?.name || session?.user?.username || '...'
  const initials = displayName.split(' ').map((w: string) => w[0]).join('').toUpperCase().slice(0, 2)

  return (
    <div className="flex h-screen overflow-hidden">

      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-56 bg-stone-900 flex-col shrink-0">
        <div className="px-5 py-5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-stone-800 flex items-center justify-center">
              <Diamond className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="text-white font-semibold text-sm leading-none">Shewah</p>
              <p className="text-white/40 text-xs mt-0.5">B2B Admin</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleSections.map(sec => {
            const isCollapsed = collapsedSections[sec.title]
            return (
              <div key={sec.title} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => toggleSection(sec.title)}
                  className="w-full flex items-center justify-between px-3 py-2 text-[10px] font-bold text-white/30 hover:text-white/60 uppercase tracking-wider text-left transition-colors mt-3 first:mt-0"
                >
                  <span>{sec.title}</span>
                  {isCollapsed ? <ChevronRight className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </button>

                {!isCollapsed && sec.items.map(({ href, icon: Icon, label }) => {
                  const active = pathname === href || (href !== '/' && pathname.startsWith(href))
                  const badge =
                    href === '/order-change-requests' && pendingChangeRequests > 0 ? pendingChangeRequests :
                    href === '/partners'              && newLeadCount > 0          ? newLeadCount          : 0
                  return (
                    <Link key={href} href={href}
                      className={cn(
                        'flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors',
                        active ? 'bg-white/10 text-white font-medium ring-1 ring-white/15' : 'text-white/60 hover:text-white hover:bg-white/5'
                      )}>
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="flex-1">{label}</span>
                      {badge > 0 && (
                        <span className="text-[10px] font-semibold bg-amber-400 text-stone-900 px-1.5 py-0.5 leading-none min-w-[18px] text-center">
                          {badge > 99 ? '99+' : badge}
                        </span>
                      )}
                    </Link>
                  )
                })}
              </div>
            )
          })}
        </nav>

        {/* User section */}
        <div className="px-3 py-3 bg-black/15">
          <div className="relative">
            <button
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg hover:bg-white/8 transition-colors text-left">
              <div className="w-7 h-7 rounded-full bg-stone-800/20 border border-stone-800/30 flex items-center justify-center shrink-0">
                <span className="text-stone-800 text-xs font-semibold">{initials}</span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-xs font-medium truncate">{displayName}</p>
                <p className="text-white/30 text-[10px] capitalize">{role === 'master' ? 'Master admin' : 'Staff'}</p>
              </div>
              <ChevronDown className={cn('w-3 h-3 text-white/30 shrink-0 transition-transform', userMenuOpen && 'rotate-180')} />
            </button>
            {userMenuOpen && (
              <div className="absolute bottom-full left-0 right-0 mb-1 bg-stone-800 border border-white/10 rounded-xl p-1 z-50">
                {role === 'master' && (
                  <Link href="/settings" onClick={() => setUserMenuOpen(false)}
                    className="flex items-center gap-2 px-3 py-2.5 text-sm text-white/60 hover:text-white hover:bg-white/8 rounded-lg">
                    <Settings className="w-4 h-4" /> Manage users
                  </Link>
                )}
                <button onClick={handleLogout}
                  className="w-full flex items-center gap-2 px-3 py-2.5 text-sm text-red-400/80 hover:text-red-400 hover:bg-red-500/10 rounded-lg">
                  <LogOut className="w-4 h-4" /> Sign out
                </button>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile full menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-50 bg-stone-900 flex flex-col">
          <div className="flex items-center justify-between px-5 py-4">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-stone-800 flex items-center justify-center">
                <Diamond className="w-4 h-4 text-white" />
              </div>
              <p className="text-white font-semibold text-sm">Shewah</p>
            </div>
            <button onClick={() => setMobileMenuOpen(false)} className="text-white/60 hover:text-white p-2">
              <X className="w-5 h-5" />
            </button>
          </div>

          <nav className="flex-1 px-4 py-4 space-y-2 overflow-y-auto">
            {visibleSections.map(sec => {
              const isCollapsed = collapsedSections[sec.title]
              return (
                <div key={sec.title} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleSection(sec.title)}
                    className="w-full flex items-center justify-between px-4 py-2 text-xs font-bold text-white/30 hover:text-white/60 uppercase tracking-wider text-left transition-colors mt-3 first:mt-0"
                  >
                    <span>{sec.title}</span>
                    {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>

                  {!isCollapsed && sec.items.map(({ href, icon: Icon, label }) => {
                    const active = pathname === href || (href !== '/' && pathname.startsWith(href))
                    const badge =
                      href === '/order-change-requests' && pendingChangeRequests > 0 ? pendingChangeRequests :
                      href === '/partners'              && newLeadCount > 0          ? newLeadCount          : 0
                    return (
                      <Link key={href} href={href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          'flex items-center gap-3 px-4 py-3.5 rounded-xl text-base transition-colors',
                          active ? 'bg-white/10 text-white font-medium ring-1 ring-white/15' : 'text-white/60'
                        )}>
                        <Icon className="w-5 h-5 shrink-0" />
                        <span className="flex-1">{label}</span>
                        {badge > 0 && (
                          <span className="text-xs font-semibold bg-amber-400 text-stone-900 px-2 py-0.5 leading-none min-w-[20px] text-center">
                            {badge > 99 ? '99+' : badge}
                          </span>
                        )}
                      </Link>
                    )
                  })}
                </div>
              )
            })}
          </nav>

          <div className="px-4 py-4 bg-black/15 space-y-2">
            <div className="flex items-center gap-3 px-3 py-2">
              <div className="w-9 h-9 rounded-full bg-stone-800/20 border border-stone-800/30 flex items-center justify-center">
                <span className="text-stone-800 text-sm font-semibold">{initials}</span>
              </div>
              <div>
                <p className="text-white text-sm font-medium">{displayName}</p>
                <p className="text-white/30 text-xs capitalize">{role === 'master' ? 'Master admin' : 'Staff'}</p>
              </div>
            </div>
            <button onClick={handleLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm text-red-400/80 hover:bg-red-500/10">
              <LogOut className="w-5 h-5" /> Sign out
            </button>
          </div>
        </div>
      )}

      {/* Main content */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Mobile header */}
        <header className="lg:hidden flex items-center justify-between px-4 py-3 bg-stone-900 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-stone-800 flex items-center justify-center">
              <Diamond className="w-3.5 h-3.5 text-white" />
            </div>
            <p className="text-white font-semibold text-sm">Shewah Admin</p>
          </div>
          <button onClick={() => setMobileMenuOpen(true)} className="text-white/70 p-1">
            <Menu className="w-5 h-5" />
          </button>
        </header>

        <main className="flex-1 overflow-y-auto bg-surface-base pb-20 lg:pb-0">
          {children}
        </main>

        {/* Mobile bottom nav — glass */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 bg-white/85 backdrop-blur-md flex z-40 safe-area-pb shadow-[0_-1px_24px_rgba(30,58,95,0.06)]">
          {visibleBottom.map(({ href, icon: Icon, short }) => {
            const active = pathname === href || (href !== '/' && pathname.startsWith(href))
            return (
              <Link key={href} href={href}
                className={cn(
                  'flex-1 flex flex-col items-center gap-0.5 py-2 text-xs transition-colors',
                  active ? 'text-stone-800' : 'text-stone-400'
                )}>
                <Icon className={cn('w-5 h-5', active && 'stroke-[2.5]')} />
                <span className="text-[10px] leading-none">{short}</span>
              </Link>
            )
          })}
          <button onClick={() => setMobileMenuOpen(true)}
            className="flex-1 flex flex-col items-center gap-0.5 py-2 text-xs text-stone-400">
            <Menu className="w-5 h-5" />
            <span className="text-[10px] leading-none">More</span>
          </button>
        </nav>
      </div>

      {/* Global Founder Copilot AI Assistant */}
      <FounderCopilotFloating />
    </div>
  )
}
