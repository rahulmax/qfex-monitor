// Tremor chartColors [v0.1.0], mapped to the QFEX Monitor tokens in globals.css.

export type ColorUtility = 'bg' | 'stroke' | 'fill' | 'text'

/*
 * accent: QFEX and any single series. peri: the comparison. amber, sky, rose:
 * the remaining asset classes, in that fixed order. silver, steel, faint:
 * context series. down: negative values only.
 */
export const chartColors = {
  accent: { bg: 'bg-accent-400', stroke: 'stroke-accent-400', fill: 'fill-accent-400', text: 'text-accent-400' },
  peri: { bg: 'bg-peri-400', stroke: 'stroke-peri-400', fill: 'fill-peri-400', text: 'text-peri-400' },
  amber: { bg: 'bg-amber-400', stroke: 'stroke-amber-400', fill: 'fill-amber-400', text: 'text-amber-400' },
  sky: { bg: 'bg-sky-400', stroke: 'stroke-sky-400', fill: 'fill-sky-400', text: 'text-sky-400' },
  rose: { bg: 'bg-rose-400', stroke: 'stroke-rose-400', fill: 'fill-rose-400', text: 'text-rose-400' },
  silver: { bg: 'bg-grey-300', stroke: 'stroke-grey-300', fill: 'fill-grey-300', text: 'text-grey-300' },
  steel: { bg: 'bg-grey-500', stroke: 'stroke-grey-500', fill: 'fill-grey-500', text: 'text-grey-500' },
  faint: { bg: 'bg-grey-600', stroke: 'stroke-grey-600', fill: 'fill-grey-600', text: 'text-grey-600' },
  accentDim: { bg: 'bg-accent-700', stroke: 'stroke-accent-700', fill: 'fill-accent-700', text: 'text-accent-700' },
  down: { bg: 'bg-coral-400', stroke: 'stroke-coral-400', fill: 'fill-coral-400', text: 'text-coral-400' },
} as const satisfies Record<string, Record<ColorUtility, string>>

export type AvailableChartColorsKeys = keyof typeof chartColors

export const AvailableChartColors: AvailableChartColorsKeys[] = Object.keys(
  chartColors,
) as Array<AvailableChartColorsKeys>

export const constructCategoryColors = (
  categories: string[],
  colors: AvailableChartColorsKeys[],
): Map<string, AvailableChartColorsKeys> => {
  const categoryColors = new Map<string, AvailableChartColorsKeys>()
  categories.forEach((category, index) => {
    categoryColors.set(category, colors[index % colors.length])
  })
  return categoryColors
}

export const getColorClassName = (color: AvailableChartColorsKeys, type: ColorUtility): string => {
  const fallbackColor = { bg: 'bg-grey-500', stroke: 'stroke-grey-500', fill: 'fill-grey-500', text: 'text-grey-500' }
  return chartColors[color]?.[type] ?? fallbackColor[type]
}
