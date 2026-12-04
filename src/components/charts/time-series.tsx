'use client'

import { useMemo } from 'react'
import { common, empty } from '@/content/copy'
import { cn } from '@/lib/cn'
import { FORMATTERS, axisScale, axisTick, dateDay, dateLong, dateShort, daysBetween, niceMax, pct, type FormatKey } from '@/lib/format'
import { DOT } from '@/lib/series'
import { Draw } from '@/components/ui/draw'
import { Empty } from '@/components/ui/empty'
import { sliceRange, useRange } from '@/components/ui/range'
import { PlotGhost } from '@/components/ui/skeleton'
import { ChartTip, type TipRow } from './chart-tip'
import { AreaChart } from './tremor/AreaChart'
import { BarChart, type TooltipProps } from './tremor/BarChart'
import type { AvailableChartColorsKeys } from './tremor/chartColors'
import { LineChart } from './tremor/LineChart'

export type SeriesDef = { key: string; label: string; color: AvailableChartColorsKeys }

type Row = { d: string } & Record<string, number | string | null | undefined>

const HEIGHTS = { xs: 'h-32', sm: 'h-48', md: 'h-64', lg: 'h-72', xl: 'h-72 xl:h-104' } as const

type TimeChartProps = {
  rows: Row[]
  series: SeriesDef[]
  /** How values read in the tooltip. Dollar axes use bare ticks under a unit label. */
  format: FormatKey
  kind: 'capped' | 'stacked' | 'percent' | 'line' | 'area'
  /** Follow the page's range selector. */
  ranged?: boolean
  height?: keyof typeof HEIGHTS
  /** On wide screens, grow past `height` to fill the card, so the plot ends level with its neighbour. */
  fill?: boolean
  ariaLabel: string
  /** Label for a total row in the tooltip of a stack. */
  totalLabel?: string
  showXAxis?: boolean
  /** Series drawn as a line over capped bars, on the same axis: the bars' moving average. */
  overlay?: SeriesDef[]
  /** Start the y axis at the lowest value instead of zero. Lines only. */
  autoMin?: boolean
  /** Tooltip rows for a day, in place of the plotted values. Lets a ratio show its parts. */
  tip?: (d: string) => { rows: TipRow[]; total?: { label: string; value: string }; title?: string } | null
  className?: string
}

/**
 * Every time series on the site. Slices to the page range, formats the axis,
 * and draws in once when it first scrolls into view.
 */
export function TimeChart({
  rows,
  series,
  format,
  kind,
  ranged = true,
  height = 'md',
  fill = false,
  ariaLabel,
  totalLabel,
  showXAxis = true,
  overlay,
  autoMin = false,
  tip,
  className,
}: TimeChartProps) {
  const { range } = useRange()
  const visible = useMemo(() => (ranged ? sliceRange(rows, range) : rows), [rows, ranged, range])

  const all = useMemo(() => (overlay?.length ? [...series, ...overlay] : series), [series, overlay])

  const { data, max } = useMemo(() => {
    let top = 0
    const stacked = kind === 'stacked' || kind === 'percent'
    // Past a year, "26 Feb" names two days: the ticks then carry the year.
    const tickDate = visible.length > 1 && daysBetween(visible[0].d, visible[visible.length - 1].d) >= 365 ? dateLong : dateShort
    const out = visible.map((row) => {
      const point: Record<string, number | string> = { date: tickDate(row.d), _d: row.d }
      let sum = 0
      for (const s of all) {
        const v = row[s.key]
        // A missing value leaves no key at all: the charts find a series with a single value by the keys
        // each row owns, and draw that value as a lone dot.
        if (typeof v !== 'number') continue
        point[s.label] = v
        sum += v
        if (!stacked) top = Math.max(top, v)
      }
      if (stacked) top = Math.max(top, sum)
      return point
    })
    return { data: out, max: top }
  }, [visible, all, kind])

  const dollars = format === 'usd' && kind !== 'percent'
  const scale = axisScale(max)
  const fmt = FORMATTERS[format]
  const tick = dollars ? (n: number) => axisTick(n, scale.div) : kind === 'percent' ? (n: number) => pct(n * 100, 0) : format === 'pct' ? (n: number) => pct(n, Number.isInteger(n) ? 0 : 1) : fmt
  const unit = dollars ? common.unitOf.replace('{unit}', `$${scale.unit}`) : null
  const categories = all.map((s) => s.label)
  const colors = all.map((s) => s.color)
  const colorOf = new Map(all.map((s) => [s.label, s.color]))

  const Tip = ({ active, payload }: TooltipProps) => {
    if (!active || !payload?.length) return null
    // A chart with its own rows shows nothing on a day without them, rather than switching layout.
    if (tip) {
      const d = String(payload[0].payload._d)
      const custom = tip(d)
      return custom ? <ChartTip title={custom.title ?? dateDay(d)} rows={custom.rows} total={custom.total} /> : null
    }
    const items = payload.filter((p) => typeof p.value === 'number')
    const sum = items.reduce((a, p) => a + p.value, 0)
    const shown = kind === 'stacked' || kind === 'percent' ? [...items].reverse() : items
    return (
      <ChartTip
        title={dateDay(String(payload[0].payload._d))}
        rows={shown.map((p) => ({
          key: p.category,
          label: p.category,
          value: fmt(p.value),
          dot: DOT[colorOf.get(p.category) ?? 'steel'],
          aside: kind === 'percent' && sum > 0 ? pct((p.value / sum) * 100, 0) : undefined,
        }))}
        total={totalLabel && items.length > 1 ? { label: totalLabel, value: fmt(sum) } : undefined}
      />
    )
  }

  if (data.length === 0 || max === 0) {
    return <Empty title={empty.chart.title} body={empty.chart.body} className={HEIGHTS[height]} />
  }

  const shared = {
    data,
    index: 'date',
    categories,
    colors,
    valueFormatter: tick,
    showLegend: false,
    showXAxis,
    yAxisWidth: 44,
    tickGap: 28,
    intervalType: 'preserveStartEnd' as const,
    maxValue: kind === 'percent' || autoMin ? undefined : niceMax(max),
    customTooltip: Tip,
    className: cn('w-full', HEIGHTS[height], fill && 'xl:h-full xl:min-h-72'),
  }

  return (
    <Draw className={cn(fill && 'xl:flex xl:flex-1 xl:flex-col', className)}>
      {unit ? <p className="num text-ink-3 mb-2 text-xs">{unit}</p> : null}
      {/* A lone line or area gets a faint halo. The ghost holds the gridlines until the chart has measured itself. */}
      <div
        role="group"
        aria-label={ariaLabel}
        className={cn('plot', fill && 'xl:min-h-0 xl:flex-1', series.length === 1 && (kind === 'line' || kind === 'area') && 'halo-line')}
      >
        <PlotGhost cover axis={showXAxis} className="ghost held" />
        {kind === 'line' ? (
          <LineChart {...shared} autoMinValue={autoMin} connectNulls={false} />
        ) : kind === 'area' ? (
          <AreaChart {...shared} autoMinValue={autoMin} fill="gradient" />
        ) : (
          <BarChart
            {...shared}
            capped={kind === 'capped'}
            lines={overlay?.map((s) => s.label)}
            type={kind === 'capped' ? 'default' : kind}
            barCategoryGap={data.length > 60 ? '18%' : '28%'}
          />
        )}
      </div>
    </Draw>
  )
}
