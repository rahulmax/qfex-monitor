import 'server-only'
import { readFileSync } from 'node:fs'
import path from 'node:path'

/**
 * The design page reads its values from the source files at build time, so a token that
 * changes in globals.css or a heatmap step that changes in heatmap.tsx changes here too.
 */

const read = (file: string) => readFileSync(path.join(process.cwd(), file), 'utf8')

const stripComments = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '')

/** Declarations (`--name: value;`) inside the first block that starts with `opener`. */
const declarations = (css: string, opener: string): Map<string, string> => {
  const start = css.indexOf(opener)
  const out = new Map<string, string>()
  if (start < 0) return out
  let depth = 0
  let end = start
  for (let i = css.indexOf('{', start); i < css.length; i += 1) {
    if (css[i] === '{') depth += 1
    if (css[i] === '}') depth -= 1
    if (depth === 0) {
      end = i
      break
    }
  }
  const body = css.slice(css.indexOf('{', start) + 1, end)
  for (const m of body.matchAll(/--([\w-]+)\s*:\s*([^;]+);/g)) out.set(m[1], m[2].replace(/\s+/g, ' ').trim())
  return out
}

const css = stripComments(read('src/app/globals.css'))
const theme = declarations(css, '@theme {')
const root = declarations(css, ':root {')

export const themeValue = (name: string) => theme.get(name) ?? root.get(name) ?? null

/** Resolve `var(--x)` references to a literal value. */
const resolve = (value: string, seen = 0): string => {
  if (seen > 8) return value
  return value.replace(/var\(--([\w-]+)\)/g, (_, name: string) => resolve(themeValue(name) ?? '', seen + 1))
}

export const literal = (name: string) => {
  const v = themeValue(name)
  return v === null ? null : resolve(v)
}

/* ---------- colour maths ---------- */

type Rgb = [number, number, number]

const hslToRgb = (h: number, s: number, l: number): Rgb => {
  const a = s * Math.min(l, 1 - l)
  const f = (n: number) => {
    const k = (n + h / 30) % 12
    return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))
  }
  return [f(0), f(8), f(4)].map((c) => Math.round(c * 255)) as Rgb
}

export const toRgb = (value: string): Rgb | null => {
  const m = value.match(/^hsl\(\s*([\d.]+)\s+([\d.]+)%\s+([\d.]+)%\s*\)$/)
  if (m) return hslToRgb(Number(m[1]), Number(m[2]) / 100, Number(m[3]) / 100)
  const hex = value.match(/^#([\da-f]{6})$/i)
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)) as Rgb
  return null
}

export const toHex = (rgb: Rgb) => `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`

const luminance = (rgb: Rgb) => {
  const [r, g, b] = rgb.map((c) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  })
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

export const contrast = (a: Rgb, b: Rgb) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (hi + 0.05) / (lo + 0.05)
}

/* ---------- colour tokens ---------- */

export type Swatch = {
  /** Token name without the `color-` prefix, e.g. `accent-400`. */
  name: string
  /** What the token points at, when it is a role: `grey-900`. */
  alias: string | null
  /** The CSS colour, resolved. */
  css: string
  hex: string | null
  rgb: Rgb | null
}

const colorNames = [...theme.keys()].filter((k) => k.startsWith('color-') && k !== 'color-*').map((k) => k.slice(6))

const swatch = (name: string): Swatch => {
  const raw = themeValue(`color-${name}`) ?? ''
  const css = resolve(raw)
  const rgb = toRgb(css)
  const ref = raw.match(/^var\(--color-([\w-]+)\)$/)
  return { name, alias: ref ? ref[1] : null, css, hex: rgb ? toHex(rgb) : null, rgb }
}

/** `grey-900`, `accent-400`: a family and a numeric step. */
const stepped = /^([a-z]+)-(\d+)$/

export const ramps = (): { family: string; steps: Swatch[] }[] => {
  const byFamily = new Map<string, Swatch[]>()
  for (const name of colorNames) {
    const m = name.match(stepped)
    // ink-2 to ink-4 are text roles, not a ramp.
    if (!m || m[1] === 'ink') continue
    byFamily.set(m[1], [...(byFamily.get(m[1]) ?? []), swatch(name)])
  }
  return [...byFamily].map(([family, steps]) => ({ family, steps: steps.sort((a, b) => Number(a.name.split('-')[1]) - Number(b.name.split('-')[1])) }))
}

export const roles = (names: string[]) => names.map(swatch)

/** Every colour token that is not a ramp step and not a plain constant. */
export const roleNames = () => colorNames.filter((n) => !stepped.test(n) && !['transparent', 'current', 'black', 'white'].includes(n))

export const colour = (name: string) => swatch(name)

export const CARD = () => swatch('card')

/* ---------- type, radius, shadow, motion ---------- */

export type TypeStep = { name: string; size: number; line: number; tracking: string }

const remPx = (v: string) => (v.endsWith('rem') ? Number(v.slice(0, -3)) * 16 : Number(v.replace('px', '')))

export const typeScale = (): TypeStep[] =>
  [...theme.keys()]
    .filter((k) => /^text-[\w]+$/.test(k) && !k.includes('--'))
    .map((k) => {
      const name = k.slice(5)
      return {
        name,
        size: remPx(theme.get(k)!),
        line: remPx(theme.get(`${k}--line-height`) ?? '0'),
        tracking: theme.get(`${k}--letter-spacing`) ?? '0',
      }
    })
    .sort((a, b) => a.size - b.size)

export const radii = () =>
  [...theme.keys()]
    .filter((k) => /^radius-[\w]+$/.test(k))
    .map((k) => ({ name: k.slice(7), px: remPx(theme.get(k)!) }))
    .sort((a, b) => a.px - b.px)

export const shadows = () => [...theme.keys()].filter((k) => k.startsWith('shadow-') && k !== 'shadow-*').map((k) => ({ name: k.slice(7), value: resolve(theme.get(k)!) }))

export const easings = () =>
  [...theme.keys()].filter((k) => k.startsWith('ease-') && k !== 'ease-*').map((k) => ({ name: k.slice(5), value: theme.get(k)! }))

export const durations = () => [...root.keys()].filter((k) => k.startsWith('dur-')).map((k) => ({ name: k, value: root.get(k)! }))

export const animations = () =>
  [...theme.keys()].filter((k) => k.startsWith('animate-')).map((k) => ({ name: k.slice(8), value: resolve(theme.get(k)!) }))

/* ---------- heatmap ---------- */

/** The viridis steps and the mix toward the card, read from the heatmap's own source. */
export const heatmapScale = () => {
  const src = read('src/components/charts/heatmap.tsx')
  const steps = [...(src.match(/const STEPS = \[([^\]]+)\]/)?.[1] ?? '').matchAll(/'(#[\da-f]{6})'/gi)].map((m) => m[1])
  const mix = src.match(/color-mix\(in oklab, \$\{STEPS\[step\]\} (\d+)%, var\(--color-([\w-]+)\)\)/)
  const into = mix ? swatch(mix[2]) : swatch('card')
  const percent = mix ? Number(mix[1]) : 100
  return { steps, percent, into, mixed: (hex: string) => `color-mix(in oklab, ${hex} ${percent}%, ${into.css})` }
}
