import type { Metadata } from 'next'
import Link from 'next/link'
import { pageMeta } from '@/content/copy'
import { design as t } from '@/content/design'
import { Gallery } from '@/components/design/gallery'
import { HeatScaleCard, MappingCard, RampsCard, RolesCard, SeriesCard, SeriesKeysCard, SignedCard, TextCard } from '@/components/design/colour'
import { ElevationCard, MotionTokensCard, RadiusCard, SpacingCard, TypeSampleCard, TypeScaleCard } from '@/components/design/foundations'
import { EmptyCard, LoadingCard, PictogramsCard } from '@/components/design/states'
import { MotionDemo } from '@/components/design/motion-demo'
import { easings } from '@/components/design/tokens'
import { Grid } from '@/components/ui/card'
import { SectionHead } from '@/components/ui/section-head'

export const metadata: Metadata = { ...pageMeta(t.title, t.description), robots: { index: false, follow: false } }

export default function DesignPage() {
  return (
    <>
      <header className="enter mb-6 flex flex-col gap-4 lg:mb-8">
        <div className="flex min-w-0 flex-col gap-2">
          <h1 className="text-xl text-ink font-semibold">{t.title}</h1>
          <p className="text-ink-2 text-md max-w-xl">{t.description}</p>
        </div>
        <nav aria-label={t.jump}>
          <ul className="flex flex-wrap gap-2 pointer-coarse:gap-y-3">
            {t.nav.map((item) => (
              <li key={item.id}>
                <Link
                  href={`#${item.id}`}
                  className="pressable hit text-ink-2 bg-grey-750 hover:text-ink flex h-8 items-center rounded-lg px-3 text-sm font-medium transition-colors duration-150"
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <div className="flex flex-col gap-12">
        <Grid>
          <SectionHead id="colour" title={t.colour.title} note={t.colour.note} />
          <RampsCard className="md:col-span-12 xl:col-span-7" />
          <div className="flex flex-col gap-4 md:col-span-12 xl:col-span-5 xl:gap-6">
            <RolesCard />
            <TextCard />
          </div>
          <SeriesCard className="md:col-span-12" />
        </Grid>

        <Grid>
          <SectionHead id="chart-colour" title={t.chart.title} note={t.chart.note} />
          <SeriesKeysCard className="md:col-span-6 xl:col-span-4" />
          <MappingCard className="md:col-span-6 xl:col-span-4" />
          <div className="flex flex-col gap-4 md:col-span-12 xl:col-span-4 xl:gap-6">
            <HeatScaleCard />
            <SignedCard />
          </div>
        </Grid>

        <Grid>
          <SectionHead id="type" title={t.type.title} note={t.type.note} />
          <TypeScaleCard className="md:col-span-12 xl:col-span-7" />
          <TypeSampleCard className="md:col-span-12 xl:col-span-5" />
        </Grid>

        <Grid>
          <SectionHead id="space" title={t.space.title} note={t.space.note} />
          <SpacingCard className="md:col-span-6 xl:col-span-4" />
          <RadiusCard className="md:col-span-6 xl:col-span-8" />
          <ElevationCard className="md:col-span-12" />
        </Grid>

        <Grid>
          <SectionHead id="motion" title={t.motion.title} note={t.motion.note} />
          <MotionTokensCard className="md:col-span-12 xl:col-span-7" />
          <MotionDemo easings={easings()} className="md:col-span-12 xl:col-span-5" />
        </Grid>

        <Grid>
          <SectionHead id="components" title={t.components.title} note={t.components.note} />
          <Gallery />
        </Grid>

        <Grid>
          <SectionHead id="states" title={t.states.title} note={t.states.note} />
          <PictogramsCard className="md:col-span-12" />
          <EmptyCard className="md:col-span-12" />
          <LoadingCard className="md:col-span-12" />
        </Grid>
      </div>
    </>
  )
}
