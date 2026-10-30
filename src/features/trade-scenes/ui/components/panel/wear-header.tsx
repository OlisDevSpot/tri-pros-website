import { HOME_MATERIALS_COPY, WEAR_LABELS } from '@/features/trade-scenes/constants/home-scene-copy'
import { wears } from '@/shared/modules/construction/core/constants/enums'

// Good and Worn are small marks, so the five columns line up with the dots without five labels crowding the card.
const LABELLED = new Set<string>(['new', 'fair', 'failing'])

export function WearHeader() {
  return (
    // The card's own surface, not a rung up: a sticky strip must not read as a lighter band over the rows.
    <div className="sticky -top-3 z-10 -mt-3 grid items-end border-b bg-(--card) pt-6 pb-1.5 @min-[309px]:grid-cols-[minmax(0,1fr)_auto]">
      <span className="hidden truncate text-xs text-muted-foreground @min-[309px]:block">{HOME_MATERIALS_COPY.tapHint}</span>
      <div aria-hidden className="grid w-full grid-cols-5 @min-[309px]:w-45 text-center text-xs font-bold text-muted-foreground">
        {wears.map(wear => (
          <span key={wear} className="flex justify-center">
            {LABELLED.has(wear) ? WEAR_LABELS[wear] : <span className="size-0.75 self-center rounded-full bg-current opacity-60" />}
          </span>
        ))}
      </div>
    </div>
  )
}
