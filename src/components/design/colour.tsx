import { chartColors } from '@/components/charts/tremor/chartColors'
import { classes, sessions, venues } from '@/content/copy'
import { design as t } from '@/content/design'
import { CLASS_COLOR, CLASS_ORDER, SESSION_DOT, SESSION_ORDER, VENUE_COLOR, VENUE_ORDER } from '@/lib/series'
import { Delta } from '@/components/ui/delta'
import { Card } from '@/components/ui/card'
import { Swatch, SwatchGrid, Stage } from './specimen'
import { CARD, colour, contrast, heatmapScale, ramps, shadows } from './tokens'

/** `bg-accent-700` -> `accent-700`. */
const tokenOf = (utility: string) => utility.replace(/^(bg|stroke|fill|text)-/, '')

const Dot = ({ token }: { token: string }) => {
  const s = colour(token)
  return <span aria-hidden="true" className="block size-3 shrink-0 rounded-full" style={{ background: s.css }} />
}

export function RampsCard({ className }: { className?: string }) {
  return (
    <Card title={t.colour.ramps.title} lede={t.colour.ramps.lede} i={1} className={className}>
      <div className="flex flex-col gap-8">
        {ramps().map(({ family, steps }) => (
          <div key={family} className="flex flex-col gap-3">
            <h3 className="label-caps text-ink-3">{family}</h3>
            <SwatchGrid>
              {steps.map((s) => (
                <Swatch key={s.name} name={s.name} css={s.css} hex={s.hex} />
              ))}
            </SwatchGrid>
          </div>
        ))}
      </div>
    </Card>
  )
}

export function RolesCard({ className }: { className?: string }) {
  const names = ['sunken', 'page', 'well', 'card', 'raised', 'control', 'line', 'line-strong']
  return (
    <Card title={t.colour.roles.title} lede={t.colour.roles.lede} i={2} className={className}>
      <ul className="divide-line flex flex-col divide-y">
        {names.map((name) => {
          const s = colour(name)
          return (
            <li key={name} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
              <span
                aria-hidden="true"
                className="block size-10 shrink-0 rounded-lg"
                style={{ background: s.css, boxShadow: 'inset 0 0 0 1px hsl(210 30% 96% / 0.12)' }}
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-ink text-sm font-medium">{name}</span>
                <span className="text-ink-3 text-xs">{t.colour.roles.use[name]}</span>
              </div>
              <div className="num text-ink-3 flex shrink-0 flex-col items-end text-xs">
                <span>{s.hex}</span>
                {s.alias ? <span>{s.alias}</span> : null}
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

export function TextCard({ className }: { className?: string }) {
  const names = ['ink', 'ink-2', 'ink-3', 'ink-4']
  const card = CARD().rgb!
  return (
    <Card title={t.colour.text.title} lede={t.colour.text.lede} i={3} className={className}>
      <ul className="divide-line flex flex-col divide-y">
        {names.map((name) => {
          const s = colour(name)
          const ratio = contrast(s.rgb!, card)
          const ok = ratio >= 4.5
          return (
            <li key={name} className="flex items-center gap-4 py-3 first:pt-0 last:pb-0">
              <span className="fig w-14 shrink-0 text-xl font-semibold" style={{ color: s.css }} aria-hidden="true">
                Aa
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-ink text-sm font-medium">{name}</span>
                <span className="text-ink-3 text-xs">{t.colour.text.use[name]}</span>
              </div>
              <div className="num flex shrink-0 flex-col items-end text-xs">
                <span className="text-ink-2 font-medium">{ratio.toFixed(1)}:1</span>
                <span className="text-ink-3">{ok ? t.colour.text.aa : t.colour.text.below}</span>
              </div>
              <span className="num text-ink-3 hidden w-16 shrink-0 text-right text-xs sm:block">{s.hex}</span>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

export function SeriesCard({ className }: { className?: string }) {
  const names = ['accent', 'peri', 'amber', 'sky', 'rose', 'up', 'down']
  return (
    <Card title={t.colour.series.title} lede={t.colour.series.lede} i={4} className={className}>
      <SwatchGrid>
        {names.map((name) => {
          const s = colour(name)
          return <Swatch key={name} name={name} css={s.css} hex={s.hex} note={t.colour.series.use[name]} />
        })}
      </SwatchGrid>
    </Card>
  )
}

/* ---------- chart colour ---------- */

const Row = ({ label, token, extra }: { label: string; token: string; extra?: string }) => {
  const s = colour(token)
  return (
    <li className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0">
      <Dot token={token} />
      <span className="text-ink text-sm font-medium">{label}</span>
      {extra ? <span className="text-ink-3 truncate text-xs">{extra}</span> : null}
      <span className="num text-ink-3 ml-auto shrink-0 text-xs">
        {token} {s.hex}
      </span>
    </li>
  )
}

export function SeriesKeysCard({ className }: { className?: string }) {
  return (
    <Card title={t.chart.series.title} lede={t.chart.series.lede} i={1} className={className}>
      <ul className="divide-line flex flex-col divide-y">
        {Object.entries(chartColors).map(([key, utilities]) => (
          <Row key={key} label={key} token={tokenOf(utilities.bg)} />
        ))}
      </ul>
    </Card>
  )
}

export function MappingCard({ className }: { className?: string }) {
  return (
    <Card title={t.chart.classes.title} lede={t.chart.classes.lede} i={2} className={className}>
      <ul className="divide-line flex flex-col divide-y">
        {CLASS_ORDER.map((cls) => (
          <Row key={cls} label={classes[cls].label} token={tokenOf(chartColors[CLASS_COLOR[cls]].bg)} extra={CLASS_COLOR[cls]} />
        ))}
      </ul>
      <div className="mt-8 flex flex-col gap-1">
        <h3 className="text-md text-ink font-semibold">{t.chart.venues.title}</h3>
        <p className="text-ink-3 text-sm">{t.chart.venues.lede}</p>
      </div>
      <ul className="divide-line mt-4 flex flex-col divide-y">
        {VENUE_ORDER.map((key) => (
          <Row key={key} label={venues[key].short} token={tokenOf(chartColors[VENUE_COLOR[key]].bg)} extra={VENUE_COLOR[key]} />
        ))}
      </ul>
      <div className="mt-8 flex flex-col gap-1">
        <h3 className="text-md text-ink font-semibold">{t.chart.sessions.title}</h3>
        <p className="text-ink-3 text-sm">{t.chart.sessions.lede}</p>
      </div>
      <ul className="divide-line mt-4 flex flex-col divide-y">
        {SESSION_ORDER.map((key) => (
          <Row key={key} label={sessions[key].label} token={tokenOf(SESSION_DOT[key])} />
        ))}
      </ul>
    </Card>
  )
}

export function HeatScaleCard({ className }: { className?: string }) {
  const { steps, percent, into, mixed } = heatmapScale()
  const peak = shadows().find((s) => s.name === 'peak')
  return (
    <Card
      title={t.chart.heat.title}
      lede={t.chart.heat.lede.replace('{mix}', String(percent)).replace('{into}', into.alias ?? into.name)}
      i={3}
      className={className}
    >
      <Stage>
        <ol className="grid grid-cols-7 gap-1" aria-label={t.chart.heat.title}>
          {steps.map((hex, k) => (
            <li
              key={hex}
              title={hex}
              className="aspect-square rounded-sm"
              style={{ background: mixed(hex), boxShadow: k === steps.length - 1 && peak ? peak.value : undefined }}
            />
          ))}
        </ol>
        <div className="text-ink-3 mt-3 flex justify-between text-xs">
          <span>{t.chart.heat.low}</span>
          <span>{t.chart.heat.high}</span>
        </div>
      </Stage>
      <p className="num text-ink-3 mt-4 text-xs">{steps.join(' ')}</p>
      <p className="text-ink-3 mt-1 text-xs">{t.chart.heat.peak}</p>
    </Card>
  )
}

export function SignedCard({ className }: { className?: string }) {
  return (
    <Card title={t.chart.signed.title} lede={t.chart.signed.lede} i={4} className={className}>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        {[
          { v: 12.4, token: 'up' },
          { v: -5.6, token: 'down' },
          { v: 0, token: 'ink-2' },
        ].map(({ v, token }) => (
          <div key={token} className="flex flex-col gap-2">
            <Delta value={v} />
            <span className="num text-ink-3 text-xs">
              {token} {colour(token).hex}
            </span>
          </div>
        ))}
      </div>
    </Card>
  )
}
