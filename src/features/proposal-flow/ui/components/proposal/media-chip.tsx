import type { ReactNode } from 'react'

interface Props {
  icon: ReactNode
  children: ReactNode
}

/** A fact over a photo's veil. The blur is texture only; the veil under it is what carries the contrast. */
export function MediaChip({ icon, children }: Props) {
  return (
    <span className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-on-media/25 bg-on-media/15 px-3 py-1.5 text-sm leading-tight font-bold whitespace-nowrap text-on-media backdrop-blur-md [&>svg]:size-3.5 [&>svg]:shrink-0">
      {icon}
      <span className="truncate">{children}</span>
    </span>
  )
}
