import { getText } from './http'

/** Latest 3-month US Treasury bill yield, percent. Blank holiday cells are skipped. */
export const fetchTbill = async (): Promise<number> => {
  const csv = await getText('https://fred.stlouisfed.org/graph/fredgraph.csv?id=DGS3MO')
  const lines = csv.trim().split('\n').slice(1)
  for (let i = lines.length - 1; i >= 0; i -= 1) {
    const cell = lines[i].split(',')[1]?.trim()
    if (cell && cell !== '.') {
      const n = Number(cell)
      if (Number.isFinite(n)) return n
    }
  }
  throw new Error('no value in FRED DGS3MO')
}
