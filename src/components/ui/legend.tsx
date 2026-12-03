import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type LegendItem = { key: string; label: string; dot: string; value?: ReactNode; line?: boolean }

/** Series names with their colour. Text stays in text colours; the dot carries identity. */
export function Legend({ items, className }: { items: LegendItem[]; className?: string }) {
  return (
    <ul className={cn('flex flex-wrap items-center gap-x-4 gap-y-1', className)}>
      {items.map((item) => (
        <li key={item.key} className="text-ink-2 flex items-center gap-2 text-xs">
          <span aria-hidden="true" className={cn('shrink-0 rounded-full', item.line ? 'h-0.5 w-3' : 'size-2', item.dot)} />
          {item.label}
          {item.value != null ? <span className="num text-ink font-medium">{item.value}</span> : null}
        </li>
      ))}
    </ul>
  )
}
