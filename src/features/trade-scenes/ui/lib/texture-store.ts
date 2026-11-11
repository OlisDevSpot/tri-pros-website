import type { Texture } from 'three'

export interface TextureRequest {
  url: string
  tileMetres: number
}

export interface TextureStore {
  acquire: (request: TextureRequest, onChange: () => void) => () => void
  get: (url: string) => Texture | null
}

interface StoreOptions {
  // A map released and asked for again within this long (a Today ⇄ Build toggle, a blend picked back) is not reloaded.
  lingerMs: number
  whenOnline: (retry: () => void) => void
}

interface Entry {
  request: TextureRequest
  texture: Texture | null
  loading: boolean
  holders: Set<() => void>
  linger: ReturnType<typeof setTimeout> | null
}

// One texture per url, shared by every material that binds it, freed from GPU memory once nothing holds it.
export function createTextureStore(load: (request: TextureRequest) => Promise<Texture>, { lingerMs, whenOnline }: StoreOptions): TextureStore {
  const entries = new Map<string, Entry>()

  const isCurrent = (entry: Entry) => entries.get(entry.request.url) === entry

  function start(entry: Entry): void {
    if (entry.loading || entry.texture !== null) {
      return
    }
    entry.loading = true
    load(entry.request).then(
      (texture) => {
        entry.loading = false
        // Released and forgotten while it was on its way: nothing will ever bind it.
        if (!isCurrent(entry)) {
          texture.dispose()
          return
        }
        entry.texture = texture
        entry.holders.forEach(onChange => onChange())
      },
      () => {
        entry.loading = false
        // Failing silently keeps today's flat colour; a surface on screen takes the map once the connection is back.
        whenOnline(() => {
          if (isCurrent(entry) && entry.holders.size > 0) {
            start(entry)
          }
        })
      },
    )
  }

  function release(entry: Entry): void {
    if (entry.holders.size > 0) {
      return
    }
    entry.linger = setTimeout(() => {
      entry.linger = null
      if (entry.holders.size > 0 || !isCurrent(entry)) {
        return
      }
      entries.delete(entry.request.url)
      entry.texture?.dispose()
      entry.texture = null
    }, lingerMs)
  }

  return {
    acquire(request, onChange) {
      const entry = entries.get(request.url) ?? { request, texture: null, loading: false, holders: new Set(), linger: null }
      entries.set(request.url, entry)
      if (entry.linger !== null) {
        clearTimeout(entry.linger)
        entry.linger = null
      }
      // A holder of its own, so the same listener acquired twice is still released twice.
      const holder = () => onChange()
      entry.holders.add(holder)
      start(entry)
      let held = true
      return () => {
        if (!held) {
          return
        }
        held = false
        entry.holders.delete(holder)
        release(entry)
      }
    },
    get(url) {
      return entries.get(url)?.texture ?? null
    },
  }
}
