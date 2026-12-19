'use client'

import type { ReactNode } from 'react'

import { cn } from '@/shared/lib/utils'

interface Props {
  open: boolean
  children: ReactNode
  className?: string
}

/**
 * An accordion with no trigger of its own. The clipped box reaches the pay card's edge (the card's padding, taken
 * back as a negative margin), so a raised tile's shadow and the rate tag are not cut at the content's edge.
 */
export function FoldAway({ open, children, className }: Props) {
  return (
    <div
      inert={!open}
      className={cn(
        'grid transition-[grid-template-rows,opacity] duration-400 ease-[cubic-bezier(0.32,0.72,0,1)] motion-reduce:transition-none',
        open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        className,
      )}
    >
      {/* Visibility rides the same transition, so the closed content is hidden from every reader only once it has folded. */}
      <div className={cn('-mx-5 min-h-0 overflow-hidden px-5 transition-[visibility] duration-400 motion-reduce:transition-none', open ? 'visible' : 'invisible')}>
        {children}
      </div>
    </div>
  )
}
