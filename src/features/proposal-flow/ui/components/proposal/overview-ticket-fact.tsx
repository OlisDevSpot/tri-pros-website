import type { ReactNode } from 'react'

interface Props {
  icon: ReactNode
  children: string
}

/** One of the homeowner's own details: read, not acted on, so it is plain text. */
export function OverviewTicketFact({ icon, children }: Props) {
  return (
    <p title={children} className="flex items-center gap-1.5 [&>svg]:size-3.5 [&>svg]:shrink-0">
      {icon}
      <span className="truncate">{children}</span>
    </p>
  )
}
