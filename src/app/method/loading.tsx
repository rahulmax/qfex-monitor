import { Bone, HeaderBones, SkeletonPage, TextBones } from '@/components/ui/skeleton'

/** Method while it loads: the contents list beside two sections of entries. The same two columns as the page, so nothing shifts. */
export default function Loading() {
  return (
    <SkeletonPage>
      <HeaderBones />
      <div className="grid gap-x-12 gap-y-6 xl:grid-cols-[1fr_12rem]">
        <div className="flex flex-col gap-3 xl:order-2">
          <Bone on="page" className="h-2.5 w-24" />
          <div className="flex flex-wrap gap-x-6 gap-y-3 xl:flex-col">
            {Array.from({ length: 4 }, (_, k) => (
              <Bone key={k} on="page" className={k % 2 ? 'h-3 w-20' : 'h-3 w-28'} />
            ))}
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-12">
          {[5, 4].map((rows, k) => (
            <div key={k} className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <Bone on="page" className="h-5 w-32" />
                <Bone on="page" className="h-3 w-3/5 max-w-md" />
              </div>
              <TextBones rows={rows} />
            </div>
          ))}
        </div>
      </div>
    </SkeletonPage>
  )
}
