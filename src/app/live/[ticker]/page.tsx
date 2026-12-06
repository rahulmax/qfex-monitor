import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { market as t, pageMeta } from '@/content/copy'
import { getSnapshot } from '@/data'
import type { Market, Snapshot } from '@/data/types'
import { MarketLive } from '@/components/pages/market-live'
import { MarketPicker, type PickerOption } from '@/components/pages/market-picker'
import { Grid } from '@/components/ui/card'
import { PageHeader } from '@/components/ui/page-header'

type Props = { params: Promise<{ ticker: string }> }

const fill = (s: string, symbol: string) => s.replace('{symbol}', symbol)

/** The market a path names: its ticker ('AAPL-USD') or, for a USD market, its symbol ('aapl'). */
function find(markets: Market[], raw: string): Market | undefined {
  const key = decodeURIComponent(raw).toUpperCase()
  return markets.find((m) => m.ticker === key) ?? markets.find((m) => m.symbol === key && m.quote === 'USD')
}

/** The trade.xyz coin paired with each QFEX ticker. Empty for snapshots written before the pairs were kept. */
const twinsOf = (s: Snapshot) => new Map((s.share?.twins ?? []).map((tw) => [tw.ticker, tw.coin]))

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const [{ ticker }, snapshot] = await Promise.all([params, getSnapshot()])
  const m = find(snapshot.markets, ticker)
  if (!m) return pageMeta(t.notFound.title.replace('{ticker}', decodeURIComponent(ticker)), t.notFound.body)
  const both = twinsOf(snapshot).has(m.ticker)
  return pageMeta(fill(t.title, m.symbol), fill(both ? t.description : t.descriptionSolo, m.symbol))
}

/** One market, live. The snapshot names the market, pairs it with trade.xyz, and gives the exchange rate and funding. */
export default async function MarketLivePage({ params }: Props) {
  const [{ ticker }, snapshot] = await Promise.all([params, getSnapshot()])
  const m = find(snapshot.markets, ticker)
  if (!m) notFound()
  const twins = twinsOf(snapshot)
  const coin = twins.get(m.ticker) ?? null
  const options: PickerOption[] = [...snapshot.markets]
    .sort((a, b) => b.vol24h - a.vol24h)
    .map((o) => ({
      ticker: o.ticker,
      symbol: o.symbol,
      quote: o.quote,
      class: o.class,
      twin: twins.has(o.ticker),
      vol24h: o.vol24h,
      change24h: o.change24h,
    }))
  return (
    <>
      <PageHeader
        title={fill(t.title, m.symbol)}
        description={fill(coin ? t.description : t.descriptionSolo, m.symbol)}
        meta={t.source}
        actions={<MarketPicker value={m.ticker} options={options} />}
      />
      {/* A new market starts a new page, so the streams and charts start clean. */}
      <Grid key={m.ticker}>
        <MarketLive market={m} coin={coin} />
      </Grid>
    </>
  )
}
