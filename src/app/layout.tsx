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

/**
 * Charts hide their marks until they draw in, and that waits on the page's scripts. `data-js` says the
 * wait is on. If the page has not started within a few seconds (a script that failed to load, a crash
 * on start), the flag comes off and the charts show as they were sent. With scripts off it is never set.
 */
const START_WAIT_MS = 8000
const WAIT_FOR_SCRIPTS = `(function(r){r.dataset.js='';setTimeout(function(){if(!('live' in r.dataset))delete r.dataset.js},${START_WAIT_MS})})(document.documentElement)`

/**
 * The engraving of a card's pictogram (`engraved` in globals.css), defined once for every page.
 * Lengths are screen pixels. Three slivers are cut from the line's own shape and coloured:
 * the upper wall of the cut, in shadow, inside the line along its top edges;
 * the lower wall, lit, inside the line along its bottom edges;
 * the lip of the card's surface, lit, one pixel under the line.
 */
const ENGRAVE_FILTER = (
  <svg aria-hidden="true" width="0" height="0" className="absolute">
    <defs>
      <filter id="engrave" x="-15%" y="-15%" width="130%" height="130%" colorInterpolationFilters="sRGB">
        <feOffset in="SourceAlpha" dy={1} result="below" />
        <feComposite in="below" in2="SourceAlpha" operator="out" result="lip-shape" />
        <feFlood className="[flood-color:var(--engrave-light)]" />
        <feComposite in2="lip-shape" operator="in" result="lip" />

        <feOffset in="SourceAlpha" dy={0.6} />
        <feGaussianBlur stdDeviation={0.35} result="lowered" />
        <feComposite in="SourceAlpha" in2="lowered" operator="out" result="shade-shape" />
        <feFlood className="[flood-color:var(--engrave-shade)]" />
        <feComposite in2="shade-shape" operator="in" result="shade" />

        <feOffset in="SourceAlpha" dy={-0.6} />
        <feGaussianBlur stdDeviation={0.35} result="raised" />
        <feComposite in="SourceAlpha" in2="raised" operator="out" result="glint-shape" />
        <feFlood className="[flood-color:var(--engrave-glint)]" />
        <feComposite in2="glint-shape" operator="in" result="glint" />

        <feMerge>
          <feMergeNode in="lip" />
          <feMergeNode in="SourceGraphic" />
          <feMergeNode in="shade" />
          <feMergeNode in="glint" />
        </feMerge>
      </filter>
    </defs>
  </svg>
)

export default async function RootLayout({ children }: { children: ReactNode }) {
  const snapshot = await getSnapshot()
  return (
    // The scripts below set flags on the root element before React starts.
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body>
        <script dangerouslySetInnerHTML={{ __html: WAIT_FOR_SCRIPTS }} />
        <script dangerouslySetInnerHTML={{ __html: SCROLL_TO_HASH }} />
        {ENGRAVE_FILTER}
        <AppShell asOf={snapshot.asOf}>{children}</AppShell>
      </body>
    </html>
  )
}
