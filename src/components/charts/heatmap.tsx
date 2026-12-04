'use client'

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { hours as copy } from '@/content/copy'
import { cn } from '@/lib/cn'
import type { HourCell } from '@/data/types'
import { usd } from '@/lib/format'
import { Draw } from '@/components/ui/draw'
import { ChartTip } from './chart-tip'

const HOURS = Array.from({ length: 24 }, (_, h) => h)
const hh = (h: number) => `${String(h).padStart(2, '0')}:00`

/**
 * Seven steps sampled from viridis (t = 0.1 to 1): purple through blue and teal to yellow, perceptually even.
 * Each step is mixed a little toward the card so the scale sits quietly on the dark surface.
 */
const STEPS = ['#482475', '#3b528b', '#2a788e', '#1f988b', '#44bf70', '#9bd93c', '#fde725']

function level(v: number, max: number) {
  if (max <= 0 || v <= 0) return 0
  return Math.min(STEPS.length - 1, Math.floor(Math.sqrt(v / max) * STEPS.length))
}

/** How long a tapped cell's value stays up after the finger lifts. */
const HOLD_MS = 2500
/**
 * The tooltip's width, as Tailwind classes and as a CSS length, so its left edge can be clamped
 * inside the grid in CSS. It is never wider than the grid.
 */
const TIP_W = { cls: 'w-56 max-w-full', css: 'min(14rem, 100%)' }

const tint = (step: number) => `color-mix(in oklab, ${STEPS[step]} 85%, var(--color-grey-750))`

/**
 * Hour-of-week heatmap: seven rows (Monday first), 24 columns, New York time.
 * A frame marks the US cash session so everything outside it reads as off-hours.
 */
export function Heatmap({ cells }: { cells: HourCell[] }) {
  const [hover, setHover] = useState<HourCell | null>(null)
  const area = useRef<HTMLDivElement>(null)
  const hold = useRef(0)
  const { grid, max, peak, quiet } = useMemo(() => {
    const g: (HourCell | null)[][] = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => null))
    for (const c of cells) if (g[c.dow]?.[c.hour] !== undefined) g[c.dow][c.hour] = c
    const sorted = [...cells].sort((a, b) => b.vol - a.vol)
    return { grid: g, max: sorted[0]?.vol ?? 0, peak: sorted[0] ?? null, quiet: sorted.at(-1) ?? null }
  }, [cells])

  // The cell under the pointer, from its position in the grid. A finger keeps its first target, so enter and leave
  // events on the cells would not follow it across the grid.
  const at = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect()
    const hour = Math.floor(((event.clientX - box.left) / box.width) * 24)
    const dow = Math.floor(((event.clientY - box.top) / box.height) * 7)
    return grid[dow]?.[hour] ?? null
  }
  const show = (event: PointerEvent<HTMLDivElement>) => {
    window.clearTimeout(hold.current)
    setHover(at(event))
  }
  const clear = () => {
    window.clearTimeout(hold.current)
    setHover(null)
  }

  // A value left up by a tap goes away on a tap anywhere else.
  useEffect(() => {
    if (!hover) return
    const outside = (event: globalThis.PointerEvent) => {
      if (area.current?.contains(event.target as Node)) return
      window.clearTimeout(hold.current)
      setHover(null)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [hover])
  useEffect(() => () => window.clearTimeout(hold.current), [])

  const name = (c: HourCell) => `${copy.heatmap.daysLong[c.dow]} ${hh(c.hour)}`
  const summary = peak && quiet ? `${copy.heatmap.peak}: ${name(peak)}, ${usd(peak.vol)}. ${copy.heatmap.quiet}: ${name(quiet)}, ${usd(quiet.vol)}.` : ''

  return (
    // On a wide screen the rows share whatever height the card has, so a taller neighbour leaves no gap under the grid.
    <Draw className="xl:flex xl:flex-1 xl:flex-col">
      <div className="grid grid-cols-[2rem_1fr] gap-x-2 sm:grid-cols-[2.5rem_1fr] xl:max-h-80 xl:flex-1 xl:grid-rows-[auto_1fr]">
        <div />
        <div className="num text-ink-3 mb-2 grid grid-cols-24 text-xs">
          {HOURS.map((h) => (
            <span key={h} className={h % 3 === 0 ? '' : 'invisible'}>
              {String(h).padStart(2, '0')}
            </span>
          ))}
        </div>
        {/* The labels take their height from the cells. On a phone the cells are taller than wide, so a row always fits a 12px label. */}
        <div className="relative">
          <div className="text-ink-3 absolute inset-0 grid grid-rows-7 text-xs leading-none">
            {copy.heatmap.days.map((d) => (
              <span key={d} className="flex items-center">
                {d}
              </span>
            ))}
          </div>
        </div>
        {/* A sideways drag reads along a row; an up or down drag still scrolls the page. */}
        <div
          ref={area}
          role="img"
          aria-label={`${copy.heatmap.title}. ${summary}`}
          className="relative touch-pan-y self-start xl:self-stretch"
          onPointerDown={show}
          onPointerMove={show}
          onPointerLeave={(event) => {
            // A finger "leaves" when it lifts: the value stays up for a moment so it can be read.
            if (event.pointerType !== 'touch') clear()
          }}
          onPointerUp={(event) => {
            if (event.pointerType !== 'touch') return
            window.clearTimeout(hold.current)
            hold.current = window.setTimeout(() => setHover(null), HOLD_MS)
          }}
          onPointerCancel={clear}
        >
          <div className="grid grid-cols-24 xl:h-full xl:min-h-44 xl:grid-rows-7">
            {grid.flatMap((row, dow) =>
              row.map((cell, hour) => (
                <div
                  key={`${dow}-${hour}`}
                  className="aspect-[2/3] p-px sm:aspect-square sm:p-0.5 xl:aspect-auto"
                >
                  {/* The well gives the grid its shape before the tints fade in. The busiest hour gets a soft halo. */}
                  <div className="bg-grey-850 size-full rounded-xs sm:rounded-sm">
                    <div
                      className={cn('draw-fade size-full rounded-[inherit]', cell && cell === peak && 'shadow-peak relative z-[1]')}
                      style={{ background: tint(level(cell?.vol ?? 0, max)), '--n': (dow + hour) * 14 } as CSSProperties}
                    />
                  </div>
                </div>
              )),
            )}
          </div>
          {/* The US cash session: 09:30 to 16:00, Monday to Friday. */}
          <div
            aria-hidden="true"
            className="draw-fade border-grey-50/70 pointer-events-none absolute top-0 rounded-sm border sm:rounded-md"
            style={{ left: `${(9.5 / 24) * 100}%`, width: `${(6.5 / 24) * 100}%`, height: `${(5 / 7) * 100}%`, '--n': 520 } as CSSProperties}
          />
          {hover ? (
            // Centred on the cell, then held inside the grid: it never reaches past the card on a phone or over the day labels.
            <div
              className={cn('pointer-events-none absolute z-10 -translate-y-full pb-2', TIP_W.cls)}
              style={{
                left: `clamp(0px, calc(${((hover.hour + 0.5) / 24) * 100}% - ${TIP_W.css} / 2), calc(100% - ${TIP_W.css}))`,
                top: `${(hover.dow / 7) * 100}%`,
              }}
            >
              <ChartTip
                title={`${copy.heatmap.daysLong[hover.dow]}, ${hh(hover.hour)}${'–'}${hh((hover.hour + 1) % 24)}`}
                rows={[{ key: 'v', label: copy.heatmap.perHour, value: usd(hover.vol) }]}
              />
            </div>
          ) : null}
        </div>
      </div>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-3 pl-10 sm:pl-12">
        <div className="text-ink-3 flex items-center gap-2 text-xs">
          <span aria-hidden="true" className="border-grey-50/70 h-3 w-5 rounded-xs border" />
          <span>
            <span className="text-ink-2">{copy.heatmap.cash}</span>, {copy.heatmap.cashNote}
          </span>
        </div>
        <div className="text-ink-3 flex items-center gap-2 text-xs">
          {copy.heatmap.legendLow}
          <span aria-hidden="true" className="flex gap-0.5">
            {STEPS.map((_, k) => (
              <span key={k} className="size-3 rounded-xs" style={{ background: tint(k) }} />
            ))}
          </span>
          {copy.heatmap.legendHigh}
        </div>
      </div>
    </Draw>
  )
}
