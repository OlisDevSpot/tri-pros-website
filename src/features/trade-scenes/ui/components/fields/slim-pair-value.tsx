import { NotSureLink } from '@/features/trade-scenes/ui/components/fields/not-sure-link'

interface SlimPairValueProps {
  // The picked option's label, or null while the answer is "Not sure".
  label: string | null
  // Absent for a choice that is always known.
  notSure?: { pressed: boolean, onPress: () => void }
}

// A slim pair's label row reads its value at the top right, as a scale's does. The row keeps the height a "Not sure"
// link gives it even where there is none, so every pair sits at the same rhythm.
export function SlimPairValue({ label, notSure }: SlimPairValueProps) {
  return (
    <span className="inline-flex min-h-7 items-baseline gap-1.5">
      {label !== null && <span className="text-sm font-bold text-foreground">{label}</span>}
      {notSure && <NotSureLink pressed={notSure.pressed} onPress={notSure.onPress} />}
    </span>
  )
}
