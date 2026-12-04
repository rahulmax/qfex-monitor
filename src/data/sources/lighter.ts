import { getJson } from './http'

/**
 * Lighter lists crypto, stocks, ETFs, indices, commodities and FX with no flag for which.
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
  'USO', 'SLV', 'SGOV', 'USAR', 'MCD', 'WULF', 'SMCI', 'SOFI', 'ASTS', 'RGTI', 'QBTS', 'AMC', 'LUNR', 'UBER', 'CLSK',
  // Pre-IPO companies.
  'OPENAI', 'ANT', 'VARIATIONAL', 'UNITREE', 'CXMT', 'MINIMAX', 'ZHIPU',
])

export type LighterRwa = {
  oi: number
  listings: number
  cryptoOi: number
  byInstance: { mainnet: number; robinhood: number }
  /** Symbols over $100k of open interest that are counted as crypto. A new stock would show up here. */
  largeCryptoSymbols: string[]
}

const INSTANCES = {
  mainnet: 'https://mainnet.zklighter.elliot.ai/api/v1/orderBookDetails',
  robinhood: 'https://api.rh.lighter.xyz/api/v1/orderBookDetails',
} as const

type Book = { symbol: string; status: string; market_type: string; open_interest_usd: string }

/**
 * Lighter runs two order-book instances, the original mainnet and the Robinhood-chain one (stocks and
 * ETFs first). Both are counted: the figure is the sum of their non-crypto open interest.
 * `open_interest_usd` counts both sides (twice the base-unit OI at the last price), so it is halved
 * to the one-sided figure the other venues use.
 */
export const fetchLighterRwa = async (): Promise<LighterRwa> => {
  const [main, rh] = await Promise.all([
    getJson<{ order_book_details: Book[] }>(INSTANCES.mainnet, { retries: 3 }),
    getJson<{ order_book_details: Book[] }>(INSTANCES.robinhood, { retries: 3 }),
  ])
  const sums = { mainnet: 0, robinhood: 0 }
  let cryptoOi = 0
  let listings = 0
  const bigCrypto = new Map<string, number>()
  const pairs = [
    ['mainnet', main],
    ['robinhood', rh],
  ] as const
  for (const [key, res] of pairs) {
    for (const m of res.order_book_details) {
      if (m.status !== 'active' || m.market_type !== 'perp') continue
      const side = (Number(m.open_interest_usd) || 0) / 2
      if (NON_CRYPTO.has(m.symbol)) {
        sums[key] += side
        listings += 1
      } else {
        cryptoOi += side
        bigCrypto.set(m.symbol, (bigCrypto.get(m.symbol) ?? 0) + side)
      }
    }
  }
  const largeCryptoSymbols = [...bigCrypto].filter(([, v]) => v > 100_000).sort((a, b) => b[1] - a[1]).map(([k]) => k)
  return { oi: sums.mainnet + sums.robinhood, listings, cryptoOi, byInstance: sums, largeCryptoSymbols }
}
