import type { ReactNode } from 'react'

import { cn } from '@/shared/lib/utils'

interface Props {
  icon: ReactNode
  children: ReactNode
  className?: string
}

/** A fact over a photo. The blur is texture only; the veil under it, or a ground the caller passes, carries the contrast. */
export function MediaChip({ icon, children, className }: Props) {
  return (
    <span className={cn('inline-flex max-w-full items-center gap-1.5 rounded-full border border-on-media/25 bg-on-media/15 px-3 py-1.5 text-sm leading-tight font-bold whitespace-nowrap text-on-media backdrop-blur-md [&>svg]:size-3.5 [&>svg]:shrink-0', className)}>
      {icon}
      <span className="truncate">{children}</span>
    </span>
  )
}
