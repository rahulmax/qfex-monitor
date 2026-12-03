'use client'

import { ArrowDown, ArrowUp, ChevronsUpDown } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { common } from '@/content/copy'
import { cn } from '@/lib/cn'
import { Hint } from './hint'

type Dir = 'asc' | 'desc'

export type Column<T> = {
  key: string
  header: string
  /** Extra explanation on the header. */
  hint?: string
  /** Figures go right, text goes left. */
  align?: 'left' | 'right'
  /** Return the value to sort by. Leave out to make the column unsortable. Nulls always sort last. */
  sort?: (row: T) => number | string | null | undefined
  /** Direction on first click. Figures default to largest first. */
  firstDir?: Dir
  cell: (row: T, index: number) => ReactNode
  /** Classes for both the header and body cells: widths, responsive hiding. */
  className?: string
}

type DataTableProps<T> = {
  caption: string
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  initialSort?: { key: string; dir: Dir }
  /** Cap the height and scroll inside, so the header stays in view. */
  scroll?: boolean
  empty?: ReactNode
  className?: string
  /** Smaller rows for short tables inside cards. */
  dense?: boolean
}

function compare(a: number | string | null | undefined, b: number | string | null | undefined, dir: Dir) {
  const an = a == null || (typeof a === 'number' && Number.isNaN(a))
  const bn = b == null || (typeof b === 'number' && Number.isNaN(b))
  if (an && bn) return 0
  if (an) return 1
  if (bn) return -1
  const result = typeof a === 'number' && typeof b === 'number' ? a - b : String(a).localeCompare(String(b))
  return dir === 'asc' ? result : -result
}

/**
 * A sortable table. The header sticks, figures are right-aligned in tabular
 * digits with their header on the same edge, and the first column stays put
 * when the table scrolls sideways.
 */
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  initialSort,
  scroll = false,
  empty,
  className,
  dense = false,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<{ key: string; dir: Dir } | null>(initialSort ?? null)

  const sorted = useMemo(() => {
    const column = sort ? columns.find((c) => c.key === sort.key) : null
    if (!sort || !column?.sort) return rows
    const by = column.sort
    return rows
      .map((row, index) => ({ row, index }))
      .sort((a, b) => compare(by(a.row), by(b.row), sort.dir) || a.index - b.index)
      .map(({ row }) => row)
  }, [rows, columns, sort])

  const toggle = (column: Column<T>) => {
    const first: Dir = column.firstDir ?? (column.align === 'right' ? 'desc' : 'asc')
    setSort((current) =>
      current?.key === column.key ? { key: column.key, dir: current.dir === 'asc' ? 'desc' : 'asc' } : { key: column.key, dir: first },
    )
  }

  const pad = (k: number) => cn(k === 0 ? 'pl-4 sm:pl-6' : 'pl-3', k === columns.length - 1 ? 'pr-4 sm:pr-6' : 'pr-3')

  return (
    <div className={cn('relative min-w-0 overflow-x-auto', scroll && 'max-h-160 overflow-y-auto', className)}>
      <table className="w-full border-separate border-spacing-0 text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            {columns.map((column, k) => {
              const active = sort?.key === column.key
              const right = column.align === 'right'
              const Icon = active ? (sort.dir === 'asc' ? ArrowUp : ArrowDown) : ChevronsUpDown
              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={column.sort ? (active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none') : undefined}
                  className={cn(
                    'bg-card border-line text-ink-3 sticky top-0 z-10 h-10 border-b text-xs font-medium whitespace-nowrap',
                    right ? 'text-right' : 'text-left',
                    k === 0 && 'left-0 z-20',
                    pad(k),
                    column.className,
                  )}
                >
                  {(() => {
                    const label = column.hint ? (
                      <span className="decoration-grey-500 underline decoration-dotted underline-offset-4">{column.header}</span>
                    ) : (
                      column.header
                    )
                    const inner = column.sort ? (
                      <button
                        type="button"
                        onClick={() => toggle(column)}
                        title={column.hint ? undefined : common.sort.hint.replace('{column}', column.header)}
                        className={cn(
                          'group/sort hover:text-ink -mx-1 inline-flex h-7 items-center gap-1 rounded-sm px-1 transition-colors duration-150',
                          right && 'flex-row-reverse',
                          active && 'text-ink',
                        )}
                      >
                        {label}
                        <Icon
                          aria-hidden="true"
                          className={cn('size-3 shrink-0', active ? 'text-accent-400' : 'text-ink-4 opacity-0 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100')}
                        />
                      </button>
                    ) : column.hint ? (
                      <span tabIndex={0} className="rounded-sm">
                        {label}
                      </span>
                    ) : (
                      label
                    )
                    return column.hint ? <Hint text={column.hint}>{inner}</Hint> : inner
                  })()}
                </th>
              )
            })}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, index) => (
            <tr key={rowKey(row)} className="group/row">
              {columns.map((column, k) => (
                <td
                  key={column.key}
                  className={cn(
                    'border-line group-hover/row:bg-grey-750 border-b whitespace-nowrap transition-colors duration-100 group-last/row:border-b-0',
                    dense ? 'h-10' : 'h-12',
                    column.align === 'right' ? 'num text-ink text-right' : 'text-left',
                    k === 0 && 'bg-card sticky left-0 z-[1]',
                    pad(k),
                    column.className,
                  )}
                >
                  {column.cell(row, index)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {sorted.length === 0 ? empty : null}
    </div>
  )
}
