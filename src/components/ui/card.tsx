import { Info } from 'lucide-react'
import Link from 'next/link'
import type { CSSProperties, ReactNode } from 'react'
import { common } from '@/content/copy'
import { cn } from '@/lib/cn'
import { unbroken } from '@/lib/format'

type CardProps = {
  title?: string
  lede?: ReactNode
  /** Small unit label above the plot, e.g. "Unit: $M". */
  unit?: string
  /** Controls on the right of the header. */
  actions?: ReactNode
  /**
   * A quiet mark in the top right corner: `<Pictogram icon={cardPictograms.calendar} />`. Decoration only.
   * It is 32px and centred on the title line, so only the title makes room for it and the lede keeps its full width.
   */
  pictogram?: ReactNode
  /** Legend or summary figures between the header and the body. */
  summary?: ReactNode
  footnote?: ReactNode
  /** Position in the page's entrance stagger. */
  i?: number
  className?: string
  bodyClassName?: string
  flush?: boolean
  /** The lead tile of a page: a soft wash of the accent behind its figure, and one elevation step under the pointer. */
  hero?: boolean
  children?: ReactNode
  as?: 'section' | 'article' | 'div'
  /** The card sits under a section heading, so its title is one level down. */
  nested?: boolean
  id?: string
  /** Key of the card's entry on the Method page. Adds an ⓘ after the title that links to it. */
  method?: string
}

/** A panel. One step lighter than the page, lit from above. */
export function Card({
  title,
  lede,
  unit,
  actions,
  pictogram,
  summary,
  footnote,
  i = 0,
  className,
  bodyClassName,
  flush = false,
  hero = false,
  children,
  as: Tag = 'section',
  nested = false,
  id,
  method,
}: CardProps) {
  const Title = nested ? 'h3' : 'h2'
  const headingId = id ? `${id}-title` : undefined
  return (
    <Tag
      id={id}
      aria-labelledby={title && headingId ? headingId : undefined}
      style={{ '--i': i } as CSSProperties}
      className={cn(hero ? 'surface-hero lift' : 'surface-card', 'enter flex min-w-0 flex-col', pictogram && 'relative', !flush && 'p-4 sm:p-6', className)}
    >
      {/* The mark's ink sits in the corner of the content: as far from the top edge as from the right, by the card's own padding. */}
      {pictogram ? <span className="absolute top-4 right-4 sm:top-6 sm:right-6">{pictogram}</span> : null}
      {title || actions ? (
        <header
          className={cn(
            'flex flex-wrap items-start justify-between gap-x-6 gap-y-3',
            flush && 'p-4 pb-0 sm:p-6 sm:pb-0',
            // A header with something on its right keeps all of it clear of the mark.
            pictogram && actions && (flush ? 'pr-16 sm:pr-18' : 'pr-12'),
          )}
        >
          <div className="min-w-0 flex-1 basis-48">
            {/*
              Room for the mark: 48px of the title's line and, under it, of the lede's first line. It is a float,
              so text gives way only where it would reach the mark; a lede that ends short of it keeps its lines.
            */}
            {pictogram && !actions ? <span aria-hidden="true" className={cn('float-right w-12', lede ? 'h-9' : 'h-6')} /> : null}
            {title ? (
              <Title id={headingId} className="text-md text-ink font-semibold">
                {title}
                {method ? <MethodLink to={method} title={title} /> : null}
              </Title>
            ) : null}
            {lede ? <p className={cn('text-ink-3 max-w-md text-sm text-pretty', title && 'mt-1')}>{unbroken(lede)}</p> : null}
          </div>
          {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
        </header>
      ) : null}
      {summary ? <div className={cn('mt-4', flush && 'px-4 sm:px-6')}>{summary}</div> : null}
      {unit ? <p className={cn('text-ink-3 num mt-6 mb-2 text-xs', flush && 'px-4 sm:px-6')}>{unit}</p> : null}
      <div className={cn('flex min-w-0 flex-1 flex-col', !unit && (title || summary) ? 'mt-6' : null, bodyClassName)}>
        {children}
      </div>
      {footnote ? (
        <p className={cn('text-ink-3 mt-4 max-w-2xl text-xs text-pretty', flush && 'px-4 pb-4 sm:px-6 sm:pb-6')}>{unbroken(footnote)}</p>
      ) : null}
    </Tag>
  )
}

/** The 12-column page grid. Gaps come from the spacing scale: 16px, then 24px on wide screens. */
export function Grid({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('grid grid-cols-1 gap-4 md:grid-cols-12 xl:gap-6', className)}>{children}</div>
}

/** The ⓘ after a card title: the card's definition on the Method page. Sits on the title's last line. */
export function MethodLink({ to, title }: { to: string; title: string }) {
  return (
    <Link
      href={`/method#${to}`}
      aria-label={common.method.replace('{title}', title)}
      title={common.method.replace('{title}', title)}
      className="hit text-ink-3 hover:text-ink ml-1.5 inline-flex translate-y-0.5 rounded-sm align-baseline transition-colors duration-150"
    >
      <Info aria-hidden="true" className="size-3.5" />
    </Link>
  )
}
