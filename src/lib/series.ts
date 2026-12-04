/**
 * Which colour each entity wears. Colour follows the entity, never its rank,
 * so a filter never repaints what is left. Order is fixed; see docs/DESIGN.md.
 */
import type { AssetClass, Session, Venue } from '@/data/types'
import type { AvailableChartColorsKeys } from '@/components/charts/tremor/chartColors'

/** Stack and legend order for asset classes. */
export const CLASS_ORDER: AssetClass[] = ['us', 'world', 'commodity', 'index', 'fx']

export const CLASS_COLOR: Record<AssetClass, AvailableChartColorsKeys> = {
  us: 'accent',
  world: 'peri',
  commodity: 'amber',
  index: 'sky',
  fx: 'rose',
}

export const CLASS_DOT: Record<AssetClass, string> = {
  us: 'bg-accent-400',
  world: 'bg-peri-400',
  commodity: 'bg-amber-400',
  index: 'bg-sky-400',
  fx: 'bg-rose-400',
}

/** Market map tiles: the class colour as a quiet wash with a brighter edge, so labels stay legible. */
export const CLASS_TILE: Record<AssetClass, string> = {
  us: 'bg-accent-400/20 ring-accent-400/45',
  world: 'bg-peri-400/20 ring-peri-400/45',
  commodity: 'bg-amber-400/20 ring-amber-400/45',
  index: 'bg-sky-400/20 ring-sky-400/45',
  fx: 'bg-rose-400/20 ring-rose-400/45',
}

export const VENUE_ORDER: Venue['key'][] = ['qfex', 'xyz', 'ostium', 'lighterRh', 'variational']

export const VENUE_COLOR: Record<Venue['key'], AvailableChartColorsKeys> = {
  qfex: 'accent',
  xyz: 'peri',
  ostium: 'silver',
  lighterRh: 'steel',
  variational: 'faint',
}

export const VENUE_DOT: Record<Venue['key'], string> = {
  qfex: 'bg-accent-400',
  xyz: 'bg-peri-400',
  ostium: 'bg-grey-300',
  lighterRh: 'bg-grey-500',
  variational: 'bg-grey-600',
}

export const SESSION_ORDER: Session[] = ['open', 'extended', 'overnight', 'weekend', 'holiday']

/** Sessions run from the accent (market open) through cooler, quieter tones as the market gets further from open. */
export const SESSION_DOT: Record<Session, string> = {
  open: 'bg-grey-500',
  extended: 'bg-accent-700',
  overnight: 'bg-accent-500',
  weekend: 'bg-accent-300',
  holiday: 'bg-peri-400',
}

export const DOT: Record<AvailableChartColorsKeys, string> = {
  accent: 'bg-accent-400',
  peri: 'bg-peri-400',
  amber: 'bg-amber-400',
  sky: 'bg-sky-400',
  rose: 'bg-rose-400',
  silver: 'bg-grey-300',
  steel: 'bg-grey-500',
  faint: 'bg-grey-600',
  accentDim: 'bg-accent-700',
  down: 'bg-coral-400',
}
