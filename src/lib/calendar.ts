/** Titles from QFEX's calendar, taken apart for display. */

/** Releases are titled with the country first. The code goes in a tag and the name comes off the title. */
const COUNTRIES: [prefix: string, code: string][] = [
  ['US ', 'US'],
  ['FOMC', 'US'],
  ['China ', 'CN'],
  ['Canada ', 'CA'],
  ['Euro area ', 'EU'],
  ['Japan ', 'JP'],
  ['United Kingdom ', 'UK'],
  ['Brazil ', 'BR'],
  ['Denmark ', 'DK'],
  ['Switzerland ', 'CH'],
  ['Sweden ', 'SE'],
  ['Australia ', 'AU'],
  ['New Zealand ', 'NZ'],
]

export function place(title: string) {
  const hit = COUNTRIES.find(([prefix]) => title.startsWith(prefix))
  if (!hit) return { code: null, name: title }
  const rest = hit[0].endsWith(' ') ? title.slice(hit[0].length) : title
  return { code: hit[1], name: rest.charAt(0).toUpperCase() + rest.slice(1) }
}

/** "GME earnings (pre-market)" gives the market and when in the day it reports. */
export function report(title: string) {
  const when = title.match(/\(([^)]+)\)\s*$/)?.[1] ?? null
  return { name: title.replace(/\s*earnings.*$/i, ''), when }
}
