// The script runs outside Next, so section caches live in memory for this process.
process.env.SNAPSHOT_NO_NEXT_CACHE = '1'

import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { hasStore } from '../src/data/blob'
import { buildSnapshot, fillFrom, lastDiagnostics } from '../src/data/build'
import { ageMinutes, readStoredSnapshot, writeStoredSnapshot } from '../src/data/snapshot-store'
import { sum } from '../src/data/stats'
import type { Snapshot } from '../src/data/types'
import { asSnapshot } from './snapshot-schema'

const OUT = resolve(__dirname, '../data/snapshot.json')
const usd = (n: number | null | undefined) => (n === null || n === undefined ? 'null' : `$${Math.round(n).toLocaleString('en-US')}`)

/**
 * `--deploy`: the first step of `pnpm build` on Vercel, so a new deployment starts from fresh data and
 * not from the committed file, which can be a day old. Off Vercel it does nothing. It never fails the
 * build: if the live build fails or comes back incomplete, the committed file stays as it is.
 */
const DEPLOY = process.argv.includes('--deploy')
const DEPLOY_BUDGET_MS = 180_000
/**
 * `--upload`: the hourly GitHub Actions run (`.github/workflows/snapshot.yml`). Builds the snapshot and
 * puts it in the Blob store, where the site reads it. The workflow runs twice an hour so a run GitHub
 * drops has a second chance; a run that finds a snapshot younger than `FRESH_MIN` does nothing.
 * `--force` builds anyway. Needs BLOB_READ_WRITE_TOKEN. Fails (exit 1) when the snapshot is incomplete.
 */
const UPLOAD = process.argv.includes('--upload')
const FORCE = process.argv.includes('--force')
const FRESH_MIN = 40
/**
 * Vercel's build machines share addresses, so Hyperliquid often answers 429. Failed fetches are not
 * cached and finished ones are, so a retry asks again only for what failed.
 */
const DEPLOY_RETRY_WAITS_MS = [30_000, 60_000]
const RETRY = DEPLOY || UPLOAD
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))

/**
 * The committed file is the fallback for every failed live build, so it must be complete: every
 * section the runtime would fill from it, with the same test for share.
 */
const missingFrom = (s: Snapshot) =>
  [
    s.share?.xyzMarkets == null && 'share.xyzMarkets',
    s.share?.headlineQfexShare == null && 'share.headlineQfexShare',
    !s.share?.xyzVolume && 'share.xyzVolume',
    !s.hours && 'hours',
    !s.hours?.vsXyz && 'hours.vsXyz',
    !s.weekend && 'weekend',
    !s.execution && 'execution',
    !s.funding && 'funding',
    !s.traders && 'traders',
    !s.calendar && 'calendar',
    !s.flows && 'flows',
    !s.premium && 'premium',
  ].filter(Boolean)

/** The file this run would replace, if there is one and it reads. */
const previous = (): Snapshot | null => {
  if (!existsSync(OUT)) return null
  try {
    return asSnapshot(JSON.parse(readFileSync(OUT, 'utf8')))
  } catch {
    return null
  }
}

/** FRED refuses Vercel's hosts. Keep the T-bill yield from the committed file rather than write null. */
const keepTbill = (snap: Snapshot): Snapshot => {
  if (!snap.funding || snap.funding.tbill !== null || !existsSync(OUT)) return snap
  const old = JSON.parse(readFileSync(OUT, 'utf8')) as Snapshot
  return old.funding?.tbill != null ? { ...snap, funding: { ...snap.funding, tbill: old.funding.tbill } } : snap
}

const main = async () => {
  if (DEPLOY && !process.env.VERCEL) {
    console.log('[snapshot] not on Vercel, using the committed data/snapshot.json')
    return
  }
  // The uploaded snapshot is the newest good one, so it is also what this run fills its gaps from.
  let uploaded: Snapshot | null = null
  if (UPLOAD) {
    if (!hasStore()) throw new Error('--upload needs BLOB_READ_WRITE_TOKEN')
    uploaded = await readStoredSnapshot()
    if (uploaded && !FORCE && ageMinutes(uploaded) < FRESH_MIN) {
      console.log(`[snapshot] uploaded snapshot is ${Math.round(ageMinutes(uploaded))} min old, nothing to do`)
      return
    }
  }
  // SNAPSHOT_RUNS=2 builds twice in one process to time a cold and then a warm build.
  const runs = Number(process.env.SNAPSHOT_RUNS) || 1
  let snap = keepTbill(await buildSnapshot(RETRY ? { budgetMs: DEPLOY_BUDGET_MS } : {}))
  for (let i = 1; i < runs; i += 1) {
    console.log(`run ${i} buildSeconds ${lastDiagnostics.buildSeconds}`)
    snap = await buildSnapshot()
  }
  for (const ms of RETRY ? DEPLOY_RETRY_WAITS_MS : []) {
    const gaps = missingFrom(snap)
    if (!gaps.length) break
    console.log(`[snapshot] missing ${gaps.join(', ')}; retrying in ${ms / 1000} s`)
    await wait(ms)
    snap = keepTbill(await buildSnapshot({ budgetMs: DEPLOY_BUDGET_MS }))
  }
  // What this run could not read comes from the file it replaces, dated, so a gap never erases a good fallback.
  const committedFile = previous()
  const old = uploaded && (!committedFile || uploaded.asOf > committedFile.asOf) ? uploaded : committedFile
  if (old) {
    const gaps = missingFrom(snap)
    snap = fillFrom(snap, old)
    if (gaps.length) console.log(`[snapshot] filled from the ${old === uploaded ? 'uploaded snapshot' : 'previous file'}: ${snap.staleSections.join(', ')}`)
  }
  const checked = asSnapshot(snap)
  const missing = missingFrom(checked)
  if (missing.length) {
    console.error(`Refusing to write data/snapshot.json, missing: ${missing.join(', ')} (Hyperliquid rate limit? wait a few minutes and retry)`)
    process.exit(DEPLOY ? 0 : 1)
  }
  const json = JSON.stringify(checked)
  mkdirSync(dirname(OUT), { recursive: true })
  writeFileSync(OUT, json)
  if (UPLOAD) {
    await writeStoredSnapshot(checked)
    console.log('[snapshot] uploaded to the Blob store')
    // Tells the workflow's next step to refresh the site; a run that did nothing skips it.
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, 'uploaded=true\n')
  }

  const o = checked.overview
  const sections = ['share', 'hours', 'weekend', 'execution', 'funding', 'traders', 'calendar', 'flows', 'premium'] as const
  console.log('\n=== snapshot report ===')
  console.log(`file          ${OUT}`)
  console.log(`size          ${(json.length / 1024).toFixed(0)} KB (limit 1536 KB)`)
  console.log(`asOf          ${checked.asOf}   launch ${o.launch}`)
  console.log(`24h volume    ${usd(o.vol24h)}   OI ${usd(o.oi)}   active markets ${o.activeMarkets}`)
  console.log(`cumulative    ${usd(o.cumulativeVolume)}`)
  console.log(`7d / prev     ${usd(o.vol7d)} / ${usd(o.vol7dPrev)}   30d / prev ${usd(o.vol30d)} / ${usd(o.vol30dPrev)}`)
  console.log(`OI 7d/30d ago ${usd(o.oi7dAgo)} / ${usd(o.oi30dAgo)}   turnover30d ${o.turnover30d}`)
  console.log(`fees 30d      ${usd(o.fees30d?.low)} to ${usd(o.fees30d?.high)}   all-time ${usd(o.feesAllTime?.low)} to ${usd(o.feesAllTime?.high)}`)
  console.log(`daily rows ${checked.daily.length}, classDaily ${checked.classDaily.length}, markets ${checked.markets.length}`)
  console.log(`market vol sum ${usd(sum(checked.markets.map((m) => m.vol24h)))}   class vol24h sum ${usd(sum(checked.classes.map((c) => c.vol24h)))}`)
  console.log('classes       ' + checked.classes.map((c) => `${c.class}: ${c.markets} mkts, vol24h ${usd(c.vol24h)}, oi ${usd(c.oi)}`).join(' | '))
  for (const s of sections) {
    const v = checked[s]
    console.log(`section ${s.padEnd(10)} ${v === null ? 'NULL' : 'ok'}`)
  }
  if (checked.weekend) {
    const w = checked.weekend
    console.log(`weekend       n ${w.n}, hit rate ${w.directionHitRate}, corr ${w.correlation}, median error ${w.medianError}`)
  }
  if (checked.hours) {
    console.log('hours         ' + checked.hours.bySession.map((s) => `${s.session} ${(s.share * 100).toFixed(1)}%`).join(', '))
    console.log('closed share  ' + checked.hours.closedShareByClass.map((s) => `${s.class} ${(s.share * 100).toFixed(1)}%`).join(', '))
  }
  if (checked.funding) console.log(`funding       oi-weighted ${checked.funding.oiWeightedApr}%, tbill ${checked.funding.tbill}%, buckets ${checked.funding.buckets.map((b) => b.count).join('/')}`)
  if (checked.execution) console.log(`execution     ${checked.execution.rows.length} rows`)
  if (checked.share) console.log('venues        ' + checked.share.venues.map((v) => `${v.key} oi ${usd(v.rwaOi)} vol ${usd(v.rwaVol24h)}`).join(' | '))
  if (checked.traders) console.log(`traders       ${checked.traders.rows.length} rows, total pnl ${usd(checked.traders.totalPnl)}, profitable ${checked.traders.profitable}`)
  if (checked.calendar) console.log(`calendar      ${checked.calendar.length} events`)
  console.log('diagnostics   ' + JSON.stringify(lastDiagnostics, null, 2))
}

main()
  // A cancelled deploy build can leave sockets open; do not let them hold the build step.
  .then(() => (DEPLOY || UPLOAD) && process.exit(0))
  .catch((err) => {
    console.error(DEPLOY ? '[snapshot] live build failed, using the committed data/snapshot.json:' : '', err)
    process.exit(DEPLOY ? 0 : 1)
  })
