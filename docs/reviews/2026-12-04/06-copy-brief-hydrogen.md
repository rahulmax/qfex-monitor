You are rewriting the interface copy of QFEX Monitor, a Next.js dashboard in the repo. It is an independent analytics site about QFEX, a perpetual-futures exchange for stocks, indices, commodities and FX. Readers are traders, analysts and the QFEX team.

## Goal

Rewrite every user-facing string as standard interface copy:
- Reference text (page intros, card descriptions, footnotes, Method page) in the style of Mozilla MDN and Microsoft Learn (MSDN): neutral, precise, present tense, says what a thing is and how it is measured.
- Microcopy (labels, tile titles, hints, buttons, tabs, filters, empty states, loading and error text, tooltips, chips) in Basecamp style: plain, short, human, sentence case.

No performative copy. Remove anything that sells, teases, dramatizes or editorializes. Examples of what to cut or rewrite:
- Marketing or hype words: "powerful", "unlock", "dive in", "at a glance", "the real story", "the edge", "never sleeps", "around the clock" style taglines, rhetorical questions, exclamation marks.
- Headlines that make a claim instead of naming the content ("QFEX is winning on X"). Name what is shown ("Open interest by venue").
- Clever or punny labels. Use the standard term a trader would search for.
- Filler: "simply", "just", "easily", "note that", "please", "here you can see".
- Hedging stacks and narration about the site itself ("We built this to…").

Standard interface conventions to apply:
- Sentence case everywhere (titles, buttons, tabs, nav), except proper nouns and tickers.
- Buttons and links are verbs or destinations: "Show all", "View method", not "Click here".
- Units and periods stated plainly in labels or hints: "Volume, 30 days", "vs previous 30 days", "bps", "% APR".
- One term per concept. Keep these: "open interest" in prose (OI only where space is tight in a column header or chip), "perpetual futures", "reference market", "regular hours", "extended hours", "overnight", "weekend", "off-hours", "funding rate", "taker fee", "spread", "depth". US spelling.
- Empty, loading and error states say what happened and what the reader can do, in one short sentence.
- Footnotes are one sentence where possible. Keep every caveat that affects how a number is read (sample time, lower-bound flags, fee tier, which venues are counted, estimates). Shorten the wording, never drop the fact.
- No new text. Do not add sentences, labels or footnotes that are not already there. Shorter is better, same length is fine, longer only if a caveat would otherwise be lost.
- Navigation and page names should be the plain standard names. "Around the clock" is the current name of the trading-hours page; rename it to a standard name such as "Trading hours" in the nav, page title and metadata (the route /hours stays).

## Files you may edit

- src/content/copy.ts (most UI strings)
- src/content/method.ts (Method page)
- The `metadata` objects (title and description only) in src/app/layout.tsx, src/app/(overview)/page.tsx if present, src/app/hours/page.tsx, src/app/compare/page.tsx, src/app/markets/page.tsx, src/app/leaderboard/page.tsx, src/app/method/page.tsx
- If you find a user-facing string hard-coded in a component under src/components, you may change the string literal only. Do not touch logic, props, classes or structure.

## Hard rules

- Do not change keys, exports, types, function signatures, template placeholders (`${...}`, `{n}` and similar), or the arguments that string functions take. Many strings are functions that format numbers; keep the parameters and how they are used, change only the words around them.
- Do not change any number, threshold, date, ticker, venue name or factual claim. The figures and the Method text were verified against the data by three reviewers. If wording in method.ts states how something is computed, keep the meaning exactly; rewrite only for clarity and tone.
- Keep strings that must fit tight spaces (column headers, chips, tile titles, nav) at most as long as they are now.
- Formatting: 2-space indent, single quotes, no semicolons, named exports. Match the existing file style.
- Do not run builds, dev servers, installs, git, or any shell command. Edit files only. I will run typecheck, lint and build after you finish.
- Do not create new files in the repo.

## Report

You have the user's explicit permission to write a report file. When done, write a report to /private/tmp/claude-501/s/292911325060/scratchpad/hydrogen-copy-report.md with:
1. A table of every changed string: file, key, before, after. Group by page.
2. Any string you left alone on purpose and why.
3. Any place where you were unsure whether a rewrite changes meaning.

Then print a short summary (counts per file, the page rename, anything unsure).
