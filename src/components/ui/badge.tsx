import { classes, session as sessionCopy, sessions } from '@/content/copy'
import type { AssetClass, Session } from '@/data/types'
import { cn } from '@/lib/cn'
import { CLASS_DOT } from '@/lib/series'

/** A glyph per session, so the state reads without colour: full, half, ring, dashed ring, bar. */
export function SessionGlyph({ session }: { session: Session }) {
  return (
    <svg viewBox="0 0 10 10" aria-hidden="true" className="size-2.5 shrink-0">
      {session === 'open' ? <circle cx="5" cy="5" r="4" className="fill-accent-400" /> : null}
      {session === 'extended' ? (
        <>
          <circle cx="5" cy="5" r="3.25" fill="none" strokeWidth="1.5" className="stroke-accent-400" />
          <path d="M5 1.75a3.25 3.25 0 0 1 0 6.5z" className="fill-accent-400" />
        </>
      ) : null}
      {session === 'overnight' ? <circle cx="5" cy="5" r="3.25" fill="none" strokeWidth="1.5" className="stroke-peri-400" /> : null}
      {session === 'weekend' ? (
        <circle cx="5" cy="5" r="3.25" fill="none" strokeWidth="1.5" strokeDasharray="2 1.4" className="stroke-grey-400" />
      ) : null}
      {session === 'holiday' ? <rect x="1.5" y="4.25" width="7" height="1.5" rx="0.75" className="fill-grey-400" /> : null}
    </svg>
  )
}

export function SessionBadge({ session, className }: { session: Session | null; className?: string }) {
  // Pre-IPO names trade around the clock with nothing to be open or closed against.
  if (!session) return <span className="text-ink-3 text-xs whitespace-nowrap">{sessionCopy.none}</span>
  return (
    <span title={sessions[session].note} className={cn('text-ink-2 inline-flex items-center gap-2 text-sm whitespace-nowrap', className)}>
      <SessionGlyph session={session} />
      {sessions[session].label}
    </span>
  )
}

export function ClassTag({ cls, short = false, className }: { cls: AssetClass; short?: boolean; className?: string }) {
  return (
    <span className={cn('text-ink-3 inline-flex items-center gap-2 text-xs whitespace-nowrap', className)}>
      <span aria-hidden="true" className={cn('size-2 shrink-0 rounded-full', CLASS_DOT[cls])} />
      {short ? classes[cls].short : classes[cls].label}
    </span>
  )
}
