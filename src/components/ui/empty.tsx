import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { empty } from '@/content/copy'
import { cn } from '@/lib/cn'
import { Pictogram, statePictograms } from './pictogram'

/*
 * One family for everything that is not data: nothing here, nothing matches,
 * a source that did not answer, a page that failed, a page that does not exist.
 * Same anatomy each time: a pictogram, a short title, one sentence that says what
 * happened and what to do, and an action when there is one. Loading is the
 * wordless member of the family and lives in skeleton.tsx. Rules: docs/DESIGN.md.
 */
const KINDS = {
  /** A section the snapshot does not carry: its source failed on the last update. */
  unavailable: empty.section,
  /** A list, table or range with nothing in it. Nothing is wrong. */
  none: empty.chart,
  /** A search or filter that matches nothing. */
  search: empty.table,
  /** The page failed to render. */
  error: empty.error,
  /** No page at this address. */
  notFound: empty.notFound,
} as const satisfies Record<keyof typeof statePictograms, { title: string; body: string }>

export type EmptyKind = keyof typeof KINDS

type EmptyProps = {
  /** Which state this is. Sets the pictogram and the default wording. */
  kind?: EmptyKind
  title?: string
  body?: string
  /** One button or link. Leave out when there is nothing the reader can do. */
  action?: ReactNode
  /** `page` when the state is the whole page: more room, a larger mark, and the title is the page's `h1`. */
  size?: 'card' | 'page'
  className?: string
}

/** Shown in place of content. Says what happened and what the reader can do. */
export function Empty({ kind = 'unavailable', title, body, action, size = 'card', className }: EmptyProps) {
  const preset = KINDS[kind]
  const page = size === 'page'
  const Title = page ? 'h1' : 'p'
  return (
    <div
      className={cn(
        'flex flex-1 flex-col items-center justify-center px-4 text-center',
        page ? 'gap-6 py-20 sm:py-28' : 'gap-4 py-10',
        className,
      )}
    >
      <Pictogram icon={statePictograms[kind]} size={page ? 'xl' : 'lg'} />
      <div className="flex flex-col gap-1">
        <Title className={cn('text-ink text-balance', page ? 'text-lg font-semibold' : 'text-base font-medium')}>{title ?? preset.title}</Title>
        <p className={cn('text-ink-3 mx-auto text-sm text-pretty', page ? 'max-w-sm' : 'max-w-xs')}>{body ?? preset.body}</p>
      </div>
      {action}
    </div>
  )
}

const BUTTON =
  'surface-raised pressable hit text-ink hover:text-grey-50 inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors duration-150'

/** The action of a state, as a button. */
export function Button({ children, className, type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type={type} className={cn(BUTTON, className)} {...rest}>
      {children}
    </button>
  )
}

/** The same shape for a link, e.g. `<Link className={buttonClass}>`. */
export const buttonClass = BUTTON
