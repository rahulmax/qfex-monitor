// Tremor DonutChart [v1.0.0], trimmed to what QFEX Monitor uses and styled to its tokens.
/* eslint-disable @typescript-eslint/no-explicit-any */

'use client'

import React from 'react'
import { Pie, PieChart as ReChartsDonutChart, ResponsiveContainer, Sector, Tooltip } from 'recharts'

import { AvailableChartColors, type AvailableChartColorsKeys, constructCategoryColors, getColorClassName } from './chartColors'
import { cx } from './cx'

const sumNumericArray = (arr: number[]): number => arr.reduce((sum, num) => sum + num, 0)

const parseData = (
  data: Record<string, any>[],
  categoryColors: Map<string, AvailableChartColorsKeys>,
  category: string,
) =>
  data.map((dataPoint) => ({
    ...dataPoint,
    color: categoryColors.get(dataPoint[category]) || AvailableChartColors[0],
    className: getColorClassName(categoryColors.get(dataPoint[category]) || AvailableChartColors[0], 'fill'),
  }))

const renderInactiveShape = (props: any) => {
  const { cx, cy, innerRadius, outerRadius, startAngle, endAngle, className } = props
  return (
    <Sector
      cx={cx}
      cy={cy}
      innerRadius={innerRadius}
      outerRadius={outerRadius}
      startAngle={startAngle}
      endAngle={endAngle}
      cornerRadius={2}
      className={className}
      fill=""
      opacity={0.3}
      style={{ outline: 'none' }}
    />
  )
}

type DonutTooltipProps = {
  active: boolean | undefined
  payload: { category: string; value: number; color: AvailableChartColorsKeys; payload: any }[]
}

interface DonutChartProps extends React.HTMLAttributes<HTMLDivElement> {
  data: Record<string, any>[]
  category: string
  value: string
  colors?: AvailableChartColorsKeys[]
  variant?: 'donut' | 'pie'
  showTooltip?: boolean
  /** Inner radius as a share of the outer radius. */
  thickness?: number
  customTooltip?: React.ComponentType<DonutTooltipProps>
}

const DonutChart = React.forwardRef<HTMLDivElement, DonutChartProps>(
  (
    {
      data = [],
      value,
      category,
      colors = AvailableChartColors,
      variant = 'donut',
      showTooltip = true,
      thickness = 0.78,
      customTooltip,
      className,
      ...other
    },
    forwardedRef,
  ) => {
    const CustomTooltip = customTooltip
    const [activeIndex, setActiveIndex] = React.useState<number | undefined>(undefined)
    const isDonut = variant === 'donut'
    const categories = Array.from(new Set(data.map((item) => item[category])))
    const categoryColors = constructCategoryColors(categories, colors)

    return (
      <div ref={forwardedRef} className={cx('size-40', className)} tremor-id="tremor-raw" {...other}>
        <ResponsiveContainer className="size-full">
          <ReChartsDonutChart margin={{ top: 0, left: 0, right: 0, bottom: 0 }}>
            <Pie
              className="stroke-card [&_.recharts-pie-sector]:outline-hidden"
              data={parseData(data, categoryColors, category)}
              cx="50%"
              cy="50%"
              startAngle={90}
              endAngle={-270}
              innerRadius={isDonut ? `${thickness * 100}%` : '0%'}
              outerRadius="100%"
              stroke=""
              strokeWidth={2}
              strokeLinejoin="round"
              cornerRadius={2}
              dataKey={value}
              nameKey={category}
              isAnimationActive={false}
              activeIndex={activeIndex}
              inactiveShape={renderInactiveShape}
              onMouseEnter={(_: any, index: number) => setActiveIndex(index)}
              onMouseLeave={() => setActiveIndex(undefined)}
              style={{ outline: 'none' }}
            />
            {showTooltip && (
              <Tooltip
                wrapperStyle={{ outline: 'none', zIndex: 20 }}
                isAnimationActive={false}
                content={({ active, payload }) => {
                  const cleanPayload = payload
                    ? payload.map((item: any) => ({
                        category: item.payload[category],
                        value: item.value,
                        color: categoryColors.get(item.payload[category]) as AvailableChartColorsKeys,
                        payload: item.payload,
                      }))
                    : []
                  return active && CustomTooltip ? <CustomTooltip active={active} payload={cleanPayload} /> : null
                }}
              />
            )}
          </ReChartsDonutChart>
        </ResponsiveContainer>
      </div>
    )
  },
)

DonutChart.displayName = 'DonutChart'

export { DonutChart, sumNumericArray, type DonutTooltipProps }
