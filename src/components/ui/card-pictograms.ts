import 'server-only'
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
