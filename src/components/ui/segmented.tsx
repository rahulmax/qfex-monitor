'use client'

import * as ToggleGroup from '@radix-ui/react-toggle-group'
import { useRef, type CSSProperties } from 'react'
import { cn } from '@/lib/cn'

type Option<T extends string> = { value: T; label: string; disabled?: boolean; /** A count after the label, e.g. how many rows the choice shows. */ count?: number }

type SegmentedProps<T extends string> = {
  label: string
  options: readonly Option<T>[]
  value: T
  onChange: (value: T) => void
  size?: 'sm' | 'md'
  className?: string
}

/**
 * A segmented control in an inset well. The raised thumb slides to the choice
 * when it is clicked, and jumps without animation when it is changed by keyboard
 * or when the reader has asked for reduced motion.
 */
export function Segmented<T extends string>({ label, options, value, onChange, size = 'md', className }: SegmentedProps<T>) {
  const byKeyboard = useRef(false)
  const index = Math.max(0, options.findIndex((o) => o.value === value))

  return (
    <ToggleGroup.Root
      type="single"
      aria-label={label}
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next as T)
      }}
      onKeyDown={() => {
        byKeyboard.current = true
      }}
      onPointerDown={() => {
        byKeyboard.current = false
      }}
      style={{ '--n': options.length } as CSSProperties}
      className={cn(
        'surface-well glow relative grid auto-cols-fr grid-flow-col rounded-lg p-0.5',
        size === 'md' ? 'h-9' : 'h-8',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-y-0.5 left-0.5 w-[calc((100%-4px)/var(--n))]',
          !byKeyboard.current && 'transition-transform duration-[220ms] ease-out motion-reduce:transition-none',
        )}
        style={{ transform: `translateX(${index * 100}%)` }}
      >
        <span className="surface-thumb block size-full rounded-md" />
      </span>
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          disabled={option.disabled}
          className={cn(
            'pressable hit num z-10 flex items-center justify-center rounded-md whitespace-nowrap',
            'text-sm font-medium transition-colors duration-150',
            size === 'md' ? 'px-3' : 'px-2.5',
            'text-ink-3 hover:text-ink-2 data-[state=on]:text-ink disabled:text-ink-4 disabled:pointer-events-none',
          )}
        >
          {option.label}
          {option.count != null ? <span className="text-ink-4 ml-1.5 text-xs">{option.count}</span> : null}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}
