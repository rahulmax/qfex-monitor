import { ArrowDownRight, ArrowUpRight, Minus } from 'lucide-react'
import { common } from '@/content/copy'
import { cn } from '@/lib/cn'
import { pct } from '@/lib/format'

type DeltaProps = {
  /** Change in percent. Null renders nothing. */
  value: number | null | undefined
  /** What it is compared with, e.g. "vs previous 30 days". */
  label?: string
  digits?: number
  /** `chip` has a tinted background; `plain` is for table cells. */
  variant?: 'chip' | 'plain'
  className?: string
}

/** Direction is carried by the arrow and the sign as well as the colour. */
export function Delta({ value, label, digits = 1, variant = 'chip', className }: DeltaProps) {
  if (value == null || !Number.isFinite(value)) return null
  const flat = Number(Math.abs(value).toFixed(digits)) === 0
  const up = value > 0 && !flat
  const Icon = flat ? Minus : up ? ArrowUpRight : ArrowDownRight
  const word = flat ? common.delta.flat : up ? common.delta.up : common.delta.down

  return (
    <span className={cn('inline-flex flex-wrap items-center gap-x-2 gap-y-1 text-xs', className)}>
      <span
        className={cn(
          'num inline-flex items-center gap-0.5 font-medium',
          variant === 'chip' && 'h-5 rounded-sm pr-1.5 pl-1',
          flat
            ? cn('text-ink-2', variant === 'chip' && 'bg-grey-700')
            : up
              ? cn('text-accent-300', variant === 'chip' && 'bg-accent-900')
              : cn('text-coral-300', variant === 'chip' && 'bg-coral-900'),
        )}
      >
        <Icon aria-hidden="true" strokeWidth={2.25} className="size-3.5" />
        <span className="sr-only">{word}</span>
        {pct(value, digits, true)}
      </span>
      {label ? <span className="text-ink-3 whitespace-nowrap">{label}</span> : null}
    </span>
  )
}
