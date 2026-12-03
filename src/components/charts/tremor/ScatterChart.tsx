// ScatterChart in Tremor Raw style, on recharts 2. One series, shared numeric axes, optional y = x reference.
/* eslint-disable @typescript-eslint/no-explicit-any */

'use client'

import React from 'react'
import {
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart as RechartsScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import { type AvailableChartColorsKeys, getColorClassName } from './chartColors'
import { cx } from './cx'

type ScatterTooltipProps = { active: boolean | undefined; payload: Record<string, any> | null }

interface ScatterChartProps extends React.HTMLAttributes<HTMLDivElement> {
  data: Record<string, any>[]
  x: string
  y: string
  color?: AvailableChartColorsKeys
  /** Symmetric axis limit; both axes run from -limit to +limit. */
  limit: number
  valueFormatter?: (value: number) => string
  /** Draw the line where y equals x. */
  showIdentity?: boolean
  yAxisWidth?: number
  customTooltip?: React.ComponentType<ScatterTooltipProps>
}

const ScatterChart = React.forwardRef<HTMLDivElement, ScatterChartProps>((props, ref) => {
  const {
    data = [],
    x,
    y,
    color = 'accent',
    limit,
    valueFormatter = (value: number) => value.toString(),
    showIdentity = true,
    yAxisWidth = 44,
    customTooltip,
    className,
    ...other
  } = props
  const CustomTooltip = customTooltip
  const ticks = [-limit, -limit / 2, 0, limit / 2, limit]

  return (
    <div ref={ref} className={cx('h-72 w-full', className)} tremor-id="tremor-raw" {...other}>
      <ResponsiveContainer>
        <RechartsScatterChart margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
          <CartesianGrid className="stroke-line stroke-1" />
          <XAxis
            type="number"
            dataKey={x}
            domain={[-limit, limit]}
            ticks={ticks}
            tickFormatter={valueFormatter}
            tick={{ transform: 'translate(0, 6)' }}
            tickLine={false}
            axisLine={false}
            fill=""
            stroke=""
            className="num fill-ink-3 text-xs"
          />
          <YAxis
            type="number"
            dataKey={y}
            domain={[-limit, limit]}
            ticks={ticks}
            tickFormatter={valueFormatter}
            width={yAxisWidth}
            tick={{ transform: 'translate(-3, 0)' }}
            tickLine={false}
            axisLine={false}
            fill=""
            stroke=""
            className="num fill-ink-3 text-xs"
          />
          <ReferenceLine x={0} className="[&_line]:stroke-line-strong" stroke="" />
          <ReferenceLine y={0} className="[&_line]:stroke-line-strong" stroke="" />
          {showIdentity ? (
            <ReferenceLine
              segment={[
                { x: -limit, y: -limit },
                { x: limit, y: limit },
              ]}
              className="[&_line]:stroke-grey-300"
              stroke=""
              strokeDasharray="2 4"
              strokeLinecap="round"
              ifOverflow="hidden"
            />
          ) : null}
          <Tooltip
            wrapperStyle={{ outline: 'none', zIndex: 20 }}
            isAnimationActive={false}
            cursor={{ stroke: 'var(--color-grey-500)', strokeWidth: 1 }}
            content={({ active, payload }) =>
              active && CustomTooltip ? <CustomTooltip active={active} payload={payload?.[0]?.payload ?? null} /> : null
            }
          />
          <Scatter
            data={data}
            isAnimationActive={false}
            className={getColorClassName(color, 'fill')}
            fill=""
            shape={(p: any) => <circle cx={p.cx} cy={p.cy} r={3.5} fillOpacity={0.75} className="stroke-card" strokeWidth={1} />}
          />
        </RechartsScatterChart>
      </ResponsiveContainer>
    </div>
  )
})

ScatterChart.displayName = 'ScatterChart'

export { ScatterChart, type ScatterTooltipProps }
