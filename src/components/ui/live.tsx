'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { live as t } from '@/content/copy'
import { useFeedStatus } from '@/lib/live/feed'
import { cn } from '@/lib/cn'

/**
 * Where the live feed stands: a dot and a word. The dot is the accent and breathes while
 * data arrives, and is grey otherwise. Announced politely when it changes.
 */
export function LiveStatus({ className }: { className?: string }) {
  const status = useFeedStatus()
  const on = status === 'live'
  return (
    <span className={cn('text-ink-2 inline-flex items-center gap-2 text-xs whitespace-nowrap', className)} role="status">
      <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', on ? 'bg-accent-400 live-dot' : 'bg-grey-500')} />
      {t.status[status]}
    </span>
  )
}

/**
 * A live figure. When its value moves, its text takes the up or down colour for a moment.
 * The first value and a value that only refreshed do not flash.
 */
export function Tick({ value, children, className }: { value: number | null | undefined; children: ReactNode; className?: string }) {
  const last = useRef(value)
  const [flash, setFlash] = useState<{ dir: 'up' | 'down'; n: number } | null>(null)
  useEffect(() => {
    const before = last.current
    last.current = value
    if (before == null || value == null || before === value) return
    setFlash((f) => ({ dir: value > before ? 'up' : 'down', n: (f?.n ?? 0) + 1 }))
  }, [value])
  return (
    // The key restarts the animation on every move.
    <span key={flash?.n ?? 0} className={cn(flash && (flash.dir === 'up' ? 'tick-up' : 'tick-down'), className)}>
      {children}
    </span>
  )
}
