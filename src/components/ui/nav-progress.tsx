'use client'

import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'

/** A wait shorter than this is not worth a loader. */
const SHOW_AFTER_MS = 150
/** If the page never arrives (the click did not navigate after all), stop. */
const GIVE_UP_MS = 12_000
/** Time for the bar to reach the end and fade. */
const CLEAR_MS = 420

/**
 * A thin accent bar across the top while the next page is on its way. Pages
 * are prerendered and prefetched, so most moves finish inside 150 ms and the
 * bar never shows. It starts on a click on an internal link to another page and
 * finishes when the path changes. Only transform and opacity move; the state is
 * a data attribute, so nothing re-renders.
 */
export function NavProgress() {
  const pathname = usePathname()
  const ref = useRef<HTMLDivElement>(null)
  const timers = useRef<{ show?: number; stop?: number }>({})

  useEffect(() => {
    const t = timers.current
    const onClick = (e: MouseEvent) => {
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const link = e.target instanceof Element ? e.target.closest('a[href]') : null
      if (!(link instanceof HTMLAnchorElement) || link.target === '_blank' || link.hasAttribute('download')) return
      if (link.origin !== window.location.origin || link.pathname === window.location.pathname) return
      window.clearTimeout(t.show)
      window.clearTimeout(t.stop)
      t.show = window.setTimeout(() => {
        if (ref.current) ref.current.dataset.state = 'loading'
        t.stop = window.setTimeout(() => {
          if (ref.current) ref.current.dataset.state = 'idle'
        }, GIVE_UP_MS)
      }, SHOW_AFTER_MS)
    }
    // Capture phase: by the time a click bubbles to the document, the router has already taken it.
    document.addEventListener('click', onClick, true)
    return () => {
      document.removeEventListener('click', onClick, true)
      window.clearTimeout(t.show)
      window.clearTimeout(t.stop)
    }
  }, [])

  // The path changed: the page is here.
  useEffect(() => {
    const t = timers.current
    const el = ref.current
    window.clearTimeout(t.show)
    window.clearTimeout(t.stop)
    if (!el || el.dataset.state !== 'loading') return
    el.dataset.state = 'done'
    t.stop = window.setTimeout(() => {
      el.dataset.state = 'idle'
    }, CLEAR_MS)
  }, [pathname])

  return (
    <div ref={ref} aria-hidden="true" data-state="idle" className="nav-progress">
      <span />
    </div>
  )
}
