'use client'

import {
  AreaSeries,
  BaselineSeries,
  CandlestickSeries,
  ColorType,
  createChart,
  LineSeries,
  LineStyle,
  type IChartApi,
  type ISeriesApi,
  type UTCTimestamp,
} from 'lightweight-charts'
import { useEffect, useRef } from 'react'
import type { Candle, QfexStream, XyzStream } from '@/lib/live/market'
import { cn } from '@/lib/cn'

/**
 * Live charts on TradingView's Lightweight Charts (canvas), which update one bar in place; the SVG
 * charts elsewhere redraw everything on each change and cannot keep up with a feed. Colours come
 * from the theme tokens. Times are UTC, as everywhere on the site.
 */

/** A token as rgb(), which the chart library parses; the theme defines them in hsl(). */
function token(name: string): string {
  const probe = document.createElement('span')
  probe.style.color = `var(${name})`
  document.body.appendChild(probe)
  const rgb = getComputedStyle(probe).color
  probe.remove()
  return rgb
}

function baseChart(el: HTMLElement): IChartApi {
  const line = token('--color-line')
  return createChart(el, {
    autoSize: true,
    layout: {
      background: { type: ColorType.Solid, color: 'transparent' },
      textColor: token('--color-ink-3'),
      fontFamily: getComputedStyle(document.body).fontFamily,
      fontSize: 12,
      // Attribution is given in the card's footnote instead, as the licence allows.
      attributionLogo: false,
    },
    grid: { vertLines: { visible: false }, horzLines: { color: line } },
    rightPriceScale: { borderColor: token('--color-line-strong') },
    timeScale: { borderColor: token('--color-line-strong'), timeVisible: true, secondsVisible: false, rightOffset: 4 },
    crosshair: {
      vertLine: { color: token('--color-grey-500'), labelBackgroundColor: token('--color-grey-500') },
      horzLine: { color: token('--color-grey-500'), labelBackgroundColor: token('--color-grey-500') },
    },
    localization: { locale: 'en-GB' },
    // The wheel and vertical swipes scroll the page, not the chart; drag pans, pinch and the axes zoom.
    handleScroll: { mouseWheel: false, pressedMouseMove: true, horzTouchDrag: true, vertTouchDrag: false },
    handleScale: { mouseWheel: false, pinch: true, axisPressedMouseMove: true, axisDoubleClickReset: true },
  })
}

const bar = (c: Candle) => ({ time: c.t as UTCTimestamp, open: c.o, high: c.h, low: c.l, close: c.c })
const point = (c: Candle, k: number) => ({ time: c.t as UTCTimestamp, value: c.c * k })

/**
 * QFEX's 1-minute candles and, when trade.xyz lists the market, its 1-minute closes as a line.
 * `xyzScale` turns a trade.xyz price into the QFEX market's currency (1 for USD markets).
 */
export function LivePriceChart({
  qfex,
  xyz,
  xyzScale = 1,
  digits = 2,
  label,
  className,
}: {
  qfex: QfexStream | null
  xyz: XyzStream | null
  xyzScale?: number
  /** Decimals on the price axis, as the site's price format gives them for this market. */
  digits?: number
  label: string
  className?: string
}) {
  const el = useRef<HTMLDivElement>(null)
  const chart = useRef<IChartApi | null>(null)
  const candles = useRef<ISeriesApi<'Candlestick'> | null>(null)
  const line = useRef<ISeriesApi<'Line'> | null>(null)

  useEffect(() => {
    if (!el.current) return
    const c = baseChart(el.current)
    const up = token('--color-accent-400')
    const down = token('--color-coral-400')
    candles.current = c.addSeries(CandlestickSeries, { upColor: up, downColor: down, wickUpColor: up, wickDownColor: down, borderVisible: false, priceLineVisible: true })
    chart.current = c
    return () => {
      c.remove()
      chart.current = null
      candles.current = null
      line.current = null
    }
  }, [])

  // Prices on the axis and labels as the rest of the site writes them: separators, and decimals by size.
  useEffect(() => {
    chart.current?.applyOptions({
      localization: {
        locale: 'en-GB',
        priceFormatter: (p: number) => p.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }),
      },
    })
    candles.current?.applyOptions({ priceFormat: { type: 'price', precision: digits, minMove: 10 ** -digits } })
  }, [digits])

  useEffect(() => {
    if (!qfex) return
    const draw = () => {
      candles.current?.setData(qfex.candles.map(bar))
      chart.current?.timeScale().scrollToRealTime()
    }
    if (qfex.loaded) draw()
    const offReset = qfex.onReset(draw)
    const offCandle = qfex.onCandle((c) => candles.current?.update(bar(c)))
    return () => {
      offReset()
      offCandle()
    }
  }, [qfex])

  useEffect(() => {
    const c = chart.current
    if (!xyz || !c) return
    const series = c.addSeries(LineSeries, {
      color: token('--color-peri-400'),
      lineWidth: 2,
      lineStyle: LineStyle.Solid,
      priceLineVisible: false,
      lastValueVisible: true,
      crosshairMarkerVisible: false,
    })
    line.current = series
    const draw = () => series.setData(xyz.candles.map((x) => point(x, xyzScale)))
    if (xyz.loaded) draw()
    const offReset = xyz.onReset(draw)
    const offCandle = xyz.onCandle((x) => series.update(point(x, xyzScale)))
    return () => {
      offReset()
      offCandle()
      if (chart.current) chart.current.removeSeries(series)
      line.current = null
    }
  }, [xyz, xyzScale])

  return <div ref={el} role="img" aria-label={label} className={cn('h-80 w-full sm:h-96', className)} />
}

/**
 * QFEX against trade.xyz, minute by minute: (QFEX close ÷ trade.xyz close − 1) in basis points, for
 * every minute both have a candle. Updates as either venue's newest minute moves.
 */
export function LiveGapChart({
  qfex,
  xyz,
  xyzScale = 1,
  label,
  className,
}: {
  qfex: QfexStream
  xyz: XyzStream
  xyzScale?: number
  label: string
  className?: string
}) {
  const el = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!el.current) return
    const chart = baseChart(el.current)
    const series = chart.addSeries(LineSeries, {
      color: token('--color-accent-400'),
      lineWidth: 2,
      priceLineVisible: false,
      priceFormat: { type: 'custom', formatter: (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(1)}`, minMove: 0.1 },
    })
    series.createPriceLine({ price: 0, color: token('--color-line-strong'), lineWidth: 1, lineStyle: LineStyle.Solid, axisLabelVisible: false })
    const gapAt = (t: number) => {
      const q = qfex.candles.findLast((c) => c.t === t)
      const x = xyz.candles.findLast((c) => c.t === t)
      return q && x ? (q.c / (x.c * xyzScale) - 1) * 1e4 : null
    }
    const draw = () => {
      if (!qfex.loaded || !xyz.loaded) return
      const byMinute = new Map(xyz.candles.map((c) => [c.t, c.c * xyzScale]))
      series.setData(
        qfex.candles.flatMap((c) => {
          const x = byMinute.get(c.t)
          return x ? [{ time: c.t as UTCTimestamp, value: (c.c / x - 1) * 1e4 }] : []
        }),
      )
      chart.timeScale().scrollToRealTime()
    }
    const update = (c: Candle) => {
      if (!qfex.loaded || !xyz.loaded) return
      const gap = gapAt(c.t)
      const last = series.data().at(-1)
      // The series only moves forward; a minute older than its last point is left as it is.
      if (gap !== null && (!last || (last.time as number) <= c.t)) series.update({ time: c.t as UTCTimestamp, value: gap })
    }
    draw()
    const offs = [qfex.onReset(draw), xyz.onReset(draw), qfex.onCandle(update), xyz.onCandle(update)]
    return () => {
      for (const off of offs) off()
      chart.remove()
    }
  }, [qfex, xyz, xyzScale])

  return <div ref={el} role="img" aria-label={label} className={cn('h-48 w-full', className)} />
}

export type HistoryLine = {
  key: string
  /** A theme colour token, e.g. '--color-accent-400'. */
  color: string
  /** Times in UTC ms, oldest first. */
  points: { t: number; v: number }[]
}

/**
 * A market's history beside its live chart, drawn the same way: daily or hourly points, the same
 * axes, crosshair and drag to pan. `baseline` shades above zero in the accent and below in coral
 * (funding, premium); `area` is one filled line (open interest); `lines` draws each line plainly.
 */
export function HistoryChart({
  kind,
  lines,
  format,
  hourly = false,
  label,
  className,
}: {
  kind: 'baseline' | 'area' | 'lines'
  lines: HistoryLine[]
  /** How a value reads on the axis and crosshair. Pass a stable function. */
  format: (v: number) => string
  hourly?: boolean
  label: string
  className?: string
}) {
  const el = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!el.current) return
    const c = baseChart(el.current)
    c.applyOptions({ timeScale: { timeVisible: hourly, rightOffset: 2 }, localization: { locale: 'en-GB', priceFormatter: format } })
    const priceFormat = { type: 'custom' as const, formatter: format, minMove: 0.01 }
    const pointsOf = (l: HistoryLine) => l.points.map((p) => ({ time: Math.floor(p.t / 1000) as UTCTimestamp, value: p.v }))
    for (const l of lines) {
      const color = token(l.color)
      if (kind === 'baseline') {
        const up = token('--color-accent-400')
        const down = token('--color-coral-400')
        const series = c.addSeries(BaselineSeries, {
          baseValue: { type: 'price', price: 0 },
          topLineColor: up,
          topFillColor1: fade(up, 0.28),
          topFillColor2: fade(up, 0.02),
          bottomLineColor: down,
          bottomFillColor1: fade(down, 0.02),
          bottomFillColor2: fade(down, 0.28),
          lineWidth: 2,
          priceLineVisible: false,
          priceFormat,
        })
        series.setData(pointsOf(l))
        series.createPriceLine({ price: 0, color: token('--color-line-strong'), lineWidth: 1, lineStyle: LineStyle.Solid, axisLabelVisible: false })
      } else if (kind === 'area') {
        const series = c.addSeries(AreaSeries, { lineColor: color, topColor: fade(color, 0.28), bottomColor: fade(color, 0.02), lineWidth: 2, priceLineVisible: false, priceFormat })
        series.setData(pointsOf(l))
      } else {
        const series = c.addSeries(LineSeries, { color, lineWidth: 2, priceLineVisible: false, priceFormat })
        series.setData(pointsOf(l))
      }
    }
    c.timeScale().fitContent()
    return () => c.remove()
  }, [kind, lines, format, hourly])

  return <div ref={el} role="img" aria-label={label} className={cn('h-72 w-full', className)} />
}

/** rgb(r, g, b) at an alpha, for fills under a line. */
function fade(rgb: string, alpha: number): string {
  const m = rgb.match(/\d+(\.\d+)?/g)
  return m && m.length >= 3 ? `rgba(${m[0]}, ${m[1]}, ${m[2]}, ${alpha})` : rgb
}
