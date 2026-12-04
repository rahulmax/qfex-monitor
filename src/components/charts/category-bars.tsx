'use client'

import { FORMATTERS, type FormatKey } from '@/lib/format'
import { DOT } from '@/lib/series'
import { cn } from '@/lib/cn'
import { Draw } from '@/components/ui/draw'
import { PlotGhost } from '@/components/ui/skeleton'
import { ChartTip } from './chart-tip'
import { BarChart, type TooltipProps } from './tremor/BarChart'
import type { SeriesDef } from './time-series'

type CategoryBarsProps = {
  /** One object per bar: the index label plus a number for each series key. */
  rows: Record<string, number | string | null>[]
  index: string
  series: SeriesDef[]
  format: FormatKey
  tickFormat?: FormatKey
  ariaLabel: string
  height?: 'sm' | 'md' | 'lg'
  /** Stack the series in one bar per row. Use when each row belongs to one series. */
  stacked?: boolean
  /** What the index means, shown as the tooltip title prefix. */
  tipTitle?: (label: string, row: Record<string, unknown>) => string
  allowDecimals?: boolean
  yAxisWidth?: number
  /** On wide screens, grow past `height` to fill the card. */
  fill?: boolean
  className?: string
}

const HEIGHTS = { sm: 'h-48', md: 'h-64', lg: 'h-72' } as const

/** Capped bars over categories rather than dates: histograms and ranked lists. */
export function CategoryBars({
  rows,
  index,
  series,
  format,
  tickFormat,
  ariaLabel,
  height = 'md',
  stacked = false,
  tipTitle,
  allowDecimals = true,
  yAxisWidth = 44,
  fill = false,
  className,
}: CategoryBarsProps) {
  const fmt = FORMATTERS[format]
  // Axis ticks are round numbers, so drop the padding zeros a value would keep ($90.0K reads as $90K).
  const tickFmt = FORMATTERS[tickFormat ?? format]
  const tick = (n: number) => tickFmt(n).replace(/\.0+(?=\D*$)/, '')
  const colorOf = new Map(series.map((s) => [s.label, s.color]))
  const data = rows.map((row) => {
    const out: Record<string, number | string | null | undefined> = { [index]: row[index], _row: undefined }
    for (const s of series) out[s.label] = row[s.key] as number | null
    for (const k of Object.keys(row)) if (k.startsWith('_')) out[k] = row[k]
    return out
  })

  const Tip = ({ active, payload, label }: TooltipProps) => {
    if (!active || !payload?.length) return null
    const items = payload.filter((p) => typeof p.value === 'number' && (!stacked || p.value !== 0))
    if (!items.length) return null
    return (
      <ChartTip
        title={tipTitle ? tipTitle(String(label), payload[0].payload) : String(label)}
        rows={items.map((p) => ({ key: p.category, label: p.category, value: fmt(p.value), dot: DOT[colorOf.get(p.category) ?? 'steel'] }))}
      />
    )
  }

  return (
    <Draw className={cn(fill && 'xl:flex xl:flex-1 xl:flex-col', className)}>
      <div role="group" aria-label={ariaLabel} className={cn('plot', fill && 'xl:min-h-0 xl:flex-1')}>
        <PlotGhost cover gutter={yAxisWidth} className="ghost held" />
        <BarChart
          data={data}
          index={index}
          categories={series.map((s) => s.label)}
          colors={series.map((s) => s.color)}
          valueFormatter={tick}
          showLegend={false}
          yAxisWidth={yAxisWidth}
          tickGap={12}
          capped
          type={stacked ? 'stacked' : 'default'}
          allowDecimals={allowDecimals}
          customTooltip={Tip}
          barCategoryGap={rows.length > 40 ? '16%' : '24%'}
          className={cn('w-full', HEIGHTS[height], fill && 'xl:h-full xl:min-h-64')}
        />
      </div>
    </Draw>
  )
}
