import { Binocular, Folder, Lightning, Magnify, Warning_01 as Warning, type CarbonPictogramType } from '@carbon/pictograms-react'
import { cn } from '@/lib/cn'

/*
 * IBM pictograms (Carbon, Apache-2.0): thin line drawings on a 32-unit grid.
 * The app uses two short lists and nothing else from the library: the state marks
 * below, and the card marks in card-pictograms.ts. Rules: docs/DESIGN.md, Pictograms.
 *
 * The state marks are the only ones a client bundle carries, because `Empty` is
 * drawn in client components too. Card marks live in their own server-only file,
 * with `CardMark`, which draws one engraved in the corner of a card or tile.
 */

/** Marks for the states in `Empty`, one per kind. */
export const statePictograms = {
  /** A source that did not answer. */
  unavailable: Lightning,
  /** Nothing here, and nothing wrong. */
  none: Folder,
  /** A search or filter with no match. */
  search: Magnify,
  /** Something failed. */
  error: Warning,
  /** No page at this address. */
  notFound: Binocular,
} as const

const SIZES = {
  /** 32px: one pixel per unit of the drawing. */
  sm: 'size-8',
  /** 40px. */
  md: 'size-10',
  /** 48px: above the title of a state inside a card. */
  lg: 'size-12',
  /** 64px: above the title of a state that is the whole page. */
  xl: 'size-16',
} as const

type PictogramProps = {
  /** One of `statePictograms` or `cardPictograms`. */
  icon: CarbonPictogramType
  size?: keyof typeof SIZES
  className?: string
}

/**
 * A pictogram as a plain line: decoration, one muted grey, hidden from readers. For the state marks,
 * which stand where content would be and so are not engraved. A card or tile mark is `CardMark`.
 */
export function Pictogram({ icon: Glyph, size = 'md', className }: PictogramProps) {
  return <Glyph aria-hidden="true" focusable="false" className={cn('text-grey-500 pointer-events-none shrink-0', SIZES[size], className)} />
}
