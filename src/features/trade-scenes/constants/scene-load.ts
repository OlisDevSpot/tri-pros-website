export const SCENE_LOAD_PHASES = ['paper', 'drawing', 'waiting', 'handover', 'live'] as const

export const SCENE_LOAD = {
  drawMs: 1400,
  colourInMs: 1000,
  colourInTimes: [0, 0.55, 1],
  paperFadeMs: 700,
  linesFadeMs: 700,
  linesDelayMs: 450,
  reducedFadeMs: 220,
  envCapMs: 2000,
  overallCapMs: 6000,
  watchdogMs: 10000,
} as const

export const BLUEPRINT_EDGES = {
  edgeAngleDeg: 30,
  depthJump: 0.015,
  innerAlpha: 0.62,
  outlineCssPx: 0.75,
} as const

// Shared and frozen so a re-render hands R3F the same object. A group's tag, never a mesh's; untagged means drawn.
export const BLUEPRINT_OMIT_TAG: Readonly<{ blueprintOmit: true }> = Object.freeze({ blueprintOmit: true })

// Must be a plain literal so Tailwind's scanner sees it. Its portrait condition is `stageShapeOf`'s.
export const BLUEPRINT_LINE_CLASS = '@[(orientation:portrait)_or_(width<600px)]:order-last'
