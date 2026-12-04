import Link from 'next/link'
import { empty } from '@/content/copy'
import { design as t } from '@/content/design'
import { Card } from '@/components/ui/card'
import { cardPictograms } from '@/components/ui/card-pictograms'
import { Button, buttonClass, Empty } from '@/components/ui/empty'
import { Pictogram, statePictograms } from '@/components/ui/pictogram'
import { BarListBones, CardBones, HeatBones, KpiBones, PlotBones, TableBones } from '@/components/ui/skeleton'
import { Stage } from './specimen'

const s = t.states

const Path = ({ children }: { children: string }) => (
  <>
    <p className="label-caps text-ink-3 mt-6 mb-2">{t.components.import}</p>
    <pre className="surface-well text-ink-2 rounded-lg p-3 text-xs leading-5 break-words whitespace-pre-wrap">{children}</pre>
  </>
)

export function PictogramsCard({ className }: { className?: string }) {
  const marks = Object.entries({ ...cardPictograms, ...statePictograms })
  return (
    <Card title={s.pictograms.title} lede={s.pictograms.lede} nested className={className}>
      <Stage>
        <ul className="grid grid-cols-[repeat(auto-fill,minmax(6rem,1fr))] gap-x-3 gap-y-6">
          {marks.map(([name, icon]) => (
            <li key={name} className="flex min-w-0 flex-col items-center gap-2">
              <Pictogram icon={icon} size="lg" />
              <span className="text-ink-3 truncate text-xs">{name}</span>
            </li>
          ))}
        </ul>
        <ul className="mt-8 flex flex-wrap items-end gap-6" aria-label={s.pictograms.sizes}>
          {(['sm', 'md', 'lg', 'xl'] as const).map((size) => (
            <li key={size} className="flex flex-col items-center gap-2">
              <Pictogram icon={cardPictograms.globe} size={size} />
              <span className="num text-ink-3 text-xs">{size}</span>
            </li>
          ))}
        </ul>
      </Stage>
      <p className="text-ink-3 mt-3 text-xs">{s.pictograms.sizes}</p>
      <Path>{s.pictograms.path}</Path>
    </Card>
  )
}

export function EmptyCard({ className }: { className?: string }) {
  const kinds = s.empty.kinds
  return (
    <Card title={s.empty.title} lede={s.empty.lede} nested className={className}>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {[
          { key: kinds.unavailable, node: <Empty /> },
          { key: kinds.none, node: <Empty kind="none" /> },
          { key: kinds.search, node: <Empty kind="search" action={<Button>{empty.table.action}</Button>} /> },
          { key: kinds.error, node: <Empty kind="error" action={<Button>{empty.error.action}</Button>} /> },
          {
            key: kinds.notFound,
            node: (
              <Empty
                kind="notFound"
                action={
                  <Link href="/" className={buttonClass}>
                    {empty.notFound.action}
                  </Link>
                }
              />
            ),
          },
        ].map(({ key, node }) => (
          <div key={key} className="flex min-w-0 flex-col gap-2">
            <p className="num text-ink-3 text-xs">kind=&quot;{key}&quot;</p>
            <div className="bg-page flex min-h-72 flex-col rounded-xl">{node}</div>
          </div>
        ))}
      </div>
      <Path>{s.empty.path}</Path>
    </Card>
  )
}

/** The loaders sit on the page surface, as they do in a route's loading file. They are static here: no wrapper that waits. */
export function LoadingCard({ className }: { className?: string }) {
  const l = s.loading
  const label = (text: string) => <p className="num text-ink-3 mb-2 text-xs">{text}</p>
  return (
    <Card title={l.title} lede={l.lede} nested className={className}>
      <Stage>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            {label(l.kpi)}
            <KpiBones />
          </div>
          <div>
            {label(l.list)}
            <CardBones stats={0}>
              <BarListBones rows={4} />
            </CardBones>
          </div>
          <div className="md:col-span-2">
            {label(l.plot)}
            <CardBones stats={3}>
              <PlotBones />
            </CardBones>
          </div>
          <div className="md:col-span-2">
            {label(l.table)}
            <CardBones flush>
              <TableBones rows={4} />
            </CardBones>
          </div>
          <div className="md:col-span-2">
            {label(l.heat)}
            <CardBones stats={2}>
              <HeatBones />
            </CardBones>
          </div>
        </div>
      </Stage>
      <Path>{l.path}</Path>
    </Card>
  )
}
