## Verdict

The rebuild follows the review closely, and it is fair on the off-hours finding. I did not load the live pages. I read the 12 shots and both reports. The Markets desktop shot is too tall to read at that size, so I judged that page from the UI report and the page height.

## 1. Status of each recommendation

| Recommendation | Status | Note |
|---|---|---|
| 9 pages to 6, Funding into Markets, Calendar into Overview/Markets, Leaderboard last | Done | Redirects included. |
| Hours second in nav | Done | |
| Overview leads with growth (30d volume, OI, cumulative, fees with deltas) | Done | Strong. 24h volume demoted to a note. |
| Drop "Active markets 237", donut, off-hours-by-class gauges | Done | The "203 of 237 hold under $1M OI" line replaces it, which is the honest version. |
| 7-day average on daily volume, weekend caveat | Done | |
| Off-hours with trade.xyz benchmark | Done, with a framing problem | See section 2. |
| Weekend vs Monday scatter demoted and caveated | Done, better than asked | Adds range, slope, sample size, and a per-weekend bar chart (best 100%, worst 10%). |
| Market share chart readable | Done differently, better | Indexed-to-100 lines instead of "without trade.xyz". |
| Reconcile 3.88 / 3.99 | Partly | Explained in a footnote, not removed. The live 3.95%, the chart's 4.13% and the 9.8% volume share all sit on one page. |
| QFEX vs trade.xyz volume and share | Done | New. The volume share has actually slipped (11.1% prior 30d to 9.8%) and the page shows that plainly. |
| Shared tickers sorted by QFEX share | Done | Leads with TLT 48% and MRVL 40%. Good. |
| Execution sample context | Done | "3 reads, 50% of tickers read while closed, one moment". |
| Execution outlier and fee-tier consistency | Done | Tier 5 for both venues, ≥ marks on capped depth. |
| Execution page order | Partly | Merged into Compare as asked, but it sits at about 3,200 px down, below the share charts. |
| Growth rates | Done | MoM on tiles and venue table. QFEX OI +25.1% vs trade.xyz +2.3% is now visible. |
| Revenue estimate | Done badly | "$1.2–13M" is a 10x range on a hero tile. |
| Funding median-first, OI-filtered | Done | |
| Calendar cut to key releases | Done | The feed is stale since 29 Nov, which the page says. |
| Traders demoted | Done | Last in the nav. |
| Per-market history, trader counts, hourly spread series, liquidations | Not done | Skipped as agreed. |

## 2. Would the QFEX team share it, and are the answers visible in 5 seconds?

**Would they share it?** Probably yes, with one reservation. The site no longer hides anything. It shows 17.6% vs 36.3% off-hours on shared tickers, a cost disadvantage, and a slipping volume share. That makes it credible, which is why they can share it. What it doesn't do is tell QFEX's story.

**The off-hours finding.** It is presented fairly. The like-for-like numbers sit in the first card, and the time series shows QFEX rising from about 12% to 18–27% while trade.xyz sits at 30–45%.

The framing is slightly off. The 24.0% gauge is the hero and the like-for-like comparison is small text below it. A reader sees "24%", then has to find that the fair figure is 17.6%. The clean read is that QFEX's off-hours usage is real and growing but not yet its differentiator versus trade.xyz. The page never says so.

**Are QFEX's strengths visible?**
- **Growth:** yes. The Overview tiles, the venue table and the indexed volume chart all show it (QFEX indexed volume about 400 vs trade.xyz about 150).
- **Depth on specific tickers:** partly. QFEX is deeper on TLT than trade.xyz's $33.8K (about $1.98M), and so is NATGAS. But the page doesn't call that out.
- **Breadth:** invisible, and weak. 237 listings, 203 of them under $1M OI. Listing count per venue isn't compared. Don't lead with this until the long tail has OI.

**5-second test per page**
- **Overview:** pass. Growth is in the headline row.
- **Around the clock:** half-pass. It's clear what the 24% is, but not whether it is good.
- **Compare:** the analyst gets it from the top row. The trader's answer is buried far down the page.
- **Markets:** pass for the table. It is now a 12,000 px page.
- **Leaderboard:** pass. It is clear, but top-account concentration (78% of profit, top five 87%) is unflattering.

## 3. Top 5 remaining improvements

1. **Add a scorecard at the top of Compare.** One row, QFEX vs trade.xyz: OI 30d growth, volume 30d growth, 30d volume, spread, $10k cost, shared-ticker depth, off-hours share, listings. Add two lines of plain text on where QFEX is ahead (growth, TLT/MRVL/PLTR share, NATGAS depth) and where it is behind (spread, volume share, off-hours). It gives the trader their answer, gives the analyst one comparison, and lets QFEX see their strengths without hunting. It uses data already in the snapshot.
2. **Make the like-for-like off-hours comparison the hero.** Put "17.6% vs 36.3%" and the rising QFEX line first. Keep 24.0% as the all-markets total underneath. Add a one-sentence takeaway: the QFEX trend is upward, and the gap to trade.xyz has narrowed (check this against the last 60 days).
3. **Cut the Markets page length.** 237 rows in one 12,000 px scroll is too long. Default to the top 25 with a "show all" control, and add an "OI over $1M" filter. The OI-share column then reads properly.
4. **Replace the "$1.2–13M" fee tile.** A 10x range reads as noise on a headline. Use a mid estimate with the range in the tooltip, or drop the tile until QFEX publishes fees. Put a cleaner metric in that slot, for example top-10 market OI share.
5. **Start history now.** Snapshot daily from today:
   - spread and depth by ticker, split by whether the reference market is open
   - per-market OI and funding
   - market count and listing dates

   In two to three weeks these become the "does QFEX hold up when the reference is closed" series and the new-listings timeline, which are the two most valuable missing items. Separately, ask QFEX for trader counts. Also add one line on the Leaderboard that the many ~$10M accounts with about 0.1% return look like market makers or vaults, so the page doesn't read as whale gaming.
