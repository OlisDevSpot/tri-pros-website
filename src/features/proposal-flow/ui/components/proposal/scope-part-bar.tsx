'use client'

import { SCOPE_PHASE_STICKY_TOP_PX } from '@/features/proposal-flow/constants/scope-sticky'
import { useHasScrolledPast } from '@/features/proposal-flow/hooks/use-has-scrolled-past'
import { cn } from '@/shared/lib/utils'

interface Props {
  /** The part's full header, which this bar stands in for once it has scrolled out. */
  header: HTMLElement | null
  title: string
  price: string | null
}

/**
 * The part's name and price on one line, pinned while the part scrolls. It takes no room in the flow (a zero-height
 * sticky holder with the bar hung above it), so showing it never moves the text, and it leaves with the part. A screen
 * too short to spare the row gets no bar.
 */
export function ScopePartBar({ header, title, price }: Props) {
  const shown = useHasScrolledPast(header, SCOPE_PHASE_STICKY_TOP_PX)

  return (
    <div aria-hidden className="sticky top-[calc(var(--scope-eyebrow-h)+var(--scope-part-bar-h))] z-2 h-0 [@media(max-height:480px)]:hidden">
      <div className={cn('absolute inset-x-0 bottom-0 flex h-(--scope-part-bar-h) items-center justify-between gap-3 border-b border-border bg-(--card) px-4 @min-[700px]/proposal:px-5', !shown && 'invisible')}>
        <b className="truncate font-sans text-base font-medium">{title}</b>
        {price && <span className="shrink-0 font-semibold tracking-[-0.015em] tabular-nums">{price}</span>}
      </div>
    </div>
  )
}
