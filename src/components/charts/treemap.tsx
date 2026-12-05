'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { classes, overview } from '@/content/copy'
import type { AssetClass, Market } from '@/data/types'
import { cn } from '@/lib/cn'
import { share, usd } from '@/lib/format'
import { CLASS_DOT, CLASS_ORDER, CLASS_TILE } from '@/lib/series'
import { Draw } from '@/components/ui/draw'
import { Empty } from '@/components/ui/empty'
import { ChartTip } from './chart-tip'

type Rect = { x: number; y: number; w: number; h: number }
type Placed<T> = Rect & { data: T }

/** Lays out one row of a squarified treemap along the rectangle's shorter side; returns what is left. */
const layoutRow = <T,>(row: { area: number; data: T }[], r: Rect, out: Placed<T>[]): Rect => {
  const total = row.reduce((a, n) => a + n.area, 0)
  if (r.w >= r.h) {
    const w = total / r.h
    let y = r.y
    for (const n of row) {
      const h = n.area / w
      out.push({ x: r.x, y, w, h, data: n.data })
      y += h
    }
    return { x: r.x + w, y: r.y, w: r.w - w, h: r.h }
  }
  const h = total / r.w
  let x = r.x
  for (const n of row) {
    const w = n.area / h
    out.push({ x, y: r.y, w, h, data: n.data })
    x += w
  }
  return { x: r.x, y: r.y + h, w: r.w, h: r.h - h }
}

/**
 * Squarified treemap (Bruls, Huizing, van Wijk): areas proportional to value, tiles as close to square
 * as the order allows. Items marked `last` go after the rest whatever their size.
 */
export const squarify = <T,>(
  items: { value: number; data: T; last?: boolean }[],
  rect: Rect,
): Placed<T>[] => {
  const total = items.reduce((a, n) => a + Math.max(0, n.value), 0)
  if (total <= 0 || rect.w <= 0 || rect.h <= 0) return []
  const scale = (rect.w * rect.h) / total
  const nodes = items
    .filter((n) => n.value > 0)
    .sort((a, b) => Number(!!a.last) - Number(!!b.last) || b.value - a.value)
    .map((n) => ({ area: n.value * scale, data: n.data }))
  const worst = (row: { area: number }[], side: number) => {
    const s = row.reduce((a, n) => a + n.area, 0)
    const max = Math.max(...row.map((n) => n.area))
    const min = Math.min(...row.map((n) => n.area))
    return Math.max((side * side * max) / (s * s), (s * s) / (side * side * min))
  }
  const out: Placed<T>[] = []
  let r = rect
  let row: typeof nodes = []
  let i = 0
  while (i < nodes.length) {
    const side = Math.min(r.w, r.h)
    if (!row.length || worst([...row, nodes[i]], side) <= worst(row, side)) {
      row.push(nodes[i])
      i += 1
    } else {
      r = layoutRow(row, r, out)
      row = []
    }
  }
  if (row.length) layoutRow(row, r, out)
  return out
}

export type MapMeasure = 'volume' | 'oi'

type Tile = { key: string; cls: AssetClass; label: string; value: number; others: number }

/**
 * A market gets a tile of its own when its area would be at least this, in px² (40 × 40, or 32 × 32
 * on a phone): enough for its symbol. The rest are drawn as one tile per class. The count follows
 * the card's size.
 */
const MIN_AREA = 1_600
const MIN_AREA_NARROW = 1_000
const NARROW = 640
/** The grouped tile goes in a strip of its own when the strip is at least this wide; thinner, it joins the layout. */
const MIN_STRIP = 28
/** Gap between class blocks, and between tiles, in px. */
const CLASS_GAP = 4
const TILE_GAP = 2

/** Every active market as a tile, area by volume or open interest, grouped by asset class. */
export function MarketMap({
  markets,
  measure,
  className,
}: {
  markets: Market[]
  measure: MapMeasure
  className?: string
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  const [hover, setHover] = useState<string | null>(null)
  const t = overview.map

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const ro = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ w: Math.round(width), h: Math.round(height) })
    })
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const valueOf = (m: Market) => (measure === 'volume' ? m.vol24h : m.oi)
  const total = useMemo(
    () => markets.reduce((a, m) => a + Math.max(0, measure === 'volume' ? m.vol24h : m.oi), 0),
    [markets, measure],
  )

  const groups = useMemo(() => {
    // Until the map is measured, nothing is drawn, so the floor only needs the size once it is known.
    const floor = size
      ? ((size.w < NARROW ? MIN_AREA_NARROW : MIN_AREA) / (size.w * size.h)) * total
      : Infinity
    const named = new Set(markets.filter((m) => valueOf(m) > 0 && valueOf(m) >= floor).map((m) => m.ticker))
    return CLASS_ORDER.map((cls) => {
      const ms = markets.filter((m) => m.class === cls && valueOf(m) > 0)
      // A group of one is just that market.
      const rest = ms.filter((m) => !named.has(m.ticker))
      const big = rest.length === 1 ? ms : ms.filter((m) => named.has(m.ticker))
      const small = rest.length === 1 ? [] : rest
      const tiles: Tile[] = big.map((m) => ({
        key: m.ticker,
        cls,
        label: m.symbol,
        value: valueOf(m),
        others: 0,
      }))
      if (small.length) {
        tiles.push({
          key: `${cls}-others`,
          cls,
          label: t.others.replace('{n}', String(small.length)),
          value: small.reduce((a, m) => a + valueOf(m), 0),
          others: small.length,
        })
      }
      return { cls, tiles, value: tiles.reduce((a, x) => a + x.value, 0) }
    }).filter((g) => g.value > 0)
    // valueOf only reads `measure`, which is a dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [markets, measure, t.others, size, total])

  const placed = useMemo(() => {
    if (!size) return []
    const blocks = squarify(
      groups.map((g) => ({ value: g.value, data: g })),
      { x: 0, y: 0, w: size.w, h: size.h },
    )
    return blocks.flatMap((b) => {
      const inner = { x: b.x + CLASS_GAP / 2, y: b.y + CLASS_GAP / 2, w: b.w - CLASS_GAP, h: b.h - CLASS_GAP }
      const rest = b.data.tiles.find((tile) => tile.others > 0)
      const named = b.data.tiles.filter((tile) => tile.others === 0)
      // The grouped markets take a strip along the far edge, so the last named market is never pressed
      // into a sliver beside it. Named markets fill what is left, largest first. When the group is most
      // of the class, a strip would squeeze the named markets instead, so it joins the layout last.
      const along = inner.w >= inner.h
      const part = rest ? rest.value / b.data.value : 0
      const strip = rest && named.length ? part * (along ? inner.w : inner.h) : 0
      if (rest && strip >= MIN_STRIP && part <= 0.5) {
        const main = along ? { ...inner, w: inner.w - strip } : { ...inner, h: inner.h - strip }
        const side = along
          ? { x: inner.x + inner.w - strip, y: inner.y, w: strip, h: inner.h }
          : { x: inner.x, y: inner.y + inner.h - strip, w: inner.w, h: strip }
        return [
          ...squarify(
            named.map((tile) => ({ value: tile.value, data: tile })),
            main,
          ),
          { ...side, data: rest },
        ]
      }
      return squarify(
        b.data.tiles.map((tile) => ({ value: tile.value, data: tile, last: tile.others > 0 })),
        inner,
      )
    })
  }, [groups, size])

  const largest = useMemo(
    () =>
      [...markets]
        .sort((a, b) => valueOf(b) - valueOf(a))
        .slice(0, 5)
        .map((m) => `${m.symbol} ${usd(valueOf(m))}`)
        .join(', '),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [markets, measure],
  )

  if (total <= 0) return <Empty kind="none" className="h-96" />

  const hovered = placed.find((p) => p.data.key === hover) ?? null

  return (
    <Draw className={className}>
      <div
        ref={ref}
        role="img"
        aria-label={t.aria.replace('{measure}', t.by[measure].toLowerCase()).replace('{list}', largest)}
        className="relative h-[32rem] w-full sm:h-96 xl:h-[34rem]"
        onMouseLeave={() => setHover(null)}
      >
        {placed.map((p) => {
          const w = p.w - TILE_GAP
          const h = p.h - TILE_GAP
          if (w <= 0 || h <= 0) return null
          const roomy = w >= 52 && h >= 34
          const named = w >= 34 && h >= 18
          return (
            <div
              key={p.data.key}
              onMouseEnter={() => setHover(p.data.key)}
              // A tap shows the tile's tooltip; a second tap hides it.
              onClick={() => setHover((h) => (h === p.data.key ? null : p.data.key))}
              className={cn(
                'absolute overflow-hidden rounded-sm ring-1 transition-colors duration-150 ring-inset',
                CLASS_TILE[p.data.cls],
                hover === p.data.key && 'brightness-150',
              )}
              style={{ left: p.x + TILE_GAP / 2, top: p.y + TILE_GAP / 2, width: w, height: h }}
            >
              {named ? (
                <div className="flex flex-col px-1.5 py-1 leading-tight">
                  <span className={cn('text-ink truncate font-semibold', roomy ? 'text-xs' : 'text-[10px]')}>
                    {p.data.label}
                  </span>
                  {roomy ? (
                    <span className="num text-ink-2 truncate text-[11px]">{usd(p.data.value)}</span>
                  ) : null}
                </div>
              ) : null}
            </div>
          )
        })}
        {hovered ? (
          <div
            className="pointer-events-none absolute z-10"
            style={{
              left: Math.min(Math.max(hovered.x + hovered.w / 2, 90), (size?.w ?? 0) - 90),
              top: hovered.y + Math.min(hovered.h / 2, 40),
              transform: 'translate(-50%, 0)',
            }}
          >
            <ChartTip
              title={
                hovered.data.others
                  ? t.othersTip.replace('{n}', String(hovered.data.others))
                  : hovered.data.label
              }
              rows={[
                {
                  key: 'v',
                  label: classes[hovered.data.cls].label,
                  value: usd(hovered.data.value),
                  dot: CLASS_DOT[hovered.data.cls],
                  aside: share(hovered.data.value / total, 1),
                },
              ]}
            />
          </div>
        ) : null}
      </div>
      {/* Every tile's figure, for screen readers: the picture's label names only the largest. */}
      <ul className="sr-only">
        {groups.flatMap((g) =>
          g.tiles.map((tile) => (
            <li key={tile.key}>
              {`${tile.others ? t.othersTip.replace('{n}', String(tile.others)) : tile.label}, ${classes[tile.cls].label}: ${usd(tile.value)}, ${share(tile.value / total, 1)}`}
            </li>
          )),
        )}
      </ul>
    </Draw>
  )
}
