'use client'

import * as Tooltip from '@radix-ui/react-tooltip'
import { usePathname } from 'next/navigation'
import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react'
import { NavProgress } from './nav-progress'

/** Long enough for the first page's staggered entrance and settling figures to finish. */
const ENTRANCE_MS = 1600

/**
 * The entrance plays once, on the first page a visitor loads. Flags on the
 * root element tell the stylesheet what has already happened: `data-live` once
 * the page has started (see the root layout), `data-loaded` once that entrance
 * is over, `data-nav` once they have moved to another page. After that, pages
 * fade in as one and charts arrive drawn.
 */
function useMotionFlags() {
  const pathname = usePathname()
  const first = useRef(pathname)

  useEffect(() => {
    document.documentElement.dataset.live = ''
    const id = setTimeout(() => {
      document.documentElement.dataset.loaded = ''
    }, ENTRANCE_MS)
    return () => clearTimeout(id)
  }, [])

  // A layout effect, so the flags are in place before the new page first paints.
  useLayoutEffect(() => {
    if (pathname === first.current) return
    document.documentElement.dataset.loaded = ''
    document.documentElement.dataset.nav = ''
  }, [pathname])
}

export function Providers({ children }: { children: ReactNode }) {
  useMotionFlags()
  return (
    <Tooltip.Provider delayDuration={250} skipDelayDuration={500}>
      <NavProgress />
      {children}
    </Tooltip.Provider>
  )
}
