'use client'

import { hours as t } from '@/content/copy'
import type { Weekend } from '@/data/types'
import { dateShort, int, pct, share } from '@/lib/format'
import { ChartTip } from '@/components/charts/chart-tip'
import { ScatterChart, type ScatterTooltipProps } from '@/components/charts/tremor/ScatterChart'
import { Card } from '@/components/ui/card'
import { Draw } from '@/components/ui/draw'
import { Stat } from '@/components/ui/kpi'

/** Weekend move against Monday's move. Dots on the dashed line mean the weekend price was right. */
export function WeekendCard({ weekend, i, className }: { weekend: Weekend; i?: number; className?: string }) {
  const w = t.weekend
  const worst = Math.max(...weekend.points.flatMap((p) => [Math.abs(p.weekendMove), Math.abs(p.mondayMove)]), 1)
  const limit = Math.ceil(worst)

  const Tip = ({ active, payload }: ScatterTooltipProps) => {
    if (!active || !payload) return null
    return (
      <ChartTip
        title={`${payload.symbol}, ${w.tooltip.week.replace('{date}', dateShort(String(payload.week)))}`}
        rows={[
          { key: 'w', label: w.tooltip.weekend, value: pct(payload.weekendMove, 2, true) },
          { key: 'm', label: w.tooltip.monday, value: pct(payload.mondayMove, 2, true) },
        ]}
      />
    )
  }

  return (
    <Card
      title={w.title}
      lede={w.lede}
      footnote={w.footnote}
      i={i}
      className={className}
      summary={
        <div className="grid grid-cols-2 gap-x-8 gap-y-4 sm:grid-cols-4">
          <Stat label={w.stat.hit.label} hint={w.stat.hit.note} value={share(weekend.directionHitRate, 0)} />
          <Stat label={w.stat.corr.label} hint={w.stat.corr.note} value={weekend.correlation == null ? '–' : weekend.correlation.toFixed(2)} />
          <Stat label={w.stat.err.label} hint={w.stat.err.note} value={weekend.medianError == null ? '–' : t.weekend.points.replace('{n}', weekend.medianError.toFixed(2))} />
          <Stat label={w.stat.n.label} hint={w.stat.n.note} value={int(weekend.n)} />
        </div>
      }
    >
      <Draw>
        <div className="grid grid-cols-[1rem_1fr] items-center gap-x-1">
          <p className="text-ink-3 text-2xs [writing-mode:vertical-rl] rotate-180 text-center whitespace-nowrap">{w.y}</p>
          <ScatterChart
            data={weekend.points}
            x="weekendMove"
            y="mondayMove"
            limit={limit}
            valueFormatter={(v) => pct(v, 0, true)}
            customTooltip={Tip}
            className="h-72"
            role="img"
            aria-label={w.aria.replace('{n}', String(weekend.points.length))}
          />
          <span />
          <p className="text-ink-3 mt-2 pl-11 text-center text-2xs">{w.x}</p>
        </div>
        <p className="text-ink-3 mt-3 flex items-center gap-2 text-xs">
          <span aria-hidden="true" className="border-grey-300 w-5 border-t border-dashed" />
          {w.line}
        </p>
      </Draw>
    </Card>
  )
}
