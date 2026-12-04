'use client'

import { useState, useSyncExternalStore } from 'react'
import { design as t } from '@/content/design'
import { Card } from '@/components/ui/card'
import { Button } from '@/components/ui/empty'
import { Chips } from '@/components/ui/controls'

const QUERY = '(prefers-reduced-motion: reduce)'
const subscribe = (cb: () => void) => {
  const m = window.matchMedia(QUERY)
  m.addEventListener('change', cb)
  return () => m.removeEventListener('change', cb)
}
const useReducedMotion = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(QUERY).matches,
    () => false,
  )

type Ease = { name: string; value: string }

/** A block that travels along a track with the chosen curve. Jumps instead when the reader has asked for reduced motion. */
export function MotionDemo({ easings, className }: { easings: Ease[]; className?: string }) {
  const [curve, setCurve] = useState(easings[0]?.name ?? '')
  const [moved, setMoved] = useState(false)
  const reduced = useReducedMotion()
  const ease = easings.find((e) => e.name === curve)?.value ?? 'ease'

  return (
    <Card title={t.motion.demo.title} lede={t.motion.demo.lede} i={2} className={className}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <Chips label={t.motion.demo.curve} options={easings.map((e) => ({ value: e.name, label: e.name }))} value={curve} onChange={setCurve} />
        <Button onClick={() => setMoved((m) => !m)}>{moved ? t.motion.demo.reset : t.motion.demo.play}</Button>
      </div>
      <div className="surface-well mt-6 h-14 rounded-lg p-2">
        <div className="relative h-full">
          <span
            aria-hidden="true"
            className="bg-accent-400 absolute top-0 left-0 block h-full w-10 rounded-md"
            style={{
              left: moved ? 'calc(100% - 2.5rem)' : 0,
              transition: reduced ? 'none' : `left 600ms ${ease}`,
            }}
          />
        </div>
      </div>
      <p className="text-ink-3 mt-3 text-xs" role="status">
        {reduced ? t.motion.demo.reduced : t.motion.demo.full}
      </p>
    </Card>
  )
}
