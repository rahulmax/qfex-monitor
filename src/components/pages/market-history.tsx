'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { market as t } from '@/content/copy'
import type { Market, MarketDetail } from '@/data/types'
import { DASH, change, dateLong, int, pct, usd } from '@/lib/format'
import { fxOf } from '@/lib/live/markets'
import { HistoryChart, type HistoryLine } from '@/components/charts/live-chart'
import { Card } from '@/components/ui/card'
import { Delta } from '@/components/ui/delta'
import { Empty } from '@/components/ui/empty'
import { Stat, StatRow } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { Segmented } from '@/components/ui/segmented'
import { PlotGhost } from '@/components/ui/skeleton'

type Tab = 'funding' | 'oi' | 'holders' | 'premium'
const TABS: Tab[] = ['funding', 'oi', 'holders', 'premium']
const DAY_MS = 86_400_000

type Range = 'd90' | 'all'
const RANGES: Range[] = ['d90', 'all']

const fill = (s: string, vars: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''))
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
const median = (xs: number[]) => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const k = Math.floor(s.length / 2)
  return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2
}

// Stable formatters: the chart redraws when its formatter changes.
const fmtApr = (v: number) => pct(v, Math.abs(v) < 10 ? 1 : 0, true)
const fmtUsd = (v: number) => usd(v)
const fmtCount = (v: number) => int(v)
const fmtBps = (v: number) => `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(Math.abs(v) < 10 ? 1 : 0)}`
const signedBps = (v: number | null) => (v == null ? DASH : `${fmtBps(v)} bps`)

/** The value at or just before `t` in a series sorted by time. */
const at = <T extends { t: number }>(rows: T[], t: number): T | null => {
  let hit: T | null = null
  for (const r of rows) {
    if (r.t > t) break
    hit = r
  }
  return hit
}

/**
 * How the market has behaved since it listed, one series at a time: funding, open interest, the
 * accounts long and short, and the hourly premium to the index. Each tab leads with the figures that
 * say the most about its series, then the chart, drawn like the live price chart above it.
 */
export function HistoryCard({
  market: m,
  detail,
  failed,
  liveApr,
  paused,
  liveOi,
  className,
}: {
  market: Market
  detail: MarketDetail | null
  failed: boolean
  /** QFEX's running funding rate for this hour, annualised, percent. */
  liveApr: number | null
  /** Funding is paused this hour, so the running rate reads zero. */
  paused: boolean
  /** Open interest now, one side, US dollars. */
  liveOi: number | null
  className?: string
}) {
  const [tab, setTab] = useState<Tab>('funding')
  // The first weeks after launch swing hard enough to flatten a since-listing chart, so it opens on 90 days.
  const [range, setRange] = useState<Range>('d90')
  const h = t.history
  const fx = fxOf(m)
  const vars = { symbol: m.symbol }

  const view = useMemo(() => {
    if (!detail) return null
    const now = Date.parse(detail.asOf)
    const from = range === 'd90' ? now - 90 * DAY_MS : -Infinity
    const shown = <T extends { t: number }>(rows: T[]) => rows.filter((r) => r.t >= from)
    if (tab === 'funding') {
      const rows = detail.funding
      const recent = rows.filter((r) => r.t >= now - 30 * DAY_MS).map((r) => r.apr)
      const lines: HistoryLine[] = [{ key: 'apr', color: '--color-accent-400', points: shown(rows).map((r) => ({ t: r.t, v: r.apr })) }]
      return {
        kind: 'baseline' as const,
        lines,
        format: fmtApr,
        empty: rows.length === 0,
        stats: (
          <StatRow>
            <Stat label={h.funding.now} hint={h.funding.nowHint} value={pct(liveApr, 1, true)} note={paused ? h.funding.nowPaused : undefined} />
            <Stat label={h.funding.avg30} value={pct(mean(recent), 1, true)} />
            <Stat label={h.funding.avgAll} value={pct(mean(rows.map((r) => r.apr)), 1, true)} />
            <Stat label={h.funding.longsPaid} value={rows.length ? pct((rows.filter((r) => r.apr > 0).length / rows.length) * 100, 0) : DASH} />
          </StatRow>
        ),
        footnote: h.funding.footnote,
      }
    }
    if (tab === 'oi') {
      const rows = detail.oi.map((r) => ({ t: r.t, v: r.oi * fx }))
      const then = at(rows, now - 30 * DAY_MS)
      const peak = rows.reduce<{ t: number; v: number } | null>((best, r) => (!best || r.v > best.v ? r : best), null)
      const nowOi = liveOi ?? rows.at(-1)?.v ?? null
      return {
        kind: 'area' as const,
        lines: [{ key: 'oi', color: '--color-accent-400', points: shown(rows) }],
        format: fmtUsd,
        empty: rows.length === 0,
        stats: (
          <StatRow>
            <Stat label={h.oi.now} value={usd(nowOi)} note={<Delta value={change(nowOi, then?.v)} label={h.oi.vs30} variant="plain" />} />
            <Stat label={h.oi.d30} value={usd(then?.v)} />
            <Stat label={h.oi.peak} value={usd(peak?.v)} note={peak ? fill(h.oi.peakNote, { date: dateLong(new Date(peak.t)) }) : null} />
          </StatRow>
        ),
        footnote: `${h.oi.footnote}${m.quote !== 'USD' ? fill(h.oi.converted, { quote: m.quote }) : ''}`,
      }
    }
    if (tab === 'holders') {
      const rows = detail.holders
      const last = rows.at(-1)
      const shareOf = (r: { long: number; short: number } | null | undefined) => (r && r.long + r.short > 0 ? (r.long / (r.long + r.short)) * 100 : null)
      const shareNow = shareOf(last)
      const shareThen = last ? shareOf(at(rows, last.t - 7 * DAY_MS)) : null
      const moved = shareNow != null && shareThen != null ? shareNow - shareThen : null
      return {
        kind: 'lines' as const,
        lines: [
          { key: 'long', color: '--color-accent-400', points: shown(rows).map((r) => ({ t: r.t, v: r.long })) },
          { key: 'short', color: '--color-coral-400', points: shown(rows).map((r) => ({ t: r.t, v: r.short })) },
        ],
        format: fmtCount,
        empty: rows.length === 0,
        legend: true,
        stats: (
          <StatRow>
            <Stat label={h.holders.long} dot="bg-accent-400" value={int(last?.long)} />
            <Stat label={h.holders.short} dot="bg-coral-400" value={int(last?.short)} />
            <Stat label={h.holders.share} value={pct(shareNow, 0)} />
            <Stat
              label={h.holders.change}
              value={moved == null ? DASH : fill(h.holders.changeNote, { pts: `${moved > 0 ? '+' : moved < 0 ? '−' : ''}${Math.abs(moved).toFixed(1)}` })}
            />
          </StatRow>
        ),
        footnote: h.holders.footnote,
      }
    }
    const rows = detail.premium
    const all = rows.map((r) => r.bps)
    const open = rows.filter((r) => r.session === 'open').map((r) => r.bps)
    const shut = rows.filter((r) => r.session === 'overnight' || r.session === 'weekend' || r.session === 'holiday').map((r) => r.bps)
    const hasSessions = rows.some((r) => r.session !== null)
    return {
      kind: 'baseline' as const,
      lines: [{ key: 'premium', color: '--color-accent-400', points: rows.map((r) => ({ t: r.t, v: r.bps })) }],
      format: fmtBps,
      hourly: true,
      empty: rows.length === 0,
      stats: (
        <StatRow>
          <Stat label={h.premium.latest} value={signedBps(rows.at(-1)?.bps ?? null)} />
          <Stat label={h.premium.median} value={signedBps(median(all))} />
          <Stat label={h.premium.above} value={all.length ? pct((all.filter((x) => x > 0).length / all.length) * 100, 0) : DASH} />
          {hasSessions ? (
            <>
              <Stat label={h.premium.open} value={signedBps(median(open))} />
              <Stat label={h.premium.closed} value={signedBps(median(shut))} />
            </>
          ) : null}
        </StatRow>
      ),
      footnote: (
        <>
          {h.premium.footnote}
          <Link href="/hours" className="text-ink-2 hover:text-ink underline decoration-dotted underline-offset-2">
            {h.premium.hoursLink}
          </Link>
          {h.premium.hoursAfter}
        </>
      ),
    }
  }, [detail, tab, range, fx, liveApr, paused, liveOi, h, m.quote])

  const labels = { funding: h.funding.chartLabel, oi: h.oi.chartLabel, holders: h.holders.chartLabel, premium: h.premium.chartLabel }
  const ledes = { funding: h.funding.lede, oi: h.oi.lede, holders: fill(h.holders.lede, vars), premium: h.premium.lede }

  return (
    <Card
      i={3}
      title={h.title}
      lede={ledes[tab]}
      className={className}
      actions={
        <Segmented
          label={h.tabsLabel}
          size="sm"
          value={tab}
          onChange={setTab}
          options={TABS.map((value) => ({ value, label: h.tabs[value] }))}
        />
      }
      summary={view?.stats}
      footnote={view?.footnote}
    >
      {failed && !detail ? (
        <Empty kind="unavailable" title={h.failed.title} body={h.failed.body} />
      ) : !view ? (
        <div className="relative h-72">
          <PlotGhost cover axis />
        </div>
      ) : view.empty ? (
        <Empty kind="none" className="h-72" />
      ) : (
        <>
          <HistoryChart
            kind={view.kind}
            lines={view.lines}
            format={view.format}
            hourly={'hourly' in view}
            label={fill(labels[tab], vars)}
            className="xl:h-auto xl:min-h-72 xl:flex-1"
          />
          <div className="mt-3 flex min-h-8 flex-wrap items-center justify-between gap-3">
            {'legend' in view ? (
              <Legend
                items={[
                  { key: 'long', label: h.holders.long, dot: 'bg-accent-400', line: true },
                  { key: 'short', label: h.holders.short, dot: 'bg-coral-400', line: true },
                ]}
              />
            ) : (
              <span />
            )}
            {/* The premium is hourly over 30 days already: no range to pick. */}
            {tab === 'premium' ? null : (
              <Segmented label={h.rangeLabel} size="sm" value={range} onChange={setRange} options={RANGES.map((value) => ({ value, label: h.range[value] }))} />
            )}
          </div>
        </>
      )}
    </Card>
  )
}
