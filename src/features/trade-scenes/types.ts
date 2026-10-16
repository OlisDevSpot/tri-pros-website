import type { LookDevView, MaterialTreatment } from '@/features/trade-scenes/constants/look-dev-options'
import type { RibbonStyle } from '@/shared/components/scene/constants/ribbon-styles'
import type { ThermalSeason, ThermalStyle } from '@/shared/components/scene/constants/thermal-palettes'
import type { SceneRenderer } from '@/shared/components/scene/types'

export interface LookDevOptions {
  treatment: MaterialTreatment
  thermalStyle: ThermalStyle
  ribbonStyle: RibbonStyle
  renderer: SceneRenderer
  season: ThermalSeason
  view: LookDevView
  heat: boolean
  emphasized: string | null
}

export type SurfaceTexture = 'grain' | 'grit' | 'fiber' | 'smooth'

export interface SectionLayer {
  id: string
  label: string
  group: 'roof' | 'attic'
  thickness: number
  color: string
  texture: SurfaceTexture
  /** [inner, outer] temperature per season and view, hand-set until relativeHeatFlow drives them. */
  temperature: Record<ThermalSeason, Record<LookDevView, readonly [number, number]>>
}

export interface HandSetFlow {
  points: readonly [number, number, number][]
  widths: Record<LookDevView, readonly number[]>
}
