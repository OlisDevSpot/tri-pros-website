import type { ControlsSection, SystemsPick } from '@/features/trade-scenes/types'

interface EscapeContext {
  // A value menu is open; its popover closes on the key itself.
  menu: boolean
  // The lot is being drawn on: the camera is held still until drawing ends.
  drawing: boolean
  lookInside: boolean
  picked: SystemsPick
  open: ControlsSection | null
  // The systems at a tapped spot are pinned.
  pins: boolean
  // On the Lot group: a yard is held, and a thing in it is selected.
  yard: boolean
  thing: boolean
}

// One layer a press, the innermost first. A window owns its own Escape, so with one open nothing here steps back; the
// pins at a spot only count over the bare scene.
export function escapeStep({ menu, drawing, lookInside, picked, open, pins, yard, thing }: EscapeContext): 'menu' | 'drawing' | 'look-inside' | 'thing' | 'yard' | 'card' | 'systems' | 'pins' | null {
  if (menu) {
    return 'menu'
  }
  if (drawing) {
    return 'drawing'
  }
  if (lookInside) {
    return 'look-inside'
  }
  if (open === 'systems') {
    if (thing) {
      return 'thing'
    }
    if (yard) {
      return 'yard'
    }
    return picked === null ? 'systems' : 'card'
  }
  return open === null && pins ? 'pins' : null
}
