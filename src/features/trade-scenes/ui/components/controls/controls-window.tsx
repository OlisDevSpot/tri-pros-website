'use client'

import type { ReactNode } from 'react'
import type { ControlsSection } from '@/features/trade-scenes/types'

import { FACTS_TABS } from '@/features/trade-scenes/constants/facts-tabs'
import { useSceneControls } from '@/features/trade-scenes/contexts/scene-controls-context'
import { ControlsModal } from '@/features/trade-scenes/ui/components/controls/controls-modal'
import { ControlsToast } from '@/features/trade-scenes/ui/components/controls/controls-toast'
import { HomeFactsBody } from '@/features/trade-scenes/ui/components/controls/home-facts-body'
import { HomeFactsHead } from '@/features/trade-scenes/ui/components/controls/home-facts-head'
import { Tabs } from '@/shared/components/ui/tabs'

interface ControlsWindowProps {
  // Pointed at by the group's section buttons.
  id: string
}

interface WindowSection {
  // The section's head, body and foot.
  content: ReactNode
  // Runs before the window closes on Escape; preventing it keeps the window open.
  onEscapeKeyDown?: (event: KeyboardEvent) => void
}

// The one window every section but Systems shows in, and the toast that says the side shown changed. A section joins the
// window by adding its entry; until then its button only opens it and slides out its name, since the shell focuses the
// body's first control as it opens and an empty body has none.
export function ControlsWindow({ id }: ControlsWindowProps) {
  const { open, factsTab, setFactsTab } = useSceneControls()
  const sections: Partial<Record<Exclude<ControlsSection, 'systems'>, WindowSection>> = {
    // One tabs root across the head and the body, so the tabs beside the title still own the panels below it.
    facts: {
      content: (
        <Tabs
          value={factsTab}
          onValueChange={(next) => {
            const picked = FACTS_TABS.find(tab => tab === next)
            if (picked !== undefined) {
              setFactsTab(picked)
            }
          }}
          className="min-h-0 flex-1 gap-0"
        >
          <HomeFactsHead />
          <HomeFactsBody />
        </Tabs>
      ),
    },
  }
  const shown = open === null || open === 'systems' ? undefined : sections[open]

  return (
    <>
      {shown && (
        <ControlsModal id={id} onEscapeKeyDown={shown.onEscapeKeyDown}>
          {shown.content}
        </ControlsModal>
      )}
      <ControlsToast />
    </>
  )
}
