import type { CSSProperties } from 'react'
import { cn } from '@/lib/cn'

export type Bin = {
  key: string
  count: number
  tone: 'accent' | 'peri' | 'coral' | 'steel'
  label: string
  /** For a bin that is a single value, not a range: its label, centred under the bar. */
  tick?: string
}

type HistogramProps = {
  bins: Bin[]
  /** Labels for the edges between bins: one fewer than the bins. An empty label leaves that edge bare. */
  edges: string[]
  ariaLabel: string
  /** On wide screens, grow past the fixed height to fill the card. */
  fill?: boolean
  className?: string
}

const TONE = {
  accent: { body: 'bg-linear-to-t from-accent-400/28 to-accent-400/70', cap: 'bg-accent-400' },
  peri: { body: 'bg-linear-to-t from-peri-400/28 to-peri-400/70', cap: 'bg-peri-400' },
  coral: { body: 'bg-linear-to-t from-coral-400/28 to-coral-400/70', cap: 'bg-coral-400' },
  steel: { body: 'bg-linear-to-t from-grey-400/28 to-grey-400/70', cap: 'bg-grey-300' },
} as const

/**
 * A histogram with the count on every bar and the band edges labelled between
 * bars, so the axis reads as a number line and nothing needs a y-axis.
 */
export function Histogram({ bins, edges, ariaLabel, fill = false, className }: HistogramProps) {
  const max = Math.max(...bins.map((b) => b.count), 1)
  // On a phone, many edges collide: keep every other one, counted out from zero.
  const crowded = edges.filter(Boolean).length > 6
  const zero = edges.findIndex((e) => /^0(\D|$)/.test(e))
  const anchor = zero === -1 ? 0 : zero
  return (
    <div role="img" aria-label={ariaLabel} className={cn('flex flex-col', fill && 'xl:flex-1', className)}>
      {/* The columns stretch to the row, so the bars keep their share of the height when the row grows. */}
      <div
        className={cn(
          'border-line-strong grid h-56 auto-cols-fr grid-flow-col gap-1 border-b sm:gap-2',
          fill && 'xl:h-auto xl:min-h-56 xl:flex-1',
        )}
      >
        {bins.map((bin, k) => (
          <div
            key={bin.key}
            title={`${bin.label}: ${bin.count}`}
            className="flex min-w-0 flex-col items-center justify-end gap-2"
          >
            <span
              className={cn('num draw-fade text-sm font-semibold', bin.count ? 'text-ink' : 'text-ink-4')}
              style={{ '--n': 200 + k * 50 } as CSSProperties}
            >
              {bin.count}
            </span>
            <div
              className="draw-y relative w-full max-w-16"
              style={{ height: `${(bin.count / max) * 82}%`, '--n': k * 50 } as CSSProperties}
            >
              {bin.count ? (
                <>
                  <span className={cn('absolute inset-0 rounded-t-xs', TONE[bin.tone].body)} />
                  <span className={cn('absolute inset-x-0 top-0 h-0.5', TONE[bin.tone].cap)} />
                </>
              ) : null}
            </div>
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="num text-ink-3 relative mt-2 h-4 text-xs">
        {bins.map((bin, k) =>
          bin.tick ? (
            <span
              key={bin.key}
              className="absolute -translate-x-1/2 whitespace-nowrap"
              style={{ left: `${((k + 0.5) / bins.length) * 100}%` }}
            >
              {bin.tick}
            </span>
          ) : null,
        )}
        {edges.map((edge, k) => (
          <span
            key={`${k}-${edge}`}
            className={cn(
              'absolute -translate-x-1/2 whitespace-nowrap',
              crowded && Math.abs(k - anchor) % 2 === 1 && 'max-sm:hidden',
            )}
            style={{ left: `${((k + 1) / bins.length) * 100}%` }}
          >
            {edge}
          </span>
        ))}
      </div>
    </div>
  )
}
