'use client'

import * as Tooltip from '@radix-ui/react-tooltip'
import { Info } from 'lucide-react'
import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

/** A short explanation on hover or focus. Wraps any trigger; with no children it shows an info icon. */
export function Hint({ text, children, className }: { text: string; children?: ReactNode; className?: string }) {
  return (
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        {children ?? (
          <button
            type="button"
            aria-label={text}
            className={cn('hit text-ink-3 hover:text-ink z-[1] inline-flex size-4 items-center justify-center rounded-full transition-colors duration-150', className)}
          >
            <Info aria-hidden="true" className="size-3.5" />
          </button>
        )}
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content sideOffset={6} collisionPadding={12} className="hint surface-pop text-ink z-50 max-w-64 px-3 py-2 text-sm">
          {text}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  )
}
