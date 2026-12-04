# Review: shared UI building blocks (charts, ui, lib, globals.css)

Reviewed by reading the current code of src/components/charts/**, src/components/ui/**, src/lib/** (not format.ts, except for the few helpers the components call) and src/app/globals.css, against CLAUDE.md and docs/DESIGN.md. Nothing was run in a browser. Every finding below comes from reading code. Where I could confirm against the data, I say so.

## Bugs

### 1. Heatmap tooltip can widen the page on a phone
`src/components/charts/heatmap.tsx:91-100`
The tooltip is placed at `left: (hour+0.5)/24`, then `-translate-x-1/2`, with `min-w-40` (160px). At hour 23 its centre sits about 7px inside the grid's right edge at 340px, so about 73px of it hangs out. On a phone the card padding plus page gutter is 32px, so about 40px lands past the viewport. It is `absolute`, nothing in the chain clips (no `overflow-*` on Card, main or layout), so it becomes scrollable overflow and the page scrolls sideways. Hour 0 pokes about 40px past the left edge the same way, and the row labels sit under it. On touch it also never clears: `onMouseEnter` fires from the tap, and `mouseleave` only fires when the next tap lands elsewhere.
Fix: clamp the anchor, for example `left: clamp(5rem, X%, calc(100% - 5rem))` with the translate removed for the clamped cases, or flip to `translate-x-0` / `-translate-x-full` when `hour < 4` / `hour > 19`. Clear `hover` on `onPointerLeave` and on `pointerType === 'touch'` after a timeout, or on the next outside tap.

### 2. Hints (the info buttons) cannot be opened by touch
`src/components/ui/hint.tsx:9-29`
Radix Tooltip ignores touch pointers on the trigger and does not open on focus after a pointer-down. So on a phone or tablet the explanation text is reachable only through the button's `aria-label`; a sighted touch user sees nothing. Hints carry real content here (Kpi `hint`, Stat `hint`, table header `hint`, estimate bases), and DESIGN.md has a whole Touch section that assumes taps work.
Fix: for coarse pointers use a controlled `Tooltip.Root open={open} onOpenChange={setOpen}` with the trigger's `onClick` toggling it and an outside tap closing it, or switch the touch case to `@radix-ui/react-popover`. The table header variant (data-table.tsx:208) needs the same, and there the click is already used for sorting, so a popover on the info icon is the cleaner split.

## Risks

### 3. A line or area series with exactly one real point draws nothing
`src/components/charts/time-series.tsx:81` with `tremor/LineChart.tsx` / `AreaChart.tsx` `hasOnlyOneValueForKey`
Tremor draws a lone dot when a series has one value, by checking `hasOwnProperty` on each row. `TimeChart` writes `point[s.label] = undefined` for every row, so every row owns the key and the check returns false. A series that has a single non-null day (a venue that appeared today, a share series that starts on the last day of the window) is then neither a line nor a dot. Failure case: Compare "venue lines" with `ranged={false}` and a venue whose history has one number; or `d7` on a series that began 6 days ago and is null before.
Fix: only set the key when the value is a number (`if (typeof v === 'number') point[s.label] = v`). Missing keys read as gaps in recharts, same as `undefined`, and the one-value check then works.

### 4. TimeChart ignores negative values
`time-series.tsx:74-91, 128, 143` and `tremor/getYAxisDomain.ts:8`
`top` starts at 0 and only grows, the y domain's lower bound is fixed at 0 unless `autoMin`, and `max === 0` shows the "no data" state. A negative value is clipped under the axis. A series that is all negative shows "no data" instead. No current chart has negatives (volume, OI, shares), so this is latent. It matters the day someone feeds it funding, net flow or P&L.
Fix: either document "non-negative only" next to the props, or track `min` and pass `minValue={niceMin(min)}`.

### 5. Clearing the search drops keyboard focus; the input's name grows when text is typed
`src/components/ui/controls.tsx:92-116`
The clear button is rendered only while `value` is non-empty. Pressing it empties the value, the button unmounts, and focus falls to `<body>`. A keyboard user has to tab from the top of the page again. Also the button is inside the `<label>`, so the label's text alternative includes the button's `aria-label`: the input is announced as "Search markets Clear search" while there is text.
Fix: keep a ref to the input and `inputRef.current?.focus()` in the clear handler. Move the button out of the `<label>` (make the wrapper a `div` and use `htmlFor`/`id` or `aria-label` on the input).

### 6. Two slide animations ignore reduced motion
`segmented.tsx:50-53` (thumb `transform 220ms`) and `nav.tsx:72` (`transition-transform duration-200`). The reduced-motion block in globals.css covers `.enter`, `draw-*`, `.hint`, the sheet and the progress bar, but not these. The rule at the top of that block says "keep fades, drop movement".
Fix: `motion-reduce:transition-none` on the nav marker; for the thumb, put the transition in a class (`.thumb-slide`) and zero it in the media query, or add `motion-reduce:` to the inline logic via a class.

### 7. CategoryBar prints shares that may not add up
`src/components/ui/category-bar.tsx:17, 29`
Each part is `Math.round(value/total*100)` on its own, in the `aria-label` and in every segment `title`. DESIGN.md: "A total is only printed where its parts add up ... rounded by largest remainder (`sharesOf`)". 34.5 / 32.5 / 33 reads 35, 33, 33 = 101 (and `Math.round` of 0.4% reads 0%, where the rule says `<0.1%` never `0.0%`).
Fix: use `sharesOf` from `@/lib/format` for both strings.

### 8. Hidden-until-JS charts: SSR HTML is blank without scripts
`globals.css:484-489, 791-793` and `ui/draw.tsx`
Server HTML carries `data-draw="pending"` and the rules set `opacity: 0` on every `.draw-*` mark and on `.recharts-line/area/scatter/pie`. If hydration fails, JS is blocked, or the page is printed or captured before the observer fires, the heatmap cells, histogram bars, paired bars, bar lists, dumbbells, gauge rings and category bars are invisible. (The skeleton ghost covers recharts plots only.) Confirmed on /markets: three `data-draw="pending"` wrappers in the server HTML.
Fix: wrap the `pending` rules in `@media (scripting: enabled)` (supported in current evergreen browsers), so with no scripting the marks are simply shown.

### 9. Charts with no keyboard route to their values
- `charts/heatmap.tsx` is `role="img"` with mouse-only hover; the label has only the peak and quiet hours. A screen reader or keyboard user cannot get the other 166 values.
- `charts/histogram.tsx` is `role="img"` and the per-bar `title` is dropped (children of an img are presentational). The counts live only in whatever `ariaLabel` the caller builds; I did not check the callers.
- `tremor/ScatterChart.tsx` has no `accessibilityLayer`, and the caller sets `role="img"` on the wrapper (hours-panels.tsx:263).
DESIGN.md says "A chart takes focus on its plot ... and moves its tooltip with the arrow keys", which holds for TimeChart and CategoryBars only. Fix: put a visually hidden `<table>` or `<ul>` next to each of these, or make the plot a `tabIndex=0` roving grid.

### 10. Draw-in can be cut short on long lists
`ui/draw.tsx:33-34`, `histogram.tsx:57,63`, `dot-plot.tsx:51`
The `done` timer is a fixed 1200ms. When `done` is set the `[data-draw='run']` rule stops matching and anything still animating snaps to its end state. Histogram count labels start at `200 + k*50` and run 360ms, so bin 13 and beyond finish after 1200ms. DotPlot rows start at `k*40` plus 360ms, so row 22 and beyond do. Current bin and row counts were not checked. Fix: derive the timeout from the largest `--n`, or let `animationend` count rather than a timer.

### 11. Lead x-axis labels have no year; the range will be ambiguous from late Feb 2027
`time-series.tsx:77` (`dateShort(row.d)`)
The history is 281 days now (2026-02-26 to 2026-12-03). After 365 rows the "All" range has two "26 Feb" ticks. The tooltip is fine (it uses the full date from `_d`), recharts keeps duplicate categories apart (`allowDuplicatedCategory` defaults true), so nothing breaks, but the axis reads ambiguously. Fix: add the year to tick labels when the window spans more than 365 days, or label with `Feb '27` style for the first tick of each year.

### 12. Mobile nav sheet does not stop the page scrolling behind it
`nav.tsx:144-166`. `showModal()` makes the page inert but does not lock scroll. A wheel or touch drag over the backdrop scrolls the page. Not tested on a device. Fix: `overscroll-behavior: contain` on the dialog plus `body:has(dialog[open]) { overflow: hidden }`.

## Nits

- `ui/count-up.tsx:59-62`: the cleanup writes the old `value` into the text node. React updates the child text first and runs layout-effect cleanups after, so if `value` changes while the 600ms count is running (or during the first 1.6s, before `data-loaded`), the old text is restored and the new effect then returns early. Only the first 1.6s of the first page load can hit it. Fix: in cleanup, only reset if `node.nodeValue !== value` is the old string, or drop the reset since the effect writes `value` at `t >= 1` anyway.
- `ui/bar-list.tsx:76` with `globals.css:417`: `.row-lift:focus-visible::before` never applies, because focus lands on the `<a>` inside the `<li>`, not on the `li`. Use `&:has(:focus-visible)::before`.
- `charts/histogram.tsx:56`: a zero count is `text-ink-4`. DESIGN.md reserves ink-4 for empty-value dashes and placeholders; a "0" is a value, so ink-3.
- `charts/spark.tsx:19`: fewer than 2 values returns `null`, so a market with one day of history shows an empty table cell with no dash. Callers: markets-board.tsx:241.
- `charts/time-series.tsx:102`, `category-bars.tsx:62`: `Tip` is declared inside render, so its identity changes each render and recharts remounts it. It is stateless, so harmless today. Hoist it, or pass the data through a ref.
- `ui/data-table.tsx:84-92`: the `sorted` memo depends on `columns`, which markets-board.tsx:270 rebuilds every render, so the 237-row sort reruns on every keystroke and toggle. Cheap at this size. `useMemo` the columns in the caller, or key the memo on `sort`/`rows` only.
- `ui/range.tsx:12`: the default context has a no-op `setRange`, so a `RangeSelect` outside a provider silently does nothing.
- `ui/data-table.tsx:192`: an unsortable header with a hint renders `<span tabIndex=0>` with no role; the focus stop has no announced purpose until the tooltip opens.
- Dead code: `tremor/SparkChart.tsx` (291 lines, imported nowhere); `.tip` and `.tip[data-open]` CSS and their reduced-motion rule (globals.css:678-692, 768-772); tokens `--ease-in-out`, `--ease-hover`, `--dur-base`, `--dur-slow`, `--color-pop`; the `.draw-x` selectors (no element uses the class, only the recharts selectors fire); `@utility grid-cols-24` and `grid-rows-7` duplicate Tailwind v4's built-in numeric utilities. In `tremor/*Chart.tsx` the legend, slider and `onValueChange` machinery is unreachable (every caller passes `showLegend={false}` and no `onValueChange`).
- `tremor/BarChart.tsx:466-495` and the other two charts' default `ChartTooltip` use `border-line` for the header rule, while `chart-tip.tsx:31` uses `line-strong`. Unused today because every caller passes `customTooltip`.

## Checked and fine

- Hooks order: TimeChart's early return comes after all hooks. Spark calls `useId` before its early return. NavList, MobileNav, Segmented, Draw, NavProgress cleanups (timers, ResizeObserver, IntersectionObserver, document click listener) all release what they take.
- Hydration: no `Date.now`, `Math.random` or `window` reads in render in scope. `AsOf` sets the relative time in an effect. `Figure` settle and CountUp render the final string on the server. `useId` ids contain no `:` with React 19.3 (`_r_x_`), so `url(#id)` references are valid.
- Single-sided borders: the only ones in scope are structural (table row dividers, histogram baseline, dot-plot row dividers, tooltip total rule). No decorative edge.
- Tailwind v4: `h-104`, `size-*`, `pointer-coarse:`, `group-focus-visible/sort:`, `bg-linear-to-t`, `from-accent-400/28`, `!absolute`, and custom `@utility` with variants (`data-[state=on]:surface-raised`) all resolve with the theme resets in place. Layer order is right: unlayered reduced-motion and `[data-loaded]` rules override the utility layer as intended; the base `:focus-visible` radius loses to `rounded-*`.
- Empty and one-point data: TimeChart (empty, all zero) shows `Empty`; Histogram with no bins gets `max=1`; PairedBars and BarList with zero totals give zero widths; Gauge clamps and tolerates null/NaN; NumberLine and DotPlot guard `span || 1`.

## Not checked

- Anything in a browser: no rendering, no console read, no touch or keyboard run-through. Findings 1, 2, 6, 8, 10, 12 should get a quick manual confirmation (phone width for 1; a touch device for 2 and 12).
- `src/lib/format.ts` (out of scope) and `src/content/copy.ts`; the page-level components in `src/components/pages/**` except where a caller was needed to judge a finding (markets-board, hours-panels, compare-panels).
- Whether `ariaLabel` strings passed to Histogram, Heatmap and ScatterChart include their values.
- Actual bin and row counts for finding 10.
- Colour contrast numbers in DESIGN.md (taken as given), recharts internals beyond the version in node_modules (2.15.4), and the unused Tremor legend/slider code paths.
