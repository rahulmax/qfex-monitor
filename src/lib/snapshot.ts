/**
 * TEMPORARY indirection while the data layer is built. Pages will import
 * `getSnapshot` from '@/data' directly once it exists.
 */
import type { Snapshot } from '@/data/types'
import { fixture } from './dev-fixture'

export async function getSnapshot(): Promise<Snapshot> {
  return fixture
}
