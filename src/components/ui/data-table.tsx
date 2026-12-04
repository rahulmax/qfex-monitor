'use client'

import { ArrowDown, ArrowUp, ArrowUpDown } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { common } from '@/content/copy'
import { cn } from '@/lib/cn'
import { Hint } from './hint'

type Dir = 'asc' | 'desc'

/*
 * The sort icons. Lucide draws on a 24-unit grid: an arrow's ink is 14 units tall, the up-down pair 16.
 * 14 / 24 x 14px and 16 / 24 x 12px both come to 8px of ink, with strokes of 1.46px and 1.38px,
 * so the idle pair and the active arrow read as one size and one weight.
 */
const ACTIVE = { size: 'size-3.5', stroke: 2.5 }
const IDLE = { size: 'size-3', stroke: 2.75 }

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
  /** Narrowest the column may get, in px. Spare width is shared out in proportion. */
  w?: number
  /** Classes for the body cells. */
  className?: string
}

type DataTableProps<T> = {
  caption: string
  columns: Column<T>[]
  rows: T[]
  rowKey: (row: T) => string
  initialSort?: { key: string; dir: Dir }
  /** Keep the header in view while the page scrolls past the rows. On by default; short tables can turn it off. */
  sticky?: boolean
  empty?: ReactNode
  className?: string
  /** Smaller rows for short tables inside cards. */
  dense?: boolean
  /** Show only this many rows, counted after sorting. */
  limit?: number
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

const FIRST_W = 168
const REST_W = 112

/**
 * A sortable table that runs at page height. The header is its own strip: it
 * sticks to the top of the viewport while the rows scroll under it, and follows
 * the rows sideways when the table is wider than its card. Columns have fixed
 * widths so the two always line up. When the table is wider than its card the
 * first column stays put on a sideways scroll, and a fade on the right edge
 * says there is more.
 */
export function DataTable<T>({
  caption,
  columns,
  rows,
  rowKey,
  initialSort,
  sticky = true,
  empty,
  className,
  dense = false,
  limit,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<{ key: string; dir: Dir } | null>(initialSort ?? null)
  const [more, setMore] = useState(false)
  const [wide, setWide] = useState(false)
  const head = useRef<HTMLDivElement>(null)
  const body = useRef<HTMLDivElement>(null)

  const sorted = useMemo(() => {
    const column = sort ? columns.find((c) => c.key === sort.key) : null
    if (!sort || !column?.sort) return rows
    const by = column.sort
    return rows
      .map((row, index) => ({ row, index }))
      .sort((a, b) => compare(by(a.row), by(b.row), sort.dir) || a.index - b.index)
      .map(({ row }) => row)
  }, [rows, columns, sort])
  const shown = limit == null ? sorted : sorted.slice(0, limit)

  const toggle = (column: Column<T>) => {
    const first: Dir = column.firstDir ?? (column.align === 'right' ? 'desc' : 'asc')
    setSort((current) =>
      current?.key === column.key
        ? { key: column.key, dir: current.dir === 'asc' ? 'desc' : 'asc' }
        : { key: column.key, dir: first },
    )
  }

  const measure = useCallback(() => {
    const el = body.current
    if (!el) return
    setMore(el.scrollLeft + el.clientWidth < el.scrollWidth - 1)
    setWide(el.scrollWidth > el.clientWidth + 1)
  }, [])

  // The rows scroll sideways; the header strip is moved to match, and the other way round when focus moves it.
  const follow = (from: HTMLDivElement | null, to: HTMLDivElement | null) => {
    if (from && to && to.scrollLeft !== from.scrollLeft) to.scrollLeft = from.scrollLeft
    measure()
  }

  useEffect(() => {
    const el = body.current
    if (!el) return
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [measure])

  const widths = columns.map((column, k) => column.w ?? (k === 0 ? FIRST_W : REST_W))
  const minWidth = widths.reduce((a, b) => a + b, 0)
  const cols = (
    <colgroup>
      {widths.map((w, k) => (
        <col key={columns[k].key} style={{ width: w }} />
      ))}
    </colgroup>
  )
  const pad = (k: number) =>
    cn(k === 0 ? 'pl-4 sm:pl-6' : 'pl-3', k === columns.length - 1 ? 'pr-4 sm:pr-6' : 'pr-3')
  const state = (column: Column<T>) =>
    sort?.key === column.key ? (sort.dir === 'asc' ? common.sort.asc : common.sort.desc) : common.sort.none

  return (
    <div data-more={more} data-wide={wide} className={cn('relative min-w-0', className)}>
      {/* The visible header. Its cells are plain boxes; the real column headers sit in the table below, for screen readers. */}
      <div
        ref={head}
        onScroll={() => follow(head.current, body.current)}
        className={cn('bg-card z-10 overflow-hidden', sticky ? 'sticky top-14 lg:top-0' : 'relative')}
      >
        <table
          role="presentation"
          style={{ minWidth }}
          className="w-full table-fixed border-separate border-spacing-0 text-sm"
        >
          {cols}
          <tbody>
            <tr>
              {columns.map((column, k) => {
                const active = sort?.key === column.key
                const right = column.align === 'right'
                const Icon = active ? (sort.dir === 'asc' ? ArrowUp : ArrowDown) : ArrowUpDown
                const label = column.hint ? (
                  <span className="decoration-grey-500 underline decoration-dotted underline-offset-4">
                    {column.header}
                  </span>
                ) : (
                  column.header
                )
                const inner = column.sort ? (
                  <button
                    type="button"
                    onClick={() => toggle(column)}
                    title={column.hint ? undefined : common.sort.hint.replace('{column}', column.header)}
                    className={cn(
                      'group/sort t-sort hit hover:text-ink -mx-1 inline-flex h-7 items-center gap-1 rounded-sm px-1 transition-colors duration-150',
                      right && 'flex-row-reverse',
                      active && 'text-ink',
                    )}
                  >
                    {label}
                    <span className="sr-only">, {state(column)}</span>
                    {/* One slot for both icons, so a header does not move when its sort toggles. */}
                    <span className="flex size-3.5 shrink-0 items-center justify-center">
                      <Icon
                        aria-hidden="true"
                        strokeWidth={active ? ACTIVE.stroke : IDLE.stroke}
                        className={cn(
                          active
                            ? ['text-accent-400', ACTIVE.size]
                            : ['t-sort-icon text-ink-4 opacity-0 group-focus-visible/sort:opacity-100', IDLE.size],
                        )}
                      />
                    </span>
                  </button>
                ) : column.hint ? (
                  <span tabIndex={0} className="hit rounded-sm">
                    {label}
                  </span>
                ) : (
                  label
                )
                return (
                  <td
                    key={column.key}
                    className={cn(
                      'border-line text-ink-3 h-10 border-b text-xs font-medium whitespace-nowrap pointer-coarse:h-11',
                      right ? 'text-right' : 'text-left',
                      k === 0 && 't-pin sticky left-0 z-[1]',
                      pad(k),
                    )}
                  >
                    {column.hint ? <Hint text={column.hint}>{inner}</Hint> : inner}
                  </td>
                )
              })}
            </tr>
          </tbody>
        </table>
      </div>
      {/* Positioned, so the screen-reader-only text inside is clipped with the rows and cannot widen the page. */}
      <div
        ref={body}
        onScroll={() => follow(body.current, head.current)}
        className="relative overflow-x-auto rounded-b-2xl"
      >
        <table style={{ minWidth }} className="w-full table-fixed border-separate border-spacing-0 text-sm">
          <caption className="sr-only">{caption}</caption>
          {cols}
          <thead>
            <tr>
              {columns.map((column) => {
                const active = sort?.key === column.key
                return (
                  <th
                    key={column.key}
                    scope="col"
                    aria-sort={
                      column.sort
                        ? active
                          ? sort.dir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                        : undefined
                    }
                    className="h-0 p-0"
                  >
                    <span className="sr-only">{column.header}</span>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {shown.map((row, index) => (
              <tr key={rowKey(row)} className="group/row t-row">
                {columns.map((column, k) => (
                  <td
                    key={column.key}
                    className={cn(
                      'border-line truncate border-b whitespace-nowrap transition-colors duration-100 group-last/row:border-b-0',
                      dense ? 'h-10' : 'h-12',
                      column.align === 'right' ? 'num text-ink text-right' : 'text-left',
                      k === 0 ? 't-pin sticky left-0 z-[1]' : sort?.key === column.key && 't-sorted',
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
      </div>
      {sorted.length === 0 ? empty : null}
      <span
        aria-hidden="true"
        className="t-fade pointer-events-none absolute inset-y-0 right-0 z-20 w-10 rounded-br-2xl"
      />
    </div>
  )
}
