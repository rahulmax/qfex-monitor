import type { CSSProperties } from 'react'
import { cn } from '@/lib/cn'
import { CountUp } from './count-up'

const SIZES = {
  sm: 'text-lg',
  md: 'text-xl',
  lg: 'text-xl sm:text-2xl',
  xl: 'text-2xl sm:text-3xl',
} as const

type FigureProps = {
  /** The figure exactly as it reads: "$184M", "1.8 bps", "3.88%". */
  value: string
  size?: keyof typeof SIZES
  /** Let the characters settle in one by one on first paint. */
  settle?: boolean
  /** Count up from zero on first view instead. For the one lead figure of a page. */
  count?: boolean
  i?: number
  className?: string
}

/**
 * A headline figure. One string at one size, one weight and one colour:
 * the currency sign, decimals and unit are never smaller or dimmer than the digits.
 */
export function Figure({ value, size = 'lg', settle = false, count = false, i = 0, className }: FigureProps) {
  return (
    <span className={cn('fig text-ink block font-semibold tracking-normal whitespace-nowrap', SIZES[size], className)}>
      {count ? (
        <CountUp value={value} i={i} />
      ) : settle ? (
        <>
          <span className="sr-only">{value}</span>
          <span aria-hidden="true" style={{ '--i': i } as CSSProperties} className="settle inline-flex items-baseline">
            {[...value].map((ch, k) => (
              <span key={`${k}${ch}`} style={{ '--c': k } as CSSProperties}>
                {ch === ' ' ? ' ' : ch}
              </span>
            ))}
          </span>
        </>
      ) : (
        value
      )}
    </span>
  )
}
