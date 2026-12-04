import { design as t } from '@/content/design'
import { CLASS_DOT, VENUE_DOT } from '@/lib/series'
import { Spark } from '@/components/charts/spark'
import { SessionBadge, ClassTag } from '@/components/ui/badge'
import { BarList } from '@/components/ui/bar-list'
import { Card } from '@/components/ui/card'
import { CardMark } from '@/components/ui/card-pictograms'
import { CategoryBar } from '@/components/ui/category-bar'
import { Draw } from '@/components/ui/draw'
import { Delta } from '@/components/ui/delta'
import { Figure } from '@/components/ui/figure'
import { Gauge } from '@/components/ui/gauge'
import { Hint } from '@/components/ui/hint'
import { Kpi, Stat, StatRow } from '@/components/ui/kpi'
import { Legend } from '@/components/ui/legend'
import { ControlsDemo, HeatDemo, TableDemo, TimeDemo } from './live-demos'
import { Specimen } from './specimen'

const s = t.components.sample

const BAR_VALUES = [0.9, 0.62, 0.44, 0.31]

/** Every component with small fixed sample data. */
export function Gallery() {
  return (
    <>
      <Specimen id="card" stage className="md:col-span-6">
        <Card title={s.cardTitle} lede={s.cardLede} unit={s.cardUnit} footnote={s.cardFoot} pictogram={<CardMark name="bars" />} nested>
          <Spark values={[4, 6, 5, 8, 7, 11, 9, 13]} kind="bars" label={s.sparkLabel} />
        </Card>
      </Specimen>

      <Specimen id="kpi" stage className="md:col-span-6">
        <div className="flex flex-col gap-4">
          <Kpi label={s.kpiLabel} value="$184M" delta={8.1} deltaLabel={s.kpiNote} hint={s.kpiHint} pictogram={<CardMark name="volume" />} />
          <Card nested>
            <StatRow>
              <Stat label={s.statLabel} value="$31.2M" note={s.statNote} dot={CLASS_DOT.us} />
              <Stat label={s.statLabel2} value="237" size="sm" dot={VENUE_DOT.qfex} />
            </StatRow>
          </Card>
        </div>
      </Specimen>

      <Specimen id="figure" className="md:col-span-4">
        <div className="flex flex-col gap-3">
          <Figure value="$184M" size="xl" />
          <Figure value="1.8 bps" size="lg" />
          <Figure value="3.88%" size="md" />
          <Figure value="−5.56 pts" size="sm" />
        </div>
      </Specimen>

      <Specimen id="delta" className="md:col-span-4">
        <div className="flex flex-col items-start gap-4">
          <Delta value={12.4} label={s.kpiNote} />
          <Delta value={-5.6} />
          <Delta value={0} />
          <Delta value={4.2} variant="plain" />
        </div>
      </Specimen>

      <Specimen id="badge" className="md:col-span-4">
        <div className="flex flex-col items-start gap-3">
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {(['open', 'extended', 'overnight', 'weekend', 'holiday'] as const).map((k) => (
              <SessionBadge key={k} session={k} />
            ))}
          </div>
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            {(['us', 'world', 'commodity', 'index', 'fx'] as const).map((k) => (
              <ClassTag key={k} cls={k} />
            ))}
          </div>
        </div>
      </Specimen>

      <Specimen id="segmented" className="md:col-span-6">
        <ControlsDemo />
      </Specimen>

      <Specimen id="hint" className="md:col-span-3">
        <p className="text-ink-2 text-sm font-medium">
          {s.statLabel}
          <Hint text={s.hintText} className="ml-2 align-[-3px]" />
        </p>
      </Specimen>

      <Specimen id="legend" className="md:col-span-3">
        <Legend
          items={[
            { key: 'qfex', label: s.legendLabels.qfex, dot: VENUE_DOT.qfex, value: '3.9%' },
            { key: 'xyz', label: s.legendLabels.xyz, dot: VENUE_DOT.xyz, value: '96.1%' },
            { key: 'avg', label: '7-day average', dot: 'bg-grey-400', line: true },
          ]}
        />
      </Specimen>

      <Specimen id="categoryBar" className="md:col-span-4">
        <Draw className="flex flex-col gap-4">
          <CategoryBar
            ariaLabel={s.barLabel}
            size="md"
            segments={[
              { key: 'us', label: 'US stocks', value: 62, dot: CLASS_DOT.us },
              { key: 'world', label: 'World stocks', value: 18, dot: CLASS_DOT.world },
              { key: 'commodity', label: 'Commodities', value: 12, dot: CLASS_DOT.commodity },
              { key: 'index', label: 'Indices', value: 8, dot: CLASS_DOT.index },
            ]}
          />
          <CategoryBar
            ariaLabel={s.barLabel}
            segments={[
              { key: 'a', label: s.legendLabels.qfex, value: 4, dot: VENUE_DOT.qfex },
              { key: 'b', label: s.legendLabels.xyz, value: 96, dot: VENUE_DOT.xyz },
            ]}
          />
        </Draw>
      </Specimen>

      <Specimen id="gauge" className="md:col-span-4">
        <div className="flex flex-wrap items-center gap-6">
          <Gauge value={0.38} label={s.gaugeLabel} size="md">
            <Figure value={s.gaugeValue} size="md" />
          </Gauge>
          <Gauge value={0.72} label={s.gaugeLabel} size="sm" color="peri" marker={0.5} />
        </div>
      </Specimen>

      <Specimen id="barList" className="md:col-span-4">
        <BarList
          ariaLabel={s.barLabel}
          ranked
          items={s.barItems.map((label, k) => ({
            key: label,
            label,
            value: BAR_VALUES[k],
            display: `${Math.round(BAR_VALUES[k] * 100)}%`,
            tone: (['accent', 'peri', 'amber', 'sky'] as const)[k],
          }))}
        />
      </Specimen>

      <Specimen id="dataTable" className="md:col-span-12">
        <TableDemo />
      </Specimen>

      <Specimen id="timeChart" className="md:col-span-6">
        <TimeDemo kind="capped" />
      </Specimen>
      <Specimen id="timeChart" className="md:col-span-6">
        <TimeDemo kind="line" />
      </Specimen>

      <Specimen id="heatmap" className="md:col-span-8">
        <HeatDemo />
      </Specimen>

      <Specimen id="spark" className="md:col-span-4">
        <div className="flex flex-col gap-4">
          <Spark values={[4, 6, 5, 8, 7, 11, 9, 13]} label={s.sparkLabel} />
          <Spark values={[4, 6, 5, 8, 7, 11, 9, 13]} kind="bars" label={s.sparkLabel} />
          <Spark values={[9, 7, 8, 5, 6, 3, 4, 2]} tone="muted" label={s.sparkLabel} />
        </div>
      </Specimen>
    </>
  )
}
