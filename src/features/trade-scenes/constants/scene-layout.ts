export const SCENE_LAYOUT = {
  portraitBelowWidth: 600,
  narrowBelowWidth: 800,
  card: { gap: 16, width: 372, narrowWidth: 320, padding: 18 },
  bottomCard: { gap: 12, share: 0.46, padding: 20 },
  // How far past the stage edge a folded card goes beyond its own size, so its shadow leaves with it.
  shadowReach: 40,
  // Whatever sits under the build switch starts `clearance` below it.
  buildSwitch: { top: 16, height: 48, clearance: 16 },
  // The strip: 64 px tiles inside its padding and edge (64 + 2 × (6 + 1) = 78 wide), `gap` from the stage's edge. The
  // heights are what each kind of control stands, so the strip's height is known before it is laid out.
  dock: { width: 78, gap: 16, padding: 6, border: 1, spacing: 6, tile: 58, divider: 5, trayGap: 8 },
  // The shortcut-keys button in the stage's bottom-right corner, `gap` from both edges; over a bottom card it stands on
  // the card, and the dock's region ends `spacing` above it.
  keysButton: { size: 44, gap: 16, spacing: 8 },
  knob: { long: 88, short: 22, hit: 44 },
  // The Recenter chip's bottom, this far above the visible area's: beside a side card, or over a bottom card.
  recenter: { besideCard: 22, overBottomCard: 14 },
  calloutNarrowBelow: 1024,
  // The bottom group stands `groupBottom` above the stage's edge; the modals and the systems rail stop at the band above it.
  controls: { groupBottom: { wide: 16, portrait: 10 }, groupHeight: 56, modalBottom: { wide: 80, portrait: 76 }, railBottom: { wide: 80, portrait: 72 }, modalTop: { wide: 24, portrait: 12 }, modalSide: { wide: 24, portrait: 10 }, modalWidth: 780 },
  // Beside the dock on wide shapes, `dockGap` from its region; on portrait it spans the stage above the dock column. The
  // system it frames starts `visibleGap` clear of it.
  systemCard: { top: 140, width: 440, dockGap: 10, portraitTop: 12, portraitSide: 10, visibleGap: 12 },
  closeUp: { gap: 16, width: 372, narrowWidth: 320, padding: 18, portrait: { side: 12, share: 0.46, gap: 12, padding: 20 } },
} as const

export const CONTROLS_EASE = [0.2, 0.8, 0.2, 1] as const
export const CONTROLS_EASE_CSS = `cubic-bezier(${CONTROLS_EASE.join(',')})`
