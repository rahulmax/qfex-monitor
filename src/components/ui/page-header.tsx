import type { ReactNode } from 'react'
import { common } from '@/content/copy'
import type { Snapshot } from '@/data/types'
import { dateLong, timeUtc } from '@/lib/format'
import { AsOf } from './as-of'

/**
 * Which of these sections came from an earlier snapshot, as one sentence per date, or null. A page
 * passes the sections it shows, so a reader is told when part of it is older than its "as of" time.
 */
export function staleNote(snapshot: Snapshot, sections: string[]): string | null {
  const t = common.stale
  const byDate = new Map<string, string[]>()
  for (const name of sections) {
    if (!snapshot.staleSections.includes(name)) continue
    const at = snapshot.staleAsOf?.[name] ?? null
    const key = at ?? ''
    byDate.set(key, [...(byDate.get(key) ?? []), name])
  }
  if (!byDate.size) return null
  const list = (xs: string[]) => (xs.length < 2 ? xs[0] : `${xs.slice(0, -1).join(', ')} ${t.and} ${xs[xs.length - 1]}`)
  return [...byDate]
    .map(([at, names]) => {
      const labels = names.map((n, k) => {
        const label = t.sections[n] ?? n
        return k === 0 ? label : label.charAt(0).toLowerCase() + label.slice(1)
      })
      const n = names.length === 1 ? 'one' : 'many'
      return t.line
        .replace('{sections}', list(labels))
        .replace('{verb}', t.verb[n])
        .replace('{date}', at ? `${dateLong(at)}, ${timeUtc(at)}` : t.earlier)
        .replace('{pronoun}', t.pronoun[n])
    })
    .join(' ')
}

type PageHeaderProps = {
  title: string
  description: string
  /** When the data was read. Leave out on a live page, which shows the feed's status in `actions`. */
  asOf?: string
  /** Page-level controls, e.g. the range selector. */
  actions?: ReactNode
  /** A line under the description, e.g. the window measured. */
  meta?: ReactNode
  /** From `staleNote`: parts of the page older than `asOf`. */
  stale?: string | null
}

export function PageHeader({ title, description, asOf, actions, meta, stale }: PageHeaderProps) {
  return (
    <header className="enter mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between lg:mb-8">
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="text-xl text-ink font-semibold">{title}</h1>
        <p className="text-ink-2 text-md max-w-xl">{description}</p>
        {meta ? <p className="text-ink-3 text-sm">{meta}</p> : null}
        {stale ? <p className="text-ink-2 max-w-xl text-sm">{stale}</p> : null}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3 xl:justify-end">
        {asOf ? <AsOf at={asOf} className="whitespace-nowrap" /> : null}
        {actions}
      </div>
    </header>
  )
}
