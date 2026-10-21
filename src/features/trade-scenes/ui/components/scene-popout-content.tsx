'use client'

import type { ComponentProps } from 'react'

import { SCENE_POPOUT_COLLISION_PADDING, SCENE_POPOUT_SURFACE } from '@/features/trade-scenes/constants/scene-popouts'
import { PopoverContent } from '@/shared/components/ui/popover'
import { cn } from '@/shared/lib/utils'

// Scoped dark like the stage it opens over, since the portal leaves the stage's scope. The open and close animation
// beats the primitive's state selectors only with `!`, so reduced motion gets an instant pop-out.
export function ScenePopoutContent({ className, style, ...props }: ComponentProps<typeof PopoverContent>) {
  return (
    <PopoverContent
      collisionPadding={SCENE_POPOUT_COLLISION_PADDING}
      className={cn('dark text-foreground motion-reduce:animate-none!', className)}
      style={{ ...SCENE_POPOUT_SURFACE, ...style }}
      {...props}
    />
  )
}
