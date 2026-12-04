import type { CSSProperties } from 'react'
import { cn } from '@/lib/cn'
import { pct, sharesOf } from '@/lib/format'

export type Segment = { key: string; label: string; value: number; dot: string }

type CategoryBarProps = {
  segments: Segment[]
  ariaLabel: string
  size?: 'sm' | 'md'
  className?: string
}

/** One whole split into parts. Widths are proportional; a 2px gap separates the parts. */
export function CategoryBar({ segments, ariaLabel, size = 'sm', className }: CategoryBarProps) {
  const parts = segments.filter((s) => s.value > 0)
  // Whole percents that add up to 100, as in the legends beside the bar.
  const shares = sharesOf(parts.map((s) => s.value))
  const summary = parts.map((s, k) => `${s.label} ${pct(shares[k], 0)}`).join(', ')
  return (
    <div
      role="img"
      aria-label={`${ariaLabel}: ${summary}`}
      className={cn('relative flex w-full gap-0.5', size === 'sm' ? 'h-1.5' : 'h-3', className)}
    >
      {/* The empty track, until the parts draw in. */}
      <span aria-hidden="true" className="ghost-mark held bg-grey-900 absolute inset-0 rounded-xs" />
      {parts.map((s, k) => (
        <span
          key={s.key}
          title={`${s.label}: ${pct(shares[k], 0)}`}
          style={{ flexGrow: s.value, '--n': k * 60 } as CSSProperties}
          className={cn('draw-fade min-w-0.5 basis-0', size === 'sm' ? 'rounded-xs' : 'rounded-xs', s.dot)}
        />
      ))}
    </div>
  )
}
