export const DAY_MS = 86_400_000
export const HOUR_MS = 3_600_000

export const DAY_NAMES = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const

const WEEKDAY_INDEX: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 }

const formatters = new Map<string, Intl.DateTimeFormat>()

const formatterFor = (tz: string) => {
  let f = formatters.get(tz)
  if (!f) {
    f = new Intl.DateTimeFormat('en-US', {
      timeZone: tz,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      weekday: 'short',
    })
    formatters.set(tz, f)
  }
  return f
}

export type LocalParts = {
  /** Local calendar date, 'YYYY-MM-DD'. */
  date: string
  hour: number
  minute: number
  /** Seconds since local midnight. */
  secs: number
  /** 0 = Monday ... 6 = Sunday. */
  dow: number
}

/** Wall-clock parts of an instant in an IANA time zone (DST-aware). */
export const localParts = (ms: number, tz: string): LocalParts => {
  const parts = formatterFor(tz).formatToParts(new Date(ms))
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const hour = Number(get('hour')) % 24
  const minute = Number(get('minute'))
  return {
    date: `${get('year')}-${get('month')}-${get('day')}`,
    hour,
    minute,
    secs: hour * 3600 + minute * 60 + Number(get('second')),
    dow: WEEKDAY_INDEX[get('weekday')] ?? 0,
  }
}

export const utcDay = (ms: number) => new Date(ms).toISOString().slice(0, 10)

export const startOfUtcDay = (ms: number) => Math.floor(ms / DAY_MS) * DAY_MS

export const addDays = (day: string, n: number) => utcDay(Date.parse(`${day}T00:00:00Z`) + n * DAY_MS)

/** Days from `from` to `to`, inclusive, as 'YYYY-MM-DD'. */
export const dayRange = (from: string, to: string): string[] => {
  const out: string[] = []
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d)
  return out
}

/** 'HH:MM:SS' to seconds since midnight. */
export const clockToSecs = (s: string) => {
  const [h, m, sec] = s.split(':').map(Number)
  return h * 3600 + m * 60 + (sec || 0)
}
