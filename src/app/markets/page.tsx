import type { Metadata } from 'next'
import { classes, markets as t } from '@/content/copy'
import { getSnapshot } from '@/lib/snapshot'
import { int, share, usd } from '@/lib/format'
import { CLASS_DOT, CLASS_ORDER } from '@/lib/series'
import { MarketsTable } from '@/components/pages/markets-table'
import { Card, Grid } from '@/components/ui/card'
import { CategoryBar } from '@/components/ui/category-bar'
import { Draw } from '@/components/ui/draw'
import { Stat, StatRow } from '@/components/ui/kpi'
import { PageHeader } from '@/components/ui/page-header'

export const metadata: Metadata = { title: t.title, description: t.description }

export default async function MarketsPage() {
  const snapshot = await getSnapshot()
  const { markets, classes: totals } = snapshot
  const vol = markets.reduce((a, m) => a + m.vol24h, 0)
  const oi = markets.reduce((a, m) => a + m.oi, 0)
  // A class with no markets listed is left out rather than shown as a row of zeros.
  const ordered = CLASS_ORDER.flatMap((c) => totals.filter((row) => row.class === c && row.markets > 0))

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
                {ordered.map((row) => (
                  <li key={row.class} className="flex items-baseline gap-2 text-xs">
                    <span aria-hidden="true" className={`size-2 shrink-0 self-center rounded-full ${CLASS_DOT[row.class]}`} />
                    <span className="text-ink-2">{classes[row.class].label}</span>
                    <span className="num text-ink font-semibold">{usd(row.vol24h)}</span>
                    <span className="num text-ink-3">{share(vol ? row.vol24h / vol : null, 0)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>
        <Card i={2} flush className="overflow-hidden md:col-span-12" footnote={t.table.footnote} bodyClassName="mt-0">
          <MarketsTable markets={markets} />
        </Card>
      </Grid>
    </>
  )
}
