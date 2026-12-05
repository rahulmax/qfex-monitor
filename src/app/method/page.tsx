import { ArrowUpRight } from 'lucide-react'
import type { Metadata } from 'next'
import type { CSSProperties } from 'react'
import { execution as executionCopy, pageMeta } from '@/content/copy'
import { method as t } from '@/content/method'
import { getSnapshot } from '@/data'
import type { Snapshot } from '@/data/types'
import { MINUS, dateLong, daysBetween } from '@/lib/format'
import { PageHeader, staleNote } from '@/components/ui/page-header'

export const metadata: Metadata = pageMeta(t.title, t.description)

type Entry = { key: string; term: string; body: string; formula: readonly string[] | null }

const fill = (text: string, values: Record<string, string | number>) =>
  text.replace(/\{(\w+)\}/g, (token, key: string) => (key in values ? String(values[key]) : token))

/** A correlation to two places, with a true minus sign. */
const corr = (v: number) => `${v < 0 ? MINUS : ''}${Math.abs(v).toFixed(2)}`

/**
 * The figures the text quotes, read from the snapshot: study sizes, windows and dates.
 * A sentence whose figures the snapshot does not carry is left out (an empty string).
 */
function figures(snapshot: Snapshot): Record<string, string | number> {
  const { hours, weekend, execution, overview } = snapshot
  const { design, facts } = t
  const candles = overview.volumeNote.candleDiscrepancy
  const period = candles ? { from: dateLong(candles.from), to: dateLong(candles.to), days: candles.days } : null
  const seconds = (execution?.readGapMs ?? design.gapSeconds * 1000) / 1000
  const r = weekend?.residualCorrelation ?? null
  const range = weekend?.leaveOneOut.residualCorrelation ?? null
  const weekends = weekend?.weekends ?? design.weekends
  return {
    ...period,
    candles: period ? fill(facts.candles, period) : '',
    // The markets measured plus the ones left out for having no reference market.
    hoursTop: hours ? hours.markets + hours.excludedMarkets.length : design.hoursTop,
    hoursDays: hours ? daysBetween(hours.from, hours.to) + 1 : design.hoursDays,
    measured: hours?.excludedMarkets.length ? fill(facts.measured, { markets: hours.markets }) : '',
    weekendMarkets: weekend?.markets ?? design.weekendMarkets,
    weekends,
    residual:
      r == null || !range
        ? ''
        : fill(facts.residual.lead + (r > 0 && range.min < 0 ? facts.residual.flips : facts.residual.holds), {
            r: corr(r),
            weekends,
            min: corr(range.min),
            max: corr(range.max),
          }),
    reads: execution?.reads ?? design.reads,
    gap: seconds === 1 ? executionCopy.gap.one : executionCopy.gap.many.replace('{n}', String(Number(seconds.toFixed(1)))),
    tickers: execution ? new Set(execution.rows.map((row) => row.symbol)).size : design.tickers,
  }
}

function Section({ id, title, lede, i, children }: { id: string; title: string; lede: string; i: number; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} style={{ '--i': i } as CSSProperties} className="enter scroll-mt-20 lg:scroll-mt-8">
      <div className="mb-4 flex flex-col gap-1">
        <h2 id={`${id}-title`} className="text-lg text-ink font-semibold">
          {title}
        </h2>
        <p className="text-ink-3 max-w-xl text-sm">{lede}</p>
      </div>
      {children}
    </section>
  )
}

function Entries({ items }: { items: readonly Entry[] }) {
  return (
    <dl className="surface-card divide-line flex flex-col divide-y">
      {items.map((item) => (
        <div key={item.key} id={item.key} className="grid scroll-mt-20 gap-x-8 gap-y-2 p-4 sm:p-6 md:grid-cols-[12rem_1fr] lg:scroll-mt-8">
          <dt className="text-ink text-md font-semibold">{item.term}</dt>
          <dd className="flex min-w-0 flex-col gap-3">
            <p className="text-ink-2 max-w-2xl text-base">{item.body}</p>
            {item.formula ? (
              <div className="surface-well flex flex-col gap-1 rounded-lg px-4 py-3">
                <p className="label-caps text-ink-3">{t.formula}</p>
                {item.formula.map((line) => (
                  <p key={line} className="num text-ink text-sm">
                    {line}
                  </p>
                ))}
              </div>
            ) : null}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export default async function MethodPage() {
  const snapshot = await getSnapshot()
  const sections = [t.sources, t.definitions, t.estimates, t.limitations]
  const values = figures(snapshot)
  const filled = <T extends { body: string }>(items: readonly T[]) => items.map((item) => ({ ...item, body: fill(item.body, values) }))
  // The candle note describes one period in the history; with no such period there is nothing to say.
  const limitations = filled(t.limitations.items.filter((item) => item.key !== 'candles' || values.from != null))

  return (
    <>
      <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} stale={staleNote(snapshot, ['hours', 'weekend', 'execution'])} />
      <div className="grid gap-x-12 gap-y-6 xl:grid-cols-[1fr_12rem]">
        <nav aria-label={t.toc} className="xl:order-2">
          <div className="xl:sticky xl:top-10">
            <p className="label-caps text-ink-3 mb-3">{t.toc}</p>
            <ul className="pointer-coarse:gap-y-0 flex flex-wrap gap-x-6 gap-y-2 xl:flex-col xl:gap-2">
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-ink-2 hover:text-ink pointer-coarse:inline-flex pointer-coarse:h-11 pointer-coarse:items-center text-sm transition-colors duration-150">
                    {s.title}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </nav>

        <div className="flex min-w-0 flex-col gap-12">
          <Section id={t.sources.id} title={t.sources.title} lede={t.sources.lede} i={1}>
            <ul className="surface-card divide-line flex flex-col divide-y">
              {t.sources.rows.map((row) => (
                <li key={row.key} className="grid gap-x-8 gap-y-2 p-4 sm:p-6 md:grid-cols-[12rem_1fr]">
                  <a
                    href={row.url}
                    target="_blank"
                    rel="noreferrer"
                    className="group/link hit text-ink text-md hover:text-accent-300 inline-flex h-fit items-start gap-1 font-semibold transition-colors duration-150"
                  >
                    {row.name}
                    <ArrowUpRight aria-hidden="true" className="text-ink-3 mt-1 size-4 shrink-0" />
                  </a>
                  <div className="flex flex-col gap-1">
                    <p className="text-ink-2 max-w-2xl text-base">{row.provides}</p>
                    <p className="text-ink-3 text-sm">
                      {t.usedOn}: {row.used}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Section>

          <Section id={t.definitions.id} title={t.definitions.title} lede={t.definitions.lede} i={2}>
            <Entries items={filled(t.definitions.items)} />
          </Section>

          <Section id={t.estimates.id} title={t.estimates.title} lede={t.estimates.lede} i={3}>
            <Entries items={filled(t.estimates.items)} />
          </Section>

          <Section id={t.limitations.id} title={t.limitations.title} lede={t.limitations.lede} i={4}>
            <ul className="surface-card divide-line flex flex-col divide-y">
              {limitations.map((item) => (
                <li key={item.key} className="text-ink-2 flex gap-3 p-4 text-base sm:px-6">
                  <span aria-hidden="true" className="bg-accent-400 mt-2.5 h-px w-3 shrink-0" />
                  <p className="max-w-2xl">{item.body}</p>
                </li>
              ))}
            </ul>
          </Section>
        </div>
      </div>
    </>
  )
}
