'use client'

import * as ToggleGroup from '@radix-ui/react-toggle-group'
import { Check, Search, X } from 'lucide-react'
import { useRef, type InputHTMLAttributes } from 'react'
import { common } from '@/content/copy'
import { cn } from '@/lib/cn'

type ChipOption<T extends string> = { value: T; label: string; dot?: string; count?: number }

type ChipsProps<T extends string> = {
  label: string
  options: ChipOption<T>[]
  value: T
  onChange: (value: T) => void
  className?: string
}

/** Single-choice filter chips. They wrap, so they work at any width. Under a finger the rows sit 12px apart, so one row's 44px target does not eat the next. */
export function Chips<T extends string>({ label, options, value, onChange, className }: ChipsProps<T>) {
  return (
    <ToggleGroup.Root
      type="single"
      aria-label={label}
      value={value}
      onValueChange={(next) => {
        if (next) onChange(next as T)
      }}
      className={cn('flex flex-wrap gap-2 pointer-coarse:gap-y-3', className)}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          className={cn(
            'pressable hit glow flex h-8 items-center gap-2 rounded-lg px-3 text-sm font-medium whitespace-nowrap',
            'transition-colors duration-150',
            'text-ink-2 bg-grey-750 hover:text-ink',
            'data-[state=on]:surface-raised data-[state=on]:text-ink',
          )}
        >
          {option.dot ? <span aria-hidden="true" className={cn('size-2 rounded-full', option.dot)} /> : null}
          {option.label}
          {option.count != null ? <span className="num text-ink-3 text-xs">{option.count}</span> : null}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  )
}

/** One on-off filter, drawn like the chips it sits beside, with a checkbox so its state shows at a glance. */
export function Chip({
  label,
  count,
  pressed,
  onChange,
  className,
}: {
  label: string
  count?: number
  pressed: boolean
  onChange: (next: boolean) => void
  className?: string
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={() => onChange(!pressed)}
      className={cn(
        'pressable hit glow flex h-8 items-center gap-2 rounded-lg px-3 text-sm font-medium whitespace-nowrap',
        'transition-colors duration-150',
        pressed ? 'surface-raised text-ink' : 'text-ink-2 bg-grey-750 hover:text-ink',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'flex size-3.5 shrink-0 items-center justify-center rounded-[4px] transition-colors duration-150',
          pressed ? 'bg-accent-400 text-grey-900' : 'ring-grey-500 ring-1 ring-inset',
        )}
      >
        {pressed ? <Check strokeWidth={3.5} className="size-2.5" /> : null}
      </span>
      {label}
      {count != null ? <span className="num text-ink-3 text-xs">{count}</span> : null}
    </button>
  )
}

type SearchInputProps = {
  label: string
  placeholder?: string
  value: string
  onChange: (value: string) => void
  className?: string
  /** More attributes for the input, e.g. to make it a combobox. */
  inputProps?: InputHTMLAttributes<HTMLInputElement>
}

/** The clear button sits beside the label, not inside it, so it is not read as part of the input's name. */
export function SearchInput({ label, placeholder, value, onChange, className, inputProps }: SearchInputProps) {
  const input = useRef<HTMLInputElement>(null)
  return (
    <div className={cn('surface-well glow relative flex h-9 items-center rounded-lg pointer-coarse:h-11', className)}>
      <Search aria-hidden="true" className="text-ink-3 pointer-events-none absolute left-3 size-4" />
      <input
        ref={input}
        {...inputProps}
        type="search"
        aria-label={label}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
        spellCheck={false}
        className="text-ink placeholder:text-ink-4 size-full rounded-lg bg-transparent pr-9 pl-9 text-sm outline-offset-0 [&::-webkit-search-cancel-button]:hidden"
      />
      {value ? (
        <button
          type="button"
          aria-label={common.search.clear}
          onClick={() => {
            onChange('')
            // The button is about to go: keep the reader in the field they were typing in.
            input.current?.focus()
          }}
          className="pressable hit text-ink-3 hover:text-ink !absolute right-1.5 flex size-6 items-center justify-center rounded-md transition-colors duration-150"
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
      ) : null}
    </div>
  )
}
