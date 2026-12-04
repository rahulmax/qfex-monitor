// Tremor BarChart [v1.0.0]
/* eslint-disable @typescript-eslint/no-explicit-any */

'use client'

import React from 'react'
import { ChevronLeft as RiArrowLeftSLine, ChevronRight as RiArrowRightSLine } from 'lucide-react'
import {
  Bar,
  CartesianGrid,
  Label,
  ComposedChart as RechartsBarChart,
  Line,
  Legend as RechartsLegend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { AxisDomain } from 'recharts/types/util/types'

import { useOnWindowResize } from './useOnWindowResize'
import {
  AvailableChartColors,
  type AvailableChartColorsKeys,
  constructCategoryColors,
  getColorClassName,
} from './chartColors'
import { cx } from './cx'
import { getYAxisDomain } from './getYAxisDomain'
import { renderMarkers, type ChartMarker } from './markers'

//#region Shape

function deepEqual<T>(obj1: T, obj2: T): boolean {
  if (obj1 === obj2) return true

  if (typeof obj1 !== 'object' || typeof obj2 !== 'object' || obj1 === null || obj2 === null) {
    return false
  }

  const keys1 = Object.keys(obj1) as Array<keyof T>
  const keys2 = Object.keys(obj2) as Array<keyof T>

  if (keys1.length !== keys2.length) return false

  for (const key of keys1) {
    if (!keys2.includes(key) || !deepEqual(obj1[key], obj2[key])) return false
  }

  return true
}

// A capped bar's body fades from the cap down to the baseline, so the lit end
// carries the value and a field of bars never reads as a flat dark block.
const BODY_NEAR_CAP = 0.7
const BODY_AT_BASE = 0.28
// Direction the bar grows in, then the gradient vector from its cap to its base.
const BODY_FADES = [
  ['up', 0, 0, 0, 1],
  ['down', 0, 1, 0, 0],
  ['right', 1, 0, 0, 0],
  ['left', 0, 0, 1, 0],
] as const

const renderShape = (
  props: any,
  activeBar: any | undefined,
  activeLegend: string | undefined,
  layout: string,
  capped: boolean,
  gap: number,
  body: string,
) => {
  const { fillOpacity, name, payload, value, index } = props
  let { x, width, y, height } = props

  if (layout === 'horizontal' && height < 0) {
    y += height
    height = Math.abs(height) // height must be a positive number
  } else if (layout === 'vertical' && width < 0) {
    x += width
    width = Math.abs(width) // width must be a positive number
  }

  const dimmed =
    activeBar || (activeLegend && activeLegend !== name) ? !deepEqual(activeBar, { ...payload, value }) : false
  const opacity = dimmed ? 0.3 : fillOpacity
  const delay = { '--n': Math.min(index ?? 0, 60) * 9 } as React.CSSProperties

  // Capped bar: a quiet body with a bright tick on its data end.
  if (capped) {
    const cap = 2
    if (!height || !width) return <g />
    return layout === 'horizontal' ? (
      <g className="draw-y" style={delay} opacity={opacity}>
        <rect x={x} y={y} width={width} height={height} fill={`url(#${body}-${value < 0 ? 'down' : 'up'})`} />
        <rect x={x} y={value < 0 ? y + height - cap : y} width={width} height={Math.min(cap, height)} />
      </g>
    ) : (
      <g className="draw-w" style={delay} opacity={opacity}>
        <rect x={x} y={y} width={width} height={height} fill={`url(#${body}-${value < 0 ? 'left' : 'right'})`} />
        <rect x={value < 0 ? x : x + width - cap} y={y} width={Math.min(cap, width)} height={height} />
      </g>
    )
  }

  // Stacked and grouped bars: a surface-coloured gap separates touching segments.
  const h = layout === 'horizontal' ? Math.max(0, height - gap) : height
  const w = layout === 'vertical' ? Math.max(0, width - gap) : width
  return (
    <rect
      className={layout === 'horizontal' ? 'draw-y' : 'draw-w'}
      style={delay}
      x={x}
      y={layout === 'horizontal' ? y + (height - h) : y}
      width={w}
      height={h}
      opacity={opacity}
    />
  )
}

//#region Legend

interface LegendItemProps {
  name: string
  color: AvailableChartColorsKeys
  onClick?: (name: string, color: AvailableChartColorsKeys) => void
  activeLegend?: string
}

const LegendItem = ({ name, color, onClick, activeLegend }: LegendItemProps) => {
  const hasOnValueChange = !!onClick
  return (
    <li
      className={cx(
        // base
        'group inline-flex flex-nowrap items-center gap-1.5 rounded-sm px-2 py-1 whitespace-nowrap transition',
        hasOnValueChange ? 'hover:bg-control cursor-pointer' : 'cursor-default',
      )}
      onClick={(e) => {
        e.stopPropagation()
        onClick?.(name, color)
      }}
    >
      <span
        className={cx(
          'size-2 shrink-0 rounded-full',
          getColorClassName(color, 'bg'),
          activeLegend && activeLegend !== name ? 'opacity-40' : 'opacity-100',
        )}
        aria-hidden={true}
      />
      <p
        className={cx(
          // base
          'truncate text-xs whitespace-nowrap',
          // text color
          'text-ink-2',
          hasOnValueChange && 'group-hover:text-ink',
          activeLegend && activeLegend !== name ? 'opacity-40' : 'opacity-100',
        )}
      >
        {name}
      </p>
    </li>
  )
}

interface ScrollButtonProps {
  icon: React.ElementType
  onClick?: () => void
  disabled?: boolean
}

const ScrollButton = ({ icon, onClick, disabled }: ScrollButtonProps) => {
  const Icon = icon
  const [isPressed, setIsPressed] = React.useState(false)
  const intervalRef = React.useRef<NodeJS.Timeout | null>(null)

  React.useEffect(() => {
    if (isPressed) {
      intervalRef.current = setInterval(() => {
        onClick?.()
      }, 300)
    } else {
      clearInterval(intervalRef.current as NodeJS.Timeout)
    }
    return () => clearInterval(intervalRef.current as NodeJS.Timeout)
  }, [isPressed, onClick])

  React.useEffect(() => {
    if (disabled) {
      clearInterval(intervalRef.current as NodeJS.Timeout)
      setIsPressed(false)
    }
  }, [disabled])

  return (
    <button
      type="button"
      className={cx(
        // base
        'group inline-flex size-5 items-center truncate rounded-sm transition',
        disabled
          ? 'text-ink-3 cursor-not-allowed'
          : 'text-ink-2 hover:bg-control hover:text-ink cursor-pointer',
      )}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation()
        onClick?.()
      }}
      onMouseDown={(e) => {
        e.stopPropagation()
        setIsPressed(true)
      }}
      onMouseUp={(e) => {
        e.stopPropagation()
        setIsPressed(false)
      }}
    >
      <Icon className="size-full" aria-hidden="true" />
    </button>
  )
}

interface LegendProps extends React.OlHTMLAttributes<HTMLOListElement> {
  categories: string[]
  colors?: AvailableChartColorsKeys[]
  onClickLegendItem?: (category: string, color: string) => void
  activeLegend?: string
  enableLegendSlider?: boolean
}

type HasScrollProps = {
  left: boolean
  right: boolean
}

const Legend = React.forwardRef<HTMLOListElement, LegendProps>((props, ref) => {
  const {
    categories,
    colors = AvailableChartColors,
    className,
    onClickLegendItem,
    activeLegend,
    enableLegendSlider = false,
    ...other
  } = props
  const scrollableRef = React.useRef<HTMLInputElement>(null)
  const scrollButtonsRef = React.useRef<HTMLDivElement>(null)
  const [hasScroll, setHasScroll] = React.useState<HasScrollProps | null>(null)
  const [isKeyDowned, setIsKeyDowned] = React.useState<string | null>(null)
  const intervalRef = React.useRef<NodeJS.Timeout | null>(null)

  const checkScroll = React.useCallback(() => {
    const scrollable = scrollableRef?.current
    if (!scrollable) return

    const hasLeftScroll = scrollable.scrollLeft > 0
    const hasRightScroll = scrollable.scrollWidth - scrollable.clientWidth > scrollable.scrollLeft

    setHasScroll({ left: hasLeftScroll, right: hasRightScroll })
  }, [setHasScroll])

  const scrollToTest = React.useCallback(
    (direction: 'left' | 'right') => {
      const element = scrollableRef?.current
      const scrollButtons = scrollButtonsRef?.current
      const scrollButtonsWith = scrollButtons?.clientWidth ?? 0
      const width = element?.clientWidth ?? 0

      if (element && enableLegendSlider) {
        element.scrollTo({
          left:
            direction === 'left'
              ? element.scrollLeft - width + scrollButtonsWith
              : element.scrollLeft + width - scrollButtonsWith,
          behavior: 'smooth',
        })
        setTimeout(() => {
          checkScroll()
        }, 400)
      }
    },
    [enableLegendSlider, checkScroll],
  )

  React.useEffect(() => {
    const keyDownHandler = (key: string) => {
      if (key === 'ArrowLeft') {
        scrollToTest('left')
      } else if (key === 'ArrowRight') {
        scrollToTest('right')
      }
    }
    if (isKeyDowned) {
      keyDownHandler(isKeyDowned)
      intervalRef.current = setInterval(() => {
        keyDownHandler(isKeyDowned)
      }, 300)
    } else {
      clearInterval(intervalRef.current as NodeJS.Timeout)
    }
    return () => clearInterval(intervalRef.current as NodeJS.Timeout)
  }, [isKeyDowned, scrollToTest])

  const keyDown = (e: KeyboardEvent) => {
    e.stopPropagation()
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault()
      setIsKeyDowned(e.key)
    }
  }
  const keyUp = (e: KeyboardEvent) => {
    e.stopPropagation()
    setIsKeyDowned(null)
  }

  React.useEffect(() => {
    const scrollable = scrollableRef?.current
    if (enableLegendSlider) {
      checkScroll()
      scrollable?.addEventListener('keydown', keyDown)
      scrollable?.addEventListener('keyup', keyUp)
    }

    return () => {
      scrollable?.removeEventListener('keydown', keyDown)
      scrollable?.removeEventListener('keyup', keyUp)
    }
  }, [checkScroll, enableLegendSlider])

  return (
    <ol ref={ref} className={cx('relative overflow-hidden', className)} {...other}>
      <div
        ref={scrollableRef}
        tabIndex={0}
        className={cx(
          'flex h-full',
          enableLegendSlider
            ? hasScroll?.right || hasScroll?.left
              ? 'snap-mandatory [scrollbar-width:none] items-center overflow-auto pr-12 pl-4 [&::-webkit-scrollbar]:hidden'
              : ''
            : 'flex-wrap',
        )}
      >
        {categories.map((category, index) => (
          <LegendItem
            key={`item-${index}`}
            name={category}
            color={colors[index] as AvailableChartColorsKeys}
            onClick={onClickLegendItem}
            activeLegend={activeLegend}
          />
        ))}
      </div>
      {enableLegendSlider && (hasScroll?.right || hasScroll?.left) ? (
        <>
          <div
            className={cx(
              // base
              'absolute top-0 right-0 bottom-0 flex h-full items-center justify-center pr-1',
              // background color
              'bg-card',
            )}
          >
            <ScrollButton
              icon={RiArrowLeftSLine}
              onClick={() => {
                setIsKeyDowned(null)
                scrollToTest('left')
              }}
              disabled={!hasScroll?.left}
            />
            <ScrollButton
              icon={RiArrowRightSLine}
              onClick={() => {
                setIsKeyDowned(null)
                scrollToTest('right')
              }}
              disabled={!hasScroll?.right}
            />
          </div>
        </>
      ) : null}
    </ol>
  )
})

Legend.displayName = 'Legend'

const ChartLegend = (
  { payload }: any,
  categoryColors: Map<string, AvailableChartColorsKeys>,
  setLegendHeight: React.Dispatch<React.SetStateAction<number>>,
  activeLegend: string | undefined,
  onClick?: (category: string, color: string) => void,
  enableLegendSlider?: boolean,
  legendPosition?: 'left' | 'center' | 'right',
  yAxisWidth?: number,
) => {
  const legendRef = React.useRef<HTMLDivElement>(null)

  useOnWindowResize(() => {
    const calculateHeight = (height: number | undefined) => (height ? Number(height) + 15 : 60)
    setLegendHeight(calculateHeight(legendRef.current?.clientHeight))
  })

  const filteredPayload = payload.filter((item: any) => item.type !== 'none')

  const paddingLeft = legendPosition === 'left' && yAxisWidth ? yAxisWidth - 8 : 0

  return (
    <div
      style={{ paddingLeft: paddingLeft }}
      ref={legendRef}
      className={cx(
        'flex items-center',
        { 'justify-center': legendPosition === 'center' },
        {
          'justify-start': legendPosition === 'left',
        },
        { 'justify-end': legendPosition === 'right' },
      )}
    >
      <Legend
        categories={filteredPayload.map((entry: any) => entry.value)}
        colors={filteredPayload.map((entry: any) => categoryColors.get(entry.value))}
        onClickLegendItem={onClick}
        activeLegend={activeLegend}
        enableLegendSlider={enableLegendSlider}
      />
    </div>
  )
}

//#region Tooltip

type TooltipProps = Pick<ChartTooltipProps, 'active' | 'payload' | 'label'>

type PayloadItem = {
  category: string
  value: number
  index: string
  color: AvailableChartColorsKeys
  type?: string
  payload: any
}

interface ChartTooltipProps {
  active: boolean | undefined
  payload: PayloadItem[]
  label: string
  valueFormatter: (value: number) => string
}

const ChartTooltip = ({ active, payload, label, valueFormatter }: ChartTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <div
        className={cx(
          // base
          'surface-pop text-sm',
        )}
      >
        <div className={cx('border-line border-b px-3 py-2')}>
          <p
            className={cx(
              // base
              'font-medium',
              // text color
              'text-ink',
            )}
          >
            {label}
          </p>
        </div>
        <div className={cx('space-y-1 px-3 py-2')}>
          {payload.map(({ value, category, color }, index) => (
            <div key={`id-${index}`} className="flex items-center justify-between space-x-8">
              <div className="flex items-center space-x-2">
                <span
                  aria-hidden="true"
                  className={cx('size-2 shrink-0 rounded-full', getColorClassName(color, 'bg'))}
                />
                <p
                  className={cx(
                    // base
                    'text-right whitespace-nowrap',
                    // text color
                    'text-ink-2',
                  )}
                >
                  {category}
                </p>
              </div>
              <p
                className={cx(
                  // base
                  'num text-right font-medium whitespace-nowrap',
                  // text color
                  'text-ink',
                )}
              >
                {valueFormatter(value)}
              </p>
            </div>
          ))}
        </div>
      </div>
    )
  }
  return null
}

//#region BarChart

type BaseEventProps = {
  eventType: 'category' | 'bar'
  categoryClicked: string
  [key: string]: number | string
}

type BarChartEventProps = BaseEventProps | null | undefined

interface BarChartProps extends React.HTMLAttributes<HTMLDivElement> {
  data: Record<string, any>[]
  index: string
  categories: string[]
  colors?: AvailableChartColorsKeys[]
  valueFormatter?: (value: number) => string
  startEndOnly?: boolean
  showXAxis?: boolean
  showYAxis?: boolean
  showGridLines?: boolean
  yAxisWidth?: number
  intervalType?: 'preserveStartEnd' | 'equidistantPreserveStart'
  showTooltip?: boolean
  showLegend?: boolean
  autoMinValue?: boolean
  minValue?: number
  maxValue?: number
  allowDecimals?: boolean
  onValueChange?: (value: BarChartEventProps) => void
  enableLegendSlider?: boolean
  tickGap?: number
  barCategoryGap?: string | number
  xAxisLabel?: string
  yAxisLabel?: string
  layout?: 'vertical' | 'horizontal'
  type?: 'default' | 'stacked' | 'percent'
  legendPosition?: 'left' | 'center' | 'right'
  tooltipCallback?: (tooltipCallbackContent: TooltipProps) => void
  customTooltip?: React.ComponentType<TooltipProps>
  /** Draw each bar as a quiet body with a bright cap on its data end. */
  capped?: boolean
  maxBarSize?: number
  /** Gap in px between touching segments of a stack. */
  segmentGap?: number
  /** Categories drawn as a line over the bars, on the same axis: a moving average of the bars. */
  lines?: string[]
  /** Dated dashed lines across the plot. */
  markers?: ChartMarker[]
}

const BarChart = React.forwardRef<HTMLDivElement, BarChartProps>((props, forwardedRef) => {
  const {
    data = [],
    categories = [],
    index,
    colors = AvailableChartColors,
    valueFormatter = (value: number) => value.toString(),
    startEndOnly = false,
    showXAxis = true,
    showYAxis = true,
    showGridLines = true,
    yAxisWidth = 56,
    intervalType = 'equidistantPreserveStart',
    showTooltip = true,
    showLegend = true,
    autoMinValue = false,
    minValue,
    maxValue,
    allowDecimals = true,
    className,
    onValueChange,
    enableLegendSlider = false,
    barCategoryGap,
    tickGap = 5,
    xAxisLabel,
    yAxisLabel,
    layout = 'horizontal',
    type = 'default',
    legendPosition = 'right',
    tooltipCallback,
    customTooltip,
    capped = false,
    maxBarSize = 24,
    segmentGap,
    lines = [],
    markers,
    ...other
  } = props
  const CustomTooltip = customTooltip
  const paddingValue = (!showXAxis && !showYAxis) || (startEndOnly && !showYAxis) ? 0 : 20
  const [legendHeight, setLegendHeight] = React.useState(60)
  const [activeLegend, setActiveLegend] = React.useState<string | undefined>(undefined)
  const categoryColors = constructCategoryColors(categories, colors)
  const bars = categories.filter((category) => !lines.includes(category))
  const [activeBar, setActiveBar] = React.useState<any | undefined>(undefined)
  const yAxisDomain = getYAxisDomain(autoMinValue, minValue, maxValue)
  const hasOnValueChange = !!onValueChange
  const stacked = type === 'stacked' || type === 'percent'
  const chartId = React.useId().replace(/:/g, '')

  const prevActiveRef = React.useRef<boolean | undefined>(undefined)
  const prevLabelRef = React.useRef<string | undefined>(undefined)

  function valueToPercent(value: number) {
    return `${(value * 100).toFixed(0)}%`
  }

  function onBarClick(data: any, _: any, event: React.MouseEvent) {
    event.stopPropagation()
    if (!onValueChange) return
    if (deepEqual(activeBar, { ...data.payload, value: data.value })) {
      setActiveLegend(undefined)
      setActiveBar(undefined)
      onValueChange?.(null)
    } else {
      setActiveLegend(data.tooltipPayload?.[0]?.dataKey)
      setActiveBar({
        ...data.payload,
        value: data.value,
      })
      onValueChange?.({
        eventType: 'bar',
        categoryClicked: data.tooltipPayload?.[0]?.dataKey,
        ...data.payload,
      })
    }
  }

  function onCategoryClick(dataKey: string) {
    if (!hasOnValueChange) return
    if (dataKey === activeLegend && !activeBar) {
      setActiveLegend(undefined)
      onValueChange?.(null)
    } else {
      setActiveLegend(dataKey)
      onValueChange?.({
        eventType: 'category',
        categoryClicked: dataKey,
      })
    }
    setActiveBar(undefined)
  }

  return (
    <div ref={forwardedRef} className={cx('h-80 w-full', className)} tremor-id="tremor-raw" {...other}>
      <ResponsiveContainer>
        <RechartsBarChart
          accessibilityLayer
          data={data}
          onClick={
            hasOnValueChange && (activeLegend || activeBar)
              ? () => {
                  setActiveBar(undefined)
                  setActiveLegend(undefined)
                  onValueChange?.(null)
                }
              : undefined
          }
          margin={{
            bottom: xAxisLabel ? 30 : undefined,
            left: yAxisLabel ? 20 : undefined,
            right: yAxisLabel ? 5 : undefined,
            top: 5,
          }}
          stackOffset={type === 'percent' ? 'expand' : undefined}
          layout={layout}
          barCategoryGap={barCategoryGap}
        >
          {capped ? (
            <defs>
              {categories.flatMap((category, k) =>
                BODY_FADES.map(([dir, x1, y1, x2, y2]) => (
                  <linearGradient
                    key={`${category}-${dir}`}
                    id={`${chartId}-${k}-${dir}`}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    className={getColorClassName(categoryColors.get(category) as AvailableChartColorsKeys, 'text')}
                  >
                    <stop offset="0%" stopColor="currentColor" stopOpacity={BODY_NEAR_CAP} />
                    <stop offset="100%" stopColor="currentColor" stopOpacity={BODY_AT_BASE} />
                  </linearGradient>
                )),
              )}
            </defs>
          ) : null}
          {showGridLines ? (
            <CartesianGrid
              className={cx('stroke-line stroke-1')}
              horizontal={layout !== 'vertical'}
              vertical={layout === 'vertical'}
            />
          ) : null}
          {renderMarkers(markers)}
          <XAxis
            hide={!showXAxis}
            tick={{
              transform: layout !== 'vertical' ? 'translate(0, 6)' : undefined,
            }}
            fill=""
            stroke=""
            className={cx(
              // base
              'num text-xs',
              // text fill
              'fill-ink-3',
              { 'mt-4': layout !== 'vertical' },
            )}
            tickLine={false}
            axisLine={false}
            minTickGap={tickGap}
            {...(layout !== 'vertical'
              ? {
                  padding: {
                    left: paddingValue,
                    right: paddingValue,
                  },
                  dataKey: index,
                  interval: startEndOnly ? 'preserveStartEnd' : intervalType,
                  ticks: startEndOnly ? [data[0][index], data[data.length - 1][index]] : undefined,
                }
              : {
                  type: 'number',
                  domain: yAxisDomain as AxisDomain,
                  tickFormatter: type === 'percent' ? valueToPercent : valueFormatter,
                  allowDecimals: allowDecimals,
                })}
          >
            {xAxisLabel && (
              <Label position="insideBottom" offset={-20} className="fill-ink text-sm font-medium">
                {xAxisLabel}
              </Label>
            )}
          </XAxis>
          <YAxis
            width={yAxisWidth}
            hide={!showYAxis}
            axisLine={false}
            tickLine={false}
            fill=""
            stroke=""
            className={cx(
              // base
              'num text-xs',
              // text fill
              'fill-ink-3',
            )}
            tick={{
              transform: layout !== 'vertical' ? 'translate(-3, 0)' : 'translate(0, 0)',
            }}
            {...(layout !== 'vertical'
              ? {
                  type: 'number',
                  domain: yAxisDomain as AxisDomain,
                  tickFormatter: type === 'percent' ? valueToPercent : valueFormatter,
                  allowDecimals: allowDecimals,
                }
              : {
                  dataKey: index,
                  ticks: startEndOnly ? [data[0][index], data[data.length - 1][index]] : undefined,
                  type: 'category',
                  interval: 'equidistantPreserveStart',
                })}
          >
            {yAxisLabel && (
              <Label
                position="insideLeft"
                style={{ textAnchor: 'middle' }}
                angle={-90}
                offset={-15}
                className="fill-ink text-sm font-medium"
              >
                {yAxisLabel}
              </Label>
            )}
          </YAxis>
          <Tooltip
            wrapperStyle={{ outline: 'none' }}
            isAnimationActive={true}
            animationDuration={100}
            cursor={{ fill: 'var(--color-grey-100)', opacity: 0.045 }}
            offset={20}
            position={{
              y: layout === 'horizontal' ? 0 : undefined,
              x: layout === 'horizontal' ? undefined : yAxisWidth + 20,
            }}
            content={({ active, payload, label }) => {
              const cleanPayload: TooltipProps['payload'] = payload
                ? payload.map((item: any) => ({
                    category: item.dataKey,
                    value: item.value,
                    index: item.payload[index],
                    color: categoryColors.get(item.dataKey) as AvailableChartColorsKeys,
                    type: item.type,
                    payload: item.payload,
                  }))
                : []

              if (tooltipCallback && (active !== prevActiveRef.current || label !== prevLabelRef.current)) {
                tooltipCallback({ active, payload: cleanPayload, label })
                prevActiveRef.current = active
                prevLabelRef.current = label
              }

              return showTooltip && active ? (
                CustomTooltip ? (
                  <CustomTooltip active={active} payload={cleanPayload} label={label} />
                ) : (
                  <ChartTooltip
                    active={active}
                    payload={cleanPayload}
                    label={label}
                    valueFormatter={valueFormatter}
                  />
                )
              ) : null
            }}
          />
          {showLegend ? (
            <RechartsLegend
              verticalAlign="top"
              height={legendHeight}
              content={({ payload }) =>
                ChartLegend(
                  { payload },
                  categoryColors,
                  setLegendHeight,
                  activeLegend,
                  hasOnValueChange
                    ? (clickedLegendItem: string) => onCategoryClick(clickedLegendItem)
                    : undefined,
                  enableLegendSlider,
                  legendPosition,
                  yAxisWidth,
                )
              }
            />
          ) : null}
          {bars.map((category) => (
            <Bar
              className={cx(
                getColorClassName(categoryColors.get(category) as AvailableChartColorsKeys, 'fill'),
                onValueChange ? 'cursor-pointer' : '',
              )}
              key={category}
              name={category}
              type="linear"
              dataKey={category}
              stackId={stacked ? 'stack' : undefined}
              isAnimationActive={false}
              fill=""
              maxBarSize={maxBarSize}
              shape={(props: any) =>
                renderShape(
                  props,
                  activeBar,
                  activeLegend,
                  layout,
                  capped,
                  segmentGap ?? (stacked ? 1.5 : 0),
                  `${chartId}-${categories.indexOf(category)}`,
                )
              }
              onClick={onBarClick}
            />
          ))}
          {lines.map((category) => (
            <Line
              key={category}
              className={getColorClassName(categoryColors.get(category) as AvailableChartColorsKeys, 'stroke')}
              name={category}
              type="monotone"
              dataKey={category}
              stroke=""
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              dot={false}
              activeDot={false}
              connectNulls={false}
              isAnimationActive={false}
            />
          ))}
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  )
})

BarChart.displayName = 'BarChart'

export { BarChart, type BarChartEventProps, type TooltipProps }
