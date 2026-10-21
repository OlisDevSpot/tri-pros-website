'use client'

import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { RAIL_POPOUT_CLASS } from '@/features/trade-scenes/constants/scene-popouts'
import { ScenePopoutContent } from '@/features/trade-scenes/ui/components/scene-popout-content'
import { Button } from '@/shared/components/ui/button'
import { Popover, PopoverTrigger } from '@/shared/components/ui/popover'

interface RailPopoverProps {
  icon: LucideIcon
  label: string
  children: ReactNode
}

export function RailPopover({ icon: Icon, label, children }: RailPopoverProps) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="outline" size="icon" aria-label={label} title={label} className="size-11">
          <Icon aria-hidden />
        </Button>
      </PopoverTrigger>
      <ScenePopoutContent side="right" align="start" className={RAIL_POPOUT_CLASS}>
        {children}
      </ScenePopoutContent>
    </Popover>
  )
}
