import { design as t } from '@/content/design'
import { Card } from '@/components/ui/card'
import { Stage } from './specimen'
import { animations, durations, easings, radii, shadows, typeScale } from './tokens'

const SPACING = [1, 2, 3, 4, 6, 8, 12, 16, 24]

export function TypeScaleCard({ className }: { className?: string }) {
  const sample = t.type.sample
  return (
    <Card title={t.type.scale.title} lede={t.type.scale.lede} i={1} className={className}>
      <ul className="divide-line flex flex-col divide-y">
        {typeScale()
          .reverse()
          .map((s) => {
            const big = s.size >= 32
            return (
              <li key={s.name} className="grid gap-x-6 gap-y-1 py-4 first:pt-0 last:pb-0 sm:grid-cols-[11rem_1fr]">
                <div className="flex flex-col">
                  <span className="text-ink text-sm font-medium">{s.name}</span>
                  <span className="num text-ink-3 text-xs">
                    {s.size} / {s.line}px, {s.tracking}
                  </span>
                  <span className="text-ink-3 text-xs">{t.type.use[s.name]}</span>
                </div>
                <p
                  className={`text-ink min-w-0 truncate ${big ? 'fig font-semibold' : 'font-medium'}`}
                  style={{ fontSize: s.size, lineHeight: `${s.line}px`, letterSpacing: big ? 0 : s.tracking }}
                >
                  {big ? sample.figures[0] : sample.label}
                </p>
              </li>
            )
          })}
      </ul>
    </Card>
  )
}

export function TypeSampleCard({ className }: { className?: string }) {
  const s = t.type.sample
  return (
    <Card title={s.title} lede={s.lede} i={2} className={className}>
      <div className="flex flex-col gap-6">
        <div className="flex flex-col gap-1">
          {[400, 500, 600].map((w) => (
            <p key={w} className="text-ink text-md" style={{ fontWeight: w }}>
              {s.label} <span className="text-ink-3 num text-xs font-normal">{w}</span>
            </p>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-4">
          <div className="flex flex-col gap-1">
            <p className="label-caps text-ink-3">{s.proportional}</p>
            {s.figures.map((f) => (
              <p key={f} className="fig text-ink text-xl font-semibold">
                {f}
              </p>
            ))}
          </div>
          <div className="flex flex-col gap-1">
            <p className="label-caps text-ink-3">{s.tabular}</p>
            {s.figures.map((f) => (
              <p key={f} className="num text-ink text-xl font-semibold">
                {f}
              </p>
            ))}
          </div>
        </div>
        <div className="flex flex-col gap-1">
          {s.tickers.map((tk) => (
            <p key={tk} className="num text-ink-2 text-sm font-medium">
              {tk}
            </p>
          ))}
          <p className="text-ink-3 text-xs">{s.note}</p>
        </div>
      </div>
    </Card>
  )
}

export function SpacingCard({ className }: { className?: string }) {
  return (
    <Card title={t.space.spacing.title} lede={t.space.spacing.lede} i={1} className={className}>
      <ul className="flex flex-col gap-3">
        {SPACING.map((n) => (
          <li key={n} className="flex items-center gap-3">
            <span className="num text-ink-3 w-16 shrink-0 text-xs">
              {n} · {n * 4}px
            </span>
            <span aria-hidden="true" className="bg-accent-400/45 h-3 rounded-xs" style={{ width: n * 4 }} />
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function RadiusCard({ className }: { className?: string }) {
  return (
    <Card title={t.space.radius.title} lede={t.space.radius.lede} i={2} className={className}>
      <ul className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-6 md:grid-cols-3 xl:grid-cols-6">
        {radii().map((r) => (
          <li key={r.name} className="flex flex-col gap-2">
            <span aria-hidden="true" className="bg-grey-700 block aspect-square" style={{ borderRadius: r.px }} />
            <span className="num text-ink-3 text-xs">
              {r.name} · {r.px}px
            </span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export function ElevationCard({ className }: { className?: string }) {
  return (
    <Card title={t.space.depth.title} lede={t.space.depth.lede} i={3} className={className}>
      <Stage>
        <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3">
          {shadows().map((s) => (
            <li key={s.name} className="flex flex-col gap-3">
              <span
                aria-hidden="true"
                className="block h-16 rounded-xl"
                style={{ background: s.name === 'e0' ? 'var(--color-well)' : 'var(--color-card)', boxShadow: s.value }}
              />
              <span className="flex flex-col">
                <span className="text-ink-2 text-xs font-medium">{s.name}</span>
                <span className="text-ink-3 text-xs">{t.space.uses[s.name]}</span>
              </span>
            </li>
          ))}
        </ul>
      </Stage>
    </Card>
  )
}

/** The path of a cubic-bezier curve, drawn in a 100 x 100 box. */
const curvePath = (value: string) => {
  const n = value.match(/cubic-bezier\(([^)]+)\)/)?.[1].split(',').map(Number)
  if (!n || n.length !== 4) return null
  const [x1, y1, x2, y2] = n
  const p = (x: number, y: number) => `${x * 100} ${100 - y * 100}`
  return `M ${p(0, 0)} C ${p(x1, y1)}, ${p(x2, y2)}, ${p(1, 1)}`
}

export function MotionTokensCard({ className }: { className?: string }) {
  return (
    <Card title={t.motion.easing.title} lede={t.motion.easing.lede} i={1} className={className}>
      <ul className="grid gap-4 sm:grid-cols-2">
        {easings().map((e) => (
          <li key={e.name} className="surface-well flex items-center gap-4 rounded-lg p-3">
            <svg viewBox="-6 -6 112 112" aria-hidden="true" className="size-16 shrink-0 overflow-visible">
              <rect width="100" height="100" className="fill-none stroke-grey-600" strokeDasharray="2 3" />
              <path d={curvePath(e.value) ?? ''} className="stroke-accent-400 fill-none" strokeWidth="3" strokeLinecap="round" />
            </svg>
            <span className="flex min-w-0 flex-col">
              <span className="text-ink text-sm font-medium">{e.name}</span>
              <span className="num text-ink-3 text-xs break-words">{e.value}</span>
            </span>
          </li>
        ))}
      </ul>
      <ul className="divide-line mt-6 flex flex-col divide-y">
        {durations().map((d) => (
          <li key={d.name} className="flex items-baseline gap-4 py-2.5 first:pt-0 last:pb-0">
            <span className="text-ink text-sm font-medium">{d.name}</span>
            <span className="num text-ink-3 ml-auto text-xs">{d.value}</span>
          </li>
        ))}
        {animations().map((a) => (
          <li key={a.name} className="flex items-baseline gap-4 py-2.5 last:pb-0">
            <span className="text-ink text-sm font-medium">{a.name}</span>
            <span className="num text-ink-3 ml-auto text-right text-xs break-words">{a.value}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}
