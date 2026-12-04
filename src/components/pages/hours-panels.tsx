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
  // One wild move would flatten every other dot, so the frame covers 97% of the
  // moves and the few beyond it sit on the edge. The tooltip keeps the true value.
  const sizes = weekend.points.flatMap((p) => [Math.abs(p.weekendMove), Math.abs(p.mondayMove)]).sort((x, y) => x - y)
  const typical = sizes.length ? sizes[Math.min(sizes.length - 1, Math.floor(sizes.length * 0.97))] : 1
  const limit = [1, 2, 4, 6, 8, 10, 16, 20, 30, 40, 60, 100].find((step) => step >= typical) ?? Math.ceil(typical)
  const clamp = (v: number) => Math.max(-limit, Math.min(limit, v))
  const points = weekend.points.map((p) => ({ ...p, px: clamp(p.weekendMove), py: clamp(p.mondayMove) }))
  const beyond = points.filter((p) => p.px !== p.weekendMove || p.py !== p.mondayMove).length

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
        <div className="grid grid-cols-2 items-end gap-x-8 gap-y-4 sm:grid-cols-4">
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
            data={points}
            x="px"
            y="py"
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
        <div className="text-ink-3 mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
          <p className="flex items-center gap-2">
            <span aria-hidden="true" className="border-grey-300 w-5 border-t border-dashed" />
            {w.line}
          </p>
          {beyond ? <p className="num">{(beyond === 1 ? w.beyond.one : w.beyond.many).replace('{n}', String(beyond)).replace('{limit}', String(limit))}</p> : null}
        </div>
      </Draw>
    </Card>
  )
}
