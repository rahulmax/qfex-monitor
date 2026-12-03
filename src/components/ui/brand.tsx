import { cn } from '@/lib/cn'
import { site } from '@/content/copy'

/** The mark: a three-quarter ring with a live dot. A gauge, and a clock that never closes. */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={cn('size-6', className)}>
      <circle cx="12" cy="12" r="8.5" className="stroke-grey-700" strokeWidth="2.5" />
      <path
        d="M12 3.5a8.5 8.5 0 1 1-8.5 8.5"
        className="stroke-accent-400"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cx="12" cy="12" r="2.25" className="fill-accent-400" />
    </svg>
  )
}

export function Brand({ className }: { className?: string }) {
  return (
    <span className={cn('flex items-center gap-2', className)}>
      <BrandMark />
      <span className="text-md text-ink font-semibold">
        QFEX <span className="text-ink-3 font-medium">Monitor</span>
      </span>
      <span className="sr-only">{site.tagline}</span>
    </span>
  )
}
