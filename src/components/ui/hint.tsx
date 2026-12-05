'use client'

import * as Tooltip from '@radix-ui/react-tooltip'
import { Info } from 'lucide-react'
import { useEffect, useReducer, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

/**
 * A short explanation on hover, on focus, or on a tap. Wraps any trigger; with no children it shows an info icon.
 *
 * Radix tooltips ignore touch, so a tap is handled here: it opens the hint, and a
 * second tap, a tap elsewhere or a scroll closes it. Radix closes an open hint on
 * pointer-down, before the click arrives, so what the tap does is decided by the
 * state at pointer-down. A wrapped trigger keeps its own click: a sortable column
 * header sorts and shows its hint on the same tap.
 *
 * `text` can be a function, for a hint that depends on the time: it is worked out when the hint
 * opens and again every 30 s while it stays open.
 */
export function Hint({ text, children, className }: { text: string | (() => string); children?: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false)
  const tap = useRef({ touch: false, wasOpen: false })
  const [, refresh] = useReducer((n: number) => n + 1, 0)
  const live = typeof text === 'function'
  useEffect(() => {
    if (!open || !live) return
    const id = setInterval(refresh, 30_000)
    return () => clearInterval(id)
  }, [open, live])
  const label = typeof text === 'function' ? text() : text

  return (
    <Tooltip.Root open={open} onOpenChange={setOpen}>
      <Tooltip.Trigger
        asChild
        onPointerDown={(event) => {
          tap.current = { touch: event.pointerType === 'touch', wasOpen: open }
        }}
        onClick={(event) => {
          if (!tap.current.touch) return
          tap.current.touch = false
          // Stops Radix closing the hint on click; the trigger's own handler has already run.
          event.preventDefault()
          setOpen(!tap.current.wasOpen)
        }}
      >
        {children ?? (
          <button
            type="button"
            aria-label={label}
            className={cn('hit text-ink-3 hover:text-ink z-[1] inline-flex size-4 items-center justify-center rounded-full transition-colors duration-150', className)}
          >
            <Info aria-hidden="true" className="size-3.5" />
          </button>
        )}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content sideOffset={8} collisionPadding={12} className="hint surface-pop text-ink z-50 max-w-64 px-3 py-2 text-sm">
          {label}
          <Tooltip.Arrow width={12} height={6} className="fill-pop" />
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
