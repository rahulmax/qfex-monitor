# Pictograms, sort icon, and loading, empty and error states (2026-12-04)

Commits: 5055450 (sort icon), a16bdde (dependency, `Pictogram`, the state family), 94eee6e (card marks), 2982e17 (loading), e716647 (leaderboard wording), plus the docs commit that holds this file. Typecheck, lint and `next build` pass on the final tree. Checked on a production build (`next start -p 4030`) at 1440 and 390. Not deployed.

## 1. Sort icon

`src/components/ui/data-table.tsx`.

The idle icon was `ChevronsUpDown` at 12px with a stroke of 2. On Lucide's 24-unit grid its ink is 10 by 16 units, so it drew 5 by 8px with a 1px line. The active arrow (`ArrowUp`, `ArrowDown`) at 14px and stroke 2.5 draws 8.2 by 8.2px with a 1.46px line. Hence "too small".

Now the idle icon is `ArrowUpDown`, which is built from the same arrow. Measured in the browser at 1440:

| | Icon | Box | Ink | Line |
| --- | --- | --- | --- | --- |
| Sorted | `ArrowUp` / `ArrowDown` | 14px | 8.2 by 8.2px | 1.46px |
| Idle, before | `ChevronsUpDown` | 12px | 5 by 8px | 1.0px |
| Idle, after | `ArrowUpDown` | 12px | 9 by 8px | 1.38px |

Both icons sit in one 14px slot. Before, a header button grew 2px when its sort toggled; now its position and width are the same before and after a click (570px and 108.3px on the 7-day volume header). The idle icon still shows only on hover and focus, in `ink-4`; the sorted arrow stays accent.

Shots: `docs/shots/sort-icon-before.png`, `docs/shots/sort-icon-after.png` (hover on an unsorted header beside the sorted one, 3x).

## 2. IBM pictograms

### Package

- `@carbon/pictograms-react` 11.114.0, Apache-2.0, pinned to the exact version. Installed with pnpm.
- Exports are named, PascalCase, from the package root. Each is a `forwardRef` SVG on a 32-unit grid with `fill="currentColor"`. The type is `CarbonPictogramType`.
- The package and its dependency `@carbon/icon-helpers` have a postinstall script that is IBM telemetry. pnpm blocks it, and `pnpm-workspace.yaml` sets both to `false` under `allowBuilds`, so it stays off and nobody is prompted.

### Where

Eight cards, each with a literal subject. Names are the export names.

| Card | Page | Pictogram |
| --- | --- | --- |
| This week | Overview | `Calendar` |
| Upcoming earnings | Markets, Earnings view | `CalendarEvent` |
| Off-hours share, shared tickers | Trading hours | `NightClear` |
| Volume by hour of the week | Trading hours | `Time` |
| QFEX vs trade.xyz scorecard | Compare | `Fairness` (scales) |
| Tracked venues | Compare | `Globe` |
| Lead tile | Leaderboard | `Trophy` |
| Funding rate vs risk-free rate | Markets, Funding view | `Banking` |

Five more are the state marks (section 3): `Lightning`, `Folder`, `Magnify`, `Warning_01`, `Binocular`.

Skipped on purpose:

- KPI tiles. The figure is the subject, and a mark beside it competes with it.
- Chart cards (Daily volume, Open interest, the share charts). A drawing of a chart above a chart says nothing.
- Cards whose header already holds a control on the right, except the scorecard, where the key and the mark both fit.
- The Method page. Its sections are text under headings, not cards.

### How it looks

- Top right corner of the card, 40px, 32px below `sm`. `grey-500`, no fill, no accent. `aria-hidden`, not focusable, no pointer events.
- The mark is positioned on the card, so it adds no height. The header keeps 48px clear on the right (56px from `sm`) so a title or control never runs under it.
- On a 390 screen the cleared space can wrap a long lede one line more. On "This week" the card is 20px taller than before. I kept the mark at 32px rather than drop it; say if you would rather hide marks below `sm`.

Shots: `docs/shots/card-pictogram-before.png`, `docs/shots/card-pictogram-after.png` (the top of "This week" at 1440, from builds of 5055450 and of the final tree).

### Code

- `src/components/ui/pictogram.tsx`: `Pictogram({ icon, size, className })` sets size (`sm` 32, `md` 40, `lg` 48, `xl` 64), colour and aria. Also exports `statePictograms`.
- `src/components/ui/card-pictograms.ts`: `cardPictograms`, the eight card marks. Server-only.
- `Card` takes `pictogram?: ReactNode`. A client component that renders a marked card (`MarketsBoard`, `Scorecard`) takes the node as a prop from its server page.

### Bundle

First Load JS, both built on the same machine and `node_modules`:

| Route | Before (5055450) | After | Change |
| --- | --- | --- | --- |
| `/` | 291 kB | 296 kB | +5 |
| `/compare` | 288 kB | 293 kB | +5 |
| `/hours` | 283 kB | 288 kB | +5 |
| `/leaderboard` | 279 kB | 283 kB | +4 |
| `/markets` | 160 kB | 165 kB | +5 |
| `/method` | 123 kB | 122 kB | -1 |
| Shared | 103 kB | 103 kB | 0 |

The 5 kB is the five state marks and Carbon's icon wrapper. `Empty` is used inside client components (charts, the two tables, `error.tsx`), so those glyphs have to ship. The eight card marks add nothing: they are rendered on the server.

Two things I tried first cost more:

- A name-to-glyph map in one file that client code imports: +9 kB. The minifier drops the object but leaves the property reads on the library's chunks, so the bundler keeps every glyph in the map.
- Two export lists in one file: also +9 kB, for the same reason.

Splitting the card marks into a `server-only` file is what brought it to +5. If 5 kB matters, the next step is to hand-copy the five state SVGs into the repo as plain components (about +2 kB) and drop Carbon's wrapper from the client. I did not do that: it trades a pinned dependency for copied artwork.

## 3. Loading, empty and error states

One component, `Empty` (`src/components/ui/empty.tsx`), reworked in place. No parallel component was added.

Anatomy: pictogram, title, one sentence on what happened and what to do, one optional action. `kind` picks the pictogram and the default words; `size="page"` is for a state that is the whole page (larger mark, more room, the title is the `h1`).

| Kind | Used by | Words |
| --- | --- | --- |
| `unavailable` | Every null section: Compare share, Execution, Hours, Weekend, This week, Upcoming earnings, Funding, Leaderboard | `empty.section` |
| `none` | A chart with no values in range (`TimeChart`); the Earnings table with nothing scheduled | `empty.chart`, or the card's own |
| `search` | Markets table, Leaderboard table | `empty.table`; the leaderboard has its own |
| `error` | `error.tsx`, `global-error.tsx` | `empty.error` |
| `notFound` | `not-found.tsx` | `empty.notFound` |
| loading | six `loading.tsx` files, `CardBones`, `KpiBones` | none |

Copy changes, all in `src/content/copy.ts`:

- `empty.section.body`: "The source returned no data on the last update. This section is checked again every hour." It used to stop after the first sentence; the reader can do nothing here, so it now says when it is tried again.
- `traders.table.empty`: "No matching accounts" / "No username on the leaderboard contains this text." The leaderboard has a search and no filters, so the shared "choose another filter" was wrong there. Its button now reads "Clear search".

API change: `titleAs` is gone, replaced by `size`. `Button` and `buttonClass` are exported from `empty.tsx` for the action.

### Loading

The six route skeletons already matched their pages, so the shapes are unchanged. What changed:

- The pulse travels. Inside `SkeletonPage`, each block of the page grid starts 90ms after the one before (0 to 0.63s on Overview, eight blocks). Before, every bar on the screen pulsed in step.
- Under `prefers-reduced-motion` nothing pulses (animation name `none`, checked in the browser).
- Still opacity only, still held 240ms, still no words. I did not add a shimmer sweep: a moving gradient repaints, and it is busier than the wait deserves.
- Card-level loading is `CardBones` with the body shape that matches, and `KpiBones`. These existed; they are now documented as the loading member of the family.

### Checked

On throwaway builds, at 1440 and 390, no console errors and no sideways overflow unless said:

- Null: `share`, `hours`, `weekend`, `execution`, `traders`, `calendar` and `funding` forced to null on every page. Each affected card shows the `unavailable` state; the cards that still have data render around it.
- Empty: a `TimeChart` with no rows at two heights; a search for "zzzzqq" on Markets and on Leaderboard. The action clears the search and the rows come back (51 and 101 rows).
- Throw: a client component that throws under the layout (`error.tsx`), and a throw in `Providers` (`global-error.tsx`). Both show the error state with "Try again". The browser logs the forced error, as expected.
- 404: `/nope` returns 404 with the `notFound` state and one `h1`.
- Loading: each route's `loading.tsx` rendered on a static preview route.
- Final tree: all six pages and the three Markets views, one `h1` each, no overflow, no console errors.

The throwaway routes and the forced nulls were removed before the final build. Nothing from them is committed.

## New files

The round was approved to add files and one dependency. These are all of them:

- `src/components/ui/pictogram.tsx`
- `src/components/ui/card-pictograms.ts`
- `docs/reviews/2026-12-04/09-pictograms-states.md`
- `docs/shots/sort-icon-before.png`, `docs/shots/sort-icon-after.png`
- `docs/shots/card-pictogram-before.png`, `docs/shots/card-pictogram-after.png`

Dependency: `@carbon/pictograms-react` 11.114.0. `pnpm-workspace.yaml` gained two `allowBuilds: false` lines. pnpm also re-sorted two Radix lines in `package.json`.

## Docs

`docs/DESIGN.md`: new Pictograms section and new Empty and error states section (anatomy, the kinds, rules, copy rules). Tables has the sort icon measurements. Motion and Loading describe the travelling pulse and card-level loading.

## Open

- +5 kB First Load JS on five pages (above).
- On a phone a marked card's lede can wrap one line more (above).
- The leaderboard's no-match state has two controls named "Clear search": the cross in the search field and the button in the state. They do the same thing.
- `/design` is the data agent's. It was sent the export names and props after a16bdde.
