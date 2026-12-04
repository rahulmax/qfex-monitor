import { getJson } from './http'

/**
 * Lighter lists crypto, stocks, ETFs, indices, commodities and FX in one exchange, with no flag for which.
 * Classified by underlying asset. Tokenized gold (PAXG) counts as non-crypto, the same rule as for
 * crypto-linked stocks (COIN, MSTR, HOOD, CRCL): the underlying decides, not the wrapper.
 */
const NON_CRYPTO = new Set([
  'SPY', 'QQQ', 'XAU', 'XAG', 'XPT', 'XPD', 'XCU', 'PAXG', 'GOOGL', 'NVDA', 'US100', 'US500', 'AMZN', 'AAPL', 'META', 'WTI',
  'MSFT', 'TSLA', 'MU', 'NBIS', 'SPCX', 'BRENTOIL', 'NATGAS', 'SKHYNIXUSD', 'SKHY', 'BABA', 'SOXL', 'SOXS', 'EURUSD', 'GBPUSD',
  'USDJPY', 'USDKRW', 'USDCHF', 'AUDUSD', 'NZDUSD', 'USDCAD', 'USDHKD', 'SAMSUNGUSD', 'HYUNDAIUSD', 'INTC', 'DRAM', 'CRCL',
  'DRV', 'IREN', 'STRC', 'AMD', 'SNDK', 'US10Y', 'MSTR', 'COIN', 'HOOD', 'PLTR', 'EWY', 'MRVL', 'ORCL', 'CRWV', 'CBRS',
  'BMNR', 'DELL', 'IBM', 'TSM', 'LITE', 'IWM', 'ASML', 'TTWO', 'KORU', 'MRNA', 'WEN', 'RKLB', 'NET', 'AVGO', 'GEV', 'GME',
  'NOW', 'ARM', 'QCOM', 'NFLX', 'WDC', 'TQQQ', 'SMIC', 'AAOI', 'TENCENT', 'XIAOMI', 'KIOXIA', 'BE', 'SHEIN', 'ASELS', 'TUR30',
  // Pre-IPO companies.
  'OPENAI', 'ANT', 'VARIATIONAL', 'UNITREE', 'CXMT', 'MINIMAX', 'ZHIPU',
])

export type LighterRwa = { oi: number; listings: number; cryptoOi: number }

/**
 * `open_interest_usd` counts both sides (twice the base-unit OI at the last price), so it is halved
 * to the one-sided figure the other venues use.
 */
export const fetchLighterRwa = async (): Promise<LighterRwa> => {
  const res = await getJson<{ order_book_details: { symbol: string; status: string; market_type: string; open_interest_usd: string }[] }>(
    'https://mainnet.zklighter.elliot.ai/api/v1/orderBookDetails',
  )
  let oi = 0
  let cryptoOi = 0
  let listings = 0
  for (const m of res.order_book_details) {
    if (m.status !== 'active' || m.market_type !== 'perp') continue
    const side = (Number(m.open_interest_usd) || 0) / 2
    if (NON_CRYPTO.has(m.symbol)) {
      oi += side
      listings += 1
    } else cryptoOi += side
  }
  return { oi, listings, cryptoOi }
}
