import type { ReactNode } from 'react'

import type { StatusTone } from '@/shared/constants/status-tones'

import { toneClasses } from '@/shared/constants/status-tones'
import { cn } from '@/shared/lib/utils'

interface VisitStepRowProps {
  title: string
  status: string
  tone: StatusTone
  meta: string[]
  /** Shows "Edited for this visit · Reset to default". */
  edited?: boolean
  /** An edit for the other wording, which will not go out. Shown with "Discard edit". */
  staleEdit?: string | null
  canUpdate?: boolean
  onResetEdit?: () => void
  onDiscardStaleEdit?: () => void
  actions?: ReactNode
  children?: ReactNode
}

export function VisitStepRow({ title, status, tone, meta, edited, staleEdit, canUpdate, onResetEdit, onDiscardStaleEdit, actions, children }: VisitStepRowProps) {
  const linkButton = 'cursor-pointer underline underline-offset-2 hover:text-foreground disabled:cursor-default disabled:no-underline'
  return (
    <li className="space-y-2.5 rounded-lg border bg-card p-3 shadow-xs">
      <div className="flex items-start gap-2.5">
        <span aria-hidden className={cn('mt-1.5 size-2 shrink-0 rounded-full', toneClasses(tone).dot)} />
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="text-sm font-medium">{title}</p>
          <p className={cn('text-sm', toneClasses(tone).text)}>{status}</p>
          {meta.map(line => <p key={line} className="text-xs text-muted-foreground">{line}</p>)}
          {edited && (
            <p className="text-xs text-muted-foreground">
              Edited for this visit ·
              {' '}
              <button type="button" className={linkButton} disabled={!canUpdate} onClick={onResetEdit}>Reset to default</button>
            </p>
          )}
          {staleEdit && (
            <p className={cn('text-xs', toneClasses('attention').text)}>
              {staleEdit}
              {' '}
              <button type="button" className={linkButton} disabled={!canUpdate} onClick={onDiscardStaleEdit}>Discard edit</button>
            </p>
          )}
        </div>
      </div>
      {actions && <div className="pl-4.5">{actions}</div>}
      {children}
    </li>
  )
}
