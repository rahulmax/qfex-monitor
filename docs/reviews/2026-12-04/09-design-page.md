# /design page

A reference page for designers and developers at `/design`. Not in the nav; linked from the footer. `robots: noindex`, own title.

## What it shows
- Colour: every ramp, surface and line token, text contrast against the card (computed), accent and series.
- Chart colour: chart series keys, asset classes, venues, sessions, the seven heatmap steps after the card mix, the peak shadow, up and down.
- Type: the scale as rendered, weights, tabular and proportional figures.
- Space and depth: spacing, radius, elevation tokens.
- Motion: easing curves, durations, animations, and a demo that jumps under reduced motion.
- Components: 15 live specimens with fixed sample data and import paths.
- States: pictograms, the five Empty kinds, loading placeholders.

## How values stay current
`src/components/design/tokens.ts` reads `src/app/globals.css` (the `@theme` and `:root` blocks) and `src/components/charts/heatmap.tsx` (viridis steps and the mix) at build time. Series mappings come from `chartColors.ts` and `series.ts` by import. Nothing is typed in by hand except the spacing step list (Tailwind default scale) and the copy.

## Files
- `src/app/design/page.tsx`
- `src/components/design/` (tokens, specimen, colour, foundations, motion-demo, live-demos, gallery, states)
- `design` key in `src/content/copy.ts`; one footer link in `src/components/ui/footer.tsx`.

## Checks
Typecheck, lint, build in the worktree and on main. 1440 and 390 wide: no console errors, no horizontal overflow. Shots: `docs/shots/design-1440.png`, `design-390.png` (full page; the fixed sidebar repeats in the 1440 shot's lower half).

## Notes
- The TimeChart and DataTable specimens are client islands; the rest is server-rendered.
- Not shown: CategoryBars, PairedBars, Histogram, NumberLine, DotPlot (not requested).
