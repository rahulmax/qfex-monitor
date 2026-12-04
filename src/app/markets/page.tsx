import type { Metadata } from 'next'
import { classes, common, markets as t, pageMeta } from '@/content/copy'
import { getSnapshot } from '@/data'
import { int, pct, share, sharesOf, usd } from '@/lib/format'
import { CLASS_DOT, CLASS_ORDER } from '@/lib/series'
import { FundingView } from '@/components/pages/funding-view'
import { MarketsBoard } from '@/components/pages/markets-board'
import { Card, Grid } from '@/components/ui/card'
import { CategoryBar } from '@/components/ui/category-bar'
import { Draw } from '@/components/ui/draw'
import { Stat, StatRow } from '@/components/ui/kpi'
import { PageHeader } from '@/components/ui/page-header'
import { cardPictograms } from '@/components/ui/card-pictograms'
import { Pictogram } from '@/components/ui/pictogram'

export const metadata: Metadata = pageMeta(t.title, t.description)

export default async function MarketsPage() {
  const snapshot = await getSnapshot()
  const { markets, classes: totals, overview } = snapshot
  const vol = markets.reduce((a, m) => a + m.vol24h, 0)
  const oi = markets.reduce((a, m) => a + m.oi, 0)
  // A class with no markets listed is left out rather than shown as a row of zeros.
  const ordered = CLASS_ORDER.flatMap((c) => totals.filter((row) => row.class === c && row.markets > 0))
  const mix = sharesOf(ordered.map((row) => row.vol24h), 1)
  const conc = overview.concentration
  // Null when the calendar could not be read: the Earnings view then says so, rather than "none scheduled".
  const earnings = snapshot.calendar?.filter((e) => e.kind === 'earnings') ?? null

  return (
    <>
      <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} />
      <Grid>
        <Card i={1} className="md:col-span-12">
          <div className="flex flex-col gap-6 xl:flex-row xl:items-center xl:gap-12">
            <StatRow className="shrink-0">
              <Stat label={t.summary.markets} value={int(markets.length)} />
              <Stat label={t.summary.volume} value={usd(vol)} />
              <Stat label={t.summary.oi} value={usd(oi)} />
              {conc ? (
                <>
                  <Stat label={t.summary.top10} value={share(conc.top10OiShare, 0)} />
                  <Stat label={t.summary.small} value={int(conc.marketsUnder1mOi)} note={t.summary.of.replace('{n}', int(conc.marketsTotal))} />
                </>
              ) : null}
            </StatRow>
            <div className="flex min-w-0 flex-1 flex-col gap-3">
              <p className="text-ink-3 text-xs">{t.summary.perClass}</p>
              <Draw>
                <CategoryBar
                  size="md"
                  ariaLabel={t.summary.perClass}
                  segments={ordered.map((row) => ({ key: row.class, label: classes[row.class].label, value: row.vol24h, dot: CLASS_DOT[row.class] }))}
                />
              </Draw>
              <ul className="flex flex-wrap gap-x-6 gap-y-1">
                {ordered.map((row, k) => (
                  <li key={row.class} className="flex items-baseline gap-2 text-xs">
                    <span aria-hidden="true" className={`size-2 shrink-0 self-center rounded-full ${CLASS_DOT[row.class]}`} />
                    <span className="text-ink-2">{classes[row.class].label}</span>
                    <span className="num text-ink font-semibold">{usd(row.vol24h)}</span>
                    <span className="num text-ink-3">{row.vol24h > 0 && mix[k] === 0 ? common.tinyShare : pct(mix[k], 1)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
        <MarketsBoard
          markets={markets}
          earnings={earnings}
          now={snapshot.asOf}
          funding={<FundingView data={snapshot.funding} markets={markets} />}
          earningsMark={<Pictogram icon={cardPictograms.calendarEvent} />}
        />
      </Grid>
    </>
  )
}
