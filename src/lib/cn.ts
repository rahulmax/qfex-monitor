import clsx, { type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/** Merge class names, letting later Tailwind utilities win. */
export function cn(...args: ClassValue[]) {
  return twMerge(clsx(...args))
}
