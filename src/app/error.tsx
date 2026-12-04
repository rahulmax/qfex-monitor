'use client'

import { useEffect } from 'react'
import { empty } from '@/content/copy'
import { Button, Empty } from '@/components/ui/empty'

export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div role="alert" className="surface-card enter mt-2">
      <Empty kind="error" size="page" action={<Button onClick={reset}>{empty.error.action}</Button>} />
    </div>
  )
}
