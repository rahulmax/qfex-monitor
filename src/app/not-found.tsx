import type { Metadata } from 'next'
import Link from 'next/link'
import { empty } from '@/content/copy'
import { Empty } from '@/components/ui/empty'

export const metadata: Metadata = { title: empty.notFound.title }

export default function NotFound() {
  return (
    <div className="surface-card enter mt-2">
      <Empty
        titleAs="h1"
        title={empty.notFound.title}
        body={empty.notFound.body}
        className="py-24"
        action={
          <Link
            href="/"
            className="surface-raised pressable text-ink hover:text-grey-50 inline-flex h-9 items-center rounded-lg px-4 text-sm font-medium transition-colors duration-150"
          >
            {empty.notFound.action}
          </Link>
        }
      />
    </div>
  )
}
