'use client'

import * as Popover from '@radix-ui/react-popover'
import { Check, ChevronDown } from 'lucide-react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import { classes, market as t } from '@/content/copy'
import type { AssetClass } from '@/data/types'
import { pct, usd } from '@/lib/format'
import { marketHref } from '@/lib/events'
import { CLASS_DOT, CLASS_ORDER } from '@/lib/series'
import { cn } from '@/lib/cn'
import { Chip, SearchInput } from '@/components/ui/controls'
import { Segmented } from '@/components/ui/segmented'
import { Button, Empty } from '@/components/ui/empty'

export type PickerOption = {
  ticker: string
  symbol: string
  quote: string
  class: AssetClass
  /** trade.xyz lists the same market. */
  twin: boolean
  vol24h: number
  change24h: number | null
}

type ClassFilter = AssetClass | 'all'

/** Up or down colour, as the figure is shown: a change that rounds to 0.0% stays grey. */
const changeTone = (n: number) => {
  const shown = Number(n.toFixed(1))
  return shown > 0 ? 'text-accent-300' : shown < 0 ? 'text-coral-300' : 'text-ink-3'
}

/**
 * Best matches first: an exact symbol, then symbols that start with the query, then any symbol or
 * ticker that contains it. Ties keep the order given (busiest first).
 */
function rank(o: PickerOption, q: string): number {
  if (!q) return 0
  const symbol = o.symbol.toLowerCase()
  if (symbol === q) return 0
  if (symbol.startsWith(q)) return 1
  if (symbol.includes(q) || o.ticker.toLowerCase().includes(q)) return 2
  return -1
}

/**
 * Jumps to another market's live page. A button that opens a panel: search, filters by asset class
 * and by trade.xyz, and every market in columns, grouped by class and busiest first. Keyboard: type
 * to search, arrows move through the results, Enter opens one, Esc closes. Each result is a link, so
 * it can also open in a new tab.
 */
export function MarketPicker({ value, options, className }: { value: string; options: PickerOption[]; className?: string }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [cls, setCls] = useState<ClassFilter>('all')
  const [xyzOnly, setXyzOnly] = useState(false)
  const [active, setActive] = useState(0)
  const search = useRef<HTMLDivElement>(null)
  const id = useId()
  const current = options.find((o) => o.ticker === value)
  const p = t.picker

  const q = query.trim().toLowerCase()
  // Each filter's counts take the other filters into account, so a chip says what choosing it would show.
  const searched = useMemo(
    () =>
      options
        .map((o, k) => ({ o, k, r: rank(o, q) }))
        .filter((x) => x.r >= 0)
        .sort((a, b) => a.r - b.r || a.k - b.k)
        .map((x) => x.o),
    [options, q],
  )
  const classCounts = useMemo(() => {
    const counts = { all: 0 } as Record<ClassFilter, number>
    for (const o of searched) {
      if (xyzOnly && !o.twin) continue
      counts.all += 1
      counts[o.class] = (counts[o.class] ?? 0) + 1
    }
    return counts
  }, [searched, xyzOnly])
  const xyzCount = useMemo(() => searched.filter((o) => o.twin && (cls === 'all' || o.class === cls)).length, [searched, cls])
  const shown = useMemo(() => searched.filter((o) => (cls === 'all' || o.class === cls) && (!xyzOnly || o.twin)), [searched, cls, xyzOnly])

  // With a query, results stay in match order as one list; without, they are grouped by class.
  const groups = useMemo(() => {
    if (q) return [{ key: 'results', label: null as string | null, items: shown }]
    return CLASS_ORDER.map((c) => ({ key: c, label: classes[c].label, items: shown.filter((o) => o.class === c) })).filter((g) => g.items.length > 0)
  }, [q, shown])
  const flat = useMemo(() => groups.flatMap((g) => g.items), [groups])

  useEffect(() => setActive(0), [q, cls, xyzOnly])
  useEffect(() => {
    if (open) document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' })
  }, [active, open, id])

  const go = (o: PickerOption) => {
    setOpen(false)
    if (o.ticker !== value) router.push(marketHref(o.ticker))
  }

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!flat.length) return
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault()
      const step = e.key === 'ArrowDown' ? 1 : -1
      setActive((a) => (a + step + flat.length) % flat.length)
    } else if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') {
      e.preventDefault()
      go(flat[Math.min(active, flat.length - 1)])
    }
  }

  const reset = () => {
    setQuery('')
    setCls('all')
    setXyzOnly(false)
  }

  // Classes QFEX lists at all; one the other filters leave empty is greyed out, so the tabs never move.
  const listed = useMemo(() => CLASS_ORDER.filter((c) => options.some((o) => o.class === c)), [options])
  const classOptions = [
    { value: 'all' as ClassFilter, label: p.all, count: classCounts.all },
    ...listed.map((c) => ({ value: c as ClassFilter, label: classes[c].short, count: classCounts[c] ?? 0, disabled: !classCounts[c] && cls !== c })),
  ]

  const count = flat.length === 1 ? p.resultsOne : p.results.replace('{n}', String(flat.length))
  let index = -1
  return (
    <Popover.Root
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setQuery('')
      }}
    >
      <Popover.Trigger
        aria-label={`${p.label}: ${current?.symbol ?? value}`}
        className={cn(
          'surface-well glow pressable text-ink flex h-9 min-w-44 items-center gap-2 rounded-lg pr-3 pl-3 text-sm font-medium pointer-coarse:h-11',
          className,
        )}
      >
        {current ? <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', CLASS_DOT[current.class])} /> : null}
        <span className="truncate">{current?.symbol ?? value}</span>
        {current && current.quote !== 'USD' ? <span className="text-ink-3 text-xs">{current.quote}</span> : null}
        <ChevronDown aria-hidden="true" className={cn('text-ink-3 ml-auto size-4 transition-transform duration-150', open && 'rotate-180')} />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="end"
          sideOffset={8}
          collisionPadding={16}
          onOpenAutoFocus={(e) => {
            e.preventDefault()
            search.current?.querySelector('input')?.focus()
          }}
          onKeyDown={onKeyDown}
          className="pop surface-pop z-50 flex max-h-[min(38rem,var(--radix-popover-content-available-height))] w-[min(46rem,calc(100vw-2rem))] flex-col overflow-hidden"
        >
          <div className="border-line flex flex-col gap-3 border-b p-3 sm:p-4">
            <div ref={search}>
              <SearchInput
                label={p.search}
                placeholder={p.search}
                value={query}
                onChange={setQuery}
                inputProps={{
                  role: 'combobox',
                  'aria-expanded': true,
                  'aria-controls': `${id}-list`,
                  'aria-autocomplete': 'list',
                  'aria-activedescendant': flat.length ? `${id}-${Math.min(active, flat.length - 1)}` : undefined,
                }}
              />
            </div>
            {/* One row that scrolls sideways on a phone; wraps from small tablets up. */}
            <div className="no-scrollbar -mx-3 flex items-center gap-2 overflow-x-auto px-3 sm:mx-0 sm:flex-wrap sm:justify-between sm:overflow-visible sm:px-0">
              <Segmented label={p.classLabel} size="sm" value={cls} onChange={setCls} options={classOptions} className="shrink-0" />
              <Chip label={p.xyz} count={xyzCount} pressed={xyzOnly} onChange={setXyzOnly} className="shrink-0" />
            </div>
          </div>

          <div
            id={`${id}-list`}
            role="listbox"
            aria-label={p.label}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2 sm:p-3"
          >
            {flat.length === 0 ? (
              <Empty
                kind="none"
                title={p.none.title}
                body={p.none.body}
                action={<Button onClick={reset}>{p.clear}</Button>}
              />
            ) : (
              groups.map((g) => (
                <div key={g.key} role="group" aria-label={g.label ?? count} className="mb-2 last:mb-0">
                  {g.label ? (
                    <p className="label-caps text-ink-3 flex items-center gap-2 px-2 pt-2 pb-1.5" aria-hidden="true">
                      {g.label}
                      <span className="num text-ink-4">{g.items.length}</span>
                    </p>
                  ) : null}
                  <div className="grid grid-cols-2 gap-0.5 md:grid-cols-3">
                    {g.items.map((o) => {
                      index += 1
                      const k = index
                      const selected = o.ticker === value
                      return (
                        <Link
                          key={o.ticker}
                          id={`${id}-${k}`}
                          href={marketHref(o.ticker)}
                          role="option"
                          aria-selected={selected}
                          tabIndex={-1}
                          onClick={(e) => {
                            // A plain click stays in the panel's own flow; a modified click opens a new tab as usual.
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
                            e.preventDefault()
                            go(o)
                          }}
                          onMouseMove={() => setActive(k)}
                          className={cn(
                            'grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-0.5 rounded-md px-2 py-1.5 transition-colors duration-100',
                            k === active ? 'bg-grey-700' : 'hover:bg-grey-750',
                          )}
                        >
                          <span aria-hidden="true" className={cn('row-span-2 size-2 rounded-full', CLASS_DOT[o.class])} />
                          <span className="flex min-w-0 items-baseline gap-1.5">
                            <span className={cn('truncate text-sm font-semibold', selected ? 'text-accent-300' : 'text-ink')}>{o.symbol}</span>
                            {o.quote !== 'USD' ? <span className="text-ink-3 text-xs">{o.quote}</span> : null}
                          </span>
                          <span className="justify-self-end">
                            {selected ? (
                              <Check aria-label={p.current} className="text-accent-300 size-3.5" />
                            ) : o.twin ? (
                              <span title={p.xyzBadgeTitle} className="bg-peri-400/15 text-peri-300 rounded-sm px-1 text-[0.6875rem] leading-4 font-medium">
                                {p.xyzBadge}
                                <span className="sr-only">: {p.xyzBadgeTitle}</span>
                              </span>
                            ) : null}
                          </span>
                          <span className="num text-ink-3 col-span-2 flex items-baseline justify-between gap-2 text-xs">
                            <span>{usd(o.vol24h)}</span>
                            {o.change24h != null ? (
                              <span className={cn(changeTone(o.change24h))}>
                                {pct(o.change24h, 1, true)}
                              </span>
                            ) : null}
                          </span>
                        </Link>
                      )
                    })}
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="border-line text-ink-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t px-4 py-2.5 text-xs">
            <span aria-live="polite">{count}. {p.footnote}</span>
            <span className="pointer-coarse:hidden">{p.keys}</span>
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}
