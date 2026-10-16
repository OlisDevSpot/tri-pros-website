import type { ReactElement } from 'react'

import type { VisitStepActionId, VisitStepPanel } from '@/shared/modules/meetings/conversations/constants/visit-steps'

import { SendIcon } from 'lucide-react'

import { Button } from '@/shared/components/ui/button'

interface VisitStepActionsProps {
  actions: VisitStepActionId[]
  panel: VisitStepPanel
  onPanelChange: (panel: VisitStepPanel) => void
  canUpdate: boolean
  /** A send in flight, or texting is off for this number. */
  sendDisabled?: boolean
  /** The failed phone is still the one on file. */
  sendAgainDisabled?: boolean
  /** A skip or undo is in flight. */
  skipDisabled?: boolean
  onSend?: (mode: 'send' | 'resend') => void
  onSkip?: () => void
  onUndo?: () => void
  onEditPhone?: () => void
}

export function VisitStepActions({ actions, panel, onPanelChange, canUpdate, sendDisabled, sendAgainDisabled, skipDisabled, onSend, onSkip, onUndo, onEditPhone }: VisitStepActionsProps) {
  if (actions.length === 0) {
    return null
  }
  return (
    <div className="flex flex-wrap gap-1.5">
      {/* eslint-disable-next-line array-callback-return -- the ReactElement return type makes tsc reject a VisitStepActionId with no case */}
      {actions.map((action): ReactElement => {
        switch (action) {
          case 'send':
            return (
              <Button key={action} type="button" size="sm" disabled={!canUpdate || sendDisabled} onClick={() => onSend?.('send')}>
                <SendIcon />
                Send visit summary
              </Button>
            )
          case 'resend':
            return <Button key={action} type="button" size="sm" variant="outline" disabled={!canUpdate || sendDisabled} onClick={() => onSend?.('resend')}>Resend</Button>
          case 'sendAgain':
            return <Button key={action} type="button" size="sm" disabled={!canUpdate || sendDisabled || sendAgainDisabled} onClick={() => onSend?.('send')}>Send again</Button>
          case 'view':
            return (
              <Button key={action} type="button" size="sm" variant="outline" aria-expanded={panel === 'view'} onClick={() => onPanelChange(panel === 'view' ? null : 'view')}>
                {panel === 'view' ? 'Hide text' : 'View text'}
              </Button>
            )
          case 'edit':
            return (
              <Button key={action} type="button" size="sm" variant="outline" disabled={!canUpdate} aria-expanded={panel === 'edit'} onClick={() => onPanelChange(panel === 'edit' ? null : 'edit')}>
                Edit text
              </Button>
            )
          case 'skip':
            return <Button key={action} type="button" size="sm" variant="outline" disabled={!canUpdate || skipDisabled} onClick={onSkip}>Skip</Button>
          case 'undo':
            return <Button key={action} type="button" size="sm" variant="outline" disabled={!canUpdate || skipDisabled} onClick={onUndo}>Undo</Button>
          case 'editPhone':
            return <Button key={action} type="button" size="sm" variant="outline" disabled={!canUpdate} onClick={onEditPhone}>Edit phone</Button>
        }
      })}
    </div>
  )
}
