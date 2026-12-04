import type { Metadata } from 'next'
import Link from 'next/link'
import { empty } from '@/content/copy'
import { Empty, buttonClass } from '@/components/ui/empty'

export const metadata: Metadata = { title: empty.notFound.title }

export default function NotFound() {
  return (
    <div className="surface-card enter mt-2">
      <Empty
        kind="notFound"
        size="page"
        action={
          <Link href="/" className={buttonClass}>
            {empty.notFound.action}
          </Link>
        }
      />
    </div>
  )
}
