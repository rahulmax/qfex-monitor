'use client'

import * as Tooltip from '@radix-ui/react-tooltip'
import { createContext, useContext, useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import { calendar as t } from '@/content/copy'
import { cn } from '@/lib/cn'
import { daysBetween } from '@/lib/format'

const plural = (n: number, unit: { one: string; many: string }) => `${n} ${n === 1 ? unit.one : unit.many}`

/**
 * How long until an event, in the largest units that read at a glance: minutes, hours,
 * days and hours, or weeks and days. An event with a date and no time counts whole days.
 */
function untilText(at: string | null, date: string, now: Date): string {
  const u = t.until
  if (!at) {
    const days = daysBetween(now.toISOString().slice(0, 10), date)
    if (days < 0) return u.past.replace('{span}', plural(-days, u.day))
    return days === 0 ? u.today : days === 1 ? u.tomorrow : u.in.replace('{span}', plural(days, u.day))
  }
  const mins = Math.round((Date.parse(at) - now.getTime()) / 60_000)
  const abs = Math.abs(mins)
  const hours = Math.floor(abs / 60)
  const days = Math.floor(hours / 24)
  const weeks = Math.floor(days / 7)
  const span =
    abs < 60
      ? plural(Math.max(1, abs), u.minute)
      : hours < 24
        ? plural(hours, u.hour)
        : days < 7
          ? [plural(days, u.day), hours % 24 ? plural(hours % 24, u.hour) : null].filter(Boolean).join(', ')
          : [plural(weeks, u.week), days % 7 ? plural(days % 7, u.day) : null].filter(Boolean).join(', ')
  return (mins < 0 ? u.past : u.in).replace('{span}', span)
}

/** The same wait as the other hints (`Tooltip.Provider`), and none when moving from one row to the next. */
const DELAY_MS = 250
const SKIP_MS = 500
let lastClosed = 0

const InRow = createContext(false)

/**
 * An event row that says how long until the event, from the reader's clock, on hover, focus or a
 * tap anywhere on the row. The hint points at the row's `CountdownAnchor`, the date, not the middle
 * of the row. Worked out when it opens and every 30 s while it stays open.
 */
export function CountdownRow({
  at,
  date,
  className,
  children,
}: {
  at: string | null
  date: string
  className?: string
  children: ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [pop, setPop] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // What a tap does is decided by the state at pointer-down: a press outside the hint closes it first.
  const tap = useRef({ touch: false, wasOpen: false })
  const [, refresh] = useReducer((n: number) => n + 1, 0)

  useEffect(() => {
    if (!open) return
    const id = setInterval(refresh, 30_000)
    // A scroll closes it, as with the other hints.
    const close = () => setOpen(false)
    window.addEventListener('scroll', close, { passive: true, capture: true })
    return () => {
      clearInterval(id)
      window.removeEventListener('scroll', close, { capture: true })
    }
  }, [open])
  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])

  const show = (delayed: boolean) => {
    if (timer.current) clearTimeout(timer.current)
    if (!delayed || Date.now() - lastClosed < SKIP_MS) {
      setPop(false)
      setOpen(true)
      return
    }
    timer.current = setTimeout(() => {
      setPop(true)
      setOpen(true)
    }, DELAY_MS)
  }
  const hide = () => {
    if (timer.current) clearTimeout(timer.current)
    if (open) lastClosed = Date.now()
    setOpen(false)
  }

  return (
    <Tooltip.Root open={open}>
      <li
        tabIndex={0}
        className={className}
        onPointerDown={(e) => {
          tap.current = { touch: e.pointerType === 'touch', wasOpen: open }
        }}
        onPointerEnter={(e) => e.pointerType === 'mouse' && show(true)}
        onPointerLeave={(e) => e.pointerType === 'mouse' && hide()}
        onFocus={() => !tap.current.touch && show(false)}
        onBlur={hide}
        onKeyDown={(e) => e.key === 'Escape' && hide()}
        // A tap opens the hint; a second tap closes it.
        onClick={() => {
          if (!tap.current.touch) return
          if (tap.current.wasOpen) hide()
          else show(false)
        }}
      >
        <InRow.Provider value>{children}</InRow.Provider>
      </li>
      <Tooltip.Portal>
        <Tooltip.Content
          side="top"
          sideOffset={8}
          collisionPadding={12}
          data-pop={pop || undefined}
          onPointerDownOutside={hide}
          className="hint surface-pop text-ink z-50 max-w-64 px-3 py-2 text-sm"
        >
          {open ? untilText(at, date, new Date()) : null}
          <Tooltip.Arrow width={12} height={6} className="fill-pop" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}

/** What the row's hint points at. Outside a `CountdownRow` it is a plain span. */
export function CountdownAnchor({ className, children }: { className?: string; children: ReactNode }) {
  const inRow = useContext(InRow)
  if (!inRow) return <span className={className}>{children}</span>
  return (
    <Tooltip.Trigger asChild>
      {/* Only an anchor: the row is what is focused and hovered, and the open state is the row's. */}
      <span className={cn(className)}>{children}</span>
    </Tooltip.Trigger>
  )
}
