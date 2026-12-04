import type { AssetClass, Market } from './types'
import type { Candle, Holidays, RefMarket } from './sources/qfex'
import type { UsdRates } from './sources/fx'

/** Everything the sections share, fetched once. */
export type Ctx = {
  now: number
  /** Today, UTC, 'YYYY-MM-DD'. Today is never counted as a complete day. */
  today: string
  rates: UsdRates
  refs: Map<string, RefMarket>
  classOf: Map<string, AssetClass>
  holidays: Holidays
  markets: Market[]
  /** USD per unit of the market's quote currency. */
  fxOf: (ticker: string) => number
}

export type DayCandles = Map<string, Candle[]>

/** Notes the snapshot script prints and the progress log quotes. Reset on every build. */
export const diagnostics: Record<string, unknown> = {}
