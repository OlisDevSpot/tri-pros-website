import type { HomeRoofForm } from '@/features/trade-scenes/constants/home-anchors'

// The resolved roof names its form; anything but low-slope (including none resolved yet) draws as the gable.
export function homeRoofForm(form: string | null | undefined): HomeRoofForm {
  return form === 'low-slope' ? 'low-slope' : 'pitched'
}
