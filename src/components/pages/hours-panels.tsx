'use client'

import { type ReactNode, useState } from 'react'
import { hours as t, sessions, venues } from '@/content/copy'
import type { Premium, Weekend } from '@/data/types'
import { bps, dateShort, int, pct, share } from '@/lib/format'
import { SESSION_DOT } from '@/lib/series'
import { CategoryBars } from '@/components/charts/category-bars'
import { ChartTip } from '@/components/charts/chart-tip'
import { TimeChart } from '@/components/charts/time-series'
import { ScatterChart, type ScatterTooltipProps } from '@/components/charts/tremor/ScatterChart'
import { Card } from '@/components/ui/card'
import { Draw } from '@/components/ui/draw'
import { Stat, StatRow } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { Segmented } from '@/components/ui/segmented'

type Day = { d: string; open: number; closed: number }
type Scope = 'shared' | 'all'

const WINDOW = 7

/** Off-hours volume over the trailing week ÷ all volume over it. One weekend day alone is always 100%. */
function trailing(days: Day[]) {
  return days.slice(WINDOW - 1).map((day, k) => {
    const span = days.slice(k, k + WINDOW)
    const closed = span.reduce((a, x) => a + x.closed, 0)
    const total = span.reduce((a, x) => a + x.closed + x.open, 0)
    return { d: day.d, share: total > 0 ? closed / total : null }
  })
}

/**
 * The off-hours share as a line. On the tickers both venues list it is drawn
 * for QFEX and trade.xyz together; across all measured markets, for QFEX alone.
 */
export function OffHoursTrendCard({
  all,
  shared,
  markets,
  i,
  className,
}: {
  all: Day[]
  shared: { qfex: Day[]; xyz: Day[]; tickers: number } | null
  markets: number
  i?: number
  className?: string
}) {
  const [scope, setScope] = useState<Scope>(shared ? 'shared' : 'all')
  const c = t.trend
  const both = scope === 'shared' && shared
  const qfex = trailing(both ? shared.qfex : all)
  const xyz = both ? new Map(trailing(shared.xyz).map((row) => [row.d, row.share])) : null
  const rows = qfex.map((row) => ({ d: row.d, qfex: row.share, xyz: xyz?.get(row.d) ?? null }))
  const line = rows.flatMap((row) => (row.qfex == null ? [] : [row.qfex]))
  const series = [
    { key: 'qfex', label: venues.qfex.label, color: 'accent' as const },
    ...(both ? [{ key: 'xyz', label: venues.xyz.label, color: 'peri' as const }] : []),
  ]

  return (
    <Card
      title={c.title}
      method="closedShare"
      lede={(both ? c.lede.shared : c.lede.all).replace('{n}', String(both ? shared.tickers : markets))}
      i={i}
      className={className}
      actions={
        shared ? (
          <Segmented
            size="sm"
            label={c.scope.label}
            value={scope}
            onChange={setScope}
            options={[
              { value: 'shared', label: c.scope.shared },
              { value: 'all', label: c.scope.all },
            ]}
          />
        ) : null
      }
      summary={
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <StatRow>
            <Stat
              label={c.stat.latest}
              value={share(line.at(-1))}
              note={rows.length ? dateShort(rows[rows.length - 1].d) : undefined}
            />
            <Stat label={c.stat.high} value={share(line.length ? Math.max(...line) : null)} />
            <Stat label={c.stat.low} value={share(line.length ? Math.min(...line) : null)} />
          </StatRow>
          <Legend
            items={series.map((s) => ({
              key: s.key,
              label: s.label,
              dot: s.key === 'qfex' ? 'bg-accent-400' : 'bg-peri-400',
              line: true,
            }))}
          />
        </div>
      }
    >
      <TimeChart
        rows={rows}
        series={series}
        format="share"
        kind="line"
        ranged={false}
        height="lg"
        fill
        ariaLabel={c.title}
      />
    </Card>
  )
}

/** One bar per weekend: how often the weekend move pointed the way Monday went. The spread is the point. */
export function ByWeekendCard({
  weekend,
  pictogram,
  i,
  className,
}: {
  weekend: Weekend
  pictogram?: ReactNode
  i?: number
  className?: string
}) {
  const c = t.byWeekend
  const rows = weekend.perWeekend
    .filter((w) => w.hitRate != null)
    .map((w) => ({ week: dateShort(w.week), hit: w.hitRate as number, _n: w.n }))
  const rates = rows.map((r) => r.hit)
  const best = rows.reduce<(typeof rows)[number] | null>((a, r) => (!a || r.hit > a.hit ? r : a), null)
  const worst = rows.reduce<(typeof rows)[number] | null>((a, r) => (!a || r.hit < a.hit ? r : a), null)
  return (
    <Card
      title={c.title}
      method="weekend"
      lede={c.lede}
      footnote={c.footnote}
      pictogram={pictogram}
      i={i}
      className={className}
      summary={
        <StatRow>
          <Stat label={c.stat.best} value={share(best?.hit, 0)} note={best?.week} />
          <Stat label={c.stat.worst} value={share(worst?.hit, 0)} note={worst?.week} />
          <Stat
            label={c.stat.above}
            value={int(rates.filter((r) => r > 0.5).length)}
            note={c.stat.of.replace('{n}', String(rates.length))}
          />
        </StatRow>
      }
    >
      <CategoryBars
        rows={rows}
        index="week"
        series={[{ key: 'hit', label: c.series, color: 'accent' }]}
        format="share"
        ariaLabel={`${c.title}. ${rows.map((r) => `${r.week}: ${share(r.hit, 0)}`).join(', ')}.`}
        height="md"
        fill
        tipTitle={(label, row) => `${c.tip.replace('{date}', label)} · ${c.markets} ${String(row._n)}`}
      />
    </Card>
  )
}

/** Weekend move against Monday's move. Dots on the dashed line mean the weekend price was right. */
export function WeekendCard({
  weekend,
  pictogram,
  i,
  className,
}: {
  weekend: Weekend
  pictogram?: ReactNode
  i?: number
  className?: string
}) {
  const w = t.weekend
  const loo = weekend.leaveOneOut
  const range = (r: { min: number; max: number } | null | undefined, text: (v: number) => string) =>
    r ? w.stat.range.replace('{low}', text(r.min)).replace('{high}', text(r.max)) : undefined
  const two = (v: number) => v.toFixed(2)
  // One wild move would flatten every other dot, so the frame covers 97% of the
  // moves and the few beyond it sit on the edge. The tooltip keeps the true value.
  const sizes = weekend.points
    .flatMap((p) => [Math.abs(p.weekendMove), Math.abs(p.mondayMove)])
    .sort((x, y) => x - y)
  const typical = sizes.length ? sizes[Math.min(sizes.length - 1, Math.floor(sizes.length * 0.97))] : 1
  const limit =
    [1, 2, 4, 6, 8, 10, 16, 20, 30, 40, 60, 100].find((step) => step >= typical) ?? Math.ceil(typical)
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
      method="weekend"
      lede={w.lede}
      footnote={w.footnote.replace('{n}', String(weekend.weekends))}
      pictogram={pictogram}
      i={i}
      className={className}
      summary={
        // Sized by the card, not the screen: the card is narrower on a wide screen than on a tablet.
        <div className="@container">
          <div className="grid grid-cols-2 items-start gap-x-6 gap-y-4 @md:grid-cols-3 @[37rem]:grid-cols-[repeat(5,auto)] @[37rem]:justify-between">
            <Stat
              label={w.stat.hit.label}
              hint={w.stat.hit.note}
              value={share(weekend.directionHitRate, 0)}
              note={range(loo.hitRate, (v) => share(v, 0))}
            />
            <Stat
              label={w.stat.corr.label}
              hint={w.stat.corr.note}
              value={weekend.correlation == null ? '–' : two(weekend.correlation)}
              note={range(loo.correlation, two)}
            />
            <Stat
              label={w.stat.slope.label}
              hint={w.stat.slope.note}
              value={weekend.slope == null ? '–' : two(weekend.slope)}
              note={range(loo.slope, two)}
            />
            <Stat
              label={w.stat.err.label}
              hint={w.stat.err.note}
              value={
                weekend.medianError == null
                  ? '–'
                  : t.weekend.points.replace('{n}', weekend.medianError.toFixed(2))
              }
            />
            <Stat
              label={w.stat.n.label}
              hint={w.stat.n.hint
                .replace('{markets}', String(weekend.markets))
                .replace('{weekends}', String(weekend.weekends))}
              value={int(weekend.n)}
              note={w.stat.n.note.replace('{weekends}', String(weekend.weekends))}
            />
          </div>
        </div>
      }
    >
      <Draw>
        <div className="grid grid-cols-[1rem_1fr] items-center gap-x-1">
          <p className="text-ink-3 rotate-180 text-center text-xs whitespace-nowrap [writing-mode:vertical-rl]">
            {w.y}
          </p>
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
          <p className="text-ink-3 mt-2 pl-11 text-center text-xs">{w.x}</p>
        </div>
        <div className="text-ink-3 mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs">
          <p className="flex items-center gap-2">
            <span aria-hidden="true" className="border-grey-300 w-5 border-t border-dashed" />
            {w.line}
          </p>
          {beyond ? (
            <p className="num">
              {(beyond === 1 ? w.beyond.one : w.beyond.many)
                .replace('{n}', String(beyond))
                .replace('{limit}', String(limit))}
            </p>
          ) : null}
        </div>
      </Draw>
    </Card>
  )
}

const signedBps = (n: number) => `${n > 0 ? '+' : ''}${bps(n)}`

/**
 * The gap between QFEX's last trade of each hour and QFEX's index, by session. Each row's bar is
 * the 90th percentile, faint, with the median solid inside it, on one scale for every session.
 */
export function IndexGapCard({ premium, i, className }: { premium: Premium; i?: number; className?: string }) {
  const g = t.gap
  const top = Math.max(...premium.sessions.map((s) => s.p90AbsBps), 0)
  const footnote = g.footnote
    .replace('{n}', String(premium.markets))
    .replace('{from}', dateShort(premium.from))
    .replace('{to}', dateShort(premium.to))
    .replace('{dropped}', int(premium.dropped))

  return (
    <Card
      title={g.title}
      lede={g.lede}
      footnote={footnote}
      method="indexGap"
      i={i}
      className={className}
      summary={
        <Legend
          items={[
            { key: 'median', label: g.median, dot: 'bg-accent-400' },
            { key: 'p90', label: g.p90, dot: 'bg-accent-400/30' },
          ]}
        />
      }
    >
      <table className="w-full text-sm">
        <caption className="sr-only">{g.title}</caption>
        <thead>
          <tr className="text-ink-3 text-xs">
            <th scope="col" className="pb-2 text-left font-normal">
              <span className="sr-only">{g.session}</span>
            </th>
            <th scope="col" className="hidden w-1/2 pb-2 font-normal sm:table-cell">
              <span className="sr-only">{g.median}</span>
            </th>
            <th scope="col" className="pb-2 pl-4 text-right font-normal">
              {g.median}
            </th>
            <th scope="col" className="pb-2 pl-4 text-right font-normal">
              {g.p90}
            </th>
            <th scope="col" className="hidden pb-2 pl-4 text-right font-normal md:table-cell">
              {g.mean}
            </th>
          </tr>
        </thead>
        <tbody>
          {premium.sessions.map((s) => (
            <tr key={s.session} className="border-line border-t">
              <th scope="row" className="py-2.5 text-left font-normal">
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${SESSION_DOT[s.session]}`} />
                  <span className="text-ink font-medium">{sessions[s.session].label}</span>
                </span>
                <span className="num text-ink-3 block pl-4 text-xs">{g.hours.replace('{n}', int(s.hours))}</span>
              </th>
              <td aria-hidden="true" className="hidden py-2.5 sm:table-cell">
                <Draw>
                  <span className="bg-grey-750 relative block h-2 rounded-xs">
                    <span className="bg-accent-400/25 absolute inset-y-0 left-0 rounded-xs" style={{ width: `${top ? (s.p90AbsBps / top) * 100 : 0}%` }} />
                    <span
                      className="bg-accent-400/70 border-accent-400 absolute inset-y-0 left-0 rounded-xs border-r-2"
                      style={{ width: `${top ? Math.max(1, (s.medianAbsBps / top) * 100) : 0}%` }}
                    />
                  </span>
                </Draw>
              </td>
              <td className="num text-ink py-2.5 pl-4 text-right font-semibold whitespace-nowrap">{bps(s.medianAbsBps)}</td>
              <td className="num text-ink-2 py-2.5 pl-4 text-right whitespace-nowrap">{bps(s.p90AbsBps)}</td>
              <td className="num text-ink-2 hidden py-2.5 pl-4 text-right whitespace-nowrap md:table-cell">{signedBps(s.meanBps)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
}
