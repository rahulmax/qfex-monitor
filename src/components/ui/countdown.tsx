'use client'

import type { ReactNode } from 'react'
import { calendar as t } from '@/content/copy'
import { daysBetween } from '@/lib/format'
import { Hint } from './hint'

const plural = (n: number, unit: { one: string; many: string }) => `${n} ${n === 1 ? unit.one : unit.many}`

/**
 * How long until an event, in the largest units that read at a glance: minutes, hours,
 * days and hours, or weeks and days. An event with a date and no time counts whole days.
 */
function untilText(at: string | null, date: string, now: Date): string {
  const u = t.until
  if (!at) {
    const days = daysBetween(now.toISOString().slice(0, 10), date)
    if (days < 0) return u.past.replace('{span}', plural(-days, u.day))
    return days === 0 ? u.today : days === 1 ? u.tomorrow : u.in.replace('{span}', plural(days, u.day))
  }
  const mins = Math.round((Date.parse(at) - now.getTime()) / 60_000)
  const abs = Math.abs(mins)
  const hours = Math.floor(abs / 60)
  const days = Math.floor(hours / 24)
  const weeks = Math.floor(days / 7)
  const span =
    abs < 60
      ? plural(Math.max(1, abs), u.minute)
      : hours < 24
        ? plural(hours, u.hour)
        : days < 7
          ? [plural(days, u.day), hours % 24 ? plural(hours % 24, u.hour) : null].filter(Boolean).join(', ')
          : [plural(weeks, u.week), days % 7 ? plural(days % 7, u.day) : null].filter(Boolean).join(', ')
  return (mins < 0 ? u.past : u.in).replace('{span}', span)
}

/**
 * Wraps an event row: on hover, focus or a tap it says how long until the event, from the reader's
 * clock at the moment the hint opens, kept current while it stays open.
 */
export function Countdown({ at, date, children }: { at: string | null; date: string; children: ReactNode }) {
  return <Hint text={() => untilText(at, date, new Date())}>{children}</Hint>
}
