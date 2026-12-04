import type { ReactNode } from 'react'
import { cn } from '@/lib/cn'

export type TipRow = { key: string; label: string; value: string; dot?: string; aside?: string }

type ChartTipProps = {
  title?: ReactNode
  rows: TipRow[]
  /** A summary line under the rows, e.g. the total of a stack. */
  total?: { label: string; value: string }
  note?: ReactNode
  className?: string
}

/** The tooltip body every chart shares: a title, then label and value pairs side by side. */
export function ChartTip({ title, rows, total, note, className }: ChartTipProps) {
  return (
    <div className={cn('surface-pop min-w-40 px-3 py-2 text-sm', className)}>
      {title ? <p className="num text-ink-2 mb-2 font-medium">{title}</p> : null}
      <ul className="flex flex-col gap-1">
        {rows.map((row) => (
          <li key={row.key} className="flex items-center gap-2 whitespace-nowrap">
            {row.dot ? <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', row.dot)} /> : null}
            <span className="text-ink-2">{row.label}</span>
            <span className="num text-ink ml-auto pl-4 font-semibold">{row.value}</span>
            {row.aside ? <span className="num text-ink-3 min-w-10 text-right">{row.aside}</span> : null}
          </li>
        ))}
      </ul>
      {total ? (
        <p className="border-line-strong mt-2 flex items-center gap-2 border-t pt-2 whitespace-nowrap">
          <span className="text-ink-2">{total.label}</span>
          <span className="num text-ink ml-auto pl-4 font-semibold">{total.value}</span>
        </p>
      ) : null}
      {note ? <p className="text-ink-2 mt-2 max-w-52 text-xs">{note}</p> : null}
    </div>
  )
}
