import { READING_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { HOME_THERMAL_PALETTE, THERMAL_LEGEND_TICKS } from '@/features/trade-scenes/constants/home-temperatures'
import { ThermalScaleBar } from '@/shared/components/scene/ui/thermal-scale-bar'
import { THERMAL_SCALE_F } from '@/shared/modules/construction/core/constants/climate-presets'

// The thermal camera's key, at the canvas edge: one fixed scale, so a colour reads the same °F in every view. Bottom left,
// clear of the profile controls above and the zoom's way back, which sits top left only while zoomed.
export function ThermalLegend() {
  return (
    <div className="pointer-events-none absolute bottom-4 left-4 h-44 rounded-xl bg-scrim/70 py-3 pr-3 pl-2.5 text-on-media shadow-lg">
      <ThermalScaleBar scale={THERMAL_SCALE_F} palette={HOME_THERMAL_PALETTE} unit={READING_COPY.unit} ticks={THERMAL_LEGEND_TICKS} />
    </div>
  )
}
