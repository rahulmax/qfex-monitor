import { getJson } from './http'

/** US dollars per one unit of each currency. */
export type UsdRates = Record<string, number>

// Rough 2026-12 levels, used only if the live rate source is down.
const FALLBACK: UsdRates = {
  USD: 1,
  KRW: 1 / 1480,
  JPY: 1 / 156,
  SEK: 1 / 9.4,
  CNY: 1 / 7.1,
  HKD: 1 / 7.8,
  INR: 1 / 90,
  CAD: 1 / 1.4,
}

export type FxResult = { rates: UsdRates; live: boolean }

/**
 * QFEX reports volume and open interest of non-USD markets in the market's own
 * currency (a KRW stock's "usd" volume is in won). We convert at today's rate.
 */
export const fetchUsdRates = async (): Promise<FxResult> => {
  try {
    const res = await getJson<{ result: string; rates: Record<string, number> }>('https://open.er-api.com/v6/latest/USD')
    if (res.result !== 'success') throw new Error('rate source returned an error')
    const rates: UsdRates = { USD: 1 }
    for (const [ccy, perUsd] of Object.entries(res.rates)) {
      if (perUsd > 0) rates[ccy] = 1 / perUsd
    }
    return { rates, live: true }
  } catch (err) {
    console.warn('[fx] live rates failed, using fallback:', (err as Error).message)
    return { rates: FALLBACK, live: false }
  }
}
