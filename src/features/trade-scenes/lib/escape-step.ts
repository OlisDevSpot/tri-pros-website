import type { ControlsSection, SystemsFocus } from '@/features/trade-scenes/types'

interface EscapeContext {
  // A value menu is open; its popover closes on the key itself.
  menu: boolean
  // The lot is being drawn on: the camera is held still until drawing ends.
  drawing: boolean
  lookInside: boolean
  focus: SystemsFocus
  open: ControlsSection | null
  // The systems at a tapped spot are pinned.
  pins: boolean
  // On the Lot group: a yard is held, and a thing in it is focused.
  yard: boolean
  thing: boolean
}

// One layer a press, the innermost first. A window owns its own Escape, so with one open nothing here steps back; the
// pins at a spot only count over the bare scene.
export function escapeStep({ menu, drawing, lookInside, focus, open, pins, yard, thing }: EscapeContext): 'menu' | 'drawing' | 'look-inside' | 'thing' | 'yard' | 'focus' | 'systems' | 'pins' | null {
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
    return focus === null ? 'systems' : 'focus'
  }
  return open === null && pins ? 'pins' : null
}
