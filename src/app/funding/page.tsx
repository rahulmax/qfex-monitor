import type { Metadata } from 'next'
import { classes, funding as t } from '@/content/copy'
import { getSnapshot } from '@/data'
import { int, niceMax, pct, pctParts } from '@/lib/format'
import { CLASS_DOT, CLASS_ORDER } from '@/lib/series'
import { Bullet } from '@/components/charts/bullet'
import { FundingHistogram, FundingTable } from '@/components/pages/funding-panels'
import { Card, Grid } from '@/components/ui/card'
import { Draw } from '@/components/ui/draw'
import { Empty } from '@/components/ui/empty'
import { Kpi, Stat, StatRow } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { PageHeader } from '@/components/ui/page-header'

export const metadata: Metadata = { title: t.title, description: t.description }

function quantile(sorted: number[], q: number): number | null {
  if (!sorted.length) return null
  const at = (sorted.length - 1) * q
  const lo = Math.floor(at)
  const hi = Math.ceil(at)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (at - lo)
}

export default async function FundingPage() {
  const snapshot = await getSnapshot()
  const data = snapshot.funding
  const withFunding = snapshot.markets.filter((m) => m.fundingApr != null)

  if (!data || !withFunding.length) {
    return (
      <>
        <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} />
        <Card i={1}>
          <Empty />
        </Card>
      </>
    )
  }

  const rates = withFunding.map((m) => m.fundingApr as number).sort((a, b) => a - b)
  const q1 = quantile(rates, 0.25)
  const med = quantile(rates, 0.5)
  const q3 = quantile(rates, 0.75)
  const avg = data.oiWeightedApr
  const gap = avg != null && data.tbill != null ? avg - data.tbill : null
  const positive = rates.filter((r) => r > 0).length
  const paused = snapshot.markets.length - withFunding.length
  // The same open-interest weighting as the headline average, one asset class at a time.
  const byClass = CLASS_ORDER.flatMap((cls) => {
    const held = withFunding.filter((m) => m.class === cls && m.oi > 0)
    const oi = held.reduce((sum, m) => sum + m.oi, 0)
    return oi > 0 ? [{ cls, apr: held.reduce((sum, m) => sum + (m.fundingApr as number) * m.oi, 0) / oi }] : []
  })
  const byRate = [...withFunding].sort((a, b) => (b.fundingApr ?? 0) - (a.fundingApr ?? 0))

  const top = niceMax(Math.max(avg ?? 0, data.tbill ?? 0, q3 ?? 0, 1))
  const floor = Math.min(0, q1 ?? 0, avg ?? 0)
  const step = top / 4
  const min = floor < 0 ? -Math.ceil(-floor / step) * step : 0
  const ticks = Array.from({ length: Math.round((top - min) / step) + 1 }, (_, k) => {
    const at = min + k * step
    return { at, label: pct(at, Number.isInteger(at) ? 0 : 1) }
  })

  return (
    <>
      <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} />
      <Grid>
        <div className="grid grid-cols-2 gap-4 md:col-span-12 xl:grid-cols-4 xl:gap-6">
          <Kpi i={1} label={t.kpi.avg.label} value={pctParts(avg, 2, true)} note={t.kpi.avg.note} />
          <Kpi i={2} label={t.kpi.tbill.label} value={pctParts(data.tbill, 2)} note={t.kpi.tbill.note} />
          <Kpi i={3} label={t.kpi.spread.label} value={gap == null ? '–' : { ...pctParts(gap, 2, true), unit: 'pts' }} note={gap != null && gap < 0 ? t.kpi.spread.noteBelow : t.kpi.spread.note} />
          <Kpi i={4} label={t.kpi.positive.label} value={int(positive)} note={t.kpi.positive.of.replace('{n}', String(rates.length))} />
        </div>

        <Card
          title={t.bullet.title}
          lede={t.bullet.lede}
          i={5}
          className="md:col-span-12 xl:col-span-6"
          summary={
            <StatRow>
              <Stat label={t.bullet.funding} dot="bg-accent-400" value={pct(avg, 2, true)} />
              <Stat label={t.bullet.tbill} dot="bg-peri-400" value={pct(data.tbill, 2)} />
              <Stat label={t.bullet.median} dot="bg-grey-50" value={pct(med, 2, true)} />
              <Stat label={t.bullet.range} dot="bg-grey-600" value={q1 == null || q3 == null ? '–' : `${pct(q1, 1, true)} to ${pct(q3, 1, true)}`} />
            </StatRow>
          }
        >
          <Draw className="flex flex-1 flex-col justify-center pt-8">
            <Bullet
              value={avg ?? 0}
              target={data.tbill}
              median={med}
              range={q1 != null && q3 != null ? [q1, q3] : null}
              min={min}
              max={top}
              ticks={ticks}
              ariaLabel={t.bullet.aria.replace('{avg}', pct(avg, 2, true)).replace('{tbill}', pct(data.tbill, 2)).replace('{median}', pct(med, 2, true))}
            />
          </Draw>
          {byClass.length > 1 ? (
            <div className="border-line mt-6 border-t pt-4">
              <p className="text-ink-3 text-xs">{t.bullet.byClass}</p>
              <StatRow className="mt-3">
                {byClass.map((row) => (
                  <Stat key={row.cls} size="sm" label={classes[row.cls].label} dot={CLASS_DOT[row.cls]} value={pct(row.apr, 2, true)} />
                ))}
              </StatRow>
            </div>
          ) : null}
        </Card>

        <Card
          title={t.hist.title}
          lede={t.hist.lede}
          footnote={`${t.hist.footnote}${paused > 0 ? ` ${t.paused.replace('{n}', String(paused))}` : ''}`}
          i={6}
          className="md:col-span-12 xl:col-span-6"
          summary={
            <Legend
              items={[
                { key: 'shorts', label: t.hist.series.shorts, dot: 'bg-peri-400' },
                { key: 'longs', label: t.hist.series.longs, dot: 'bg-accent-400' },
              ]}
            />
          }
        >
          <FundingHistogram buckets={data.buckets} />
        </Card>

        <Card title={t.highest.title} lede={t.highest.lede} i={7} flush className="overflow-hidden md:col-span-12 xl:col-span-6" bodyClassName="mt-4">
          <FundingTable caption={t.highest.title} rows={byRate.slice(0, 8)} />
        </Card>
        <Card title={t.lowest.title} lede={t.lowest.lede} i={8} flush className="overflow-hidden md:col-span-12 xl:col-span-6" bodyClassName="mt-4">
          <FundingTable caption={t.lowest.title} rows={byRate.slice(-8).reverse()} />
        </Card>
      </Grid>
    </>
  )
}
