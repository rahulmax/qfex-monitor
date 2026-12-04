import type { Metadata, Viewport } from 'next'
import { Inter } from 'next/font/google'
import type { ReactNode } from 'react'
import { AppShell } from '@/components/ui/app-shell'
import { site } from '@/content/copy'
import { getSnapshot } from '@/data'
import './globals.css'

/* Inter, variable, with the optical-size axis so large figures get the display cut. */
const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap', axes: ['opsz'] })

const base =
  process.env.NEXT_PUBLIC_SITE_URL ??
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'http://localhost:4030')

export const metadata: Metadata = {
  metadataBase: new URL(base),
  title: { default: site.title, template: site.titleTemplate },
  description: site.description,
  applicationName: site.name,
  openGraph: { title: site.title, description: site.description, siteName: site.name, type: 'website' },
  twitter: { card: 'summary_large_image', title: site.title, description: site.description },
}

export const viewport: Viewport = { themeColor: '#121417', colorScheme: 'dark' }

/** Every page is rebuilt from fresh data at most once an hour. */
export const revalidate = 3600
// A live data build can take 45 s; give the regenerating function room.
export const maxDuration = 120

/**
 * A link to a section (`/#this-week`, `/compare#execution`) arrives while the page's content is still
 * in its hidden streaming slot, so the browser finds nothing to scroll to and gives up. This waits for
 * the target to be laid out and scrolls then, unless the reader has already moved.
 */
const SCROLL_TO_HASH =
  '(function(){var id=decodeURIComponent(location.hash.slice(1));if(!id)return;var n=0;(function f(){var e=document.getElementById(id);if(e&&e.getClientRects().length){if(scrollY<1)e.scrollIntoView();return}if(n++<600)requestAnimationFrame(f)})()})()'

export default async function RootLayout({ children }: { children: ReactNode }) {
  const snapshot = await getSnapshot()
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <script dangerouslySetInnerHTML={{ __html: SCROLL_TO_HASH }} />
        {/* Charts wait for a script before drawing in. Without scripts, show them at once. */}
        <noscript>
          <style>{`[data-draw] * { opacity: 1 !important; clip-path: none !important; transform: none !important; }`}</style>
        </noscript>
        <AppShell asOf={snapshot.asOf}>{children}</AppShell>
      </body>
    </html>
  )
}
