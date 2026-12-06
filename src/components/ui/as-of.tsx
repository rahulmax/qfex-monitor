'use client'

import { useEffect, useState } from 'react'
import { common } from '@/content/copy'
import { cn } from '@/lib/cn'
import { ago, asOf } from '@/lib/format'

/** The time the data was read, in UTC, with a live "x min ago" once the page is interactive. */
export function AsOf({
  at,
  className,
  stacked = false,
  small = false,
}: {
  at: string
  className?: string
  stacked?: boolean
  /** 10px, for the sidebar foot. */
  small?: boolean
}) {
  const [rel, setRel] = useState<string | null>(null)

  useEffect(() => {
    const tick = () => setRel(ago(at))
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [at])

  return (
    <p className={cn('text-ink-3 flex', small ? 'text-2xs' : 'text-xs', stacked ? 'flex-col gap-0.5' : 'items-center gap-2', className)}>
      <span className="flex items-center gap-2">
        <span aria-hidden="true" className="relative flex size-1.5">
          <span className="bg-accent-400 size-1.5 rounded-full" />
        </span>
        <span>
          {common.asOf}{' '}
          <time dateTime={at} className="num text-ink-2">
            {asOf(at)}
          </time>
        </span>
      </span>
      {rel ? (
        <span className={cn('num animate-fade', stacked && 'pl-3.5')}>
          {stacked ? null : <span aria-hidden="true">· </span>}
          {common.updated.replace('{ago}', rel)}
        </span>
      ) : null}
    </p>
  )
}

/**
 * The data time as a small panel, for the foot of the sidebar: a live dot and how long ago on one
 * line, the exact time under it.
 */
export function AsOfPanel({ at, className }: { at: string; className?: string }) {
  const [rel, setRel] = useState<string | null>(null)

  useEffect(() => {
    const tick = () => setRel(ago(at))
    tick()
    const id = setInterval(tick, 60_000)
    return () => clearInterval(id)
  }, [at])

  return (
    <div className={cn('border-line flex flex-col gap-1 rounded-xl border bg-white/[0.02] px-3 py-2.5', className)}>
      <p className="flex items-center justify-between gap-2 text-xs">
        <span className="text-ink-2 flex items-center gap-2 font-medium">
          <span aria-hidden="true" className="bg-accent-400 size-1.5 rounded-full" />
          {common.snapshot}
        </span>
        {rel ? <span className="num text-ink-3 animate-fade">{rel}</span> : null}
      </p>
      <p className="text-ink-4 text-2xs">
        {common.asOf}{' '}
        <time dateTime={at} className="num text-ink-3">
          {asOf(at)}
        </time>
      </p>
    </div>
  )
}
