import {
  Award,
  CircleMinus,
  CirclePlus,
  FileText,
  Gauge,
  Landmark,
  Layers,
  Percent,
  TrendingDown,
  TrendingUp,
  type LucideIcon,
} from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { classes, events as t, sessions } from '@/content/copy'
import type { MarketEvent } from '@/data/types'
import { clock, dateDay, pct, usd } from '@/lib/format'
import { place, report } from '@/lib/calendar'
import { marketHref, type EventItem } from '@/lib/events'
import { CLASS_DOT } from '@/lib/series'
import { cn } from '@/lib/cn'

const ICON: Record<MarketEvent['kind'], LucideIcon> = {
  move: TrendingUp,
  oi: Layers,
  funding: Percent,
  listing: CirclePlus,
  delisting: CircleMinus,
  leverage: Gauge,
  earnings: FileText,
  release: Landmark,
  record: Award,
}

/** "an hour", "2 hours", "40 min". */
function span(minutes: number | undefined) {
  const m = minutes ?? 60
  if (m < 50) return t.line.minutes.replace('{n}', String(m))
  const h = Math.round(m / 60)
  return h === 1 ? t.line.hour.one : t.line.hour.many.replace('{n}', String(h))
}

const signed = (n: number | null | undefined, digits = 1) => pct(n, digits, true)
const fill = (s: string, values: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k: string) => values[k] ?? '')

/** The market's name, linking to its live page, with its class dot and a non-USD quote. */
function MarketLink({ e, className }: { e: MarketEvent; className?: string }) {
  if (!e.ticker || !e.symbol) return null
  // A delisted market has no live page; its name stays plain.
  if (e.kind === 'delisting')
    return (
      <span className={cn('text-ink inline-flex items-center gap-1.5 font-semibold', className)}>
        {e.class ? <span aria-hidden="true" title={classes[e.class].label} className={cn('size-2 shrink-0 rounded-full', CLASS_DOT[e.class])} /> : null}
        {e.symbol}
      </span>
    )
  return (
    <Link
      href={marketHref(e.ticker)}
      className={cn('hit text-ink hover:decoration-accent-400 inline-flex items-center gap-1.5 rounded-sm font-semibold underline decoration-transparent decoration-2 underline-offset-4 transition-colors duration-150', className)}
    >
      {e.class ? <span aria-hidden="true" title={classes[e.class].label} className={cn('size-2 shrink-0 rounded-full', CLASS_DOT[e.class])} /> : null}
      {e.symbol}
      {e.quote && e.quote !== 'USD' ? <span className="text-ink-3 text-xs font-normal">{e.quote}</span> : null}
    </Link>
  )
}

/** What happened, in one sentence, and an optional second line of context. */
function describe(item: EventItem): { lead: ReactNode; text: string; note: string | null } {
  const e = item.events[0]
  const l = t.line
  switch (e.kind) {
    case 'move': {
      const dir = (e.change ?? 0) > 0 ? l.up : l.down
      const session = e.session ? l.session.replace('{session}', sessions[e.session].label.toLowerCase()) : null
      if (item.events.length > 1) {
        return { lead: null, text: fill(l.moveGroup, { n: String(item.events.length), dir, span: span(e.minutes) }), note: session }
      }
      return { lead: <MarketLink e={e} />, text: fill(l.move, { dir, pct: pct(Math.abs(e.change ?? 0), 1), span: span(e.minutes) }), note: session }
    }
    case 'oi':
      return {
        lead: <MarketLink e={e} />,
        text: fill(l.oi, { dir: (e.change ?? 0) > 0 ? l.up : l.down, pct: pct(Math.abs(e.change ?? 0), 0), value: usd(e.usd) }),
        note: null,
      }
    case 'funding':
      return {
        lead: <MarketLink e={e} />,
        text: e.from == null ? fill(l.funding, { apr: signed(e.to, 0) }) : fill(l.fundingFrom, { apr: signed(e.to, 0), from: signed(e.from, 0) }),
        note: null,
      }
    case 'listing':
      return { lead: <MarketLink e={e} />, text: l.listing, note: null }
    case 'delisting':
      return { lead: <MarketLink e={e} />, text: l.delisting, note: null }
    case 'leverage':
      return {
        lead: <MarketLink e={e} />,
        text: fill((e.to ?? 0) > (e.from ?? 0) ? l.leverageUp : l.leverageDown, { from: `${e.from}x`, to: `${e.to}x` }),
        note: null,
      }
    case 'earnings': {
      const when = e.title ? report(e.title).when : null
      return { lead: <MarketLink e={e} />, text: when ? `${l.earnings} (${when})` : l.earnings, note: null }
    }
    case 'release': {
      const where = place(e.title ?? '')
      return {
        lead: where.code ? <span className="num bg-grey-700 text-ink-2 rounded-sm px-1.5 text-xs font-medium">{where.code}</span> : null,
        text: where.name,
        note: null,
      }
    }
    case 'record':
      return {
        lead: null,
        text: fill(e.record === 'oi' ? l.recordOi : l.recordVolume, { value: usd(e.usd) }),
        note: e.from ? l.recordFrom.replace('{value}', usd(e.from)) : null,
      }
  }
}

/**
 * One line of the feed: time, a kind icon, then what happened. Grouped moves list their markets
 * underneath, each with its change.
 */
export function EventLine({ item, day = false, className }: { item: EventItem; /** Show the weekday too, for a list not grouped by day. */ day?: boolean; className?: string }) {
  const e = item.events[0]
  const down = e.kind === 'move' && (e.change ?? 0) < 0
  const Icon = down ? TrendingDown : ICON[e.kind]
  const { lead, text, note } = describe(item)
  return (
    <li className={cn('grid items-start gap-x-3 py-3', day ? 'grid-cols-[4.5rem_1rem_minmax(0,1fr)]' : 'grid-cols-[3.25rem_1rem_minmax(0,1fr)]', className)}>
      <span className="num text-ink-3 pt-px text-sm">
        {day ? `${dateDay(item.t).split(' ')[0]} ` : null}
        {item.allDay ? (day ? null : t.feed.allDay) : clock(item.t)}
      </span>
      <Icon
        aria-hidden="true"
        strokeWidth={2}
        className={cn('mt-0.5 size-4', e.kind === 'move' ? (down ? 'text-coral-300' : 'text-accent-300') : 'text-ink-3')}
      />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-ink-2 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-sm">
          {lead}
          <span>{text}</span>
        </p>
        {item.kind === 'move' && item.events.length > 1 ? (
          <ul className="flex flex-wrap gap-x-4 gap-y-1">
            {item.events.map((m) => (
              <li key={m.id} className="flex items-baseline gap-1.5 text-sm">
                <MarketLink e={m} />
                <span className="num text-ink-2">{signed(m.change)}</span>
              </li>
            ))}
          </ul>
        ) : null}
        {note ? <p className="text-ink-3 text-xs">{note}</p> : null}
      </div>
    </li>
  )
}
