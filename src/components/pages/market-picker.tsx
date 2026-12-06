'use client'

import { ChevronDown } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { market as t } from '@/content/copy'
import { marketHref } from '@/lib/events'
import { cn } from '@/lib/cn'

export type PickerOption = { ticker: string; symbol: string; quote: string; twin: boolean }

/**
 * Jumps to another market's live page. A native select, so it is quick to scan with the keyboard
 * and opens the system picker on a phone. Markets trade.xyz also lists come first; each group is
 * in the order given (busiest first).
 */
export function MarketPicker({ value, options, className }: { value: string; options: PickerOption[]; className?: string }) {
  const router = useRouter()
  const groups = [
    { label: t.picker.both, items: options.filter((o) => o.twin) },
    { label: t.picker.solo, items: options.filter((o) => !o.twin) },
  ].filter((g) => g.items.length > 0)
  return (
    <div className={cn('surface-well glow relative flex h-9 w-44 items-center rounded-lg pointer-coarse:h-11', className)}>
      <select
        aria-label={t.picker.label}
        value={value}
        onChange={(e) => router.push(marketHref(e.target.value))}
        className="text-ink size-full cursor-pointer appearance-none rounded-lg bg-transparent pr-9 pl-3 text-sm font-medium outline-offset-0"
      >
        {groups.map((g) => (
          <optgroup key={g.label} label={g.label}>
            {g.items.map((o) => (
              <option key={o.ticker} value={o.ticker}>
                {o.quote === 'USD' ? o.symbol : `${o.symbol} (${o.quote})`}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      <ChevronDown aria-hidden="true" className="text-ink-3 pointer-events-none absolute right-3 size-4" />
    </div>
  )
}
