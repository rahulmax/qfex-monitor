import type { CSSProperties, ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { unbroken } from '@/lib/format'

type SectionHeadProps = {
  title: string
  /** One line of context under the title. */
  note?: ReactNode
  /** Controls that drive every card in the section, e.g. the range selector. */
  actions?: ReactNode
  i?: number
  /** An anchor for links from other pages. */
  id?: string
  className?: string
}

/**
 * A heading for a group of cards inside the page grid. A control placed here
 * drives the cards under it and nothing above it, so its reach is never a guess.
 */
export function SectionHead({ title, note, actions, i = 0, id, className }: SectionHeadProps) {
  return (
    <div
      id={id}
      style={{ '--i': i } as CSSProperties}
      className={cn('enter flex scroll-mt-20 flex-wrap items-end justify-between gap-x-6 gap-y-3 pt-4 md:col-span-12', className)}
    >
      <div className="flex min-w-0 flex-1 basis-64 flex-col gap-1">
        <h2 className="text-lg text-ink font-semibold">{title}</h2>
        {note ? <p className="text-ink-3 max-w-3xl text-sm text-pretty">{unbroken(note)}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div> : null}
    </div>
  )
}
