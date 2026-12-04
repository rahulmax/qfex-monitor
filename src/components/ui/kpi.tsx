import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { unbroken } from '@/lib/format'
import { Delta } from './delta'
import { Figure } from './figure'
import { Hint } from './hint'

type KpiProps = {
  label: string
  value: string
  /** Change in percent against the period named in `deltaLabel`. */
  delta?: number | null
  deltaLabel?: string
  note?: ReactNode
  hint?: string
  /** A sparkline or small chart under the figure. */
  children?: ReactNode
  size?: 'md' | 'lg' | 'xl'
  /** The lead tile of a row: the accent wash behind its figure. */
  hero?: boolean
  i?: number
  className?: string
}

/** One headline figure with its label directly above and its context directly below. */
export function Kpi({ label, value, delta, deltaLabel, note, hint, children, size = 'lg', hero = false, i = 0, className }: KpiProps) {
  return (
    <div
      style={{ '--i': i } as CSSProperties}
      className={cn(hero ? 'surface-hero' : 'surface-card', 'lift enter flex min-w-0 flex-col p-4 sm:p-6', className)}
    >
      <p className="text-ink-2 text-sm font-medium text-balance">
        {label}
        {hint ? <Hint text={hint} className="ml-2 align-[-3px]" /> : null}
      </p>
      <Figure value={value} size={size} settle i={i} className="mt-2" />
      {delta != null || note ? (
        <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
          {delta != null ? <Delta value={delta} label={deltaLabel} /> : null}
          {note ? <p className="text-ink-3 text-xs text-pretty">{unbroken(note)}</p> : null}
        </div>
      ) : null}
      {children ? <div className="mt-auto pt-4">{children}</div> : null}
    </div>
  )
}

type StatProps = {
  label: string
  value: ReactNode
  note?: ReactNode
  hint?: string
  /** A colour dot before the label, when the stat belongs to a series. */
  dot?: string
  className?: string
  size?: 'sm' | 'md'
}

/** A small figure inside a card: label directly above its value. */
export function Stat({ label, value, note, hint, dot, className, size = 'md' }: StatProps) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-0.5', className)}>
      <p className="text-ink-3 text-xs">
        {dot ? <span aria-hidden="true" className={cn('mr-2 inline-block size-2 rounded-full', dot)} /> : null}
        {label}
        {hint ? <Hint text={hint} className="ml-1 align-[-3px]" /> : null}
      </p>
      <p className={cn('fig text-ink font-semibold', size === 'md' ? 'text-lg' : 'text-md')}>{value}</p>
      {note ? <p className="text-ink-3 text-xs">{note}</p> : null}
    </div>
  )
}

/** A row of stats separated by space, wrapping on small screens. */
export function StatRow({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-wrap gap-x-8 gap-y-4', className)}>{children}</div>
}
