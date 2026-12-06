'use client'

import { useMemo, useState } from 'react'
import { events as t } from '@/content/copy'
import type { MarketEvent } from '@/data/types'
import { addUtcDays, dateDay } from '@/lib/format'
import { FILTER_OF, toItems, type EventFilter, type EventItem } from '@/lib/events'
import { Chips } from '@/components/ui/controls'
import { Button, Empty } from '@/components/ui/empty'
import { EventLine } from './event-line'

/** Lines shown before "Show more", and how many more each press adds. */
const PAGE = 60

const FILTERS: EventFilter[] = ['all', 'move', 'oi', 'funding', 'market', 'calendar', 'record']

/**
 * The feed on Events: filter chips with counts, then the lines grouped by UTC day. `now` is when the
 * feed was last written, so "Today" means the same on the server and in the browser.
 */
export function EventsFeed({ events, now }: { events: MarketEvent[]; now: string }) {
  const [filter, setFilter] = useState<EventFilter>('all')
  const [shown, setShown] = useState(PAGE)
  const items = useMemo(() => toItems(events), [events])
  const counts = useMemo(() => {
    const out = Object.fromEntries(FILTERS.map((f) => [f, 0])) as Record<EventFilter, number>
    for (const item of items) {
      out.all += 1
      out[FILTER_OF[item.kind]] += 1
    }
    return out
  }, [items])
  const visible = useMemo(() => (filter === 'all' ? items : items.filter((i) => FILTER_OF[i.kind] === filter)), [items, filter])
  const days = useMemo(() => {
    const out: { day: string; items: EventItem[] }[] = []
    for (const item of visible.slice(0, shown)) {
      const day = item.t.slice(0, 10)
      const last = out[out.length - 1]
      if (last?.day === day) last.items.push(item)
      else out.push({ day, items: [item] })
    }
    return out
  }, [visible, shown])

  const today = now.slice(0, 10)
  const label = (day: string) => (day === today ? t.feed.today : day === addUtcDays(today, -1) ? t.feed.yesterday : dateDay(day))

  return (
    <div className="flex flex-col">
      <Chips
        label={t.feed.filterLabel}
        value={filter}
        onChange={(f) => {
          setFilter(f)
          setShown(PAGE)
        }}
        options={FILTERS.filter((f) => f === 'all' || counts[f] > 0).map((f) => ({ value: f, label: t.feed.filters[f], count: counts[f] }))}
      />
      {visible.length === 0 ? (
        <Empty kind="none" title={t.feed.none.title} body={t.feed.none.body} />
      ) : (
        <div className="mt-4 flex flex-col gap-6">
          {days.map(({ day, items: lines }) => (
            <section key={day} aria-label={label(day)}>
              <h3 className="text-ink-2 border-line border-b pb-2 text-sm font-medium">{label(day)}</h3>
              <ul className="divide-line flex flex-col divide-y">
                {lines.map((item) => (
                  <EventLine key={item.key} item={item} />
                ))}
              </ul>
            </section>
          ))}
          {visible.length > shown ? (
            <div className="flex justify-center">
              <Button onClick={() => setShown(shown + PAGE)}>{t.feed.more.replace('{n}', String(Math.min(PAGE, visible.length - shown)))}</Button>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
