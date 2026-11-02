'use client'

import type { ReactNode } from 'react'
import type { ControlsSection } from '@/features/trade-scenes/types'

import { useSceneControls } from '@/features/trade-scenes/contexts/scene-controls-context'
import { ControlsModal } from '@/features/trade-scenes/ui/components/controls/controls-modal'
import { ControlsToast } from '@/features/trade-scenes/ui/components/controls/controls-toast'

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
  const { open } = useSceneControls()
  const sections: Partial<Record<Exclude<ControlsSection, 'systems'>, WindowSection>> = {}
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
