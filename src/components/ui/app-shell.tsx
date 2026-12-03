import Link from 'next/link'
import type { ReactNode } from 'react'
import { site } from '@/content/copy'
import { AsOf } from './as-of'
import { Brand } from './brand'
import { Footer } from './footer'
import { MobileNav, NavList } from './nav'
import { Providers } from './providers'

/** Sidebar on large screens, top bar and sheet below that. The content column caps at 80rem. */
export function AppShell({ asOf, children }: { asOf: string; children: ReactNode }) {
  return (
    <Providers>
      <a
        href="#content"
        className="bg-accent-400 text-accent-900 sr-only z-50 rounded-lg px-4 py-2 font-medium focus:not-sr-only focus:fixed focus:top-3 focus:left-3"
      >
        {site.skipToContent}
      </a>
      <MobileNav />
      <div className="lg:flex">
        <aside className="bg-sunken hidden w-60 shrink-0 lg:block">
          <div className="sticky top-0 flex h-dvh flex-col gap-8 overflow-y-auto px-3 py-6">
            <Link href="/" className="pressable flex h-9 w-fit items-center rounded-md px-3">
              <Brand />
            </Link>
            <NavList />
            <div className="mt-auto flex flex-col gap-3 px-3">
              <AsOf at={asOf} stacked />
              <p className="text-ink-3 text-xs">{site.disclaimer}</p>
            </div>
          </div>
        </aside>
        <main id="content" className="mx-auto w-full max-w-7xl min-w-0 px-4 pt-4 sm:px-6 lg:px-8 lg:pt-10">
          {children}
          <Footer />
        </main>
      </div>
    </Providers>
  )
}
