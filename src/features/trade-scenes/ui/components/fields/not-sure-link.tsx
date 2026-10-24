import { PROFILE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'

interface NotSureLinkProps {
  pressed: boolean
  onPress: () => void
}

// Quiet on purpose: "Not sure" is an answer the rep rarely gives, so it must not compete with the real choices. The hit
// area reaches past the text to a full 44 px without growing the label row.
export function NotSureLink({ pressed, onPress }: NotSureLinkProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onPress}
      className="relative min-h-7 shrink-0 rounded-sm px-1 py-0.5 text-xs font-bold whitespace-nowrap text-muted-foreground underline decoration-dotted underline-offset-3 outline-none after:absolute after:inset-x-0 after:-inset-y-2 hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 aria-pressed:text-primary"
    >
      {PROFILE_COPY.unknown}
    </button>
  )
}
