import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/cn'

const STROKES = {
  accent: 'stroke-accent-400',
  peri: 'stroke-peri-400',
  amber: 'stroke-amber-400',
  sky: 'stroke-sky-400',
  rose: 'stroke-rose-400',
  silver: 'stroke-grey-300',
} as const

export type GaugeColor = keyof typeof STROKES

type GaugeProps = {
  /** 0 to 1. */
  value: number | null
  label: string
  /** What sits in the middle of the ring. */
  children?: ReactNode
  color?: GaugeColor
  size?: 'sm' | 'md' | 'lg'
  /** A second, thin marker on the ring, 0 to 1, e.g. a benchmark. */
  marker?: number | null
  className?: string
}

const R = 52
const C = 2 * Math.PI * R
const SWEEP = 0.75
const ARC = C * SWEEP
const BOX = { sm: 'size-24', md: 'size-36', lg: 'size-48' }
const WIDTH = { sm: 9, md: 7, lg: 6 }

/** A three-quarter ring. The filled arc is the value; ticks mark every quarter. */
export function Gauge({ value, label, children, color = 'accent', size = 'md', marker, className }: GaugeProps) {
  const v = value == null ? 0 : Math.min(1, Math.max(0, value))
  const len = ARC * v
  const w = WIDTH[size]
  const tick = (t: number, long = false) => {
    const a = ((135 + 270 * t) * Math.PI) / 180
    const r0 = R + w / 2 + 3.5
    const r1 = r0 + (long ? 4.5 : 2.5)
    return { x1: 64 + r0 * Math.cos(a), y1: 64 + r0 * Math.sin(a), x2: 64 + r1 * Math.cos(a), y2: 64 + r1 * Math.sin(a) }
  }

  return (
    <div className={cn('relative shrink-0', BOX[size], className)}>
      <svg viewBox="0 0 128 128" role="img" aria-label={label} className="size-full overflow-visible">
        {size !== 'sm'
          ? Array.from({ length: 21 }, (_, k) => (
              <line key={k} {...tick(k / 20, k % 5 === 0)} className={k % 5 === 0 ? 'stroke-grey-400' : 'stroke-grey-600'} strokeWidth={1} strokeLinecap="round" />
            ))
          : null}
        <g transform="rotate(135 64 64)" fill="none" strokeLinecap="round">
          <circle cx="64" cy="64" r={R} className="stroke-grey-700" strokeWidth={w} strokeDasharray={`${ARC} ${C}`} />
          {v > 0 ? (
            <circle
              cx="64"
              cy="64"
              r={R}
              className={cn('draw-ring', STROKES[color])}
              strokeWidth={w}
              strokeDasharray={`${len} ${C}`}
              style={{ '--ring-from': `${len}px`, '--ring-to': '0px' } as CSSProperties}
            />
          ) : null}
        </g>
        {marker != null
          ? (() => {
              const a = ((135 + 270 * Math.min(1, Math.max(0, marker))) * Math.PI) / 180
              const r0 = R - w / 2 - 3
              const r1 = R + w / 2 + 3
              return (
                <line
                  x1={64 + r0 * Math.cos(a)}
                  y1={64 + r0 * Math.sin(a)}
                  x2={64 + r1 * Math.cos(a)}
                  y2={64 + r1 * Math.sin(a)}
                  className="stroke-grey-50"
                  strokeWidth={2}
                  strokeLinecap="round"
                />
              )
            })()
          : null}
      </svg>
      {children ? <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div> : null}
    </div>
  )
}
