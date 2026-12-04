import 'server-only'
import { createElement } from 'react'
import {
  Banking,
  BoxPlot,
  Calendar,
  CalendarEvent,
  Capitol,
  ChartBar,
  ChartHistogram,
  ChartLine,
  ChartPie,
  ChartScatterplot,
  Contract,
  Fairness,
  Globe,
  Invoice,
  Medal_01,
  NightClear,
  OptimizeCashFlow_01,
  Price,
  Receipt,
  Rocket,
  Tags,
  Target,
  Time,
  TradeoffAnalytics,
  Trophy,
} from '@carbon/pictograms-react'

/*
 * Marks for cards and KPI tiles. Each is named for what it pictures, so one name serves
 * every card with that subject. Add one here before using it, and use it once per page.
 * A card or tile draws its mark with `CardMark`, at the foot of this file.
 *
 * Server only: a mark is drawn on the server and costs the browser no script.
 * A client component takes its mark as a prop from the page (`pictogram` on `Card` and `Kpi`);
 * importing this file from one fails the build. Rules: docs/DESIGN.md, Pictograms.
 */
export const cardPictograms = {
  /** A week of events. */
  calendar: Calendar,
  /** Scheduled company reports. */
  calendarEvent: CalendarEvent,
  /** Trading while the reference market is closed. */
  night: NightClear,
  /** Hours of the day. */
  clock: Time,
  /** One venue weighed against another. */
  scales: Fairness,
  /** The venues tracked. */
  globe: Globe,
  /** A ranking of accounts. */
  trophy: Trophy,
  /** A rate set against the Treasury bill. */
  bank: Banking,

  /* Subjects of a figure. */
  /** Volume: money changing hands. */
  volume: OptimizeCashFlow_01,
  /** Open interest: contracts still open. */
  contracts: Contract,
  /** A total counted from launch day. */
  launch: Rocket,
  /** Fees paid. */
  fees: Receipt,
  /** What a small order costs. */
  price: Price,
  /** What a large order costs. */
  prices: Tags,
  /** Markets one venue wins. */
  medal: Medal_01,
  /** A median. */
  median: BoxPlot,
  /** A weighted average: large markets weigh more. */
  weighted: TradeoffAnalytics,
  /** The US Treasury yield. */
  treasury: Capitol,
  /** The side that pays. */
  pays: Invoice,
  /** A hit rate. */
  target: Target,

  /* Forms of a chart, for a chart card whose subject has no plainer picture. */
  /** Bars. */
  bars: ChartBar,
  /** A line over time. */
  line: ChartLine,
  /** Shares of a whole. */
  share: ChartPie,
  /** A distribution in buckets. */
  histogram: ChartHistogram,
  /** One dot per observation. */
  scatter: ChartScatterplot,
} as const

export type CardPictogramName = keyof typeof cardPictograms

/*
 * The filled part of each mark inside its 32-unit square: left, top, width, height.
 * The drawings keep different margins (a receipt is 20 units wide, a clock 31), so a mark
 * placed by its square never sits the same distance from two edges. `CardMark` crops the
 * square to these numbers, and the corner of the ink is then the corner of the element.
 * Each mark is one filled path; the numbers are its `getBBox()`. Measure a new mark the same way.
 */
const INK: Record<CardPictogramName, readonly [number, number, number, number]> = {
  calendar: [1.64, 1, 28.72, 30.36],
  calendarEvent: [1.64, 0.64, 28.72, 30.72],
  night: [1.64, 2.64, 28.72, 26.72],
  clock: [0.64, 0.64, 30.72, 30.72],
  scales: [0.64, 2.64, 30.72, 26.72],
  globe: [3.64, 0.66, 24.22, 30.7],
  trophy: [2.64, 1.64, 26.72, 29.72],
  bank: [0.64, 0.64, 30.72, 30.72],
  volume: [0.49, 2.64, 31.02, 26.72],
  contracts: [4.64, 0.64, 22.72, 30.72],
  launch: [2.64, 2.64, 26.72, 26.72],
  fees: [6.64, 0.64, 19.72, 30.72],
  price: [0.64, 0.64, 30.72, 30.72],
  prices: [0.64, 3.64, 30.72, 24.72],
  medal: [5.64, 0.64, 20.72, 30.72],
  median: [0.64, 1, 30.36, 30.36],
  weighted: [1, 3.64, 30, 26.72],
  treasury: [1, 1.64, 30, 29.72],
  pays: [0.64, 0.64, 30.72, 30.72],
  target: [0.64, 0.64, 30.72, 30.72],
  bars: [0.64, 1, 30.36, 30.36],
  line: [0.64, 1, 30.67, 30.36],
  share: [0.64, 0.64, 30.72, 30.72],
  histogram: [0.64, 1, 30.36, 30.36],
  scatter: [1, 1, 30, 30],
}

/** Screen pixels per unit of the drawing: the 32-unit square at 36px. */
const SCALE = 1.125

/**
 * The drawings are outlines of a 0.72-unit line, filled. A stroke of the same width in the same
 * colour doubles the line: 1.6px on screen. It adds half its width to the ink on every side.
 */
const STROKE = 0.72

/**
 * Drawings with rows of text or close bars, where a doubled line closes the gaps between them
 * on a standard screen. They take a lighter stroke: a 1.4px line.
 */
const FINE_STROKE = 0.5
const FINE: ReadonlySet<CardPictogramName> = new Set(['contracts', 'fees', 'pays', 'price', 'treasury', 'histogram'])

/**
 * The mark of a card or a KPI tile: `<Card pictogram={<CardMark name="clock" />}>`.
 * Engraved, cropped to its ink, hidden from readers. The card places it; see `Card` and `Kpi`.
 */
export function CardMark({ name }: { name: CardPictogramName }) {
  const [x, y, w, h] = INK[name]
  const stroke = FINE.has(name) ? FINE_STROKE : STROKE
  const pad = stroke / 2
  const r = (n: number) => +n.toFixed(4)
  // The crop takes in the stroke, and starts at the top right corner of the ink: the two edges the card measures from.
  // A browser paints an SVG from a whole pixel, so the box is a whole number of pixels and the spare part of
  // a pixel falls on the left and the bottom. A box of 35.4px would be moved by up to half a pixel sideways.
  const width = Math.ceil((w + stroke) * SCALE)
  const height = Math.ceil((h + stroke) * SCALE)
  return createElement(cardPictograms[name], {
    'aria-hidden': true,
    focusable: false,
    viewBox: `${r(x + w + pad - width / SCALE)} ${r(y - pad)} ${r(width / SCALE)} ${r(height / SCALE)}`,
    width,
    height,
    stroke: 'currentColor',
    strokeWidth: stroke,
    strokeLinejoin: 'round',
    // The filter is in the root layout. The `engraved` class turns it off where a plain line is wanted.
    filter: 'url(#engrave)',
    className: 'engraved pointer-events-none block overflow-visible',
  })
}
