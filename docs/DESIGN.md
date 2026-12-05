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

- Colour follows the entity. Asset classes are always US stocks accent, world stocks periwinkle, commodities amber, indices sky, currencies rose, in that order (`src/lib/series.ts`). Venues: QFEX accent, trade.xyz periwinkle, Lighter amber, Variational rose, Ostium sky. Venues and asset classes share the categorical hues but never appear in the same chart. Lighter sits next to trade.xyz in the share bar, so it takes the warm hue that stands furthest from periwinkle.
- Text never wears a series colour. A dot beside the label carries identity. The one exception is signed profit and loss.
- The class palette passes the dataviz validator for adjacent pairs (stacks, split bars) on the card surface. It is deliberately brighter than the validator's lightness band, as the brief asked, and sky and periwinkle are too close for scatter plots, so it is not used there.
- No gradients on text, no purple.
- Glow is rationed. A faint halo in the accent (`halo`, `halo-line`, `shadow-peak`) marks the one thing in a view that is "on": the current page's nav icon, a lone accent line or area, the busiest cell of the heatmap. Six pixels of blur at under half strength; never on text, never on a second series, never in another hue.
- The accent may tint a surface in two places only: a wash on the page background (4% at the top, gone by mid-screen) and behind the lead figure of a page (`surface-hero`, 8% in the corner). Both are radial and fade to nothing; neither has an edge.
- Behind everything sits a 32px grid of 1px lines at 4% white (`body::after`), on the spacing scale. It is masked to the top of the screen like the wash and fixed to the viewport, so it never shows behind dense tables and does not scroll with the cards.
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
- Nothing is set below 12px, with one exception: the small print at the foot of the sidebar is 10px (`text-2xs`, see Sidebar foot). There is no 11px step.

## Space, radius, depth

- Spacing uses the 4px scale at steps 1, 2, 3, 4, 6, 8, 12, 16, 24. Grid gap 16px, 24px from `xl`. Card padding 16px, 24px from `sm`.
- Radius: 2 (bars), 6, 8, 12 (controls), 16, 22 (cards).
- Light comes from above. `e0` is a well (inset). `e1` card, `e2` raised control, `e3` popover, `e4` sheet: each is a 1px top highlight plus a soft shadow that deepens with height. Utilities: `surface-well`, `surface-card`, `surface-raised`, `surface-pop`.

- The lead tile of a page is `surface-hero`: the card, plus the accent wash and an accent tint in its top highlight and its shadow. One per page (Overview: 30-day volume; Around the clock: off-hours share; Compare: the share figure; Leaderboard: combined profit). Markets and Method have none.
- One elevation step under the pointer. KPI tiles and the lead tile carry `lift`: a layer with the next shadow up and a 2% lighter face fades in over 120ms. Nothing moves, because a tile that rose would read as a button. Rows in a bar list carry `row-lift`: a raised fill fades in behind the row, the same idea as the table row hover. Both are opacity only, so they can be interrupted, and both sit under `(hover: hover) and (pointer: fine)`.
- The selected segment of a segmented control is `surface-thumb`: raised, with a brighter top edge (17% against 9%) so it reads as the one lit key in the well.
- No single-sided borders as decoration: no accent bar on one edge of a card, row or tab, no rule along one side for emphasis. Emphasis is a fill, a shadow or a halo, which go all the way round. Hairlines between table rows and list entries are structure, not decoration, and stay.
- Selection is a fill, not an edge. The current page in the nav is a raised fill with `ink` text and an accent icon; there is no accent bar on the side. The same goes for segmented controls and filter chips.
- Tables: 13px cells, 12px headers in `ink-3`, 40 or 48px rows, a `line` hairline under every row. Tooltips and hints are 13px on a popover surface with `ink` values.
- Tooltips (`surface-pop`): near-black (`pop`, grey at 4.5% lightness) at 95% opacity with a 12px backdrop blur and a faint hairline edge, so they read over any chart or card. Hints carry a 12 × 6 notch toward what they explain. Chart tooltips follow the pointer and have no notch. An event row on This week opens its countdown from anywhere on the row, but the hint points at the date.

## Charts

- Tremor Raw on recharts 2, in `src/components/charts/tremor`, restyled to the tokens. `TimeChart` and `CategoryBars` wrap them.
- Bars are capped: a 2px full-colour cap on a tinted body, at most 24px wide. Vertical bars (time charts, sparkline bars, the histogram) fade from about 70% under the cap to about 28% at the baseline, which keeps a field of thin bars from reading as a flat block while the foot of each bar stays visible. Horizontal bars (bar lists, paired bars) have an even 45% body with no fade: a short bar has to show where it starts.
- Paired bars: each bar carries its venue name at its start and its value at its end, so a row reads without a legend, and the card has none. A hairline (`line`) separates the rows. Lines are 2px. Stacked segments keep a 1.5px gap.
- One y-axis per chart. Dollar axes show bare numbers under a "Unit: $M" label. Axis maxima are rounded so gridlines land on round numbers.
- Two or more series get a legend. Every chart has a text name (`role="img"`), and a hover tooltip.
- Custom marks in plain HTML and SVG: heatmap, dumbbell plot, paired bars, number line, histogram, gauge, sparkline.

### When the data is lopsided

Real data has empty groups and outliers. The rules, so every chart handles them the same way:

- An asset class with no markets, or no volume in the range shown, is left out of the chart, its legend and its filter chip. The other classes keep their colours.
- A share that is real but rounds to zero reads `<0.1%`, never `0.0%`.
- One outlier must not flatten the rest. The weekend scatter frames about 97% of the moves and pins the few beyond it to the edge, with a count under the plot. The profit chart leaves off a top account that earned more than three times the next one and says so above the plot. Tooltips and tables always keep the true value.
- On the cost plot, a reading more than 2.5 times the next one is pinned to the end of the scale and drawn hollow. Its figure stays in the value column and the footnote says what a hollow dot means.
- When one venue dwarfs the others, a control sets it aside. The scale never goes logarithmic and never gets a second axis.
- A total is only printed where its parts add up to it. Shares of a whole are rounded by largest remainder (`sharesOf` in `src/lib/format.ts`), so the printed figures sum to exactly 100.
- A comparison uses the basis that is the same for both sides. Execution compares order-book cost by default, because the taker fee depends on a trader's tier. A control adds the fee read for each market and names the tiers. Every figure on the page follows the control, and the table shows both bases side by side.
- An estimate with a wide range shows its low end as the figure, marked `+` ("$1.24M+"). The high end and the basis are in the hint, and the change beside it is of the low end. A range as the figure ("$1.2–13M") reads as noise.
- A change sits next to the number it was worked out from. When a live figure carries a change between day-end closes, the tile shows the latest close and its day under the change, and the hint gives both closes.
- Cards in a row share a height. A card that would be hollow gets content that earns the space (a trend, the other end of a list, a breakdown) or its neighbour's chart grows to match: `TimeChart fill`, `CategoryBars fill`, `Histogram fill` (bars keep their share of a taller row), and the hour grid, whose seven rows share the card's height from `xl` up (capped at 320px). A footnote that repeats the lede is removed.
- A footnote is one line and says one thing the chart cannot: a caveat or how to read a mark. Definitions, fee rates, session rules and classification rules live on Method.
- A row of stats inside a card sizes by the card, not the screen (`@container`): a card is narrower at 1440 beside a neighbour than at 900 on its own.
- On a phone, axis labels thin to every other one, counted from zero so zero stays. A column that is derived from its neighbour (funding per day) is dropped before the table scrolls.

## Sidebar foot

- The sidebar and the phone menu end with the same foot (`SideFoot` in `src/components/ui/nav.tsx`): the data time, the disclaimer, a plain link to qfex.com and the credit.
- No referral links anywhere on the site. A Join QFEX referral button was removed on 2026-12-05 so the site reads as independent analytics, not a funnel. The link to the exchange is plain text, no code, no button.
- Everything under the button is `text-2xs` (10px), the only use of that size.
- The button and the credit link carry `hit`, so each is a 44px target under a finger: the button draws at 36px and the link is one line of 10px text.

## Pages

Seven pages, in nav order: Overview, Trading hours, Compare, Markets, Live, Leaderboard, Method. Old addresses (`/share`, `/execution`, `/funding`, `/traders`, `/calendar`) redirect permanently in `next.config.ts`.

- A page opens with what a reader came for, then how it changed, then the detail. Fixed-window figures come first; charts that follow a control come after it.
- A control sits with what it drives. The range selector is in a section heading (`SectionHead`, "Over time") above the charts that follow it, never in the page header: the tiles above it are fixed windows and say so in their labels. Cards under a section heading are `nested`, so their titles drop to `h3`.
- A figure is shown once. A chart that repeats a neighbour is removed (the hero's 30-day bars, the class donut) and its one useful number moves into the neighbour.
- Two measures of one thing share a card behind a segmented control (open interest or volume; indexed or dollars; shared tickers or all measured). Lines of very different size start indexed to 100, so the small venue is not a flat line under the large one.
- Views of one list share a page. Markets holds the table, funding and earnings as three views behind one control. All three are rendered; the address (`?view=funding`) picks one before first paint through a small inline script and a `data-view` attribute, so a deep link never flashes the wrong view.
- Two venues on the same measures go in a scorecard: one row per measure, one column per venue, the venue ahead in a raised cell (`grey-700`, semibold, with "Ahead" for screen readers; the key in the card header is one such cell holding the word "Ahead"). No sentences and no green or red: the cell does the work. "Ahead" is lower for costs, higher for the rest; equal or missing values mark nobody. Compare opens with it (`Scorecard`).
- A like-for-like figure outranks a wider one. Around the clock leads with the off-hours share on the tickers both venues list, as two figures on one 0 to 100% scale; the all-markets figure has no rival to stand against, so it sits under it with a small gauge.
- A sample says how big it is. Execution names when the books were read and how many tickers were closed; the weekend chart gives the number of weekends, the leave-one-out range, and each weekend on its own.
- Live data says it is live. Live (`/live`) and the Markets table read QFEX's websocket in the browser (`src/lib/live/feed.ts`: one shared connection, a channel per hook, closed while the tab is hidden, reconnect with backoff). Where the feed drives a figure, `LiveStatus` (a dot and a word: Connecting, Live, Reconnecting, Paused) sits next to it; Live's header shows it in place of the as-of time. Footnotes say which columns are live and which are hourly. Until the first message arrives, a live table shows the hourly figures (Markets) or a waiting state (Live), never zeros.
- A lower bound is marked `≥`, never left blank. A value that is not comparable (paused funding, no reference market) says so in words in the cell.

## Tables

- A table runs at page height. There is no inner scroll box. Its header is a separate strip that sticks to the top of the viewport (below the top bar on phones) and follows the rows sideways. The real column headers sit in the table for screen readers, with `aria-sort`.
- Columns have fixed widths (`w`) that fit their widest value and their header. On the Markets table they add up to the card at 1440px, so nothing scrolls sideways on a desktop.
- When the table is wider than its card, the first column stays put, with a fill of its own only then (`data-wide`, `.t-pin`), and a fade on the right edge says there is more (`data-more`, `.t-fade`).
- The sorted column has a tinted body and an accent arrow in its header (`ArrowUp` or `ArrowDown`). Unsorted sortable headers show a two-way arrow (`ArrowUpDown`) on hover and on focus. Both sit in one 14px slot, so a header is the same width sorted or not. The two icons are tuned to read as one size and weight: the single arrow is 14px at stroke 2.5 (8.2px of ink, 1.46px line), the pair is 12px at stroke 2.75 (9 by 8px of ink, 1.38px line). A pair of chevrons was dropped because its ink was 5 by 8px beside the arrow's 8 by 8.
- Short tables inside cards (`sticky={false}`, `dense`) keep their header in place.
- Dollar figures are US dollars everywhere. A market quoted in another currency carries its currency code next to the symbol and its local price in the cell's title.
- Rows that are over (a past event) drop to `ink-3`. The next one carries an accent chip.
- A long table shows the first 50 rows of the current sort (`limit`), with "Show all 237" under it and "Show top 50" to fold it back. The cut comes after the sort, so sorting by funding shows the 50 highest of all markets, not a re-order of the 50 busiest. A search is never cut short.
- Single-choice filters are chips (`Chips`); an on-off filter is one chip of the same shape with `aria-pressed` (`Chip`), set a little apart from the group.

## Touch and keyboard

- Every target is at least 44px tall under a coarse pointer, without changing how it looks: `hit` adds an invisible 44px box, and inline links in a row grow to `h-11`.
- One focus ring: 2px accent, 2px offset, on everything. The outline colour is set on every element in the base layer, because `transition-colors` also transitions `outline-color` and a ring would otherwise start at the text colour (grey on sort headers, ink on controls) for 150ms.
- Chips that wrap sit 12px apart under a coarse pointer, so one row's 44px target does not eat the next.
- A tap pad must not be covered by what follows it. The hint button sits one layer up (`z-[1]`), because the figure under a label was taking the bottom 5px of its pad. Table header cells are 44px tall under a coarse pointer, since the header strip clips the pad of a sort button.
- Hints open on hover, on focus and on a tap (`Hint`). A second tap, a tap elsewhere or a scroll closes one. A sort header with a hint sorts and shows its hint on the same tap.
- The heatmap tooltip is centred on its cell and then held inside the grid, so it never leaves the screen at hour 23 or covers the day labels at hour 0. A finger reads along a row by dragging; an up or down drag still scrolls the page. The value stays for 2.5 s after the finger lifts, and goes on a tap elsewhere.
- Clearing the search keeps focus in the field. The clear button sits beside the input, not inside its label.
- The page behind the open nav sheet does not scroll.
- No rule above a link or a button that closes a card ("All markets", "Show all 237"). The last table row has no divider either; space does it.
- A link to an anchor lands on it on load. The page content is streamed into place a moment after the document loads, so the browser's own jump finds nothing; a small inline script in the root layout waits for the target and scrolls to it (about 200ms).
- The footer has no rule above it. Space (64px) separates it from the page. A chart takes focus on its plot, shows the ring on its frame, and moves its tooltip with the arrow keys.
- Funding signs: longs pay is accent, shorts pay is coral, exactly zero is grey. Periwinkle stays for venues. In the histogram zero is a bar of its own with its label centred under it, so the bars above zero add up to the "longs pay" tile.

## Pictograms

IBM pictograms (Carbon, `@carbon/pictograms-react`, Apache-2.0): thin line drawings on a 32-unit grid. They are decoration. Lucide stays the icon set for anything that is pressed or that carries meaning.

**Where they go**

- KPI tiles. Every tile in a row gets one, or none does. The mark pictures the tile's subject: banknotes changing hands for volume, a stack of contracts for open interest, a receipt for fees.
- Cards whose header is a title and a lede. A chart card takes the mark for its subject when there is a plain picture for it (a clock on the hour-of-week heatmap, a target on the hit rate, a bank on the T-bill comparison) and otherwise the mark for its chart's form: bars, line, shares of a whole, histogram, scatter.
- Untitled cards whose top right corner is empty: a lead tile, the off-hours band on the Overview.
- A legend is not a header control. It sits in the summary row, right of the stats where there is room and under them where there is not, so the corner stays free for the mark. Daily volume, the funding Distribution and Profit and loss by rank follow this.
- A card with a real control in its header (a segmented control, a search field, a button) keeps the control and has no mark. The one card with both is the scorecard, whose single key chip stays beside its mark.
- No mark: tables with controls, the Markets summary band (its bar runs to the corner), Compare's three narrow tiles (229px at most, and two of them carry a sparkline or pips), the Method page.
- Never the same mark twice on one page. The three Markets views count as one page.

| Page | Marks |
| --- | --- |
| Overview | `volume`, `contracts`, `launch`, `fees` on the four tiles; `night` on the off-hours band; `bars` on Daily volume; `line` on Open interest; `share` on Asset class mix; `calendar` on This week |
| Trading hours | `night` on the lead card; `bars` on Volume by session; `clock` on the heatmap; `scatter` on Weekend price vs Monday open; `target` on Direction matched |
| Compare | `scales` on the scorecard; `share` on the lead tile; `globe` on Tracked venues; `median`, `price`, `prices`, `medal` on the Execution tiles; `bars` on Order-book depth |
| Markets | `calendarEvent` on Upcoming earnings; `median`, `weighted`, `treasury`, `pays` on the funding tiles; `histogram` on Distribution; `bank` on Funding rate vs risk-free rate |
| Leaderboard | `trophy` on the lead tile; `bars` on Profit and loss by rank |

**Placement**

- One rule for every card and tile: the drawn ink of the mark sits in the top right corner of the content. Its distance to the card's top edge equals its distance to the right edge, and both equal the card's padding: 24px, and 16px below `sm`. So the ink's right edge is in line with the chart, the legend and everything else in the card, and its top is in line with the title's line.
- The gap is measured to the ink, not to the drawing's 32-unit square. The drawings keep different margins inside that square (a receipt is 20 units wide, a clock 31), so a mark placed by its square is never the same distance from two edges. `CardMark` crops each drawing to its ink (`INK` in `card-pictograms.ts`, the path's `getBBox()`), and the element's box is then the ink's box.
- One size: the 32-unit drawing at 36px, 1.125px to the unit, so no ink is over 36px either way. At 28px the marks were not seen.
- The line is doubled. Each drawing is the filled outline of a 0.72-unit line, 0.8px on screen. `CardMark` adds a stroke of the same width in the same colour with round joins, which makes it 1.6px. Six drawings with rows of text or close bars (`contracts`, `fees`, `pays`, `price`, `treasury`, `histogram`) take a 0.5-unit stroke, a 1.4px line: at the full weight their gaps close on a standard screen. A stroke adds half its width to the ink on every side, and the crop takes that in.
- The box is a whole number of pixels, and the crop starts at the ink's top right corner. A browser paints an inline SVG from a whole pixel: a box 35.4px wide, placed from the right, starts on a fraction and is moved by up to half a pixel sideways. The spare part of a pixel falls on the left and the bottom, the two sides nothing is measured from.
- The mark is positioned, so it adds no height. The title and the first line of the lede keep 48px clear (36px of ink and a 12px gap) through a float in the header's text column: text gives way only where it would reach the mark, and a lede's second line runs the full width. A lede that would have reached the mark takes one more line. A header that also holds something on its right keeps the 48px clear as a whole.
- Where two cards sit side by side with the same kind of row under the header, keep both ledes on the same number of lines, or the rows fall out of line. The Open interest lede is short for that reason: beside Daily volume at 1280px it has 212px.
- On a KPI tile the label gives up 44px while the mark shows, and the info icon stays beside the label.
- A tile shows its mark only when it is at least 260px wide (212px inside its padding), measured on the tile with a container query. Below that the label needs the whole line. So the marks show on two-up rows from 640px and on four-up rows from 1416px; a four-up row between 1280 and 1415px and a two-up row on a phone have none. Every tile in a row is the same width, so a row never shows some and hides others.
- A KPI label that should keep one line beside a mark stays under 168px with its info icon, about 23 characters. "Markets where longs pay" is the widest. "Fees, 30 days (est.)", "Median cost, $10k" and "Median cost, $100k" were shortened to fit.
- Checked by rendering: each mark at 8 device pixels to the pixel with the filter off, the box of the painted ink against the card's box. Top and right gaps are 24.00px (16.00px below `sm`) on a card that starts on a whole pixel, and within 0.5px on a card that starts on a fraction of one (a grid column, a row under a fractional height). On a standard screen that card's own edge is painted on the same whole pixel as the mark.

**Engraving**

A card or tile mark looks cut into the surface, and is easy to see. The line is a mid grey, lighter than the card and under every label and figure. A filter adds a hard shadow over the line and a faint light under it, lit from above like the card's own top edge. Nothing is blurred.

| Part | Where | Token | Value |
| --- | --- | --- | --- |
| The floor of the cut: the line itself | the whole line | `--engrave-groove` | `grey-400`, `hsl(210 9% 58%)` |
| The shadow of the cut's upper edge | outside the line, 1px over it, no blur | `--engrave-shade` | `hsl(210 30% 2%)`, solid |
| The lip of the card's surface, lit | outside the line, 1px under it, no blur | `--engrave-light` | `hsl(210 30% 96% / 0.1)` |
| The whole mark, line and both edges | the element | `--engrave-opacity` | `0.55` |

- One SVG filter, `#engrave`, defined once in the root layout (`src/app/layout.tsx`). Each part is a copy of the line's own shape moved one pixel up or down (`feOffset`), kept only where the line does not cover it (`feComposite`), and coloured from a token (`feFlood`). Lengths are screen pixels whatever the size of the drawing.
- `CardMark` names the filter in a `filter` attribute, not in the stylesheet: a `url(#engrave)` in an external stylesheet is not read as this document's in every browser. The `engraved` utility sets the colour and turns the filter off where a plain line is wanted.
- No blur, and nothing drawn on the line. An earlier version shaded the upper wall and lit the lower wall inside the line (0.6px each, 0.35px blur, shade at 0.6). On a 1.6px line that left no clean edge and the marks read as out of focus. The line now keeps its full width and colour, and the shadow is a solid near-black pixel beside it.
- The shadow is near-black because it has to read as a shadow, not as a soft edge: a part-transparent grey next to a thin grey line looks like blur. The light under the line is kept faint (0.1) for the same reason.
- Why not a dark groove: tried first, with a lit edge under it. Dark on a dark card was not seen at 28px, and at 36px with a doubled line it still did not read well. A cut is seen by the shadow at its edge, not by being darker.
- It is for a card surface only: a card, a KPI tile, the off-hours band, a lead tile with the accent wash.
- No accent, no glow. Never on a figure, never in a table row, never animated. The mark sits under `ink-3` on purpose: the rule that information is `ink-3` or brighter does not apply, because a pictogram is never the only carrier of anything.
- With `forced-colors: active` or `prefers-contrast: more` the filter is off and the mark is a plain line (`CanvasText`, `grey-300`) at full opacity.
- The line was `grey-500` at first and read too dark: a 1.6px line shows darker than its colour. `grey-400` is one step under `ink-3` in the ramp and, drawn this thin, sits behind a lede.
- At full opacity the marks read too bright next to the figures. The whole mark is drawn at 0.55, so the line and its shadow fade together and the cut keeps its shape. A darker line instead would lose the shadow's contrast first. Opacity is 1 where the filter is off.
- State marks are not engraved. They stand where the content would be and are the first thing read in an empty card, and some sit on the page background. They stay a plain `grey-500` line through `Pictogram`.

**In code**

- `CardMark` (`card-pictograms.ts`): `<Card pictogram={<CardMark name="clock" />}>`. It crops, sizes, engraves and hides the mark from readers; `Card` and `Kpi` place it.
- `Pictogram` (`src/components/ui/pictogram.tsx`) draws a plain mark for the states: `lg` 48px in a card, `xl` 64px on a page.
- Two short lists, and nothing else from the library. `statePictograms` (five marks for the states below) may be imported anywhere. `cardPictograms` (`card-pictograms.ts`, 25 marks, each named for what it pictures) is server-only: a mark is drawn on the server and costs the browser no script. A client component that renders a marked card or tile takes the node as a prop from its page. Do not build a name-to-glyph map in a file a client component imports; the bundler then keeps every glyph in it.
- Adding one: import it by name in one of the two lists. For a card mark, add its ink box to `INK` (render it once and read `getBBox()` of its path), check the page does not already use it, and add it to the table above. The package's install script is IBM telemetry and stays off (`allowBuilds: false` in `pnpm-workspace.yaml`).

## Missing data and floors

- A section the snapshot does not carry shows the "No data for this section" state in its own card; the rest of the page still renders. Compare keeps the scorecard and Execution without share data, Hours keeps the weekend study without the hours data, and a calendar that could not be read says so rather than "none scheduled".
- A cost or a depth that is a floor is marked `≥`. A median is marked when a floor sits at or below its middle reading. A count of "cheaper on QFEX" leaves out any ticker where either side is a floor.
- A count of tickers says which set it counts: the measured markets both venues list (Hours), the top 15 shared tickers by QFEX volume (Compare), the tickers read (Execution).
- Method quotes study sizes, windows and dates from the snapshot (`{tokens}` in `method.ts`, filled on the page), so the text cannot drift from the data.

## Motion

CSS only. Curves: `--ease-out` (0.23, 1, 0.32, 1) for entrances and for things that move on screen, `--ease-drawer` for the sheet.

| What | How |
| --- | --- |
| Cards, first page of a visit | Fade and 8px rise, 280ms, staggered 45ms by `--i` |
| Cards, every later page | One 160ms fade, no rise, no stagger |
| KPI figures | Characters settle in turn (`settle`, 380ms, 18ms apart) on the first page. The first character leaves 20ms after its card, so a tile is never up with an empty figure. After that a figure that changes re-settles in 200ms with no stagger, and only the characters that changed move. |
| Lead figure | Counts up from zero in 600ms (`CountUp`, quartic ease-out), once, on the first page of a visit. The server sends the final value; the count starts only if the figure is still fading in when the script arrives, so a number already on screen never drops back to zero. No count under reduced motion. |
| Chart series | Draw in once when first scrolled into view on the first page (`Draw`, 900ms). Range changes, toggles and later pages are instant. |
| Loading skeleton | Held back 240ms, then a 240ms fade. Bars pulse in opacity, 1.6s there and back; each block of the page grid starts 90ms after the one before. See Loading. |
| Page progress bar | 2px accent bar at the top. Appears 150ms after a click on an internal link if the page has not arrived, creeps to 82% (`scaleX`), finishes in 180ms and fades. |
| Hover lift | 120ms `--ease-out`, opacity only |
| Control hover glow | Buttons, chips, segmented controls, search and the menu button take a faint accent ring and glow on hover (`glow`: a `::before` whose opacity goes 0 → 1 in 150ms). Opacity only. |
| Nav marker, segmented thumb | Slide 200ms on pointer; jump on keyboard, on first paint and under reduced motion |
| Pressables | `scale(0.97)` on `:active`, 140ms |
| Hover | Only under `(hover: hover) and (pointer: fine)` |
| Tooltips | 160ms from their origin; instant once one is open |
| Mobile sheet | 280ms slide, native `<dialog>` |
| Live figure that moved | Text takes `accent-300` (up) or `coral-300` (down) and settles back in 1.2s (`Tick`, `.tick-up`/`.tick-down`). Only on a change the reader can see: price on any move, volume and open interest when the three-digit figure changes. Not on the switch from the hourly figure to the first live one, and not on spread, where wider is worse. Colour only, so it is the same under reduced motion. |
| New trade in the tape | 400ms fade (`.tape-in`) |
| Live status dot | Breathes in opacity, 1.6s, while data arrives; still under reduced motion |

Chart marks are hidden before their draw-in only while the page waits on its scripts. An inline script in the root layout sets `data-js` on the root element as the page is parsed; `Providers` sets `data-live` once the page has started. If `data-live` is not there after 8 s (a script that failed to load, a crash on start), `data-js` comes off and the charts show as sent, with no draw-in. With scripts off the flag is never set, so the charts are simply there.

`Providers` sets two more flags on the root element: `data-loaded` once the first entrance is over, `data-nav` once the visitor has moved to another page. The stylesheet shortens the entrance under the first and turns chart draw-in off under the second. Only timing and distance change, never the animation name, so nothing already on screen replays when a flag lands.

Only `transform`, `opacity` and `clip-path` animate, apart from the live flash, which is colour on text. Under `prefers-reduced-motion` everything becomes a short fade.

## Loading

Pages are prerendered and links prefetch, so most visits never see a loader. A skeleton shows on a full page load when the document arrives slowly (a slow connection with the styles already cached, or a cold regeneration). Moving between pages never shows a skeleton: the old page stays, and the progress bar shows if the next one takes more than 150ms. At rest the bar is `visibility: hidden`: no paint, nothing for a pointer or a reader to find.

- Every route has its own `loading.tsx`, built from the shapes in `src/components/ui/skeleton.tsx`, in the same grid as the page. There is no shared root placeholder: the Overview sits in the `(overview)` route group so that its placeholder is not the outer one for every other page.
- A placeholder is at least one screen tall (`SkeletonPage`), so the footer never appears above the fold and then jumps. With a short placeholder that jump was a layout shift of 0.09 to 0.11 on any page whose shell painted before its content.
- Held back 240ms (`held`). A page that arrives quickly never flashes one.
- Bars (`Bone`) are darker than the card they sit on (`grey-900`), lighter than the page (`grey-800`), and sized to the line of text they replace. They pulse in opacity only. Dense grids (heatmap cells, tracks) hold still. Under reduced motion nothing pulses.
- The pulse travels. Inside `SkeletonPage` (`.wave`), each direct child of the page grid starts 90ms after the one before, up to the ninth, so the eye reads one slow movement down the page and not a screen blinking at once. The header pulses first. No shimmer sweep: a moving gradient repaints, and it reads as busier than the wait deserves.
- Loading is the wordless member of the state family (see Empty and error states): same place, same footprint, no pictogram and no sentence, because there is nothing to say yet. A whole page uses its `loading.tsx`. One card uses `CardBones` with the body shape that matches (`PlotBones`, `TableBones`, `BarListBones`, `HeatBones`, `TextBones`), a KPI tile uses `KpiBones`.
- Shapes, not words: a KPI is a label bar, a figure bar at the figure's height and 60% width, and a context bar. A chart is its gridlines and axis ticks, with no series (`PlotGhost`). A table is a header row and rows of cell bars, with a narrow pill for a sparkline column. A gauge is a thin ring at 12%. The heatmap is 7 by 24 wells. A section heading is a title bar with its control (`SectionBones`).
- Inside a loaded page, a mark that waits for its script keeps its frame. Time and bar charts show `PlotGhost` under the plot until recharts has measured itself (`.plot:has(.recharts-wrapper)` hides it). A split bar shows its track, heatmap cells their wells (`ghost-mark`, hidden once the chart draws).
- Placeholders carry no text. The page announces "Loading" once, through `role="status"`.

## Empty and error states

One component, `Empty` (`src/components/ui/empty.tsx`), for everything that is not data. Loading is the same family without words (`skeleton.tsx`).

Anatomy, top to bottom, centred:

1. A pictogram, 48px in a card and 64px on a page. `grey-500`, hidden from readers.
2. A title: what happened, in a few words. `ink`, 14px medium in a card; 20px semibold and the page's `h1` when the state is the whole page.
3. One sentence, at most two: why, and what the reader can do. `ink-3`, 13px, at most 320px wide (384px on a page).
4. One action, when there is something to do. A raised button (`Button`, or `buttonClass` on a link). Never two.

Gaps are 16px between the parts (24px on a page) and 4px between title and sentence. In a card the state has 40px above and below and fills the height the content would have had, so a row of cards stays level.

| Kind | When | Pictogram | Default words (`empty` in `copy.ts`) | Action |
| --- | --- | --- | --- | --- |
| `unavailable` | A section the snapshot does not carry: its source failed on the last update | Cloud with a bolt | `empty.section` | None. It is checked again every hour, and the sentence says so |
| `none` | A chart, list or table with nothing in it, and nothing wrong | Folder | `empty.chart`, or the card's own words | None, or a way to widen the view |
| `search` | A search or filter that matches nothing | Magnifier | `empty.table`, or the table's own words | Clear the search or the filters |
| `error` | The page failed to render (`error.tsx`, `global-error.tsx`) | Warning triangle | `empty.error` | Try again |
| `notFound` | No page at this address (`not-found.tsx`) | Binoculars | `empty.notFound` | Go to overview |
| loading | The page or card has not arrived | None | None; "Loading" once for readers | None |

Rules:

- `kind` picks the pictogram and the default words. Pass `title` and `body` when the card can be more specific ("No matching accounts", "No earnings in the next 14 days").
- `size="page"` only when the state is the whole page, at most once per page, because its title is the `h1`. Everything inside a card uses the default.
- A state replaces the content, not the card. The card keeps its title, lede and pictogram, so the reader knows what is missing. A section with no card of its own gets one.
- Never use `none` for a failure or `unavailable` for a quiet week. "None scheduled" and "could not be read" are different facts.
- No red. An error state is grey like the rest; red and green stay with deltas. No illustration larger than the pictogram, no colour fill.
- The state does not animate in on its own. It arrives with its card.

Copy rules, on top of the Copy section:

- The title names the state, not a feeling: "No data for this section", "Could not load this page". No "Oops", no "Sorry", no exclamation mark, no "we".
- The sentence says what happened and what to do, in that order. If the reader can do nothing, say when it will be tried again.
- The action is a verb that says what it does: "Clear filters", "Try again", "Go to overview". Not "OK", not "Retry?".
- Say "data", "source", "page", "rows", "accounts". Do not name an API, a status code or a stack trace.
- A title is at most five words; the body at most two short sentences.

## Copy

All visible text is in `src/content/copy.ts`, `src/content/method.ts` and `src/content/design.ts`, under stable keys. Client components import `copy.ts`, so all of it ships to every page: text that only one page needs and that runs long (the Method page, the design page) gets its own file. Labels sit next to their values.
