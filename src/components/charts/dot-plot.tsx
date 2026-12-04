import type { CSSProperties } from 'react'
import { cn } from '@/lib/cn'

export type DotRow = { key: string; label: string; a: number | null; b: number | null; aText: string; bText: string; note?: string }

type DotPlotProps = {
  rows: DotRow[]
  ariaLabel: string
  a: { label: string }
  b: { label: string }
  /** Tick labels along the bottom, from zero to the maximum. */
  ticks: { at: number; label: string }[]
  max: number
  className?: string
}

const DOT = 'ring-card absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2'

/**
 * A dumbbell per row: two dots on one scale joined by a line, so the gap
 * between two venues reads as a length. The lower value is the brighter number.
 * A value past `max` is pinned to the end of the scale and drawn hollow.
 */
export function DotPlot({ rows, ariaLabel, a, b, ticks, max, className }: DotPlotProps) {
  const pos = (v: number) => `${Math.min(100, Math.max(0, (v / (max || 1)) * 100))}%`
  return (
    <div className={cn('grid grid-cols-[auto_1fr_auto] gap-x-3 sm:gap-x-4', className)}>
      <span />
      <span />
      <span aria-hidden="true" className="mb-1 flex items-center gap-2 sm:gap-3">
        <span className="flex w-9 justify-end sm:w-12">
          <span className="bg-accent-400 size-2 rounded-full" />
        </span>
        <span className="flex w-9 justify-end sm:w-12">
          <span className="bg-peri-400 size-2 rounded-full" />
        </span>
      </span>
      <ul aria-label={ariaLabel} className="col-span-3 grid grid-cols-subgrid">
        {rows.map((row, k) => {
          const lo = row.a != null && row.b != null ? Math.min(row.a, row.b) : null
          const hi = row.a != null && row.b != null ? Math.max(row.a, row.b) : null
          const aWins = row.a != null && (row.b == null || row.a <= row.b)
          const bWins = row.b != null && (row.a == null || row.b <= row.a)
          return (
            <li key={row.key} className="border-line col-span-3 grid h-10 grid-cols-subgrid items-center border-b last:border-b-0">
              <span className="text-ink text-sm font-medium">{row.label}</span>
              <div aria-hidden="true" className="relative h-full">
                {ticks.map((t) => (
                  <span key={t.at} className="bg-line absolute inset-y-0 w-px" style={{ left: pos(t.at) }} />
                ))}
                <div className="draw-fade absolute inset-0" style={{ '--n': k * 40 } as CSSProperties}>
                  {lo != null && hi != null ? (
                    <span className="bg-grey-500 absolute top-1/2 h-0.5 -translate-y-1/2 rounded-full" style={{ left: pos(lo), width: `calc(${pos(hi)} - ${pos(lo)})` }} />
                  ) : null}
                  {row.b != null ? (
                    <span className={cn(DOT, row.b > max ? 'border-peri-400 bg-card border-2' : 'bg-peri-400')} style={{ left: pos(row.b) }} />
                  ) : null}
                  {row.a != null ? (
                    <span className={cn(DOT, row.a > max ? 'border-accent-400 bg-card border-2' : 'bg-accent-400')} style={{ left: pos(row.a) }} />
                  ) : null}
                </div>
              </div>
              <span className="num flex items-center gap-2 text-xs sm:gap-3">
                <span className="sr-only">{a.label}</span>
                <span className={cn('w-9 text-right sm:w-12', aWins ? 'text-ink font-semibold' : 'text-ink-3')}>{row.aText}</span>
                <span className="sr-only">{b.label}</span>
                <span className={cn('w-9 text-right sm:w-12', bWins ? 'text-ink font-semibold' : 'text-ink-3')}>{row.bText}</span>
              </span>
            </li>
          )
        })}
      </ul>
      <span />
      <div aria-hidden="true" className="num text-ink-3 relative mt-2 h-4 text-xs">
        {ticks.map((t, k) => (
          <span
            key={t.at}
            className={cn(
              'absolute whitespace-nowrap',
              k === ticks.length - 1 ? '-translate-x-full sm:-translate-x-1/2' : '-translate-x-1/2',
              // On a phone the label before the last would run into the unit, so it goes. Past four labels, every other one goes.
              (ticks.length > 4 ? (ticks.length - 1 - k) % 2 === 1 : ticks.length === 4 && k === 2) && 'max-sm:hidden',
            )}
            style={{ left: pos(t.at) }}
          >
            {t.label}
          </span>
        ))}
      </div>
      <span />
    </div>
  )
}
