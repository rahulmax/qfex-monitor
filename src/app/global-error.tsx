'use client'

import { Inter } from 'next/font/google'
import { useEffect } from 'react'
import { empty, site } from '@/content/copy'
import { Button, Empty } from '@/components/ui/empty'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter', display: 'swap', axes: ['opsz'] })

/**
 * Shown when the root layout itself fails, which `error.tsx` cannot catch.
 * It stands in for the layout, so it brings its own document, font and styles.
 */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang="en" className={inter.variable}>
      <body>
        <title>{site.titleTemplate.replace('%s', empty.error.title)}</title>
        <main role="alert" className="surface-card mx-auto my-4 w-[calc(100%-2rem)] max-w-3xl sm:my-12">
          <Empty
            titleAs="h1"
            title={empty.error.title}
            body={empty.error.body}
            className="py-24"
            action={<Button onClick={reset}>{empty.error.action}</Button>}
          />
        </main>
      </body>
    </html>
  )
}
