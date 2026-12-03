import { hours as copy } from '@/content/copy'
import type { HourCell } from '@/data/types'

const hh = (h: number) => `${String(h).padStart(2, '0')}:00`

/** The busiest and quietest hours of the week, with a text label for each. */
export function heatmapExtremes(cells: HourCell[]) {
  const sorted = [...cells].sort((a, b) => b.vol - a.vol)
  const label = (c: HourCell | undefined) => (c ? `${copy.heatmap.days[c.dow]} ${hh(c.hour)}` : null)
  return { peak: sorted[0] ?? null, quiet: sorted.at(-1) ?? null, peakLabel: label(sorted[0]), quietLabel: label(sorted.at(-1)) }
}
