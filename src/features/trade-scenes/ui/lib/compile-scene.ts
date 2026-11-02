import type { Camera, Scene, WebGLRenderer } from 'three'

interface CompiledMaterial {
  currentProgram?: { isReady: () => boolean }
}

// compileAsync's own poll, minus one trap: it reads every material's program unguarded, so a material disposed while the
// rest compile (a stand-in a loaded model replaces) throws inside its timer and the promise never settles.
export function compileScene(gl: WebGLRenderer, scene: Scene, camera: Camera): Promise<void> {
  const pending = gl.compile(scene, camera)
  return new Promise((resolve) => {
    const check = () => {
      for (const material of pending) {
        const program = (gl.properties.get(material) as CompiledMaterial).currentProgram
        if (!program || program.isReady()) {
          pending.delete(material)
        }
      }
      if (pending.size === 0) {
        resolve()
        return
      }
      setTimeout(check, 10)
    }
    check()
  })
}
