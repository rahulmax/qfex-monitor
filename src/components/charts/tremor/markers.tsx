import { ReferenceLine } from 'recharts'

/**
 * A dated marker: `x` is the chart's index value for the day, as drawn on the x axis. `row` stacks
 * labels that would collide; a null label draws the line alone.
 */
export type ChartMarker = { x: string; label: string | null; row?: number }

type LabelProps = { viewBox?: { x?: number; y?: number }; value?: string | null; row?: number }

function MarkerLabel({ viewBox, value, row = 0 }: LabelProps) {
  if (!value || !viewBox || viewBox.x == null || viewBox.y == null) return null
  return (
    <text x={viewBox.x + 4} y={viewBox.y + 10 + row * 13} className="fill-ink-3 text-[10px]">
      {value}
    </text>
  )
}

/**
 * Dashed vertical lines with a small label at the top. Recharts finds reference lines among the
 * chart's direct children, so this returns elements to place there, not a component.
 */
export const renderMarkers = (markers?: ChartMarker[]) =>
  markers?.map((m) => (
    <ReferenceLine
      key={`${m.x}-${m.label}`}
      x={m.x}
      ifOverflow="hidden"
      stroke="var(--color-grey-500)"
      strokeDasharray="3 3"
      label={<MarkerLabel value={m.label} row={m.row} />}
    />
  ))
