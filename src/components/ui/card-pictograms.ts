import 'server-only'
import { Banking, Calendar, CalendarEvent, Fairness, Globe, NightClear, Time, Trophy } from '@carbon/pictograms-react'

/*
 * Marks for cards whose subject has a literal picture. Add one here before using it.
 *
 * Server only: a card mark is drawn on the server and costs the browser no script.
 * A client component takes its mark as a prop from the page (`pictogram` on `Card`);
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
} as const
