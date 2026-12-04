import type { Metadata } from 'next'
import { execution as t } from '@/content/copy'
import { getSnapshot } from '@/data'
import { ExecutionBoard } from '@/components/pages/execution-panels'
import { Card } from '@/components/ui/card'
import { Empty } from '@/components/ui/empty'
import { PageHeader } from '@/components/ui/page-header'

export const metadata: Metadata = { title: t.title, description: t.description }

export default async function ExecutionPage() {
  const snapshot = await getSnapshot()
  const data = snapshot.execution

  if (!data || !data.rows.length) {
    return (
      <>
        <PageHeader title={t.title} description={t.description} asOf={snapshot.asOf} />
        <Card i={1}>
          <Empty />
        </Card>
      </>
    )
  }

  return (
    <>
      <PageHeader title={t.title} description={t.description} asOf={data.asOf} />
      <ExecutionBoard rows={data.rows} reads={data.reads} asOf={data.asOf} />
    </>
  )
}
