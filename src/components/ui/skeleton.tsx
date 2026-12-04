import type { ReactNode } from 'react'
import { common } from '@/content/copy'
import { cn } from '@/lib/cn'

/*
 * Placeholders. Each one has the shape and the size of the thing it stands for,
 * so nothing moves when the real page arrives. Rules, in docs/DESIGN.md:
 * held back 240 ms, opacity-only pulse, still under reduced motion, no words.
 */

type BoneProps = {
  className?: string
  /** What the bar sits on. Bars on a card are darker than it, bars on the page lighter. */
  on?: 'card' | 'page'
  /** No pulse. For dense grids, where a field of pulsing cells would be noise. */
  still?: boolean
}

/** One placeholder bar. */
export function Bone({ className, on = 'card', still = false }: BoneProps) {
  return (
    <span
      aria-hidden="true"
      className={cn('block rounded-sm', on === 'card' ? 'bg-grey-900' : 'bg-grey-800', !still && 'animate-pulse-soft', className)}
    />
  )
}

/** A bar centred in a box as tall as the line of text it replaces. */
function Line({ box, bar, on }: { box: string; bar: string; on?: 'card' | 'page' }) {
  return (
    <span className={cn('flex items-center', box)}>
      <Bone on={on} className={bar} />
    </span>
  )
}

/** Wraps a page's placeholder. Announced once; at least a screen tall, so the footer never shows above the fold and then jumps. */
export function SkeletonPage({ children }: { children: ReactNode }) {
  return (
    <div role="status" aria-label={common.loading} className="held min-h-dvh">
      {children}
    </div>
  )
}

/** The page title, its description, the "as of" line and, where a page has one, its range control. */
export function HeaderBones({ meta = false, actions = false }: { meta?: boolean; actions?: boolean }) {
  return (
    <div className="mb-6 flex flex-col gap-4 lg:mb-8 xl:flex-row xl:items-end xl:justify-between">
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Line on="page" box="h-[1.875rem]" bar="h-5 w-36" />
        <Line on="page" box="h-6" bar="h-3.5 w-full max-w-sm" />
        {meta ? <Line on="page" box="h-5" bar="h-3 w-56" /> : null}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3">
        <Line on="page" box="h-4" bar="h-3 w-52" />
        {actions ? <Bone on="page" className="h-9 w-44 rounded-lg" /> : null}
      </div>
    </div>
  )
}

type KpiBonesProps = {
  className?: string
  /** Lead tile: the larger figure. */
  size?: 'lg' | 'xl'
  /** Something under the figure, e.g. a sparkline. */
  children?: ReactNode
}

/** A KPI tile: label, a figure bar at the figure's real height, one line of context. */
export function KpiBones({ className, size = 'lg', children }: KpiBonesProps) {
  return (
    <div className={cn('surface-card flex min-w-0 flex-col p-4 sm:p-6', className)}>
      <Line box="h-5" bar="h-3 w-24" />
      {size === 'xl' ? (
        <Line box="mt-2 h-9 sm:h-12" bar="h-7 w-3/5 max-w-56 rounded-md sm:h-9" />
      ) : (
        <Line box="mt-2 h-[1.875rem] sm:h-9" bar="h-6 w-3/5 rounded-md sm:h-7" />
      )}
      <Line box="mt-2 h-5" bar="h-3 w-2/5" />
      {children ? <div className="mt-auto pt-4">{children}</div> : null}
    </div>
  )
}

type CardBonesProps = {
  className?: string
  /** Summary figures between the header and the body. */
  stats?: number
  /** No header: the body starts at the top of the card. */
  bare?: boolean
  flush?: boolean
  children?: ReactNode
}

/** A card: title, one line of lede, optional summary figures, then the body. */
export function CardBones({ className, stats = 0, bare = false, flush = false, children }: CardBonesProps) {
  return (
    <div className={cn('surface-card flex min-w-0 flex-col', !flush && 'p-4 sm:p-6', className)}>
      {bare ? null : (
        <div className={cn('flex flex-col gap-1', flush && 'p-4 pb-0 sm:p-6 sm:pb-0')}>
          <Line box="h-6" bar="h-4 w-36" />
          <Line box="h-5" bar="h-3 w-3/5 max-w-64" />
        </div>
      )}
      {stats > 0 ? (
        <div className="mt-4 flex flex-wrap gap-x-8 gap-y-4">
          {Array.from({ length: stats }, (_, k) => (
            <div key={k} className="flex flex-col gap-0.5">
              <Line box="h-4" bar="h-2.5 w-16" />
              <Line box="h-7" bar="h-5 w-20" />
              <Line box="h-4" bar="h-2.5 w-14" />
            </div>
          ))}
        </div>
      ) : null}
      <div className={cn('flex min-w-0 flex-1 flex-col', !bare && 'mt-6')}>{children}</div>
    </div>
  )
}

const PLOT = { xs: 'h-32', sm: 'h-48', md: 'h-64', lg: 'h-72', xl: 'h-72 xl:h-104' } as const

type PlotGhostProps = {
  height?: keyof typeof PLOT
  /** Width of the y-axis gutter in px. Matches `yAxisWidth` on the chart. */
  gutter?: number
  /** Fill the parent instead of taking a height: for the ghost that sits under a real chart. */
  cover?: boolean
  /** The chart has an x axis under the plot. */
  axis?: boolean
  className?: string
}

/**
 * The ghost of a time or bar chart: the gridlines where the chart will draw
 * them and the axis ticks as small bars. No series, and nothing that moves.
 * Insets follow the chart: 5px above the plot, 30px of x axis below it.
 */
export function PlotGhost({ height = 'md', gutter = 44, cover = false, axis = true, className }: PlotGhostProps) {
  return (
    <div aria-hidden="true" className={cn(cover ? 'pointer-events-none absolute inset-0' : ['relative w-full', PLOT[height]], className)}>
      <div className={cn('absolute inset-x-0 top-[5px] flex flex-col justify-between', axis ? 'bottom-[30px]' : 'bottom-0')}>
        {Array.from({ length: 5 }, (_, k) => (
          <span key={k} className="relative block h-px">
            {gutter >= 30 ? (
              <span className="bg-grey-750 absolute top-1/2 block h-2 -translate-y-1/2 rounded-xs" style={{ left: gutter - 30, width: 20 }} />
            ) : null}
            <span className="bg-line absolute inset-y-0 right-0 block" style={{ left: gutter }} />
          </span>
        ))}
      </div>
      {axis ? (
        <div className="absolute right-0 bottom-1.5 flex justify-between px-3" style={{ left: gutter }}>
          {Array.from({ length: 4 }, (_, k) => (
            <span key={k} className="bg-grey-750 block h-2 w-8 rounded-xs" />
          ))}
        </div>
      ) : null}
    </div>
  )
}

/** A unit label and a chart ghost: the body of most chart cards. */
export function PlotBones({ height = 'md', unit = true, className }: Pick<PlotGhostProps, 'height' | 'className'> & { unit?: boolean }) {
  return (
    <div className={className}>
      {unit ? <Line box="mb-2 h-4" bar="h-2.5 w-14" /> : null}
      <PlotGhost height={height} />
    </div>
  )
}

/** A donut or a gauge: a thin ring where the mark will be. */
export function RingBones({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn('border-grey-50/12 block shrink-0 rounded-full border-8', className)} />
}

type TableBonesProps = {
  rows?: number
  /** Column widths as classes, first column first. */
  columns?: readonly string[]
  /** Index of the sparkline column, shown as a narrow pill. */
  spark?: number
  dense?: boolean
  className?: string
}

const COLUMNS = ['w-24', 'w-14', 'w-12', 'w-14', 'w-14', 'w-12'] as const

/** A table: a header row, then rows of cell bars. The first column is left-aligned, the rest right. */
export function TableBones({ rows = 8, columns = COLUMNS, spark, dense = false, className }: TableBonesProps) {
  const row = (head: boolean, r: number) => (
    <div key={r} className={cn('flex items-center gap-6 px-4 sm:px-6', head ? 'h-10' : dense ? 'h-10' : 'h-12')}>
      {columns.map((w, k) => (
        <span key={k} className={cn('flex', k === 0 ? 'flex-1' : 'shrink-0 justify-end', k > 2 && 'hidden sm:flex', k === 0 ? '' : w)}>
          {k === spark && !head ? (
            <Bone className="h-1.5 w-full rounded-full" />
          ) : (
            <Bone still={head} className={cn(head ? 'h-2.5' : 'h-3', k === 0 ? w : 'w-full', head && 'opacity-70')} />
          )}
        </span>
      ))}
    </div>
  )
  return (
    <div aria-hidden="true" className={cn('divide-line flex flex-col divide-y', className)}>
      {row(true, -1)}
      {Array.from({ length: rows }, (_, r) => row(false, r))}
    </div>
  )
}

/** A ranked bar list: a label line and a track per row. */
export function BarListBones({ rows = 5 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4">
      {Array.from({ length: rows }, (_, k) => (
        <div key={k}>
          <Line box="h-5" bar={k % 2 ? 'h-3 w-2/5' : 'h-3 w-1/2'} />
          <Bone still className="mt-2 h-1.5 w-full rounded-xs" />
        </div>
      ))}
    </div>
  )
}

/** The hour-of-week grid: seven rows of 24 squares. Still, since 168 pulsing cells would be noise. */
export function HeatBones() {
  return (
    <div aria-hidden="true" className="grid grid-cols-[2rem_1fr] gap-x-2 sm:grid-cols-[2.5rem_1fr]">
      <div />
      <div className="mb-2 h-4" />
      <div />
      <div className="grid grid-cols-24">
        {Array.from({ length: 168 }, (_, k) => (
          <span key={k} className="aspect-[2/3] p-px sm:aspect-square sm:p-0.5">
            <span className="bg-grey-850 block size-full rounded-xs sm:rounded-sm" />
          </span>
        ))}
      </div>
    </div>
  )
}

const GROUPS = [3, 2, 4] as const

/** The calendar: three dates, each with a short label and two to four event rows. */
export function CalendarBones() {
  return (
    <div aria-hidden="true" className="flex flex-col">
      <div className="flex gap-2 px-4 pt-4 sm:px-6 sm:pt-6">
        <Bone className="h-8 w-16 rounded-full" />
        <Bone className="h-8 w-24 rounded-full" />
        <Bone className="h-8 w-24 rounded-full" />
      </div>
      <div className="mt-4 flex flex-col">
        {GROUPS.map((n, g) => (
          <div key={g} className="grid gap-x-8 gap-y-3 px-4 py-6 sm:px-6 md:grid-cols-[10rem_1fr]">
            <div className="flex flex-col">
              <Line box="h-6" bar="h-4 w-24" />
              <Line box="h-4" bar="h-2.5 w-28" />
            </div>
            <div className="flex flex-col gap-3">
              {Array.from({ length: n }, (_, k) => (
                <div key={k} className="grid grid-cols-[3.25rem_1fr] items-center gap-x-4">
                  <Line box="h-5" bar="h-3 w-9" />
                  <Line box="h-5" bar={k % 2 ? 'h-3 w-2/5' : 'h-3 w-3/5'} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Rows of text: the Method page's entries. */
export function TextBones({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="surface-card flex flex-col">
      {Array.from({ length: rows }, (_, k) => (
        <div key={k} className="grid gap-x-8 gap-y-2 p-4 sm:p-6 md:grid-cols-[12rem_1fr]">
          <Line box="h-6" bar="h-4 w-28" />
          <div className="flex flex-col gap-1">
            <Line box="h-[1.375rem]" bar="h-3 w-full max-w-xl" />
            <Line box="h-[1.375rem]" bar={k % 2 ? 'h-3 w-3/5 max-w-sm' : 'h-3 w-4/5 max-w-md'} />
          </div>
        </div>
      ))}
    </div>
  )
}
