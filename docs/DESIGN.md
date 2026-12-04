# Design system

Dark only. One typeface. Tokens live in `src/app/globals.css` under `@theme`; Tailwind's default colours, type sizes, radii, shadows and easings are switched off, so only the values below exist as utilities.

## Colour

Greys are tinted cool (hue 210) so they sit with the accent. Surfaces step lighter as they come forward.

| Role | Token | Value | Use |
| --- | --- | --- | --- |
| `sunken` | grey-950 | `#0c0e10` | Sidebar, sheet |
| `page` | grey-900 | `#121417` | Page background |
| `well` | grey-850 | `#181b1e` | Inset areas: inputs, segmented track, formula blocks |
| `card` | grey-800 | `#1e2124` | Cards and tiles |
| `raised` | grey-750 | `#25292c` | Selected control, nav marker, row hover |
| `line` / `line-strong` | | `#31363a` / `#42474d` | Gridlines, row dividers / axis baselines |
| `ink` | grey-100 | `#e9edf1` | Figures, titles (13.8:1 on card) |
| `ink-2` | | `#bfc7cf` | Body text, tile labels, legends (9.4:1) |
| `ink-3` | | `#a0a8b1` | Notes, footnotes, axis ticks, table headers (6.7:1) |
| `ink-4` | | `#838c95` | Empty-value dashes, placeholders, disabled controls (4.7:1 on a card) |

| Series | Token | Value | Use |
| --- | --- | --- | --- |
| Accent | accent-400 | `#31edc4` | QFEX, the primary series, "up". Ramp 50 to 900. |
| Periwinkle | peri-400 | `#909cea` | Second series, trade.xyz |
| Amber, sky, rose | 400 steps | `#f3bc5e`, `#5ec1f3`, `#f288af` | Asset classes 3 to 5 |
| Coral | coral-400 | `#f7806e` | "Down" and losses, always with an arrow or sign |

Rules:

- Colour follows the entity. Asset classes are always US stocks accent, world stocks periwinkle, commodities amber, indices sky, currencies rose, in that order (`src/lib/series.ts`). Venues: QFEX accent, trade.xyz periwinkle, the rest grey.
- Text never wears a series colour. A dot beside the label carries identity. The one exception is signed profit and loss.
- The class palette passes the dataviz validator for adjacent pairs (stacks, donut) on the card surface. It is deliberately brighter than the validator's lightness band, as the brief asked, and sky and periwinkle are too close for scatter plots, so it is not used there.
- No gradients on text, no glow, no purple.
- Contrast: anything that carries information is `ink-3` or brighter, which clears 4.5:1 on every surface text sits on (card, raised, popover). `ink-4` clears 4.5:1 on a card only, so it stays off raised controls and popovers.

## Type

Inter variable (`next/font`, optical-size axis on). Features on everywhere: `ss01` open digits, `ss03`, `calt`. Figures that line up in a column (tables, lists, axes, tooltips) use `.num`, tabular lining figures. Figures that stand alone (tiles, in-card stats, gauge centres) use `.fig`, proportional lining figures, so "$1.24M" sets as evenly as a word.

| Token | Size / line | Tracking | Use |
| --- | --- | --- | --- |
| `xs` | 12 / 16 | +0.005em | Notes, legends, ticks, axis units, `.label-caps` (uppercase, +0.06em) |
| `sm` | 13 / 20 | 0 | Table cells, ledes |
| `base` | 14 / 22 | −0.003em | Body, nav |
| `md` | 16 / 24 | −0.011em | Card titles, page description |
| `lg` | 20 / 28 | −0.017em | In-card stats |
| `xl` | 24 / 30 | −0.021em | Page title |
| `2xl` | 32 / 36 | −0.028em | KPI figures (set at 0 tracking), hero figure on phones |
| `3xl` | 44 / 48 | −0.035em | Hero figure from `sm` up (set at 0 tracking) |

Hierarchy comes from weight (500, 600) and ink colour before size.

Rules for numbers:

- A number is one string at one size, one weight and one colour: "$184M", "1.8 bps", "3.88%", "−5.56 pts". The currency sign, the decimals, the K/M/B suffix and the unit are never smaller, lighter or dimmer than the digits. `Figure` takes the formatted string and nothing else.
- No split numerals anywhere: not in tiles, stats, gauges, tables or tooltips. What qualifies a number (a range, a comparison, a date) goes on its own line under it, in `ink-3`.
- Large figures are semibold `ink` at 0 tracking. Tighter tracking makes "$519M" and "1.8" close up.
- Nothing is set below 12px. There is no 11px step.

## Space, radius, depth

- Spacing uses the 4px scale at steps 1, 2, 3, 4, 6, 8, 12, 16, 24. Grid gap 16px, 24px from `xl`. Card padding 16px, 24px from `sm`.
- Radius: 2 (bars), 6, 8, 12 (controls), 16, 22 (cards).
- Light comes from above. `e0` is a well (inset). `e1` card, `e2` raised control, `e3` popover, `e4` sheet: each is a 1px top highlight plus a soft shadow that deepens with height. Utilities: `surface-well`, `surface-card`, `surface-raised`, `surface-pop`.

- Selection is a fill, not an edge. The current page in the nav is a raised fill with `ink` text and an accent icon; there is no accent bar on the side. The same goes for segmented controls and filter chips.
- Tables: 13px cells, 12px headers in `ink-3`, 40 or 48px rows, a `line` hairline under every row. Tooltips and hints are 13px on a popover surface with `ink` values.

## Charts

- Tremor Raw on recharts 2, in `src/components/charts/tremor`, restyled to the tokens. `TimeChart` and `CategoryBars` wrap them.
- Bars are capped: a 2px full-colour cap on a tinted body, at most 24px wide. Vertical bars (time charts, sparkline bars, the histogram) fade from about 70% under the cap to about 28% at the baseline, which keeps a field of thin bars from reading as a flat block while the foot of each bar stays visible. Horizontal bars (bar lists, paired bars, the bullet) have an even 45% body with no fade: a short bar has to show where it starts.
- Paired bars: each bar carries its venue name at its start and its value at its end, so a row reads without a legend, and the card has none. A hairline (`line`) separates the rows. Lines are 2px. Stacked segments keep a 1.5px gap.
- One y-axis per chart. Dollar axes show bare numbers under a "Unit: $M" label. Axis maxima are rounded so gridlines land on round numbers.
- Two or more series get a legend. Every chart has a text name (`role="img"`), and a hover tooltip.
- Custom marks in plain HTML and SVG: heatmap, dumbbell plot, paired bars, bullet, histogram, gauge, sparkline.

### When the data is lopsided

Real data has empty groups and outliers. The rules, so every chart handles them the same way:

- An asset class with no markets, or no volume in the range shown, is left out of the chart, its legend and its filter chip. The other classes keep their colours.
- A share that is real but rounds to zero reads `<0.1%`, never `0.0%`.
- One outlier must not flatten the rest. The weekend scatter frames about 97% of the moves and pins the few beyond it to the edge, with a count under the plot. The profit chart leaves off a top account that earned more than three times the next one and says so above the plot. Tooltips and tables always keep the true value.
- On the cost plot, a reading more than 2.5 times the next one is pinned to the end of the scale and drawn hollow. Its figure stays in the value column and the footnote says what a hollow dot means.
- When one venue dwarfs the others, a control sets it aside. The scale never goes logarithmic and never gets a second axis.
- A total is only printed where its parts add up to it. The class donut shows the leading class's share in the centre, not a dollar total.
- A comparison uses the basis that is the same for both sides. Execution compares order-book cost by default, because the taker fee depends on a trader's tier. A control adds the fee read for each market and names the tiers. Every figure on the page follows the control, and the table shows both bases side by side.
- An estimate with a wide range shows its low end as the figure, marked `+`, with the high end beside it and the basis in a hint.
- Cards in a row share a height. A card that would be hollow gets content that earns the space (a trend, the other end of a list, a breakdown) or its neighbour's chart grows to match (`TimeChart fill`). A footnote that repeats the lede is removed.
- On a phone, axis labels thin to every other one, counted from zero so zero stays. A column that is derived from its neighbour (funding per day) is dropped before the table scrolls.

## Motion

CSS only. Curves: `--ease-out` (0.23, 1, 0.32, 1) for entrances, `--ease-in-out` (0.77, 0, 0.175, 1) for things that move on screen, `--ease-drawer` for the sheet.

| What | How |
| --- | --- |
| Cards, first page of a visit | Fade and 8px rise, 280ms, staggered 45ms by `--i` |
| Cards, every later page | One 160ms fade, no rise, no stagger |
| KPI figures | Characters settle in turn (`settle`) on the first page. After that a figure that changes re-settles in 200ms with no stagger, and only the characters that changed move. |
| Chart series | Draw in once when first scrolled into view on the first page (`Draw`, 900ms). Range changes, toggles and later pages are instant. |
| Loading skeleton | Held back 240ms, so a fast page never flashes it |
| Nav marker, segmented thumb | Slide 200ms on pointer; jump on keyboard and on first paint |
| Pressables | `scale(0.97)` on `:active`, 140ms |
| Hover | Only under `(hover: hover) and (pointer: fine)` |
| Tooltips | 160ms from their origin; instant once one is open |
| Mobile sheet | 280ms slide, native `<dialog>` |

`Providers` sets two flags on the root element: `data-loaded` once the first entrance is over, `data-nav` once the visitor has moved to another page. The stylesheet shortens the entrance under the first and turns chart draw-in off under the second. Only timing and distance change, never the animation name, so nothing already on screen replays when a flag lands.

Only `transform`, `opacity` and `clip-path` animate. Under `prefers-reduced-motion` everything becomes a short fade.

## Copy

All visible text is in `src/content/copy.ts` and `src/content/method.ts`, under stable keys. Labels sit next to their values.
