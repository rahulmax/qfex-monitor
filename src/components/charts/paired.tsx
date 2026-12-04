import type { CSSProperties } from 'react'
import { cn } from '@/lib/cn'

export type PairRow = { key: string; label: string; a: number | null; b: number | null; aText: string; bText: string }

type PairedBarsProps = {
  rows: PairRow[]
  ariaLabel: string
  a: { label: string }
  b: { label: string }
  className?: string
}

function Bar({ share, text, tone, k }: { share: number; text: string; tone: 'accent' | 'peri'; k: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="relative h-1.5 min-w-0.5" style={{ width: `calc(${share * 100}% - ${share * 4.5}rem)` }}>
        <div className="draw-w absolute inset-0 flex items-center justify-end" style={{ '--n': k * 40 } as CSSProperties}>
          <span className={cn('absolute inset-0 rounded-xs', 'bg-linear-to-r', tone === 'accent' ? 'from-accent-400/15 to-accent-400/55' : 'from-peri-400/15 to-peri-400/55')} />
          <span className={cn('relative h-2.5 w-0.5 shrink-0 rounded-full', tone === 'accent' ? 'bg-accent-400' : 'bg-peri-400')} />
        </div>
      </div>
      <span className={cn('num shrink-0 text-xs', tone === 'accent' ? 'text-ink font-semibold' : 'text-ink-2')}>{text}</span>
    </div>
  )
}

/**
 * Two capped bars per row on one shared scale, the value printed at the end
 * of each bar. For comparing the same thing on two venues.
 */
export function PairedBars({ rows, ariaLabel, a, b, className }: PairedBarsProps) {
  const max = Math.max(...rows.flatMap((r) => [r.a ?? 0, r.b ?? 0]), 0)
  return (
    <ul aria-label={ariaLabel} className={cn('flex flex-col gap-4', className)}>
      {rows.map((row, k) => (
        <li key={row.key} className="grid grid-cols-[3.5rem_1fr] items-center gap-x-3">
          <span className="text-ink text-sm font-medium">{row.label}</span>
          <div className="flex min-w-0 flex-col gap-1">
            <span className="sr-only">
              {a.label}: {row.aText}. {b.label}: {row.bText}.
            </span>
            <div aria-hidden="true" className="flex flex-col gap-1">
              <Bar share={max && row.a ? row.a / max : 0} text={row.aText} tone="accent" k={k} />
              <Bar share={max && row.b ? row.b / max : 0} text={row.bText} tone="peri" k={k} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
