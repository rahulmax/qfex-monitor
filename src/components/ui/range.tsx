'use client'

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { common } from '@/content/copy'
import { Segmented } from './segmented'

export type Range = 'd7' | 'd30' | 'd90' | 'all'

const DAYS: Record<Range, number | null> = { d7: 7, d30: 30, d90: 90, all: null }
const ORDER: Range[] = ['d7', 'd30', 'd90', 'all']

const RangeContext = createContext<{ range: Range; setRange: (r: Range) => void }>({
  range: 'd90',
  setRange: () => {},
})

/** One time range per page. Every time series on the page reads it and slices client-side. */
export function RangeProvider({ children, initial = 'd90' }: { children: ReactNode; initial?: Range }) {
  const [range, setRange] = useState<Range>(initial)
  const value = useMemo(() => ({ range, setRange }), [range])
  return <RangeContext.Provider value={value}>{children}</RangeContext.Provider>
}

export function useRange() {
  return useContext(RangeContext)
}

/** The last N rows for the range. Rows are oldest first. */
export function sliceRange<T>(rows: T[], range: Range): T[] {
  const days = DAYS[range]
  return days == null ? rows : rows.slice(-days)
}

export function RangeSelect({ className }: { className?: string }) {
  const { range, setRange } = useRange()
  return (
    <Segmented
      label={common.range.label}
      className={className}
      value={range}
      onChange={setRange}
      options={ORDER.map((value) => ({ value, label: common.range[value] }))}
    />
  )
}

/** "Last 90 days", for chart ledes that follow the range. */
export function RangeLabel() {
  const { range } = useRange()
  return <>{common.rangeLong[range]}</>
}
