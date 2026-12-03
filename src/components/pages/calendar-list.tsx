'use client'

import { useMemo, useState, type CSSProperties } from 'react'
import { calendar as t } from '@/content/copy'
import type { CalendarEvent } from '@/data/types'
import { clock, dateDay, daysBetween, usd } from '@/lib/format'
import { cn } from '@/lib/cn'
import { Chips } from '@/components/ui/controls'
import { Empty } from '@/components/ui/empty'

type Filter = 'all' | CalendarEvent['kind']

const KIND_DOT = { earnings: 'bg-accent-400', economic: 'bg-peri-400' } as const

function relative(today: string, date: string) {
  const n = daysBetween(today, date)
  if (n <= 0) return t.today
  if (n === 1) return t.tomorrow
  return t.inDays.replace('{n}', String(n))
}

/** Events grouped by day. The day sits on the left and stays put while its events scroll. */
export function CalendarList({ events, today }: { events: CalendarEvent[]; today: string }) {
  const [filter, setFilter] = useState<Filter>('all')
  const days = useMemo(() => {
    const visible = events.filter((e) => filter === 'all' || e.kind === filter)
    const map = new Map<string, CalendarEvent[]>()
    for (const e of visible) map.set(e.date, [...(map.get(e.date) ?? []), e])
    return [...map.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, list]) => ({
        date,
        list: list.sort((a, b) => (a.at ?? '9').localeCompare(b.at ?? '9') || (b.vol24h ?? 0) - (a.vol24h ?? 0)),
      }))
  }, [events, filter])

  return (
    <>
      <div className="px-4 pt-4 sm:px-6 sm:pt-6">
        <Chips
          label={t.filter.label}
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all' as Filter, label: t.filter.all, count: events.length },
            { value: 'earnings' as Filter, label: t.filter.earnings, dot: KIND_DOT.earnings, count: events.filter((e) => e.kind === 'earnings').length },
            { value: 'economic' as Filter, label: t.filter.economic, dot: KIND_DOT.economic, count: events.filter((e) => e.kind === 'economic').length },
          ]}
        />
      </div>
      {days.length === 0 ? (
        <Empty title={t.empty.title} body={t.empty.body} />
      ) : (
        <ol className="mt-4 flex flex-col">
          {days.map((day, k) => (
            <li
              key={day.date}
              style={{ '--i': Math.min(k, 8) } as CSSProperties}
              className="border-line grid gap-x-8 gap-y-3 border-t px-4 py-6 sm:px-6 md:grid-cols-[10rem_1fr]"
            >
              <div className="md:sticky md:top-6 md:self-start">
                <h3 className="text-md text-ink font-semibold">{dateDay(day.date)}</h3>
                <p className="text-ink-3 text-xs">
                  <span className={cn(k === 0 && daysBetween(today, day.date) <= 0 && 'text-accent-300 font-medium')}>{relative(today, day.date)}</span>
                  {' · '}
                  {day.list.length === 1 ? t.event : t.events.replace('{n}', String(day.list.length))}
                </p>
              </div>
              <ul className="flex flex-col">
                {day.list.map((e, j) => (
                  <li key={`${e.kind}-${e.title}-${j}`} className="border-line grid grid-cols-[3.25rem_1fr] items-baseline gap-x-4 gap-y-1 border-b py-3 first:pt-0 last:border-b-0 last:pb-0">
                    <span className={cn('num text-sm', e.at ? 'text-ink-2' : 'text-ink-4')}>
                      {e.at ? clock(e.at) : <abbr title={t.timeUnknown} className="no-underline">–</abbr>}
                    </span>
                    <div className="flex min-w-0 flex-col gap-1 sm:flex-row sm:flex-wrap sm:items-baseline sm:gap-x-6">
                      <p className="flex min-w-0 items-baseline gap-2">
                        <span aria-hidden="true" className={cn('mt-1.5 size-2 shrink-0 self-start rounded-full', KIND_DOT[e.kind])} />
                        <span className="text-ink text-sm font-medium">{e.title}</span>
                        <span className="sr-only">{t.kind[e.kind]}</span>
                      </p>
                      {e.kind === 'earnings' && (e.vol24h != null || e.oi != null) ? (
                        <p className="text-ink-3 flex flex-wrap gap-x-4 pl-4 text-xs sm:pl-0">
                          {e.vol24h != null ? (
                            <span className="whitespace-nowrap">
                              {t.volume} <span className="num text-ink-2 font-medium">{usd(e.vol24h)}</span>
                            </span>
                          ) : null}
                          {e.oi != null ? (
                            <span className="whitespace-nowrap">
                              {t.oi} <span className="num text-ink-2 font-medium">{usd(e.oi)}</span>
                            </span>
                          ) : null}
                        </p>
                      ) : null}
                    </div>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      )}
    </>
  )
}
