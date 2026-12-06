import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { calendar as cal, events as t } from '@/content/copy'
import type { CalendarEvent, EventFeed } from '@/data/types'
import { place, report } from '@/lib/calendar'
import { clock, dateDay } from '@/lib/format'
import { marketHref, toItems } from '@/lib/events'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { EventLine } from './event-line'

/** Hours ahead the upcoming list covers. */
const AHEAD_H = 48
/** Lines in the Overview card. */
const LATEST = 6

const linkClass =
  'hit text-ink decoration-accent-400 hover:text-grey-50 mt-4 inline-flex w-fit items-center gap-1 rounded-sm text-sm font-medium underline decoration-2 underline-offset-4 transition-colors duration-150'

/** US releases and rate decisions, as on This week. Other countries' prints stay off the short list. */
const major = (e: CalendarEvent) => /^(US |FOMC)/.test(e.title) || /\brate\b|decision/i.test(e.title)

/** Earnings and key releases in the next 48 hours, from the snapshot's calendar. */
export function UpcomingCard({ calendar, now, i, className }: { calendar: CalendarEvent[] | null; now: string; i?: number; className?: string }) {
  const until = new Date(Date.parse(now) + AHEAD_H * 3_600_000).toISOString()
  const rows = (calendar ?? [])
    .filter((e) => (e.kind === 'earnings' || major(e)) && (e.at ? e.at >= now && e.at <= until : e.date >= now.slice(0, 10) && e.date <= until.slice(0, 10)))
    .sort((a, b) => (a.at ?? `${a.date}T23:59`).localeCompare(b.at ?? `${b.date}T23:59`))
  return (
    <Card title={t.upcoming.title} lede={t.upcoming.lede} i={i} className={className}>
      {!calendar ? (
        <Empty />
      ) : rows.length === 0 ? (
        <p className="text-ink-3 text-sm">{t.upcoming.none}</p>
      ) : (
        <ul className="divide-line flex flex-col divide-y">
          {rows.map((e, k) => {
            const where = e.kind === 'economic' ? place(e.title) : null
            const what = e.kind === 'earnings' ? report(e.title) : null
            return (
              <li key={`${e.date}-${e.title}-${k}`} className="grid grid-cols-[5rem_minmax(0,1fr)] items-baseline gap-x-3 py-2.5">
                {/* A release with no time set shows its day alone. */}
                <span className="num text-ink-3 text-sm" title={e.at ? undefined : cal.timeUnknown}>
                  {dateDay(e.date).split(' ')[0]}
                  {e.at ? ` ${clock(e.at)}` : null}
                </span>
                <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 text-sm">
                  {where?.code ? <span className="num bg-grey-700 text-ink-2 rounded-sm px-1.5 text-xs font-medium">{where.code}</span> : null}
                  {what && e.ticker ? (
                    <Link href={marketHref(e.ticker)} className="hit text-ink hover:decoration-accent-400 rounded-sm font-semibold underline decoration-transparent decoration-2 underline-offset-4">
                      {what.name}
                    </Link>
                  ) : (
                    <span className="text-ink font-medium">{where?.name ?? e.title}</span>
                  )}
                  {what ? <span className="text-ink-3 text-xs">{what.when ? `${cal.kind.earnings}, ${what.when}` : cal.kind.earnings}</span> : null}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      <Link href="/#this-week" className={linkClass}>
        {t.upcoming.link}
        <ArrowRight aria-hidden="true" className="size-3.5" />
      </Link>
    </Card>
  )
}

/** The newest few lines of the feed, for Overview. Nothing at all when the feed cannot be read. */
export function LatestEventsCard({ feed, i, className }: { feed: EventFeed | null; i?: number; className?: string }) {
  if (!feed || feed.events.length === 0) return null
  const items = toItems(feed.events).slice(0, LATEST)
  return (
    <Card title={t.latest.title} lede={t.latest.lede} i={i} className={cn('scroll-mt-20', className)}>
      <ul className="divide-line flex flex-col divide-y">
        {items.map((item) => (
          <EventLine key={item.key} item={item} day />
        ))}
      </ul>
      <Link href="/events" className={linkClass}>
        {t.latest.link}
        <ArrowRight aria-hidden="true" className="size-3.5" />
      </Link>
    </Card>
  )
}
