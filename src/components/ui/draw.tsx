'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

type State = 'pending' | 'run' | 'done'

/**
 * Runs a chart's draw-in once, the first time it scrolls into view. After that
 * the chart never animates again, so changing the range or a refresh is instant.
 */
export function Draw({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  const [state, setState] = useState<State>('pending')

  useEffect(() => {
    const el = ref.current
    if (!el) return
    // The page took too long to start and is already showing its charts (see the root layout): leave them drawn.
    if (!('js' in document.documentElement.dataset)) {
      setState('done')
      return
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return
        setState('run')
        io.disconnect()
      },
      { threshold: 0.12 },
    )
    io.observe(el)
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (state !== 'run') return
    // The longest draw: 60 bars at 9ms apart, each 520ms.
    const id = setTimeout(() => setState('done'), 1200)
    return () => clearTimeout(id)
  }, [state])

  return (
    <div ref={ref} data-draw={state} className={cn('min-w-0', className)}>
      {children}
    </div>
  )
}
