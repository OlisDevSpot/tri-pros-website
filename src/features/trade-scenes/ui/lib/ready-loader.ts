interface InitLoader {
  init: () => Promise<unknown>
  dispose: () => unknown
}

// three's KTX2Loader caches its transcoder fetch, a failed one included, so a loader whose init failed (offline) would fail
// every later load; it is dropped and the next load builds a fresh one.
export function readyLoader<L extends InitLoader>(create: () => L): () => Promise<L> {
  let current: L | null = null
  return async () => {
    const loader = current ?? create()
    current = loader
    try {
      await loader.init()
    }
    catch (error) {
      if (current === loader) {
        loader.dispose()
        current = null
      }
      throw error
    }
    return loader
  }
}
