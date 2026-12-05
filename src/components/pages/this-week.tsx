import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { calendar as t } from '@/content/copy'
import type { CalendarEvent, CalendarMeta } from '@/data/types'
import { clock, dateDay, dateLong, daysBetween, usd } from '@/lib/format'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { CardMark } from '@/components/ui/card-pictograms'
import { CountdownAnchor, CountdownRow } from '@/components/ui/countdown'

/** Today and the six days after it: seven calendar days, as the card says. */
const DAYS = 7

/** Timeline dot, date, what, then the earnings figures in columns. */
const ROW = {
  earnings:
    'grid grid-cols-[0.5rem_minmax(0,1fr)_4.25rem_4.25rem] items-center gap-x-3 sm:grid-cols-[0.5rem_8.5rem_minmax(0,1fr)_5.5rem_5.5rem] sm:gap-x-4',
  economic:
    'grid grid-cols-[0.5rem_minmax(0,1fr)] items-center gap-x-3 sm:grid-cols-[0.5rem_8.5rem_minmax(0,1fr)] sm:gap-x-4',
}

/** Releases are titled with the country first. The code goes in a tag and the name comes off the title. */
const COUNTRIES: [prefix: string, code: string][] = [
  ['US ', 'US'],
  ['FOMC', 'US'],
  ['China ', 'CN'],
  ['Canada ', 'CA'],
  ['Euro area ', 'EU'],
  ['Japan ', 'JP'],
  ['United Kingdom ', 'UK'],
  ['Brazil ', 'BR'],
  ['Denmark ', 'DK'],
  ['Switzerland ', 'CH'],
  ['Sweden ', 'SE'],
  ['Australia ', 'AU'],
  ['New Zealand ', 'NZ'],
]

function place(title: string) {
  const hit = COUNTRIES.find(([prefix]) => title.startsWith(prefix))
  if (!hit) return { code: null, name: title }
  const rest = hit[0].endsWith(' ') ? title.slice(hit[0].length) : title
  return { code: hit[1], name: rest.charAt(0).toUpperCase() + rest.slice(1) }
}

/** US releases and rate decisions move every market here. Other countries' inflation prints do not make the short list. */
const major = (e: CalendarEvent) => /^(US |FOMC)/.test(e.title) || /\brate\b|decision/i.test(e.title)

/** "GME earnings (pre-market)" gives the market and when in the day it reports. */
function report(title: string) {
  const when = title.match(/\(([^)]+)\)\s*$/)?.[1] ?? null
  return { name: title.replace(/\s*earnings.*$/i, ''), when }
}

const stamp = (e: CalendarEvent) => e.at ?? `${e.date}T23:59:59Z`

function day(today: string, date: string) {
  const n = daysBetween(today, date)
  return n <= 0 ? t.today : n === 1 ? t.tomorrow : dateDay(date)
}

/**
 * The next seven days: earnings on listed markets and the few releases that
 * move everything. An event already out is dimmed, and the next one is marked.
 */
export function ThisWeek({
  events,
  meta,
  now,
  i,
  className,
}: {
  /** Null when the calendar could not be read, which is not the same as an empty week. */
  events: CalendarEvent[] | null
  meta: CalendarMeta | null
  /** The snapshot time. */
  now: string
  i?: number
  className?: string
}) {
  const mark = <CardMark name="calendar" />
  if (!events) {
    return (
      <Card
        id="this-week"
        title={t.title}
        lede={t.lede}
        pictogram={mark}
        i={i}
        className={cn('scroll-mt-20', className)}
      >
        <Empty />
      </Card>
    )
  }
  const today = now.slice(0, 10)
  const week = events
    .filter(
      (e) => e.date >= today && daysBetween(today, e.date) < DAYS && (e.kind === 'earnings' || major(e)),
    )
    .sort((a, b) => stamp(a).localeCompare(stamp(b)))
  const next = week.find((e) => stamp(e) > now)
  const groups = [
    { kind: 'earnings' as const, rows: week.filter((e) => e.kind === 'earnings') },
    { kind: 'economic' as const, rows: week.filter((e) => e.kind === 'economic') },
  ]

  return (
    <Card
      id="this-week"
      title={t.title}
      lede={t.lede}
      pictogram={mark}
      footnote={
        meta?.stale && meta.fetchedAt ? t.stale.replace('{date}', dateLong(meta.fetchedAt)) : undefined
      }
      i={i}
      className={cn('scroll-mt-20', className)}
    >
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-2">
        {groups.map((group) => (
          <div key={group.kind} className="flex min-w-0 flex-col">
            <h3 className="text-ink-2 text-sm font-medium">{t.kind[group.kind]}</h3>
            {group.rows.length === 0 ? (
              <p className="text-ink-3 mt-3 text-sm">{t.empty[group.kind]}</p>
            ) : (
              <ul className="mt-2 flex flex-col">
                <li
                  aria-hidden="true"
                  className={cn(ROW[group.kind], 'border-line text-ink-3 -mx-2 border-b px-2 pb-2 text-xs')}
                >
                  <span />
                  <span className="hidden sm:block">{t.cols.date}</span>
                  {group.kind === 'earnings' ? (
                    <>
                      <span>{t.cols.market}</span>
                      <span className="text-right">{t.volume}</span>
                      <span className="text-right">{t.oi}</span>
                    </>
                  ) : (
                    <span>{t.cols.release}</span>
                  )}
                </li>
                {group.rows.map((e, k) => {
                  const past = stamp(e) <= now
                  const isNext = e === next
                  const where = e.kind === 'economic' ? place(e.title) : null
                  const what = e.kind === 'earnings' ? report(e.title) : null
                  const figure = (v: number | null | undefined) => (
                    <span className={cn('num text-right text-sm', past ? 'text-ink-3' : 'text-ink-2')}>
                      {v != null ? usd(v) : '–'}
                    </span>
                  )
                  return (
                    <CountdownRow
                      key={`${e.date}-${e.title}-${k}`}
                      at={e.at}
                      date={e.date}
                      className={cn(
                        ROW[group.kind],
                        'group hover:bg-grey-850 relative -mx-2 rounded-sm px-2 py-2.5 transition-colors duration-150',
                      )}
                    >
                      {/* The timeline: a line through every row, stopping at the first and last dots. */}
                      <span
                        aria-hidden="true"
                        className="bg-grey-700 absolute top-0 bottom-0 left-[11.5px] w-px group-last:bottom-1/2 group-[:nth-child(2)]:top-1/2"
                      />
                      <span
                        aria-hidden="true"
                        className={cn(
                          'relative size-2 rounded-full',
                          isNext
                            ? 'bg-accent-400 ring-accent-400/25 ring-4'
                            : past
                              ? 'bg-grey-600'
                              : 'bg-surface ring-grey-400 ring-1 ring-inset',
                        )}
                      />
                      {/* On a phone the date sits above the name; from sm up each is a column. */}
                      <span className="flex min-w-0 flex-col gap-0.5 sm:contents">
                        {/* The countdown points here; w-fit so it points at the text, not the column. */}
                        <CountdownAnchor className={cn('num w-fit text-xs sm:text-sm', past ? 'text-ink-3' : 'text-ink-2')}>
                          {day(today, e.date)}
                          {e.at ? `, ${clock(e.at)}` : null}
                        </CountdownAnchor>
                        <span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5">
                          {where?.code ? (
                            <span className="num bg-grey-700 text-ink-2 rounded-sm px-1.5 text-xs font-medium">
                              {where.code}
                            </span>
                          ) : null}
                          <span className={cn('text-sm font-medium', past ? 'text-ink-3' : 'text-ink')}>
                            {what ? what.name : where?.name}
                          </span>
                          {what?.when ? (
                            <span className="text-ink-3 text-xs whitespace-nowrap">{what.when}</span>
                          ) : null}
                          {past ? <span className="text-ink-3 text-xs">{t.past}</span> : null}
                          {isNext ? (
                            <span className="bg-accent-900 text-accent-300 rounded-sm px-1.5 text-xs font-medium">
                              {t.next}
                            </span>
                          ) : null}
                        </span>
                      </span>
                      {e.kind === 'earnings' ? (
                        <>
                          {figure(e.vol24h)}
                          {figure(e.oi)}
                        </>
                      ) : null}
                    </CountdownRow>
                  )
                })}
              </ul>
            )}
            {group.kind === 'earnings' ? (
              <Link
                href="/markets?view=earnings"
                className="hit text-ink decoration-accent-400 hover:text-grey-50 mt-4 inline-flex w-fit items-center gap-1 rounded-sm text-sm font-medium underline decoration-2 underline-offset-4 transition-colors duration-150"
              >
                {t.link}
                <ArrowRight aria-hidden="true" className="size-3.5" />
              </Link>
            ) : null}
          </div>
        ))}
      </div>
    </Card>
  )
}
