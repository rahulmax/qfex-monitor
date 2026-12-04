import type { CSSProperties } from 'react'
import { cn } from '@/lib/cn'
import type { FigureParts } from '@/lib/format'

const SIZES = {
  sm: 'text-lg font-semibold',
  md: 'text-xl font-semibold',
  lg: 'text-xl font-semibold sm:text-2xl',
  xl: 'text-3xl font-semibold',
} as const

type FigureProps = {
  /** A plain string, or parts when the unit and decimals should step back. */
  value: string | FigureParts
  size?: keyof typeof SIZES
  /** Let the characters settle in one by one on first paint. */
  settle?: boolean
  i?: number
  className?: string
}

function chars(text: string, from: number, className?: string) {
  return [...text].map((ch, k) => (
    <span key={`${from + k}${ch}`} style={{ '--c': from + k } as CSSProperties} className={className}>
      {ch}
    </span>
  ))
}

/** A large figure in tabular, open digits. The currency sign, decimals and unit are smaller and muted. */
export function Figure({ value, size = 'lg', settle = false, i = 0, className }: FigureProps) {
  const parts: FigureParts = typeof value === 'string' ? { prefix: '', int: value, frac: '', unit: '' } : value
  const text = `${parts.prefix}${parts.int}${parts.frac}${parts.unit}`
  // A unit that is a word (bps, pts) stands apart; a letter or sign (M, %, M+) sits against the number.
  const word = /[a-z]{2,}/i.test(parts.unit)
  const minor = word ? parts.frac : `${parts.frac}${parts.unit}`
  const lead = parts.prefix.replace('$', '')
  const dollar = parts.prefix.includes('$')
  let n = 0
  const next = (s: string) => {
    const from = n
    n += s.length
    return from
  }

  return (
    <span className={cn('num text-ink block whitespace-nowrap', SIZES[size], className)}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true" style={{ '--i': i } as CSSProperties} className={cn('inline-flex items-baseline', settle && 'settle')}>
        {lead ? chars(lead, next(lead)) : null}
        {dollar ? chars('$', next('$'), 'fig-prefix') : null}
        {chars(parts.int, next(parts.int))}
        {minor ? chars(minor, next(minor), 'fig-minor') : null}
        {word ? <span style={{ '--c': n } as CSSProperties} className="fig-minor ml-[0.2em]">{parts.unit.trim()}</span> : null}
      </span>
    </span>
  )
}
