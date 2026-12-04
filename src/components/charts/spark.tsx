import { useId } from 'react'
import { cn } from '@/lib/cn'

type SparkProps = {
  values: number[]
  kind?: 'line' | 'bars'
  /** Stroke and fill classes for the series. */
  tone?: 'accent' | 'muted'
  label: string
  className?: string
}

const W = 96
const H = 28

/** A word-sized chart with no axes. The last point is marked, since that is where "now" is. */
export function Spark({ values, kind = 'line', tone = 'accent', label, className }: SparkProps) {
  const id = useId().replace(/:/g, '')
  if (values.length < 2) return null
  const max = Math.max(...values)
  const min = kind === 'bars' ? 0 : Math.min(...values)
  const span = max - min || 1
  const stroke = tone === 'accent' ? 'stroke-accent-400' : 'stroke-grey-400'
  const fill = tone === 'accent' ? 'fill-accent-400' : 'fill-grey-400'

  if (kind === 'bars') {
    const step = W / values.length
    const bw = Math.max(1, step - 1.5)
    return (
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role="img" aria-label={label} className={cn('h-10 w-full', className)}>
        {/* The body fades from the cap to the baseline, as on every capped bar. */}
        <defs>
          <linearGradient id={id} x1={0} y1={0} x2={0} y2={1} className={tone === 'accent' ? 'text-accent-400' : 'text-grey-400'}>
            <stop offset="0%" stopColor="currentColor" stopOpacity={0.84} />
            <stop offset="100%" stopColor="currentColor" stopOpacity={0.2} />
          </linearGradient>
        </defs>
        {values.map((v, k) => {
          const h = Math.max(1.5, ((v - min) / span) * (H - 1))
          return (
            <g key={k} className={fill}>
              <rect x={k * step} y={H - h} width={bw} height={h} fill={`url(#${id})`} fillOpacity={k === values.length - 1 ? 1 : 0.72} />
              <line x1={k * step} x2={k * step + bw} y1={H - h} y2={H - h} strokeWidth={2} vectorEffect="non-scaling-stroke" className={stroke} />
            </g>
          )
        })}
      </svg>
    )
  }

  const x = (k: number) => 2 + (k / (values.length - 1)) * (W - 6)
  const y = (v: number) => 3 + (1 - (v - min) / span) * (H - 6)
  const path = values.map((v, k) => `${k === 0 ? 'M' : 'L'}${x(k).toFixed(1)} ${y(v).toFixed(1)}`).join(' ')
  const lastX = x(values.length - 1)
  const lastY = y(values[values.length - 1])

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label} className={cn('h-7 w-24', className)}>
      <path d={`${path} L${lastX.toFixed(1)} ${H} L2 ${H} Z`} className={fill} fillOpacity={0.08} />
      <path d={path} fill="none" className={stroke} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={lastX} cy={lastY} r={2.25} className={cn(fill, 'stroke-card')} strokeWidth={1.5} />
    </svg>
  )
}
