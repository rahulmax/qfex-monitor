import { classes, funding as t } from '@/content/copy'
import type { Funding, Market } from '@/data/types'
import { int, niceStep, pct, usd } from '@/lib/format'
import { CLASS_DOT, CLASS_ORDER } from '@/lib/series'
import { NumberLine } from '@/components/charts/number-line'
import { FundingHistogram, FundingTable } from '@/components/pages/funding-panels'
import { Card } from '@/components/ui/card'
import { Draw } from '@/components/ui/draw'
import { Empty } from '@/components/ui/empty'
import { Kpi, Stat, StatRow } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { CardMark } from '@/components/ui/card-pictograms'

/** A market this small can post any rate; the ranked lists leave it out. */
const MIN_OI = 500_000
const ROWS = 8

function quantile(sorted: number[], q: number): number | null {
  if (!sorted.length) return null
  const at = (sorted.length - 1) * q
  const lo = Math.floor(at)
  const hi = Math.ceil(at)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (at - lo)
}

/**
 * The funding view of Markets. The median leads: the average is weighted by
 * open interest, so one large market with an extreme rate can carry it.
 */
export function FundingView({ data, markets }: { data: Funding | null; markets: Market[] }) {
  const withFunding = markets.filter((m) => m.fundingApr != null)
  if (!data || !withFunding.length) {
    return (
      <Card i={3} className="md:col-span-12">
        <Empty />
      </Card>
    )
  }

  const rates = withFunding.map((m) => m.fundingApr as number).sort((a, b) => a - b)
  const q1 = quantile(rates, 0.25)
  const med = quantile(rates, 0.5)
  const q3 = quantile(rates, 0.75)
  const avg = data.oiWeightedApr
  const positive = rates.filter((r) => r > 0).length
  const paused = markets.filter((m) => m.fundingPaused).length
  // The same open-interest weighting as the average, one asset class at a time.
  const byClass = CLASS_ORDER.flatMap((cls) => {
    const held = withFunding.filter((m) => m.class === cls && m.oi > 0)
    const oi = held.reduce((sum, m) => sum + m.oi, 0)
    return oi > 0 ? [{ cls, apr: held.reduce((sum, m) => sum + (m.fundingApr as number) * m.oi, 0) / oi }] : []
  })
  const ranked = withFunding.filter((m) => m.oi >= MIN_OI && !m.fundingPaused).sort((a, b) => (b.fundingApr ?? 0) - (a.fundingApr ?? 0))
  const minOi = usd(MIN_OI)

  // One step for the whole line, from its full width: a large negative average must not multiply the ticks.
  const high = Math.max(avg ?? 0, data.tbill ?? 0, q3 ?? 0, med ?? 0, 1)
  const low = Math.min(0, q1 ?? 0, avg ?? 0, med ?? 0)
  const step = niceStep(high - low)
  const top = Math.ceil(high / step) * step
  const min = Math.floor(low / step) * step
  const ticks = Array.from({ length: Math.round((top - min) / step) + 1 }, (_, k) => {
    // Rounded, so 0.1 + 0.2 does not print as 0.30000000000000004.
    const at = Number((min + k * step).toFixed(6))
    return { at, label: pct(at, Number.isInteger(at) ? 0 : 1) }
  })

  return (
    <>
      <div className="grid grid-cols-2 gap-4 md:col-span-12 xl:grid-cols-4 xl:gap-6">
        <Kpi
          i={3}
          pictogram={<CardMark name="median" />}
          label={t.kpi.median.label}
          value={pct(med, 2, true)}
          note={t.kpi.median.note}
        />
        <Kpi
          i={4}
          pictogram={<CardMark name="weighted" />}
          label={t.kpi.avg.label}
          value={pct(avg, 2, true)}
          note={t.kpi.avg.note}
        />
        <Kpi
          i={5}
          pictogram={<CardMark name="treasury" />}
          label={t.kpi.tbill.label}
          value={pct(data.tbill, 2)}
          note={t.kpi.tbill.note}
        />
        <Kpi
          i={6}
          pictogram={<CardMark name="pays" />}
          label={t.kpi.positive.label}
          value={int(positive)}
          note={t.kpi.positive.of.replace('{n}', String(rates.length))}
        />
      </div>

      <Card
        title={t.hist.title}
        method="funding"
        lede={t.hist.lede}
        footnote={paused > 0 ? t.hist.paused.replace('{n}', String(paused)) : undefined}
        pictogram={<CardMark name="histogram" />}
        i={7}
        className="md:col-span-12 xl:col-span-7"
        summary={
          <Legend
            items={[
              { key: 'shorts', label: t.hist.series.shorts, dot: 'bg-coral-400' },
              ...(data.buckets.some((b) => b.from === b.to) ? [{ key: 'zero', label: t.hist.series.zero, dot: 'bg-grey-400' }] : []),
              { key: 'longs', label: t.hist.series.longs, dot: 'bg-accent-400' },
            ]}
          />
        }
      >
        <FundingHistogram buckets={data.buckets} />
      </Card>

      <Card title={t.bullet.title} lede={t.bullet.lede} pictogram={<CardMark name="bank" />} i={8} className="md:col-span-12 xl:col-span-5">
        <div className="grid grid-cols-2 gap-x-8 gap-y-4">
          <Stat label={t.bullet.median} dot="bg-accent-400" value={pct(med, 2, true)} />
          <Stat label={t.bullet.funding} dot="bg-grey-50" value={pct(avg, 2, true)} />
          <Stat label={t.bullet.tbill} dot="bg-grey-300" value={pct(data.tbill, 2)} />
          <Stat
            label={t.bullet.range}
            dot="bg-grey-600"
            value={q1 == null || q3 == null ? '–' : t.bullet.to.replace('{low}', pct(q1, 1, true)).replace('{high}', pct(q3, 1, true))}
          />
        </div>
        <Draw className="flex flex-1 flex-col justify-center py-6">
          <NumberLine
            value={med}
            second={avg}
            target={data.tbill}
            range={q1 != null && q3 != null ? [q1, q3] : null}
            min={min}
            max={top}
            ticks={ticks}
            ariaLabel={t.bullet.aria.replace('{avg}', pct(avg, 2, true)).replace('{tbill}', pct(data.tbill, 2)).replace('{median}', pct(med, 2, true))}
          />
        </Draw>
        {byClass.length > 1 ? (
          <div>
            <p className="text-ink-3 text-xs">{t.bullet.byClass}</p>
            <StatRow className="mt-3">
              {byClass.map((row) => (
                <Stat key={row.cls} size="sm" label={classes[row.cls].label} dot={CLASS_DOT[row.cls]} value={pct(row.apr, 2, true)} />
              ))}
            </StatRow>
          </div>
        ) : null}
      </Card>

      <Card title={t.highest.title} lede={t.highest.lede.replace('{min}', minOi)} i={9} flush className="md:col-span-12 xl:col-span-6" bodyClassName="mt-4">
        <FundingTable caption={t.highest.title} rows={ranked.slice(0, ROWS)} />
      </Card>
      <Card title={t.lowest.title} lede={t.lowest.lede.replace('{min}', minOi)} i={10} flush className="md:col-span-12 xl:col-span-6" bodyClassName="mt-4">
        <FundingTable caption={t.lowest.title} rows={ranked.slice(-ROWS).reverse()} />
      </Card>
    </>
  )
}
