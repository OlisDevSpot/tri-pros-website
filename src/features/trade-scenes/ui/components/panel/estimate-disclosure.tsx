'use client'

import { SAVINGS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { Popover, PopoverContent, PopoverTrigger } from '@/shared/components/ui/popover'

interface EstimateDisclosureProps {
  lines: readonly string[]
}

// The asterisk on a savings figure: every dollar the panel shows is an estimate, and this says from what.
export function EstimateDisclosure({ lines }: EstimateDisclosureProps) {
  return (
    <Popover>
      <PopoverTrigger
        aria-label={SAVINGS_COPY.disclosureTrigger}
        // 32 px drawn, 44 px to the finger, like the readings' asterisk.
        className="relative grid size-8 shrink-0 place-items-center rounded-full text-lg leading-none font-semibold text-muted-foreground after:absolute after:-inset-1.5 hover:bg-hover hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        *
      </PopoverTrigger>
      {/* Scoped dark like the panel it opens from, since the portal leaves the panel's scope. */}
      <PopoverContent side="top" collisionPadding={16} className="dark grid w-72 gap-1.5 text-sm text-foreground">
        {lines.map(line => <p key={line} className="text-pretty">{line}</p>)}
      </PopoverContent>
    </Popover>
  )
}
