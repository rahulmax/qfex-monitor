You are doing the copy pass for QFEX Monitor, an independent analytics website for QFEX (a 24/7 perpetual futures exchange for stocks, indices, commodities and currencies). Working directory: this repo.

SCOPE: edit ONLY these two files: src/content/copy.ts and src/content/method.ts. Do not touch any other file. Do not rename, add or remove keys or change TypeScript types, function signatures, template parameters, or numbers/formulas. Only change the human-readable string values. Keep every interpolation placeholder and function argument exactly as is. Keep the files' formatting style: 2-space indent, single quotes, no semicolons.

Read docs/PLAN.md and look at the screenshots in docs/shots/ (*-desktop.png) for context on where each string appears. Read docs/PROGRESS.md for the exact methods (fees formula, sessions, weekend method) so method.ts stays accurate.

STYLE: standard interface copy. Write like MDN (Mozilla Developer Network) and Microsoft's MSDN reference docs, with Basecamp-style microcopy:
- Plain, specific, short. One idea per sentence. Sentence case for titles and labels.
- Say what the number is and how it is measured. Describe, don't sell. No performative or marketing language: no "at a glance", "powerful", "insights", "seamless", "unlock", "dive in", no exclamation marks, no rhetorical questions, no metaphors.
- Labels are nouns ("Open interest", "Volume, last 24 hours"). Descriptions (ledes) are one short sentence that tells the reader what the chart shows, e.g. "Dollar volume traded each UTC day."
- Use the same term for the same thing everywhere (e.g. pick "open interest" vs "OI" and stick to it in prose; "reference market" for the stock exchange or futures market a QFEX market tracks; "extended hours", "overnight", "weekend").
- Empty and error states: say what happened and what happens next, Basecamp style ("No data for this range yet. It updates every hour.").
- Footnotes and method text: precise, MDN-style. State sources, units, time zones, and limits plainly. Estimates are called estimates.
- Numbers: keep any formatting tokens as they are.
- It is an independent site: never speak as QFEX, never say "we" on behalf of QFEX. Keep "Independent analytics. Not affiliated with QFEX." or an equally plain equivalent.
- Don't make copy longer than it is. Most strings should get shorter or stay the same length.

When done, run `pnpm typecheck` and `pnpm lint` and fix any error you introduced in those two files. Then print a short summary: how many strings changed, the terminology choices you made, and 10 representative before → after examples.
