export const MATERIAL_TREATMENTS = ['clay', 'textured', 'studio'] as const
export type MaterialTreatment = typeof MATERIAL_TREATMENTS[number]
export const MATERIAL_TREATMENT_LABELS = { clay: 'Clay model', textured: 'True materials', studio: 'Studio' } as const satisfies Record<MaterialTreatment, string>

export const LOOK_DEV_VIEWS = ['existing', 'proposed'] as const
export type LookDevView = typeof LOOK_DEV_VIEWS[number]
export const LOOK_DEV_VIEW_LABELS = { existing: 'Today', proposed: 'Tri Pros build' } as const satisfies Record<LookDevView, string>

export const THERMAL_STYLE_LABELS = { ironbow: 'Ironbow', arctic: 'Arctic', ember: 'Ember' } as const
export const RIBBON_STYLE_LABELS = { stream: 'Stream', dashes: 'Dashes', glow: 'Glow' } as const
export const RENDERER_LABELS = { webgl: 'WebGL', webgpu: 'WebGPU' } as const
export const SEASON_LABELS = { summer: 'Summer', winter: 'Winter' } as const

export const LOOK_DEV_DEFAULTS = {
  treatment: 'textured',
  thermalStyle: 'ironbow',
  ribbonStyle: 'stream',
  renderer: 'webgl',
  season: 'summer',
  view: 'existing',
  heat: false,
  emphasized: null,
} as const
