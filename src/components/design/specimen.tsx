import type { ReactNode } from 'react'
import { design as t } from '@/content/design'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/card'

/** A swatch tile: the colour, its token and its value. */
export function Swatch({ name, css, hex, note }: { name: string; css: string; hex: string | null; note?: string }) {
  return (
    <li className="flex min-w-0 flex-col gap-1.5">
      <span
        aria-hidden="true"
        className="block h-14 rounded-lg"
        style={{ background: css, boxShadow: 'inset 0 0 0 1px hsl(210 30% 96% / 0.1)' }}
      />
      <span className="text-ink-2 truncate text-xs font-medium">{name}</span>
      <span className="num text-ink-3 truncate text-xs">{hex ?? css}</span>
      {note ? <span className="text-ink-3 text-xs">{note}</span> : null}
    </li>
  )
}

export function SwatchGrid({ children, className }: { children: ReactNode; className?: string }) {
  return <ul className={cn('grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-x-3 gap-y-5', className)}>{children}</ul>
}

/** A dark stage for things that need to sit on the page surface, such as cards and shadows. */
export function Stage({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('bg-page min-w-0 rounded-xl p-4 sm:p-6', className)}>{children}</div>
}

/** One component: its name, what it is for, a live example, and its import path. */
export function Specimen({
  id,
  children,
  className,
  stage = false,
}: {
  id: keyof typeof t.components.items
  children: ReactNode
  className?: string
  stage?: boolean
}) {
  const entry = t.components.items[id]
  return (
    <Card title={entry.name} lede={entry.purpose} nested className={className}>
      {stage ? <Stage>{children}</Stage> : <div className="min-w-0">{children}</div>}
      <p className="label-caps text-ink-3 mt-6 mb-2">{t.components.import}</p>
      <pre className="surface-well text-ink-2 rounded-lg p-3 text-xs leading-5 break-words whitespace-pre-wrap">{entry.path}</pre>
    </Card>
  )
}
