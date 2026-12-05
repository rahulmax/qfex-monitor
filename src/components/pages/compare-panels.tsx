'use client'

import { useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { share as t, venues } from '@/content/copy'
import type { ExecutionRow, Overlap, ShareDay, Venue, VolumeVenueDay } from '@/data/types'
import { cn } from '@/lib/cn'
import { DASH, bps, changeOver, dateShort, int, pct, share as shareOf, times, usd } from '@/lib/format'
import { VENUE_COLOR, VENUE_DOT } from '@/lib/series'
import { TimeChart } from '@/components/charts/time-series'
import { Card } from '@/components/ui/card'
import { CategoryBar } from '@/components/ui/category-bar'
import { DataTable, type Column } from '@/components/ui/data-table'
import { Delta } from '@/components/ui/delta'
import { Draw } from '@/components/ui/draw'
import { Hint } from '@/components/ui/hint'
import { Stat, StatRow } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { sliceRange, useRange } from '@/components/ui/range'
import { Segmented } from '@/components/ui/segmented'
import { atLeast, cost, median, medianCost } from './execution-panels'

type Key = Venue['key']
type Row = { d: string } & Partial<Record<Key, number | null>>

/** One venue's side of the scorecard. Null is a measure the source could not give. */
export type ScoreSide = {
  /** Percent. */
  oiGrowth: number | null
  volGrowth: number | null
  vol30: number | null
  oi: number | null
  /** Fraction 0-1. */
  offHours: number | null
  listed: number | null
}

type ScoreLine = {
  key: string
  label: string
  hint?: string
  qfex: number | null
  xyz: number | null
  text: (v: number | null) => string
  lowerWins?: boolean
  /** A side whose figure is only a floor: the real value can be higher. */
  floor?: { qfex: boolean; xyz: boolean }
}

/** A line's figure for one venue, with "≥" when it is a floor. */
const shown = (line: ScoreLine, venue: 'qfex' | 'xyz') => atLeast(line.text(line[venue]), !!line.floor?.[venue])

const SCORE_VENUES = ['qfex', 'xyz'] as const

/**
 * The same measures for QFEX and trade.xyz, side by side. The figure that is
 * ahead on each line sits on a raised chip; nothing else is said about it.
 */
export function Scorecard({
  qfex,
  xyz,
  execution,
  sharedTickers,
  pictogram,
  i,
  className,
}: {
  qfex: ScoreSide
  xyz: ScoreSide
  execution: ExecutionRow[]
  /** How many tickers the off-hours line was measured on. */
  sharedTickers: number | null
  /** The card's mark, drawn by the page. */
  pictogram?: ReactNode
  i?: number
  className?: string
}) {
  const c = t.score
  const of = (venue: 'qfex' | 'xyz') => execution.filter((r) => r.venue === venue)
  const spread = (venue: 'qfex' | 'xyz') => median(of(venue).map((r) => r.spreadBps))
  // An order that ran past the visible book has a floor for a cost, so the median can be a floor too.
  const book = (venue: 'qfex' | 'xyz') =>
    medianCost(of(venue).map((r) => ({ value: cost(r, 'cost10kBps', 'book'), floor: !!r.cost10kLowerBound })))
  const cost10k = { qfex: book('qfex'), xyz: book('xyz') }
  const lines: ScoreLine[] = [
    {
      key: 'oiGrowth',
      label: c.rows.oiGrowth,
      qfex: qfex.oiGrowth,
      xyz: xyz.oiGrowth,
      text: (v) => pct(v, 1, true),
    },
    {
      key: 'volGrowth',
      label: c.rows.volGrowth,
      qfex: qfex.volGrowth,
      xyz: xyz.volGrowth,
      text: (v) => pct(v, 1, true),
    },
    { key: 'vol30', label: c.rows.vol30, qfex: qfex.vol30, xyz: xyz.vol30, text: (v) => usd(v) },
    { key: 'oi', label: c.rows.oi, qfex: qfex.oi, xyz: xyz.oi, text: (v) => usd(v) },
    {
      key: 'spread',
      label: c.rows.spread,
      qfex: spread('qfex'),
      xyz: spread('xyz'),
      text: (v) => bps(v),
      lowerWins: true,
    },
    {
      key: 'cost',
      label: c.rows.cost,
      hint: c.hints.cost,
      qfex: cost10k.qfex.value,
      xyz: cost10k.xyz.value,
      text: (v) => bps(v),
      lowerWins: true,
      floor: { qfex: cost10k.qfex.floor, xyz: cost10k.xyz.floor },
    },
    {
      key: 'offHours',
      label: c.rows.offHours.replace('{n} ', sharedTickers == null ? '' : `${sharedTickers} `),
      qfex: qfex.offHours,
      xyz: xyz.offHours,
      text: (v) => shareOf(v),
    },
    { key: 'listed', label: c.rows.listed, qfex: qfex.listed, xyz: xyz.listed, text: (v) => int(v) },
  ]
  const ahead = (line: ScoreLine) => {
    if (line.qfex == null || line.xyz == null || line.text(line.qfex) === line.text(line.xyz)) return null
    const winner = line.qfex > line.xyz !== !!line.lowerWins ? 'qfex' : 'xyz'
    // A floor can only go up. Where lower wins, a winner on a floor is not proven, and where higher
    // wins, neither is a loser on one. Either way no chip.
    const loser = winner === 'qfex' ? 'xyz' : 'qfex'
    if (line.floor?.[line.lowerWins ? winner : loser]) return null
    return winner
  }
  const half = Math.ceil(lines.length / 2)
  // With nothing from trade.xyz there is no comparison to show.
  if (!lines.some((line) => line.xyz != null)) return null

  return (
    <Card
      title={c.title}
      pictogram={pictogram}
      i={i}
      className={className}
      bodyClassName="mt-4"
      actions={
        // The key is one of the cells it explains: same fill, same weight.
        <p className="bg-grey-700 text-ink rounded-md px-2 py-1 text-xs font-semibold">{c.ahead}</p>
      }
    >
      <div className="grid gap-x-12 md:grid-cols-2">
        {[lines.slice(0, half), lines.slice(half)].map((group, g) => (
          <table key={g} className="w-full table-fixed text-sm">
            <caption className="sr-only">{c.title}</caption>
            <colgroup>
              <col />
              <col className="w-22 sm:w-28" />
              <col className="w-22 sm:w-28" />
            </colgroup>
            {/* On a phone the two halves stack into one list, so the second header is for screen readers only. */}
            <thead className={cn(g > 0 && 'max-md:sr-only')}>
              <tr>
                <td />
                {SCORE_VENUES.map((venue) => (
                  <th
                    key={venue}
                    scope="col"
                    className="text-ink-2 h-8 pr-2 text-right align-middle text-xs font-medium"
                  >
                    <span className="inline-flex items-center gap-2">
                      <span aria-hidden="true" className={`size-2 rounded-full ${VENUE_DOT[venue]}`} />
                      {venues[venue].label}
                    </span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {group.map((line, k) => {
                const lead = ahead(line)
                const last = k === group.length - 1
                return (
                  <tr
                    key={line.key}
                    className={cn('border-line border-b', last && (g > 0 ? 'border-b-0' : 'md:border-b-0'))}
                  >
                    <th scope="row" className="text-ink-2 h-11 py-2 pr-3 text-left font-normal text-balance">
                      {line.label}
                      {line.hint ? <Hint text={line.hint} className="ml-2 align-[-3px]" /> : null}
                    </th>
                    {SCORE_VENUES.map((venue) => (
                      <td key={venue} className="num text-right">
                        <span
                          className={cn(
                            'inline-block rounded-md px-2 py-1',
                            lead === venue ? 'bg-grey-700 text-ink font-semibold' : 'text-ink-2',
                          )}
                        >
                          {shown(line, venue)}
                          {lead === venue ? <span className="sr-only">, {c.ahead}</span> : null}
                        </span>
                      </td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        ))}
      </div>
    </Card>
  )
}

type Measure = 'oi' | 'vol'

/** QFEX as a share of the venues with daily history: of open interest, or of volume next to trade.xyz. */
export function SharePctCard({
  history,
  keys,
  volume,
  differs,
  i,
  className,
}: {
  history: ShareDay[]
  keys: Key[]
  volume: VolumeVenueDay[]
  /** Why the latest point is not the live headline figure. */
  differs?: string
  i?: number
  className?: string
}) {
  const { range } = useRange()
  const [measure, setMeasure] = useState<Measure>('oi')
  // Each day's parts, so the chart can show what the share is a share of.
  const parts = useMemo(() => {
    const out = new Map<string, { key: Key; value: number }[]>()
    if (measure === 'oi') {
      // A day missing any venue has no share: counting it as zero would inflate QFEX's.
      for (const day of history) if (keys.every((k) => day[k] != null)) out.set(day.d, keys.map((k) => ({ key: k, value: day[k] as number })))
      return out
    }
    // A single day swings with the weekday, so volume share is taken over the trailing 7 days.
    volume.forEach((day, k) => {
      if (k < 6) return
      const week = volume.slice(k - 6, k + 1)
      out.set(day.d, [
        { key: 'qfex', value: week.reduce((a, w) => a + w.qfex, 0) },
        { key: 'xyz', value: week.reduce((a, w) => a + w.xyz, 0) },
      ])
    })
    return out
  }, [history, keys, volume, measure])
  const rows = useMemo(
    () =>
      (measure === 'oi' ? history : volume).map(({ d }) => {
        const p = parts.get(d)
        const total = p?.reduce((a, x) => a + x.value, 0) ?? 0
        const qfex = p?.find((x) => x.key === 'qfex')?.value
        return { d, share: p && total > 0 && qfex != null ? (qfex / total) * 100 : null }
      }),
    [parts, history, volume, measure],
  )
  const visible = sliceRange(rows, range).filter((r) => r.share != null) as { d: string; share: number }[]
  const last = visible.at(-1)
  const high = visible.length ? Math.max(...visible.map((r) => r.share)) : null
  const low = visible.length ? Math.min(...visible.map((r) => r.share)) : null
  const shown = measure === 'oi' ? keys : (['qfex', 'xyz'] as Key[])
  const lastParts = last ? (parts.get(last.d) ?? []) : []
  const lastTotal = lastParts.reduce((a, x) => a + x.value, 0)
  const shareText = (v: number, total: number) => (total > 0 ? pct((v / total) * 100, 2) : DASH)
  const tip = (d: string) => {
    const p = parts.get(d)
    if (!p) return null
    const total = p.reduce((a, x) => a + x.value, 0)
    return {
      rows: p.map((x) => ({ key: x.key, label: venues[x.key].short, value: usd(x.value), dot: VENUE_DOT[x.key], aside: shareText(x.value, total) })),
      total: { label: t.sharePct.total[measure], value: usd(total) },
      title: measure === 'vol' ? t.sharePct.window.replace('{date}', dateShort(d)) : undefined,
    }
  }

  return (
    <Card
      nested
      title={t.sharePct.title}
      method="share"
      lede={t.sharePct.lede[measure].replace('{venues}', shown.map((k) => venues[k].short).join(' + '))}
      footnote={measure === 'oi' ? differs : undefined}
      i={i}
      className={className}
      actions={
        volume.length ? (
          <Segmented
            size="sm"
            label={t.sharePct.measure.label}
            value={measure}
            onChange={setMeasure}
            options={[
              { value: 'oi', label: t.sharePct.measure.oi },
              { value: 'vol', label: t.sharePct.measure.vol },
            ]}
          />
        ) : undefined
      }
      summary={
        <div className="flex flex-col gap-5">
          <StatRow>
            <Stat
              label={t.sharePct.stat.now}
              value={pct(last?.share, 2)}
              note={last ? (measure === 'vol' ? t.sharePct.window : '{date}').replace('{date}', dateShort(last.d)) : undefined}
            />
            <Stat label={t.sharePct.stat.high} value={pct(high, 2)} />
            <Stat label={t.sharePct.stat.low} value={pct(low, 2)} />
          </StatRow>
          {last && lastTotal > 0 ? (
            <div className="flex flex-col gap-3">
              <Draw>
                <CategoryBar
                  size="md"
                  ariaLabel={t.sharePct.split[measure].replace('{date}', dateShort(last.d))}
                  segments={lastParts.map((x) => ({ key: x.key, label: venues[x.key].short, value: x.value, dot: VENUE_DOT[x.key] }))}
                />
              </Draw>
              <Legend
                items={lastParts.map((x) => ({
                  key: x.key,
                  label: venues[x.key].short,
                  dot: VENUE_DOT[x.key],
                  value: `${usd(x.value)} · ${shareText(x.value, lastTotal)}`,
                }))}
              />
            </div>
          ) : null}
        </div>
      }
    >
      <TimeChart
        rows={rows}
        series={[{ key: 'share', label: t.sharePct.series, color: 'accent' }]}
        format="pct"
        kind="area"
        height="lg"
        ariaLabel={t.sharePct.title}
        tip={tip}
      />
    </Card>
  )
}

type Scale = 'index' | 'usd'

/**
 * Several venues over time. One venue is twenty times the rest, so the default
 * view rebases every line to 100 at the start of the range and compares growth;
 * dollars are one click away.
 */
export function VenueLinesCard({
  title,
  lede,
  footnote,
  rows,
  keys,
  smooth = 1,
  i,
  className,
}: {
  title: string
  lede: string
  footnote?: string
  rows: Row[]
  keys: Key[]
  /** Average over this many trailing days before plotting. */
  smooth?: number
  i?: number
  className?: string
}) {
  const { range } = useRange()
  const [scale, setScale] = useState<Scale>('index')

  const smoothed = useMemo(() => {
    if (smooth <= 1) return rows
    return rows.map((row, k) => {
      const out: Row = { d: row.d }
      for (const key of keys) {
        const span = rows.slice(Math.max(0, k - smooth + 1), k + 1).map((r) => r[key])
        out[key] =
          k >= smooth - 1 && span.every((v) => v != null)
            ? span.reduce<number>((a, v) => a + (v as number), 0) / smooth
            : null
      }
      return out
    })
  }, [rows, keys, smooth])

  const plotted = useMemo(() => {
    const visible = sliceRange(smoothed, range)
    if (scale === 'usd') return visible
    // Each line starts at 100 on its first day in the range that is not next to nothing, so a venue that launched inside the range does not start from a near-zero base.
    const base = new Map<Key, number>()
    for (const key of keys) {
      const top = Math.max(...visible.map((r) => r[key] ?? 0), 0)
      const first = visible.find((r) => (r[key] ?? 0) >= top * 0.01 && (r[key] ?? 0) > 0)
      if (first) base.set(key, first[key] as number)
    }
    const started = new Set<Key>()
    return visible.map((row) => {
      const out: Row = { d: row.d }
      for (const key of keys) {
        const v = row[key]
        const b = base.get(key)
        if (v != null && b && (started.has(key) || v >= b)) {
          started.add(key)
          out[key] = (v / b) * 100
        } else out[key] = null
      }
      return out
    })
  }, [smoothed, keys, range, scale])

  return (
    <Card
      nested
      title={title}
      lede={lede}
      footnote={footnote}
      i={i}
      className={className}
      actions={
        <Segmented
          size="sm"
          label={t.lines.scale.label}
          value={scale}
          onChange={setScale}
          options={[
            { value: 'index', label: t.lines.scale.index },
            { value: 'usd', label: t.lines.scale.usd },
          ]}
        />
      }
      summary={
        <Legend
          items={keys.map((k) => ({ key: k, label: venues[k].short, dot: VENUE_DOT[k], line: true }))}
        />
      }
    >
      {scale === 'index' ? <p className="num text-ink-3 mb-2 text-xs">{t.lines.index}</p> : null}
      <TimeChart
        rows={plotted}
        series={keys.map((k) => ({ key: k, label: venues[k].short, color: VENUE_COLOR[k] }))}
        format={scale === 'index' ? 'int' : 'usd'}
        kind="line"
        ranged={false}
        height="md"
        fill
        ariaLabel={title}
      />
    </Card>
  )
}

/** Every tracked venue as it stands now: size, share, growth, and how QFEX compares. */
export function VenueTable({ rows, history }: { rows: Venue[]; history: ShareDay[] }) {
  const c = t.venues.cols
  const total = rows.reduce((a, v) => a + (v.rwaOi ?? 0), 0)
  const qfex = rows.find((v) => v.key === 'qfex')?.rwaOi ?? null
  const growth = (key: Key) => changeOver(history, key, 30)
  const columns: Column<Venue>[] = [
    {
      key: 'venue',
      header: c.venue,
      w: 208,
      sort: (v) => venues[v.key].label,
      cell: (v) => (
        <span className="flex items-center gap-2">
          <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${VENUE_DOT[v.key]}`} />
          {/* The pinned column is narrow on a phone, so the long name gives way to the short one; the hint carries the rest. */}
          <span className="text-ink truncate font-semibold xl:hidden">{venues[v.key].short}</span>
          <span className="text-ink hidden truncate font-semibold xl:inline">{venues[v.key].label}</span>
          <Hint text={v.rwaOnly ? v.oiBasis : `${t.venues.mixed}. ${v.oiBasis}`} />
        </span>
      ),
    },
    {
      key: 'oi',
      header: c.oi,
      align: 'right',
      sort: (v) => v.rwaOi,
      cell: (v) => <span className="font-medium">{usd(v.rwaOi)}</span>,
    },
    {
      key: 'share',
      header: c.share,
      align: 'right',
      w: 88,
      sort: (v) => v.rwaOi,
      cell: (v) =>
        pct(
          total && v.rwaOi != null ? (v.rwaOi / total) * 100 : null,
          v.rwaOi != null && v.rwaOi / total < 0.1 ? 2 : 1,
        ),
    },
    {
      key: 'change',
      header: c.change,
      hint: t.venues.hints.change,
      align: 'right',
      sort: (v) => (v.inHistory ? growth(v.key) : null),
      cell: (v) => {
        const g = v.inHistory ? growth(v.key) : null
        return g == null ? (
          <span className="text-ink-4">{DASH}</span>
        ) : (
          <Delta value={g} variant="plain" className="text-sm" />
        )
      },
    },
    {
      key: 'vol',
      header: c.vol,
      align: 'right',
      sort: (v) => v.rwaVol24h,
      cell: (v) => (v.rwaVol24h == null ? <span className="text-ink-4">{DASH}</span> : usd(v.rwaVol24h)),
    },
    {
      key: 'vs',
      header: c.vs,
      hint: t.venues.hints.vs,
      align: 'right',
      w: 128,
      sort: (v) => (v.key === 'qfex' || !v.rwaOi || qfex == null ? null : qfex / v.rwaOi),
      cell: (v) =>
        v.key === 'qfex' || !v.rwaOi || qfex == null ? (
          <span className="text-ink-4">{DASH}</span>
        ) : (
          <span className="text-ink-2">{times(qfex / v.rwaOi, 2)}</span>
        ),
    },
  ]
  return (
    <DataTable
      caption={t.venues.title}
      columns={columns}
      rows={rows}
      rowKey={(v) => v.key}
      initialSort={{ key: 'oi', dir: 'desc' }}
      sticky={false}
    />
  )
}

type Metric = 'oi' | 'vol'

/**
 * The same tickers on QFEX and trade.xyz. Each row is one whole split in two,
 * sorted by the QFEX part, so the tickers where QFEX is close come first.
 */
export function OverlapCard({
  overlap,
  i,
  className,
}: {
  overlap: Overlap[]
  i?: number
  className?: string
}) {
  const [metric, setMetric] = useState<Metric>('oi')
  const title = t.overlap.title.replace('{n}', String(overlap.length))
  const rows = useMemo(
    () =>
      overlap
        .map((o) => {
          const a = metric === 'oi' ? o.qfexOi : o.qfexVol24h
          const b = metric === 'oi' ? o.xyzOi : o.xyzVol24h
          return { key: o.symbol, a, b, share: a + b > 0 ? a / (a + b) : 0 }
        })
        .sort((x, y) => y.share - x.share),
    [overlap, metric],
  )

  return (
    <Card
      nested
      title={title}
      lede={t.overlap.lede.replace('{n}', String(overlap.length))}
      footnote={t.overlap.footnote}
      i={i}
      className={className}
      actions={
        <Segmented
          size="sm"
          label={t.overlap.metric.label}
          value={metric}
          onChange={setMetric}
          options={[
            { value: 'oi', label: t.overlap.metric.oi },
            { value: 'vol', label: t.overlap.metric.vol },
          ]}
        />
      }
      summary={
        <Legend
          items={[
            { key: 'qfex', label: venues.qfex.label, dot: VENUE_DOT.qfex },
            { key: 'xyz', label: venues.xyz.label, dot: VENUE_DOT.xyz },
          ]}
        />
      }
    >
      <Draw>
        <ul aria-label={title} className="gap-x-12 xl:columns-2">
          {rows.map((row, k) => (
            <li
              key={row.key}
              aria-label={t.overlap.row
                .replace('{symbol}', row.key)
                .replace('{a}', usd(row.a))
                .replace('{b}', usd(row.b))
                .replace('{share}', pct(row.share * 100, 0))}
              className="border-line grid break-inside-avoid grid-cols-[3.75rem_1fr_3rem] items-center gap-x-3 border-b py-3"
            >
              <span className="text-ink text-sm font-semibold">{row.key}</span>
              <div aria-hidden="true" className="flex min-w-0 flex-col gap-2">
                <div className="draw-w flex h-2 gap-0.5" style={{ '--n': k * 30 } as CSSProperties}>
                  <span
                    className="bg-accent-400 min-w-0.5 rounded-xs"
                    style={{ width: `${row.share * 100}%` }}
                  />
                  <span className="bg-peri-400/45 min-w-0.5 flex-1 rounded-xs" />
                </div>
                <p className="num text-ink-3 flex gap-4 text-xs">
                  <span className="text-ink-2">{usd(row.a)}</span>
                  <span>{usd(row.b)}</span>
                </p>
              </div>
              <span aria-hidden="true" className="num text-ink text-right text-sm font-semibold">
                {pct(row.share * 100, row.share < 0.1 ? 1 : 0)}
              </span>
            </li>
          ))}
        </ul>
      </Draw>
    </Card>
  )
}
