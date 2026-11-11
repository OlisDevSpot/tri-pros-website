import type { WebGLRenderer } from 'three'
import type { TextureStore } from '@/features/trade-scenes/ui/lib/texture-store'

import { RepeatWrapping } from 'three'
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js'

import { readyLoader } from '@/features/trade-scenes/ui/lib/ready-loader'
import { createTextureStore } from '@/features/trade-scenes/ui/lib/texture-store'

const TRANSCODER_PATH = '/scenes/basis/'
const LINGER_MS = 5000
const MAX_ANISOTROPY = 8

const stores = new WeakMap<WebGLRenderer, TextureStore>()

function createLoader(gl: WebGLRenderer): KTX2Loader {
  const loader = new KTX2Loader().setTranscoderPath(TRANSCODER_PATH).setWorkerLimit(2).detectSupport(gl)
  // Where ETC2 or ASTC is there, BC7 is not taken even when offered: ETC1S lands in ETC2 at half BC7's memory, so a desktop
  // is held to the iPad's budget.
  if (loader.workerConfig.etc2Supported || loader.workerConfig.astcSupported) {
    loader.workerConfig.bptcSupported = false
  }
  return loader
}

// One store per renderer, since a texture uploaded to one GL context cannot be bound in another.
export function textureStoreFor(gl: WebGLRenderer): TextureStore {
  const existing = stores.get(gl)
  if (existing) {
    return existing
  }
  const loader = readyLoader(() => createLoader(gl))
  const anisotropy = Math.min(MAX_ANISOTROPY, gl.capabilities.getMaxAnisotropy())
  const store = createTextureStore(async ({ url, tileMetres }) => {
    const texture = await (await loader()).loadAsync(url)
    texture.wrapS = RepeatWrapping
    texture.wrapT = RepeatWrapping
    texture.repeat.set(1 / tileMetres, 1 / tileMetres)
    texture.anisotropy = anisotropy
    return texture
  }, {
    lingerMs: LINGER_MS,
    whenOnline: retry => window.addEventListener('online', retry, { once: true }),
  })
  stores.set(gl, store)
  return store
}
