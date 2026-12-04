/**
 * Number and date formatting. Everything visible goes through here so a figure
 * reads the same on every page. All dates are UTC.
 */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const DASH = '–'
export const MINUS = '−'

/**
 * Keeps compound words whole when a line wraps: "30-day", "T-bill", "non-crypto".
 * Swaps the hyphen between two word characters for a non-breaking one.
 */
export const unbroken = <T,>(text: T): T =>
  (typeof text === 'string' ? text.replace(/(?<=[A-Za-z0-9])-(?=[A-Za-z0-9])/g, '\u2011') : text) as T

/** A figure split so the UI can de-emphasise the unit and decimals. */
export type FigureParts = { prefix: string; int: string; frac: string; unit: string }

type Scale = { div: number; unit: string }

function scaleOf(abs: number): Scale {
  if (abs >= 999_500_000_000) return { div: 1e12, unit: 'T' }
  if (abs >= 999_500_000) return { div: 1e9, unit: 'B' }
  if (abs >= 999_500) return { div: 1e6, unit: 'M' }
  if (abs >= 999.5) return { div: 1e3, unit: 'K' }
  return { div: 1, unit: '' }
}

/** Three significant figures: 1.23, 12.3, 123. */
function sig3(v: number): string {
  const abs = Math.abs(v)
  const digits = abs >= 99.95 ? 0 : abs >= 9.995 ? 1 : 2
  return abs.toFixed(digits)
}

function sign(n: number, signed: boolean): string {
  if (n < 0) return MINUS
  return signed && n > 0 ? '+' : ''
}

/** Compact number without a currency sign: 1.23B, 456M, 12.3K, 987. */
export function compact(n: number | null | undefined, signed = false): string {
  if (n == null || !Number.isFinite(n)) return DASH
  const { div, unit } = scaleOf(Math.abs(n))
  const body = unit ? sig3(n / div) : Math.abs(n) >= 100 ? Math.abs(n).toFixed(0) : sig3(n)
  return `${sign(n, signed)}${body}${unit}`
}

/** Compact US dollars: $1.23B, $456M, $12.3K, $987. */
export function usd(n: number | null | undefined, signed = false): string {
  if (n == null || !Number.isFinite(n)) return DASH
  const { div, unit } = scaleOf(Math.abs(n))
  const body = unit ? sig3(n / div) : Math.abs(n).toFixed(0)
  return `${sign(n, signed)}$${body}${unit}`
}

/** Compact dollars in parts, for large figures with a muted unit. */
export function usdParts(n: number | null | undefined, signed = false): FigureParts {
  if (n == null || !Number.isFinite(n)) return { prefix: '', int: DASH, frac: '', unit: '' }
  const { div, unit } = scaleOf(Math.abs(n))
  const body = unit ? sig3(n / div) : Math.abs(n).toFixed(0)
  const [int, frac] = body.split('.')
  return { prefix: `${sign(n, signed)}$`, int, frac: frac ? `.${frac}` : '', unit }
}

/** Whole dollars with separators: $1,234,567. */
export function usdFull(n: number | null | undefined, signed = false): string {
  if (n == null || !Number.isFinite(n)) return DASH
  return `${sign(n, signed)}$${Math.round(Math.abs(n)).toLocaleString('en-US')}`
}

/** Two significant figures, for estimates: 0.80, 2.1, 21, 210. */
function sig2(v: number): string {
  const abs = Math.abs(v)
  return abs.toFixed(abs >= 9.95 ? 0 : abs >= 0.995 ? 1 : 2)
}

/** A low-high estimate at the scale of the high end, in parts: $ 0.80–2.1 M. */
export function usdRangeParts(range: { low: number; high: number } | null | undefined): FigureParts {
  if (!range) return { prefix: '', int: DASH, frac: '', unit: '' }
  const { div, unit } = scaleOf(Math.abs(range.high))
  return { prefix: '$', int: `${sig2(range.low / div)}${DASH}${sig2(range.high / div)}`, frac: '', unit }
}

/** A low-high estimate as text: $0.80–2.1M. */
export function usdRange(range: { low: number; high: number } | null | undefined): string {
  const p = usdRangeParts(range)
  return `${p.prefix}${p.int}${p.unit}`
}

/** A round axis maximum that splits into four even steps: 378M gives 400M. */
export function niceMax(max: number, steps = 4): number {
  if (!(max > 0)) return 1
  const raw = max / steps
  const mag = 10 ** Math.floor(Math.log10(raw))
  const n = raw / mag
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].find((s) => s >= n - 1e-9) ?? 10
  return step * mag * steps
}

/** A market price. Decimals follow the size of the number. */
export function price(n: number | null | undefined, quote = 'USD'): string {
  if (n == null || !Number.isFinite(n)) return DASH
  const abs = Math.abs(n)
  const digits = abs >= 10_000 ? 0 : abs >= 100 ? 2 : abs >= 1 ? 2 : 4
  const body = abs.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })
  return quote === 'USD' ? `$${body}` : body
}

/** Whole number with separators. */
export function int(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return DASH
  return Math.round(n).toLocaleString('en-US')
}

/** Percent from a percent number: 12.5 gives 12.5%. */
export function pct(n: number | null | undefined, digits = 1, signed = false): string {
  if (n == null || !Number.isFinite(n)) return DASH
  const body = Math.abs(n).toFixed(digits)
  const zero = Number(body) === 0
  return `${zero ? '' : sign(n, signed)}${body}%`
}

/** Percent from a 0–1 share: 0.425 gives 42.5%. */
export function share(n: number | null | undefined, digits = 1): string {
  if (n == null) return DASH
  // A real but tiny share must not read as zero.
  const floor = 10 ** -digits
  if (n > 0 && n * 100 < floor / 2) return `<${floor.toFixed(digits)}%`
  return pct(n * 100, digits)
}

export function pctParts(n: number | null | undefined, digits = 1, signed = false): FigureParts {
  if (n == null || !Number.isFinite(n)) return { prefix: '', int: DASH, frac: '', unit: '' }
  const [int, frac] = Math.abs(n).toFixed(digits).split('.')
  return { prefix: sign(n, signed), int, frac: frac ? `.${frac}` : '', unit: '%' }
}

/** Basis points: 4.2 bps. */
export function bps(n: number | null | undefined, digits = 1): string {
  if (n == null || !Number.isFinite(n)) return DASH
  return `${n < 0 ? MINUS : ''}${Math.abs(n).toFixed(Math.abs(n) >= 100 ? 0 : digits)} bps`
}

/** A multiple: 3.4×. */
export function times(n: number | null | undefined, digits = 1): string {
  if (n == null || !Number.isFinite(n)) return DASH
  // Past 20 the decimal is noise: 107.9× reads as 108×.
  return `${n.toFixed(Math.abs(n) >= 20 ? 0 : digits)}×`
}

/** Change between two values, in percent. Null when there is no base. */
export function change(now: number | null | undefined, before: number | null | undefined): number | null {
  if (now == null || before == null || before === 0) return null
  return ((now - before) / Math.abs(before)) * 100
}

function parts(d: string | Date) {
  const date = typeof d === 'string' ? new Date(d.length === 10 ? `${d}T00:00:00Z` : d) : d
  return {
    day: date.getUTCDate(),
    month: MONTHS[date.getUTCMonth()],
    year: date.getUTCFullYear(),
    dow: DAYS[date.getUTCDay()],
    hh: String(date.getUTCHours()).padStart(2, '0'),
    mm: String(date.getUTCMinutes()).padStart(2, '0'),
    valid: !Number.isNaN(date.getTime()),
  }
}

/** 3 Dec */
export function dateShort(d: string | Date): string {
  const p = parts(d)
  return p.valid ? `${p.day} ${p.month}` : DASH
}

/** 3 Dec 2026 */
export function dateLong(d: string | Date): string {
  const p = parts(d)
  return p.valid ? `${p.day} ${p.month} ${p.year}` : DASH
}

/** Thu 3 Dec */
export function dateDay(d: string | Date): string {
  const p = parts(d)
  return p.valid ? `${p.dow} ${p.day} ${p.month}` : DASH
}

/** 13:30 UTC */
export function timeUtc(d: string | Date): string {
  const p = parts(d)
  return p.valid ? `${p.hh}:${p.mm} UTC` : DASH
}

/** 13:30, for lists that already say the times are UTC. */
export function clock(d: string | Date): string {
  const p = parts(d)
  return p.valid ? `${p.hh}:${p.mm}` : DASH
}

/** 3 Dec 2026, 13:30 UTC */
export function asOf(d: string | Date): string {
  const p = parts(d)
  return p.valid ? `${p.day} ${p.month} ${p.year}, ${p.hh}:${p.mm} UTC` : DASH
}

/** 12 min ago, 3 h ago, 2 d ago. */
export function ago(d: string | Date, now: Date = new Date()): string {
  const then = typeof d === 'string' ? new Date(d) : d
  const mins = Math.max(0, Math.round((now.getTime() - then.getTime()) / 60_000))
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hours = Math.round(mins / 60)
  if (hours < 48) return `${hours} h ago`
  return `${Math.round(hours / 24)} d ago`
}

/** Whole days between two UTC dates. */
export function daysBetween(from: string, to: string): number {
  const a = new Date(from.length === 10 ? `${from}T00:00:00Z` : from).getTime()
  const b = new Date(to.length === 10 ? `${to}T00:00:00Z` : to).getTime()
  return Math.round((b - a) / 86_400_000)
}

/** Formatters a client chart can be told to use by name. Functions can't cross the server boundary. */
export type FormatKey = 'usd' | 'pct' | 'pct0' | 'share' | 'bps' | 'times' | 'int' | 'compact'

export const FORMATTERS: Record<FormatKey, (n: number) => string> = {
  usd: (n) => usd(n),
  pct: (n) => pct(n, 1),
  pct0: (n) => pct(n, 0),
  share: (n) => share(n, 0),
  bps: (n) => bps(n),
  times: (n) => times(n),
  int: (n) => int(n),
  compact: (n) => compact(n),
}

/**
 * One scale for a whole axis, so ticks can be bare numbers under a
 * "Unit: $M" label, as on an instrument panel.
 */
export function axisScale(max: number): { div: number; unit: string } {
  const abs = Math.abs(max)
  if (abs >= 2e9) return { div: 1e9, unit: 'B' }
  if (abs >= 2e6) return { div: 1e6, unit: 'M' }
  if (abs >= 2e3) return { div: 1e3, unit: 'K' }
  return { div: 1, unit: '' }
}

/** A bare axis tick at a given scale: 0, 50, 100 or 0, 0.5, 1. */
export function axisTick(n: number, div: number): string {
  const v = n / div
  const abs = Math.abs(v)
  const body = abs === 0 ? '0' : abs >= 100 ? abs.toFixed(0) : abs >= 10 ? abs.toFixed(abs % 1 ? 1 : 0) : abs.toFixed(abs % 1 ? (abs < 1 ? 2 : 1) : 0)
  return `${v < 0 ? MINUS : ''}${body.replace(/\.?0+$/, (m) => (m.startsWith('.') ? '' : m))}`
}
