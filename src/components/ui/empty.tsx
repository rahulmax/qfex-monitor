import { CircleDashed } from 'lucide-react'
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { empty } from '@/content/copy'
import { cn } from '@/lib/cn'

type EmptyProps = {
  title?: string
  body?: string
  action?: ReactNode
  /** The title is the page's heading when the state is the whole page. */
  titleAs?: 'p' | 'h1'
  className?: string
}

/** Shown when a section has nothing to show. Says what is missing and what happens next. */
export function Empty({ title = empty.section.title, body = empty.section.body, action, titleAs: Title = 'p', className }: EmptyProps) {
  return (
    <div className={cn('flex flex-1 flex-col items-center justify-center gap-3 px-4 py-12 text-center', className)}>
      <span className="surface-well text-ink-3 flex size-10 items-center justify-center rounded-full">
        <CircleDashed aria-hidden="true" strokeWidth={1.75} className="size-5" />
      </span>
      <div className="flex flex-col gap-1">
        <Title className="text-ink text-base font-medium">{title}</Title>
        <p className="text-ink-3 max-w-xs text-sm">{body}</p>
      </div>
      {action}
    </div>
  )
}

export function Button({ children, className, type = 'button', ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cn(
        'surface-raised pressable hit text-ink hover:text-grey-50 inline-flex h-9 items-center gap-2 rounded-lg px-4 text-sm font-medium transition-colors duration-150',
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  )
}
