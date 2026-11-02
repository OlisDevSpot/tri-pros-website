'use client'

import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ControlsSection } from '@/features/trade-scenes/types'

import { useReducedMotion } from 'motion/react'
import { Toolbar } from 'radix-ui'

import { CONTROLS_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { CONTROLS_EASE_CSS } from '@/features/trade-scenes/constants/scene-layout'
import { useSceneControls } from '@/features/trade-scenes/contexts/scene-controls-context'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { cn } from '@/shared/lib/utils'

interface ControlsSectionButtonProps {
  section: ControlsSection
  icon: LucideIcon
  // The window the open section shows in.
  windowId: string
  // The accessible name, where it says more than the section's name (a missing count).
  label?: string
  // Marks pinned over the icon.
  children?: ReactNode
}

// Only the open section shows its name. The name opens on a 0fr to 1fr column, so the group widens on the same curve
// with nothing measured and no size held in state.
export function ControlsSectionButton({ section, icon: Icon, windowId, label, children }: ControlsSectionButtonProps) {
  const { open, openSection } = useSceneControls()
  const { shape } = useSceneVisibleArea()
  const reduceMotion = useReducedMotion()
  const expanded = open === section
  const portrait = shape === 'portrait'
  const name = CONTROLS_COPY.sections[section]

  return (
    <Toolbar.Button
      data-section-button={section}
      aria-expanded={expanded}
      aria-controls={windowId}
      aria-label={label ?? name}
      onClick={() => openSection(section)}
      style={{ transition: reduceMotion ? 'none' : `background-color 200ms ${CONTROLS_EASE_CSS}, color 200ms ${CONTROLS_EASE_CSS}` }}
      className={cn(
        'relative inline-flex h-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-sm font-bold whitespace-nowrap text-muted-foreground outline-none not-aria-expanded:hover:bg-hover not-aria-expanded:hover:text-foreground not-aria-expanded:pressed:bg-press focus-visible:ring-[3px] focus-visible:ring-ring/50 [&_svg]:size-4 [&_svg]:shrink-0',
        portrait ? 'min-w-10 px-2.5' : 'min-w-11 px-3',
        // Modify is the one section that wears the primary colour, and only while open.
        section === 'modify'
          ? 'aria-expanded:bg-primary aria-expanded:text-primary-foreground'
          : 'aria-expanded:bg-muted aria-expanded:text-foreground aria-expanded:inset-ring aria-expanded:inset-ring-border-strong',
      )}
    >
      <Icon aria-hidden />
      <span
        data-section-name
        style={{
          transition: reduceMotion
            ? 'none'
            : `grid-template-columns 300ms ${CONTROLS_EASE_CSS}, opacity 180ms ${CONTROLS_EASE_CSS} ${expanded ? 80 : 0}ms, margin-left 300ms ${CONTROLS_EASE_CSS}`,
        }}
        className={cn('inline-grid', expanded ? cn('grid-cols-[1fr] opacity-100', portrait ? 'ml-1.5' : 'ml-2') : 'ml-0 grid-cols-[0fr] opacity-0')}
      >
        <span className="min-w-0 overflow-hidden">{name}</span>
      </span>
      {children}
    </Toolbar.Button>
  )
}
