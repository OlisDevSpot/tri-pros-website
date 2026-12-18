import type { ReactNode } from 'react'

interface Props {
  label: string
  children: ReactNode
}

export function OverviewTicketColumn({ label, children }: Props) {
  return (
    <div className="grid min-w-0 content-start gap-2 border-border px-5 py-4.5 not-first:border-t @min-[700px]/proposal:not-first:border-t-0 @min-[700px]/proposal:not-first:border-l">
      <p className="text-xs leading-tight font-bold tracking-[0.14em] text-muted-foreground uppercase">{label}</p>
      {children}
    </div>
  )
}
