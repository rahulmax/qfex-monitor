/**
 * TEMPORARY. A deterministic stand-in for the real snapshot so the UI can be
 * built before the data layer lands. Delete once `@/data` is wired.
 */
import type {
  AssetClass,
  CalendarEvent,
  ClassDay,
  DayPoint,
  ExecutionRow,
  HourCell,
  Market,
  Session,
  ShareDay,
  Snapshot,
  Trader,
  WeekendPoint,
} from '@/data/types'

function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = s
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const r = rng(42)
const gauss = () => (r() + r() + r() + r() - 2) / 0.58
const day = (i: number, end = '2026-12-03') => {
  const d = new Date(`${end}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() - i)
  return d.toISOString().slice(0, 10)
}

const N = 214
const CLASSES: AssetClass[] = ['us', 'world', 'commodity', 'index', 'fx']
const MIX: Record<AssetClass, number> = { us: 0.46, world: 0.07, commodity: 0.21, index: 0.19, fx: 0.07 }

const daily: DayPoint[] = []
const classDaily: ClassDay[] = []
let oi = 1_200_000
for (let i = N - 1; i >= 0; i--) {
  const t = (N - i) / N
  const dow = new Date(`${day(i)}T00:00:00Z`).getUTCDay()
  const weekend = dow === 0 || dow === 6
  const base = 6_000_000 + 290_000_000 * t ** 2.1
  const vol = Math.round(base * (weekend ? 0.42 : 1) * (1 + gauss() * 0.22))
  oi = Math.max(900_000, oi * (1 + 0.019 + gauss() * 0.035))
  daily.push({ d: day(i), vol, oi: Math.round(oi) })
  const row = { d: day(i) } as ClassDay
  let left = vol
  CLASSES.forEach((c, k) => {
    const v = k === CLASSES.length - 1 ? left : Math.round(vol * MIX[c] * (1 + gauss() * 0.15))
    row[c] = Math.max(0, Math.min(v, left))
    left -= row[c]
  })
  classDaily.push(row)
}

const UNIVERSE: [string, AssetClass, string, number][] = [
  ['NVDA', 'us', 'USD', 187.4], ['TSLA', 'us', 'USD', 412.1], ['AAPL', 'us', 'USD', 268.9], ['MSFT', 'us', 'USD', 512.3],
  ['AMZN', 'us', 'USD', 241.7], ['META', 'us', 'USD', 702.5], ['GOOGL', 'us', 'USD', 301.2], ['PLTR', 'us', 'USD', 176.8],
  ['COIN', 'us', 'USD', 288.4], ['MSTR', 'us', 'USD', 214.6], ['AMD', 'us', 'USD', 231.9], ['HOOD', 'us', 'USD', 128.3],
  ['NFLX', 'us', 'USD', 112.4], ['AVGO', 'us', 'USD', 389.2], ['INTC', 'us', 'USD', 41.3], ['CRCL', 'us', 'USD', 84.6],
  ['ORCL', 'us', 'USD', 221.7], ['GME', 'us', 'USD', 22.4], ['SMCI', 'us', 'USD', 38.9], ['BABA', 'us', 'USD', 161.2],
  ['SAMSUNG', 'world', 'KRW', 104200], ['SKHYNIX', 'world', 'KRW', 562000], ['TOYOTA', 'world', 'JPY', 3120],
  ['SOFTBANK', 'world', 'JPY', 21450], ['TSMC', 'world', 'TWD', 1445], ['ASML', 'world', 'EUR', 912.4], ['LVMH', 'world', 'EUR', 628.1],
  ['SPX', 'index', 'USD', 6842.3], ['NDX', 'index', 'USD', 25410.8], ['DJI', 'index', 'USD', 47820], ['RUT', 'index', 'USD', 2498.6],
  ['NIKKEI', 'index', 'JPY', 50320], ['KOSPI', 'index', 'KRW', 4012.5], ['DAX', 'index', 'EUR', 23890], ['VIX', 'index', 'USD', 16.42],
  ['XAU', 'commodity', 'USD', 4218.6], ['XAG', 'commodity', 'USD', 57.84], ['WTI', 'commodity', 'USD', 59.12], ['BRENT', 'commodity', 'USD', 62.9],
  ['NATGAS', 'commodity', 'USD', 4.812], ['COPPER', 'commodity', 'USD', 5.214], ['XPT', 'commodity', 'USD', 1688.2],
  ['EURUSD', 'fx', 'USD', 1.1642], ['USDJPY', 'fx', 'JPY', 155.82], ['GBPUSD', 'fx', 'USD', 1.3311], ['USDKRW', 'fx', 'KRW', 1468.4],
  ['AUDUSD', 'fx', 'USD', 0.6588], ['USDCHF', 'fx', 'CHF', 0.8012],
]
const SESSIONS: Session[] = ['open', 'extended', 'overnight', 'weekend', 'holiday']

const last = daily[daily.length - 1]
const weights = UNIVERSE.map((_, i) => 1 / (i * 0.55 + 1) ** 1.05 + r() * 0.03)
const wsum = weights.reduce((a, b) => a + b, 0)
const markets: Market[] = UNIVERSE.map(([symbol, cls, quote, px], i) => {
  const w = weights[i] / wsum
  const vol24h = Math.round(last.vol * w)
  return {
    ticker: `${symbol}-${quote === 'USD' ? 'USD' : quote}`,
    symbol,
    class: cls,
    quote,
    price: px,
    change24h: i === 34 ? null : Number((gauss() * 2.1).toFixed(2)),
    vol24h,
    oi: Math.round(last.oi * w * (0.7 + r() * 0.7)),
    fundingApr: i % 17 === 9 ? null : Number((6 + gauss() * 9).toFixed(2)),
    maxLeverage: cls === 'fx' ? 100 : cls === 'index' ? 50 : cls === 'commodity' ? 25 : i < 8 ? 20 : 10,
    sessionNow: cls === 'fx' ? 'open' : cls === 'commodity' ? 'extended' : cls === 'world' ? 'overnight' : i === 19 ? null : 'open',
    vol30d: Array.from({ length: 30 }, (_, k) => Math.round(vol24h * (0.5 + k / 45) * (0.6 + r() * 0.8))),
  }
})

const classes = CLASSES.map((c) => {
  const ms = markets.filter((m) => m.class === c)
  return {
    class: c,
    vol24h: ms.reduce((a, m) => a + m.vol24h, 0),
    oi: ms.reduce((a, m) => a + m.oi, 0),
    markets: ms.length,
    vol30d: classDaily.slice(-30).reduce((a, d) => a + d[c], 0),
  }
})

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)
const vols = daily.map((d) => d.vol)
const vol30d = sum(vols.slice(-30))
const cumulative = sum(vols)

const history: ShareDay[] = daily.slice(-180).map((d, i) => ({
  d: d.d,
  qfex: d.oi,
  xyz: Math.round(180_000_000 + i * 2_600_000 * (1 + gauss() * 0.08)),
  ostium: Math.round(62_000_000 + i * 240_000 + gauss() * 2_000_000),
  ...(i > 70 ? { lighterRh: Math.round((i - 70) * 520_000 * (1 + gauss() * 0.06)) } : {}),
}))
const hl = history[history.length - 1]

const heatmap: HourCell[] = []
for (let dow = 0; dow < 7; dow++) {
  for (let hour = 0; hour < 24; hour++) {
    const wk = dow >= 5
    const cash = !wk && hour >= 9 && hour < 16 ? 1 : 0
    const ext = !wk && ((hour >= 4 && hour < 9) || (hour >= 16 && hour < 20)) ? 1 : 0
    const asia = hour >= 20 || hour < 3 ? 1 : 0
    const sundayOpen = dow === 6 && hour >= 18 ? 1.6 : 1
    const v = (0.5 + cash * 6.4 + ext * 2.1 + asia * 1.25) * (wk ? 0.5 : 1) * sundayOpen * (0.85 + r() * 0.3)
    heatmap.push({ dow, hour, vol: Math.round(v * 1_450_000) })
  }
}
const sessShares: [Session, number][] = [['open', 0.412], ['extended', 0.201], ['overnight', 0.264], ['weekend', 0.108], ['holiday', 0.015]]

const points: WeekendPoint[] = []
const wkSyms = ['NVDA', 'TSLA', 'SPX', 'NDX', 'XAU', 'AAPL', 'MSTR', 'WTI', 'COIN', 'PLTR']
for (let w = 0; w < 16; w++) {
  for (const symbol of wkSyms) {
    if (r() < 0.2) continue
    const weekendMove = gauss() * 1.4
    points.push({ symbol, week: day(5 + w * 7), weekendMove: Number(weekendMove.toFixed(2)), mondayMove: Number((weekendMove * 0.82 + gauss() * 0.75).toFixed(2)) })
  }
}

const execSyms = ['NVDA', 'TSLA', 'AAPL', 'SPX', 'NDX', 'XAU', 'XAG', 'WTI', 'MSTR', 'COIN', 'PLTR', 'EURUSD']
const execRows: ExecutionRow[] = execSyms.flatMap((symbol, i) => {
  const q = 1.2 + i * 0.35 + r() * 1.4
  const x = 0.9 + i * 0.42 + r() * 1.8
  const row = (venue: 'qfex' | 'xyz', s: number, fee: number, depthK: number): ExecutionRow => ({
    symbol,
    venue,
    spreadBps: Number(s.toFixed(2)),
    cost10kBps: Number((s / 2 + fee + r() * 0.6).toFixed(2)),
    cost100kBps: i === 11 && venue === 'xyz' ? null : Number((s / 2 + fee + 2 + r() * 6 + i * 0.5).toFixed(2)),
    takerFeeBps: fee,
    depth10Bps: Math.round(depthK * 1000 * (0.6 + r())),
  })
  return [row('qfex', q, 2.5, 900 - i * 55), row('xyz', x, 4.5, 1400 - i * 90)]
})

const edges = [-40, -20, -10, -5, 0, 5, 10, 15, 20, 30, 60]
const buckets = edges.slice(0, -1).map((from, i) => {
  const to = edges[i + 1]
  const count = markets.filter((m) => m.fundingApr != null && m.fundingApr >= from && m.fundingApr < to).length
  return { label: `${from < 0 ? '−' + Math.abs(from) : from} to ${to < 0 ? '−' + Math.abs(to) : to}%`, from, to, count }
})
const fundingOi = markets.filter((m) => m.fundingApr != null)

const NAMES = ['saltwater', 'ticktock', null, 'gamma_gary', 'orderflow', null, 'vwap_vera', 'basis.pts', 'carry_on', null, 'theta_gang', 'nikkei225', 'm2']
const traders: Trader[] = Array.from({ length: 100 }, (_, i) => {
  const pnl = Math.round(i < 78 ? 1_240_000 / (i + 1) ** 0.9 * (0.8 + r() * 0.4) : -(i - 77) * 2_900 * (0.6 + r()))
  const startEquity = Math.round(40_000 + r() * 2_400_000 / (1 + i / 12))
  return {
    rank: i + 1,
    name: NAMES[i % NAMES.length] ? `${NAMES[i % NAMES.length]}${i > 12 ? i : ''}` : null,
    pnl,
    returnPct: i % 23 === 22 ? null : Number(((pnl / startEquity) * 100).toFixed(1)),
    startEquity,
    endEquity: Math.max(0, startEquity + pnl),
  }
}).sort((a, b) => b.pnl - a.pnl).map((t, i) => ({ ...t, rank: i + 1 }))

const mk = (symbol: string) => markets.find((m) => m.symbol === symbol)!
const earn = (offset: number, symbol: string, hour: number | null): CalendarEvent => ({
  date: day(-offset),
  at: hour == null ? null : `${day(-offset)}T${String(hour).padStart(2, '0')}:05:00Z`,
  kind: 'earnings',
  title: `${symbol} earnings`,
  ticker: mk(symbol).ticker,
  vol24h: mk(symbol).vol24h,
  oi: mk(symbol).oi,
})
const econ = (offset: number, title: string, hour: number, min = 30): CalendarEvent => ({
  date: day(-offset),
  at: `${day(-offset)}T${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}:00Z`,
  kind: 'economic',
  title,
  ticker: null,
  vol24h: null,
  oi: null,
})
const calendar: CalendarEvent[] = [
  econ(1, 'US nonfarm payrolls, November', 13), econ(1, 'US unemployment rate, November', 13),
  econ(5, 'US JOLTS job openings', 15, 0), earn(5, 'GME', 21), earn(6, 'ORCL', 21),
  econ(6, 'US consumer price index, November', 13), econ(6, 'FOMC rate decision', 19, 0),
  earn(7, 'AVGO', 21), econ(7, 'US producer price index, November', 13), econ(7, 'US initial jobless claims', 13),
  econ(12, 'US retail sales, November', 13), earn(13, 'TSLA', null), econ(14, 'Bank of Japan rate decision', 3, 0),
  econ(15, 'US PCE price index, November', 13), earn(15, 'NVDA', 21),
]

export const fixture: Snapshot = {
  asOf: '2026-12-04T01:42:00Z',
  overview: {
    asOf: '2026-12-04T01:42:00Z',
    launch: daily[0].d,
    activeMarkets: markets.length,
    vol24h: last.vol,
    oi: last.oi,
    cumulativeVolume: cumulative,
    vol7d: sum(vols.slice(-7)),
    vol7dPrev: sum(vols.slice(-14, -7)),
    vol30d,
    vol30dPrev: sum(vols.slice(-60, -30)),
    oi7dAgo: daily[daily.length - 8].oi,
    oi30dAgo: daily[daily.length - 31].oi,
    turnover30d: Number((vol30d / 30 / (sum(daily.slice(-30).map((d) => d.oi)) / 30)).toFixed(2)),
    fees30d: { low: Math.round(vol30d * 0.00012), high: Math.round(vol30d * 0.00031) },
    feesAllTime: { low: Math.round(cumulative * 0.00012), high: Math.round(cumulative * 0.00031) },
  },
  daily,
  classDaily,
  classes,
  markets,
  share: {
    venues: [
      { key: 'qfex', name: 'QFEX', rwaOnly: true, rwaOi: hl.qfex!, rwaVol24h: last.vol, source: 'DefiLlama' },
      { key: 'xyz', name: 'trade.xyz', rwaOnly: true, rwaOi: hl.xyz!, rwaVol24h: 1_840_000_000, source: 'DefiLlama' },
      { key: 'ostium', name: 'Ostium', rwaOnly: false, rwaOi: hl.ostium!, rwaVol24h: 212_000_000, source: 'DefiLlama' },
      { key: 'lighterRh', name: 'Lighter (Robinhood perps)', rwaOnly: true, rwaOi: hl.lighterRh ?? null, rwaVol24h: null, source: 'DefiLlama' },
      { key: 'variational', name: 'Variational', rwaOnly: false, rwaOi: 38_400_000, rwaVol24h: null, source: 'Variational API' },
    ],
    history,
    overlap: ['NVDA', 'TSLA', 'XAU', 'SPX', 'NDX', 'AAPL', 'MSTR', 'COIN', 'PLTR', 'XAG'].map((symbol) => ({
      symbol,
      qfexOi: mk(symbol).oi,
      xyzOi: Math.round(mk(symbol).oi * (1.2 + r() * 5)),
      qfexVol24h: mk(symbol).vol24h,
      xyzVol24h: Math.round(mk(symbol).vol24h * (0.7 + r() * 4)),
    })),
  },
  hours: {
    from: day(28),
    to: day(1),
    markets: 20,
    bySession: sessShares.map(([session, s]) => ({ session, share: s, vol: Math.round(vol30d * 0.9 * s) })),
    closedShareByClass: [
      { class: 'us', share: 0.612, vol: 2_410_000_000 }, { class: 'world', share: 0.744, vol: 402_000_000 },
      { class: 'commodity', share: 0.318, vol: 610_000_000 }, { class: 'index', share: 0.557, vol: 880_000_000 },
      { class: 'fx', share: 0.121, vol: 71_000_000 },
    ],
    heatmap,
    daily: daily.slice(-28).map((d) => {
      const dow = new Date(`${d.d}T00:00:00Z`).getUTCDay()
      const closed = dow === 0 || dow === 6 ? 1 : 0.42 + r() * 0.18
      return { d: d.d, open: Math.round(d.vol * 0.9 * (1 - closed)), closed: Math.round(d.vol * 0.9 * closed) }
    }),
  },
  weekend: { points, n: points.length, directionHitRate: 0.731, correlation: 0.78, medianError: 0.46 },
  execution: { asOf: '2026-12-04T01:30:00Z', reads: 12, rows: execRows },
  funding: {
    buckets,
    oiWeightedApr: Number((fundingOi.reduce((a, m) => a + m.fundingApr! * m.oi, 0) / fundingOi.reduce((a, m) => a + m.oi, 0)).toFixed(2)),
    tbill: 3.71,
  },
  traders: {
    duration: '30d',
    from: day(30),
    to: day(0),
    rows: traders,
    totalPnl: traders.reduce((a, t) => a + t.pnl, 0),
    totalEquity: traders.reduce((a, t) => a + t.endEquity, 0),
    profitable: traders.filter((t) => t.pnl > 0).length,
  },
  calendar,
}
