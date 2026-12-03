import { Info } from 'lucide-react'
import type { Metadata } from 'next'
import { execution as t, venues } from '@/content/copy'
import type { ExecutionRow } from '@/data/types'
import { getSnapshot } from '@/lib/snapshot'
import { asOf, bps, int, usd } from '@/lib/format'
import { VENUE_DOT } from '@/lib/series'
import { PairedBars } from '@/components/charts/paired'
import { CostDotsCard, ExecutionTable, type ExecPair } from '@/components/pages/execution-panels'
import { Card, Grid } from '@/components/ui/card'
import { Draw } from '@/components/ui/draw'
import { Empty } from '@/components/ui/empty'
import { Kpi } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { PageHeader } from '@/components/ui/page-header'

export const metadata: Metadata = { title: t.title, description: t.description }

function median(values: (number | null)[]): number | null {
  const xs = values.filter((v): v is number => v != null).sort((a, b) => a - b)
  if (!xs.length) return null
  const mid = Math.floor(xs.length / 2)
  return xs.length % 2 ? xs[mid] : (xs[mid - 1] + xs[mid]) / 2
}

const bpsParts = (v: number | null) => (v == null ? '–' : { prefix: '', int: v.toFixed(1).split('.')[0], frac: `.${v.toFixed(1).split('.')[1]}`, unit: 'bps' })

export default async function ExecutionPage() {
  const snapshot = await getSnapshot()
  const data = snapshot.execution

  if (!data || !data.rows.length) {
    return (
      <>
        <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} />
        <Card i={1}>
          <Empty />
        </Card>
      </>
    )
  }

  const symbols = [...new Set(data.rows.map((r) => r.symbol))]
  const pairs: ExecPair[] = symbols.map((symbol) => ({
    symbol,
    qfex: data.rows.find((r) => r.symbol === symbol && r.venue === 'qfex') ?? null,
    xyz: data.rows.find((r) => r.symbol === symbol && r.venue === 'xyz') ?? null,
  }))
  const both = pairs.filter((p) => p.qfex?.cost10kBps != null && p.xyz?.cost10kBps != null)
  const wins = both.filter((p) => p.qfex!.cost10kBps! < p.xyz!.cost10kBps!).length
  const med = (venue: 'qfex' | 'xyz', key: keyof Pick<ExecutionRow, 'spreadBps' | 'cost10kBps' | 'cost100kBps'>) =>
    median(pairs.map((p) => p[venue]?.[key] ?? null))
  const versus = (v: number | null) => (
    <span className="flex items-center gap-2">
      <span aria-hidden="true" className={`size-2 rounded-full ${VENUE_DOT.xyz}`} />
      {t.venueNote.replace('{venue}', venues.xyz.label).replace('{value}', bps(v))}
    </span>
  )
  const depth = pairs
    .filter((p) => p.qfex?.depth10Bps != null || p.xyz?.depth10Bps != null)
    .sort((a, b) => (b.qfex?.depth10Bps ?? 0) - (a.qfex?.depth10Bps ?? 0))
    .slice(0, 10)
    .map((p) => ({ key: p.symbol, label: p.symbol, a: p.qfex?.depth10Bps ?? null, b: p.xyz?.depth10Bps ?? null, aText: usd(p.qfex?.depth10Bps), bText: usd(p.xyz?.depth10Bps) }))

  return (
    <>
      <PageHeader title={t.title} description={t.description} asOf={data.asOf} />
      <Grid>
        <aside style={{ '--i': 1 } as React.CSSProperties} className="surface-well enter flex gap-3 rounded-lg p-4 md:col-span-12">
          <Info aria-hidden="true" className="text-accent-400 mt-0.5 size-4 shrink-0" />
          <p className="text-ink-2 max-w-3xl text-sm">
            <span className="text-ink font-medium">{t.note.title}. </span>
            {t.note.body.replace('{reads}', int(data.reads)).replace('{asOf}', asOf(data.asOf))}
          </p>
        </aside>

        <div className="grid grid-cols-2 gap-4 md:col-span-12 xl:grid-cols-4 xl:gap-6">
          <Kpi i={2} label={t.kpi.spread.label} hint={t.kpi.spread.note} value={bpsParts(med('qfex', 'spreadBps'))} note={versus(med('xyz', 'spreadBps'))} />
          <Kpi i={3} label={t.kpi.cost10k.label} hint={t.kpi.cost10k.note} value={bpsParts(med('qfex', 'cost10kBps'))} note={versus(med('xyz', 'cost10kBps'))} />
          <Kpi i={4} label={t.kpi.cost100k.label} hint={t.kpi.cost100k.note} value={bpsParts(med('qfex', 'cost100kBps'))} note={versus(med('xyz', 'cost100kBps'))} />
          <Kpi i={5} label={t.kpi.wins.label} hint={t.kpi.wins.note} value={int(wins)} note={t.kpi.wins.of.replace('{n}', String(both.length))} />
        </div>

        <CostDotsCard pairs={pairs} i={6} className="md:col-span-12 xl:col-span-7" />
        <Card
          title={t.depth.title}
          lede={t.depth.lede}
          i={7}
          className="md:col-span-12 xl:col-span-5"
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
            <PairedBars rows={depth} ariaLabel={t.depth.title} a={{ label: venues.qfex.label }} b={{ label: venues.xyz.label }} />
          </Draw>
        </Card>

        <Card title={t.table.title} i={8} flush className="overflow-hidden md:col-span-12" bodyClassName="mt-4">
          <ExecutionTable rows={data.rows} />
        </Card>
      </Grid>
    </>
  )
}
