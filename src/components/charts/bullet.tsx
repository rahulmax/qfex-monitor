import type { CSSProperties } from 'react'
import { cn } from '@/lib/cn'

type BulletProps = {
  /** The measure: a capped bar from zero. */
  value: number
  /** The yardstick: a vertical line. */
  target: number | null
  /** A dot inside the range. */
  median: number | null
  /** The band behind the bar, e.g. the middle half of markets. */
  range: [number, number] | null
  ticks: { at: number; label: string }[]
  min: number
  max: number
  ariaLabel: string
  className?: string
}

/**
 * A bullet graph: one measure as a capped bar, a yardstick as a line, and the
 * spread of the population as a band behind them. All on one scale.
 */
export function Bullet({ value, target, median, range, ticks, min, max, ariaLabel, className }: BulletProps) {
  const span = max - min || 1
  const pos = (v: number) => `${Math.min(100, Math.max(0, ((v - min) / span) * 100))}%`
  const lo = Math.min(0, value)
  const hi = Math.max(0, value)
  const zero = Math.max(0, ticks.findIndex((t) => t.at === 0))
  return (
    <div role="img" aria-label={ariaLabel} className={cn('flex flex-col', className)}>
      <div className="relative h-16">
        {ticks.map((t) => (
          <span key={t.at} className={cn('absolute inset-y-0 w-px', t.at === 0 ? 'bg-line-strong' : 'bg-line')} style={{ left: pos(t.at) }} />
        ))}
        {range ? (
          <span
            className="draw-fade bg-grey-700 absolute inset-y-3 rounded-sm"
            style={{ left: pos(range[0]), width: `calc(${pos(range[1])} - ${pos(range[0])})` }}
          />
        ) : null}
        <span className="absolute top-1/2 h-3 -translate-y-1/2" style={{ left: pos(lo), width: `calc(${pos(hi)} - ${pos(lo)})` }}>
          <span className="draw-w absolute inset-0 flex" style={{ '--n': 120, justifyContent: value < 0 ? 'flex-start' : 'flex-end' } as CSSProperties}>
            <span className={cn('from-accent-400/15 to-accent-400/55 absolute inset-0 rounded-xs', value < 0 ? 'bg-linear-to-l' : 'bg-linear-to-r')} />
            <span className="bg-accent-400 relative -my-1 w-0.5 rounded-full" />
          </span>
        </span>
        {median != null ? (
          <span
            className="draw-fade bg-grey-50 ring-card absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2"
            style={{ left: pos(median), '--n': 360 } as CSSProperties}
          />
        ) : null}
        {target != null ? (
          <span className="draw-fade bg-peri-400 absolute inset-y-1 w-0.5 -translate-x-1/2 rounded-full" style={{ left: pos(target), '--n': 240 } as CSSProperties} />
        ) : null}
      </div>
      <div aria-hidden="true" className="num text-ink-3 relative mt-2 h-4 text-2xs">
        {ticks.map((t, k) => (
          <span
            key={t.at}
            className={cn(
              'absolute whitespace-nowrap',
              k === 0 ? '' : k === ticks.length - 1 ? '-translate-x-full' : '-translate-x-1/2',
              // On a phone every other label goes, counted from zero so zero always stays.
              ticks.length > 6 && Math.abs(k - zero) % 2 === 1 && 'max-sm:hidden',
            )}
            style={{ left: pos(t.at) }}
          >
            {t.label}
          </span>
        ))}
      </div>
    </div>
  )
}
