import Link from 'next/link'
import { design, site } from '@/content/copy'

export function Footer() {
  return (
    <footer className="text-ink-3 mt-16 flex flex-col gap-6 pb-12 text-sm md:flex-row md:items-start md:justify-between">
      <div className="flex max-w-md flex-col gap-2">
        <p className="text-ink-2 font-medium">{site.disclaimer}</p>
        <p>{site.notAdvice}</p>
        <Link
          href="/method"
          className="hit text-ink-2 hover:text-ink decoration-accent-400 w-fit underline decoration-2 underline-offset-4 transition-colors duration-150"
        >
          {site.methodLink}
        </Link>
        <Link
          href="/design"
          className="hit text-ink-3 hover:text-ink w-fit transition-colors duration-150"
        >
          {design.link}
        </Link>
      </div>
      <div className="flex flex-col gap-2">
        <p className="label-caps">{site.sourcesLabel}</p>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 md:max-w-xs pointer-coarse:gap-y-0">
          {site.sources.map((source) => (
            <li key={source.name}>
              <a
                href={source.href}
                target="_blank"
                rel="noreferrer"
                className="text-ink-2 hover:text-ink transition-colors duration-150 pointer-coarse:inline-flex pointer-coarse:h-11 pointer-coarse:items-center"
              >
                {source.name}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}
