export const visitStepActionIds = ['send', 'resend', 'sendAgain', 'view', 'edit', 'skip', 'undo', 'editPhone'] as const
export type VisitStepActionId = (typeof visitStepActionIds)[number]

export const visitStepPanels = ['view', 'edit'] as const
/** Which panel a sequence row has open, if any. */
export type VisitStepPanel = (typeof visitStepPanels)[number] | null

export const visitReplyMatches = ['matched', 'unmatched'] as const
export type VisitReplyMatch = (typeof visitReplyMatches)[number]
