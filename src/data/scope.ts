import { AsyncLocalStorage } from 'node:async_hooks'

/**
 * Per-build state: the diagnostics notes and an abort signal. Keeping them in an async scope means
 * two overlapping builds do not write each other's notes, and an abandoned build can be cancelled.
 */
type BuildScope = { diag: Record<string, unknown>; signal: AbortSignal }

const storage = new AsyncLocalStorage<BuildScope>()
const fallbackDiag: Record<string, unknown> = {}

/** Run `fn` as one build. The scope is aborted when `fn` settles, so stragglers stop. */
export const runBuild = async <T>(fn: (abort: (reason?: unknown) => void) => Promise<T>): Promise<T> => {
  const ctrl = new AbortController()
  const scope: BuildScope = { diag: {}, signal: ctrl.signal }
  try {
    return await storage.run(scope, () => fn((reason) => ctrl.abort(reason)))
  } finally {
    ctrl.abort(new Error('build finished'))
  }
}

export const buildSignal = (): AbortSignal | null => storage.getStore()?.signal ?? null

const target = () => storage.getStore()?.diag ?? fallbackDiag

/** Notes the snapshot script prints and the progress log quotes. One set per build. */
export const diagnostics: Record<string, unknown> = new Proxy({} as Record<string, unknown>, {
  get: (_, key) => target()[key as string],
  set: (_, key, value) => {
    target()[key as string] = value
    return true
  },
  deleteProperty: (_, key) => delete target()[key as string],
  ownKeys: () => Reflect.ownKeys(target()),
  has: (_, key) => key in target(),
  getOwnPropertyDescriptor: (_, key) => {
    const t = target()
    return key in t ? { value: t[key as string], writable: true, enumerable: true, configurable: true } : undefined
  },
})
