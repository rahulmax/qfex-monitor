import { ArrowUpRight, Globe } from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { nav, site } from '@/content/copy'
import { cn } from '@/lib/cn'
import { AsOf } from './as-of'
import { Brand } from './brand'

/* Lucide has no brand marks; these two are the services' own glyphs, drawn at Lucide's 24px box. */
function XMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M17.75 3h3.07l-6.7 7.66L22 21h-6.17l-4.83-6.32L5.47 21H2.4l7.17-8.2L2 3h6.33l4.37 5.78L17.75 3Zm-1.08 16.18h1.7L7.4 4.73H5.58l11.09 14.45Z" />
    </svg>
  )
}

function GitHubMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
      <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.6.07-.6 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.58 9.58 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.75c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
    </svg>
  )
}

const AUTHOR_ICON: Record<string, (p: { className?: string }) => ReactNode> = {
  site: ({ className }) => <Globe aria-hidden="true" className={className} />,
  x: XMark,
  github: GitHubMark,
}

const LINK = 'hit text-ink-3 hover:text-ink w-fit transition-colors duration-150 pointer-coarse:inline-flex pointer-coarse:h-11 pointer-coarse:items-center'

function Column({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <p className="label-caps text-ink-4">{label}</p>
      <ul className="flex flex-col gap-2 text-sm pointer-coarse:gap-0">{children}</ul>
    </div>
  )
}

function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener" className={cn(LINK, 'group inline-flex items-center gap-1')}>
      {children}
      <ArrowUpRight aria-hidden="true" className="text-ink-4 group-hover:text-ink-3 size-3 transition-colors duration-150" />
    </a>
  )
}

/**
 * The site's footer: what it is and that it is independent, every page, the reference pages and
 * sources, then the fine print and who built it.
 */
export function Footer({ asOf }: { asOf?: string }) {
  const pages = nav.groups.find((g) => g.key === 'top')?.items ?? []
  return (
    <footer className="border-line mt-20 border-t pt-10 pb-10 text-sm">
      <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3 lg:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
        <div className="col-span-2 flex max-w-sm flex-col gap-4 sm:col-span-3 lg:col-span-1">
          <Link href="/" className="pressable -mx-1 w-fit rounded-md px-1">
            <Brand />
          </Link>
          <p className="text-ink-3 text-pretty">{site.footer.about}</p>
          <p className="text-ink-2 font-medium">{site.disclaimer}</p>
          {asOf ? <AsOf at={asOf} /> : null}
        </div>

        <Column label={site.footer.pagesLabel}>
          {pages.map((item) => (
            <li key={item.key}>
              <Link href={item.href} className={LINK}>
                {item.label}
              </Link>
            </li>
          ))}
        </Column>

        <Column label={site.footer.referenceLabel}>
          <li>
            <Link href="/method" className={LINK}>
              {site.footer.methodLink}
            </Link>
          </li>
          <li>
            <Link href="/design" className={LINK}>
              {site.designLink}
            </Link>
          </li>
          <li>
            <External href={site.exchange.href}>{site.footer.exchangeLink}</External>
          </li>
        </Column>

        <Column label={site.sourcesLabel} className="col-span-2 sm:col-span-1">
          {site.sources.map((source) => (
            <li key={source.name}>
              <External href={source.href}>{source.name}</External>
            </li>
          ))}
        </Column>
      </div>

      <div className="border-line text-ink-4 mt-10 flex flex-col gap-4 border-t pt-6 text-xs sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-xl">{site.notAdvice}</p>
        <div className="flex items-center gap-3">
          <span>
            {site.builtBy.label}{' '}
            <a href={site.builtBy.href} target="_blank" rel="noopener" className="text-ink-2 hover:text-ink transition-colors duration-150">
              {site.builtBy.name}
            </a>
          </span>
          <ul className="flex items-center gap-1">
            {site.author.map((a) => {
              const Icon = AUTHOR_ICON[a.key]
              return (
                <li key={a.key}>
                  <a
                    href={a.href}
                    target="_blank"
                    rel="me noopener"
                    aria-label={a.label}
                    title={a.label}
                    className="pressable text-ink-3 hover:text-ink hover:bg-grey-750 flex size-8 items-center justify-center rounded-lg transition-colors duration-150 pointer-coarse:size-11"
                  >
                    <Icon className="size-4" />
                  </a>
                </li>
              )
            })}
          </ul>
        </div>
      </div>
    </footer>
  )
}
