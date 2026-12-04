export const round = (n: number, dp = 0) => {
  const k = 10 ** dp
  return Math.round(n * k) / k
}

/** Round to a number of significant digits (prices span many magnitudes). */
export const sig = (n: number, digits = 6) => (n === 0 || !Number.isFinite(n) ? n : Number(n.toPrecision(digits)))

export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0)

export const median = (xs: number[]): number | null => {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const mid = Math.floor(s.length / 2)
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

export const pearson = (xs: number[], ys: number[]): number | null => {
  const n = xs.length
  if (n < 3) return null
  const mx = sum(xs) / n
  const my = sum(ys) / n
  let sxy = 0
  let sxx = 0
  let syy = 0
  for (let i = 0; i < n; i += 1) {
    sxy += (xs[i] - mx) * (ys[i] - my)
    sxx += (xs[i] - mx) ** 2
    syy += (ys[i] - my) ** 2
  }
  return sxx > 0 && syy > 0 ? sxy / Math.sqrt(sxx * syy) : null
}
