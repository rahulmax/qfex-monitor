'use client'

import { Activity, BookOpen, ChartCandlestick, Clock3, LayoutGrid, Menu, Radar, Scale, Trophy, X, type LucideIcon } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { nav, site, type NavKey } from '@/content/copy'
import { cn } from '@/lib/cn'
import { AsOf } from './as-of'
import { Brand } from './brand'

const ICONS: Record<NavKey, LucideIcon> = {
  overview: LayoutGrid,
  hours: Clock3,
  compare: Scale,
  markets: ChartCandlestick,
  live: Activity,
  events: Radar,
  leaderboard: Trophy,
  method: BookOpen,
}

/**
 * The foot of the sidebar and the phone sheet: the data time, the disclaimer, a plain link to the
 * exchange and the credit, all at 10px so they stay out of the way. No referral link.
 */
export function SideFoot({ asOf }: { asOf?: string }) {
  return (
    <div className="text-ink-3 text-2xs flex flex-col gap-2 px-3">
      {asOf ? <AsOf at={asOf} stacked small /> : null}
      <p>{site.disclaimer}</p>
      <FootLink {...site.exchange} />
      <FootLink {...site.builtBy} />
    </div>
  )
}

function FootLink({ label, name, href }: { label: string; name: string; href: string }) {
  return (
    <p>
      {label}{' '}
      <a
        href={href}
        target="_blank"
        rel="noopener"
        className="hit text-ink-2 hover:text-ink underline decoration-grey-600 underline-offset-2 transition-colors duration-150"
      >
        {name}
      </a>
    </p>
  )
}

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

function isActive(pathname: string, href: string) {
  return href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`)
}

/** The page list. A raised fill slides to the current page; it never animates on first paint. No accent bar: the fill, the ink text and the accent icon mark the page. */
export function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  const ref = useRef<HTMLElement>(null)
  const [y, setY] = useState<number | null>(null)
  const [slide, setSlide] = useState(false)
  const measured = useRef(false)

  const measure = useCallback((animate: boolean) => {
    const el = ref.current
    if (!el) return
    if (el.offsetParent === null) {
      measured.current = false
      return
    }
    const current = el.querySelector<HTMLElement>('[aria-current="page"]')
    setSlide(animate && measured.current)
    setY(current ? current.offsetTop : null)
    measured.current = true
  }, [])

  // Slide only when the page changes while the list is on screen.
  useIsoLayoutEffect(() => {
    measure(true)
  }, [pathname, measure])

  // A resize, or the mobile sheet opening, places the marker at once.
  useEffect(() => {
    const el = ref.current
    if (!el) return
    let width = el.offsetWidth
    const observer = new ResizeObserver(() => {
      if (el.offsetWidth === width && measured.current) return
      width = el.offsetWidth
      measure(false)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [measure])

  return (
    <nav ref={ref} aria-label={site.menuTitle} data-ready={y != null} className="group/nav relative flex flex-col gap-6">
      <span
        aria-hidden="true"
        className={cn(
          'surface-raised pointer-events-none absolute inset-x-0 top-0 h-9 rounded-lg',
          slide && 'transition-transform duration-200 ease-out motion-reduce:transition-none',
          y == null && 'hidden',
        )}
        style={y == null ? undefined : { transform: `translateY(${y}px)` }}
      />
      {nav.groups.map((group) => (
        <div key={group.key} className="flex flex-col">
          {group.label ? <p className="label-caps text-ink-3 mb-2 px-3">{group.label}</p> : null}
          <ul className="flex flex-col">
            {group.items.map((item) => {
              const Icon = ICONS[item.key]
              const active = isActive(pathname, item.href)
              return (
                <li key={item.key}>
                  <Link
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    onClick={onNavigate}
                    className={cn(
                      'pressable hit flex h-9 items-center gap-3 rounded-lg px-3',
                      'text-base font-medium transition-colors duration-150',
                      active
                        ? 'text-ink group-data-[ready=false]/nav:bg-raised'
                        : 'text-ink-2 hover:text-ink hover:bg-grey-850',
                    )}
                  >
                    <Icon
                      aria-hidden="true"
                      strokeWidth={1.75}
                      className={cn('size-4 shrink-0 transition-colors duration-150', active ? 'text-accent-400 halo' : 'text-ink-3')}
                    />
                    {item.label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

/** Small screens: a top bar, and the page list in a sheet that slides from the left. */
export function MobileNav() {
  const dialog = useRef<HTMLDialogElement>(null)
  const pathname = usePathname()
  const items: readonly { key: string; href: string; label: string }[] = nav.groups.flatMap((g) => [...g.items])
  const current = items.find((item) => isActive(pathname, item.href))

  useEffect(() => {
    dialog.current?.close()
  }, [pathname])

  return (
    <>
      <header className="bg-page/90 sticky top-0 z-30 flex h-14 items-center justify-between gap-4 px-4 backdrop-blur-md lg:hidden">
        <Link href="/" className="pressable hit rounded-md">
          <Brand />
        </Link>
        <div className="flex items-center gap-3">
          {current && current.href !== '/' ? <span className="text-ink-2 text-sm font-medium">{current.label}</span> : null}
          <button
            type="button"
            aria-label={site.openMenu}
            onClick={() => dialog.current?.showModal()}
            className="surface-raised pressable hit glow text-ink-2 hover:text-ink flex size-9 items-center justify-center rounded-lg transition-colors duration-150"
          >
            <Menu aria-hidden="true" className="size-4" />
          </button>
        </div>
      </header>
      <dialog
        ref={dialog}
        aria-label={site.menuTitle}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close()
        }}
        className="sheet bg-sunken text-ink shadow-e4 fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-72 max-w-full overflow-y-auto p-0"
      >
        <div className="flex min-h-full flex-col gap-8 p-4">
          <div className="flex h-9 items-center justify-between pl-3">
            <Brand />
            <button
              type="button"
              aria-label={site.closeMenu}
              onClick={() => dialog.current?.close()}
              className="pressable hit text-ink-2 hover:text-ink flex size-9 items-center justify-center rounded-lg transition-colors duration-150"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          </div>
          <NavList onNavigate={() => dialog.current?.close()} />
          <div className="mt-auto">
            <SideFoot />
          </div>
        </div>
      </dialog>
    </>
  )
}
