'use client'

import { useEffect, useLayoutEffect, useRef, type CSSProperties } from 'react'

const DURATION_MS = 600
/** Quartic ease-out: most of the distance in the first third, then a long settle. */
const ease = (t: number) => 1 - (1 - t) ** 4

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect

/** "$519M" is "$", 519, "M". Null when there is no number to count. */
function parse(value: string) {
  const m = value.match(/^(\D*)(\d[\d,]*(?:\.\d+)?)(.*)$/)
  if (!m) return null
  const digits = m[2].replace(/,/g, '')
  const end = Number(digits)
  if (!Number.isFinite(end) || end === 0) return null
  const decimals = digits.split('.')[1]?.length ?? 0
  const grouped = m[2].includes(',')
  const show = (n: number) =>
    grouped ? n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }) : n.toFixed(decimals)
  return { end, text: (n: number) => `${m[1]}${show(n)}${m[3]}` }
}

/**
 * A lead figure that counts up from zero, once, on the first page a visitor
 * loads. The server renders the final value, so the number is right without
 * scripts and for screen readers. The count only starts if the figure is still
 * fading in when the script arrives; if it is already on screen it is left
 * alone, so a number never jumps back to zero. No count under reduced motion.
 */
export function CountUp({ value, i = 0 }: { value: string; i?: number }) {
  const ref = useRef<HTMLSpanElement>(null)

  useIsoLayoutEffect(() => {
    const el = ref.current
    const node = el?.firstChild
    if (!el || !node) return
    if ('loaded' in document.documentElement.dataset) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const parts = parse(value)
    if (!parts) return
    const arriving = el.getAnimations().some((a) => {
      const progress = a.effect?.getComputedTiming().progress
      return a.playState === 'running' && progress != null && progress < 0.5
    })
    if (!arriving) return

    const start = performance.now()
    let frame = 0
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS)
      // Write to the text node React owns, so a later change of value still lands.
      node.nodeValue = t < 1 ? parts.text(parts.end * ease(t)) : value
      if (t < 1) frame = requestAnimationFrame(step)
    }
    step(start)
    frame = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(frame)
      node.nodeValue = value
    }
  }, [value])

  return (
    <>
      <span className="sr-only">{value}</span>
      <span ref={ref} aria-hidden="true" style={{ '--i': i } as CSSProperties} className="count-in">
        {value}
      </span>
    </>
  )
}
