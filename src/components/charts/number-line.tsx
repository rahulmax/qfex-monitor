import type { CSSProperties } from 'react'
import { cn } from '@/lib/cn'

type NumberLineProps = {
  /** The headline: a filled dot in the accent. */
  value: number | null
  /** A second figure on the same scale: a white dot. */
  second: number | null
  /** The yardstick: a vertical line. */
  target: number | null
  /** The band behind the marks, e.g. the middle half of markets. */
  range: [number, number] | null
  ticks: { at: number; label: string }[]
  min: number
  max: number
  ariaLabel: string
  className?: string
}

/**
 * One number line: a few figures as marks on a shared scale, with the spread
 * of the population as a band behind them. Each mark has its own shape, so the
 * legend never rests on colour alone.
 */
export function NumberLine({ value, second, target, range, ticks, min, max, ariaLabel, className }: NumberLineProps) {
  const span = max - min || 1
  const pos = (v: number) => `${Math.min(100, Math.max(0, ((v - min) / span) * 100))}%`
  const zero = Math.max(0, ticks.findIndex((t) => t.at === 0))
  return (
    <div role="img" aria-label={ariaLabel} className={cn('flex flex-col', className)}>
      <div className="relative h-14">
        <span className="bg-line-strong absolute inset-x-0 top-1/2 h-px" />
        {ticks.map((t) => (
          <span key={t.at} className={cn('absolute w-px -translate-x-1/2', t.at === 0 ? 'bg-grey-400 inset-y-3' : 'bg-line-strong inset-y-5')} style={{ left: pos(t.at) }} />
        ))}
        {range ? (
          <span className="draw-fade bg-grey-600/70 absolute inset-y-5 rounded-sm" style={{ left: pos(range[0]), width: `calc(${pos(range[1])} - ${pos(range[0])})` }} />
        ) : null}
        {target != null ? (
          <span className="draw-fade bg-grey-300 absolute inset-y-1 w-0.5 -translate-x-1/2 rounded-full" style={{ left: pos(target), '--n': 120 } as CSSProperties} />
        ) : null}
        {second != null ? (
          <span
            className="draw-fade bg-grey-50 ring-card absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2"
            style={{ left: pos(second), '--n': 240 } as CSSProperties}
          />
        ) : null}
        {value != null ? (
          <span
            className="draw-fade bg-accent-400 ring-card absolute top-1/2 size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2"
            style={{ left: pos(value), '--n': 360 } as CSSProperties}
          />
        ) : null}
      </div>
      <div aria-hidden="true" className="num text-ink-3 relative mt-2 h-4 text-xs">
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
