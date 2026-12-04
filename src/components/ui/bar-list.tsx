import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type BarItem = {
  key: string
  label: string
  /** Quiet text after the label, e.g. the asset class. */
  sub?: ReactNode
  value: number
  /** The value as shown, e.g. "$42.1M". */
  display: string
  /** A second figure after the value, e.g. a share. */
  aside?: string
  /** Bar colour as fill classes: [body, cap]. Defaults to the accent. */
  tone?: BarTone
  href?: string
}

export type BarTone = 'accent' | 'peri' | 'amber' | 'sky' | 'rose' | 'silver' | 'steel'

const TONES: Record<BarTone, { body: string; cap: string }> = {
  accent: { body: 'bg-linear-to-r from-accent-400/15 to-accent-400/55', cap: 'bg-accent-400' },
  peri: { body: 'bg-linear-to-r from-peri-400/15 to-peri-400/55', cap: 'bg-peri-400' },
  amber: { body: 'bg-linear-to-r from-amber-400/15 to-amber-400/55', cap: 'bg-amber-400' },
  sky: { body: 'bg-linear-to-r from-sky-400/15 to-sky-400/55', cap: 'bg-sky-400' },
  rose: { body: 'bg-linear-to-r from-rose-400/15 to-rose-400/55', cap: 'bg-rose-400' },
  silver: { body: 'bg-linear-to-r from-grey-300/15 to-grey-300/55', cap: 'bg-grey-300' },
  steel: { body: 'bg-linear-to-r from-grey-500/25 to-grey-500/60', cap: 'bg-grey-400' },
}

type BarListProps = {
  items: BarItem[]
  /** Scale maximum. Defaults to the largest value. */
  max?: number
  /** Show a rank number before each label. */
  ranked?: boolean
  className?: string
  ariaLabel: string
}

/**
 * Horizontal capped bars. The label and its value sit together on one line,
 * the bar runs underneath: a quiet body with a bright tick on the end.
 */
export function BarList({ items, max, ranked = false, className, ariaLabel }: BarListProps) {
  const top = max ?? Math.max(...items.map((item) => item.value), 0)
  return (
    <ol aria-label={ariaLabel} className={cn('flex flex-col gap-4', className)}>
      {items.map((item, k) => {
        const tone = TONES[item.tone ?? 'accent']
        const width = top > 0 ? Math.max(0, Math.min(1, item.value / top)) : 0
        const row = (
          <>
            <div className="flex items-baseline gap-2">
              {ranked ? <span className="num text-ink-4 w-4 shrink-0 text-xs">{k + 1}</span> : null}
              <span className="text-ink truncate text-sm font-medium">{item.label}</span>
              <span className="num text-ink text-sm font-semibold">{item.display}</span>
              {item.aside ? <span className="num text-ink-3 text-xs">{item.aside}</span> : null}
              {item.sub ? <span className="text-ink-3 ml-auto shrink-0 text-xs">{item.sub}</span> : null}
            </div>
            <div className={cn('bg-grey-750 relative mt-2 h-1.5 rounded-xs', ranked && 'ml-6')}>
              <div
                className="draw-w absolute inset-y-0 left-0 flex min-w-0.5 items-center justify-end"
                style={{ width: `${width * 100}%`, '--n': k * 45 } as CSSProperties}
              >
                <span className={cn('absolute inset-0 rounded-xs', tone.body)} />
                <span className={cn('relative h-2.5 w-0.5 shrink-0 rounded-full', tone.cap)} />
              </div>
            </div>
          </>
        )
        return (
          <li key={item.key}>
            {item.href ? (
              <Link href={item.href} className="group block rounded-sm">
                {row}
              </Link>
            ) : (
              row
            )}
          </li>
        )
      })}
    </ol>
  )
}
