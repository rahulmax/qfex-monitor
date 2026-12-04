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
    <div className="flex min-w-0 items-center gap-2">
      <div className="relative h-2 min-w-0.5" style={{ width: `calc(${share * 100}% - ${share * 4.5}rem)` }}>
        <div className="draw-w absolute inset-0 flex items-center justify-end" style={{ '--n': k * 40 } as CSSProperties}>
          <span className={cn('absolute inset-0 rounded-xs', tone === 'accent' ? 'bg-accent-400/45' : 'bg-peri-400/45')} />
          <span className={cn('relative h-3 w-0.5 shrink-0 rounded-full', tone === 'accent' ? 'bg-accent-400' : 'bg-peri-400')} />
        </div>
      </div>
      <span className={cn('num shrink-0 text-sm', tone === 'accent' ? 'text-ink font-semibold' : 'text-ink-2 font-medium')}>{text}</span>
    </div>
  )
}

/**
 * Two capped bars per row on one shared scale. Each bar is named at its start
 * and valued at its end, so a row reads without a legend. Hairlines separate the rows.
 */
export function PairedBars({ rows, ariaLabel, a, b, className }: PairedBarsProps) {
  const max = Math.max(...rows.flatMap((r) => [r.a ?? 0, r.b ?? 0]), 0)
  return (
    <ul aria-label={ariaLabel} className={cn('divide-line flex flex-col divide-y', className)}>
      {rows.map((row, k) => (
        <li key={row.key} className="grid grid-cols-[3.75rem_1fr] items-center gap-x-3 py-3 first:pt-0 last:pb-0">
          <span className="text-ink text-sm font-semibold">{row.label}</span>
          <div className="min-w-0">
            <span className="sr-only">
              {a.label}: {row.aText}. {b.label}: {row.bText}.
            </span>
            <div aria-hidden="true" className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1">
              <span className="text-ink-3 text-xs">{a.label}</span>
              <Bar share={max && row.a ? row.a / max : 0} text={row.aText} tone="accent" k={k} />
              <span className="text-ink-3 text-xs">{b.label}</span>
              <Bar share={max && row.b ? row.b / max : 0} text={row.bText} tone="peri" k={k} />
            </div>
          </div>
        </li>
      ))}
    </ul>
  )
}
