import type { ReactNode } from 'react'

interface Props {
  children: ReactNode
}

// The contact actions size to their text; these rules hold each one to the column so a long value truncates instead of wrapping or pushing the ticket wider.
export function OverviewTicketLines({ children }: Props) {
  return (
    <div className="grid min-w-0 justify-items-start gap-1.5 text-sm font-semibold text-muted-foreground *:max-w-full *:min-w-0 [&_a]:min-w-0 [&_button]:min-w-0">
      {children}
    </div>
  )
}
