import type { ComponentProps, ReactNode } from 'react'

interface Props extends Omit<ComponentProps<'button'>, 'children'> {
  icon: ReactNode
  /** What the control does and for whom, for a screen reader; the visible text is the number or address alone. */
  label: string
  children: string
}

/** A way to reach the consultant: one 44px row that opens the contact menu. The menu's trigger passes its own props through. */
export function OverviewTicketContact({ icon, label, children, ...props }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      title={children}
      {...props}
      className="flex min-h-11 items-center gap-1.5 rounded-md text-left transition-colors outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 [&>svg]:size-3.5 [&>svg]:shrink-0"
    >
      {icon}
      <span className="truncate">{children}</span>
    </button>
  )
}
