import type { ReactNode } from 'react'
import { AsOf } from './as-of'

type PageHeaderProps = {
  title: string
  description: string
  asOf: string
  /** Page-level controls, e.g. the range selector. */
  actions?: ReactNode
  /** A line under the description, e.g. the window measured. */
  meta?: ReactNode
}

export function PageHeader({ title, description, asOf, actions, meta }: PageHeaderProps) {
  return (
    <header className="enter mb-6 flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between lg:mb-8">
      <div className="flex min-w-0 flex-col gap-2">
        <h1 className="text-xl text-ink font-semibold">{title}</h1>
        <p className="text-ink-2 text-md max-w-xl">{description}</p>
        {meta ? <p className="text-ink-3 text-sm">{meta}</p> : null}
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-3 xl:justify-end">
        <AsOf at={asOf} className="whitespace-nowrap" />
        {actions}
      </div>
    </header>
  )
}
