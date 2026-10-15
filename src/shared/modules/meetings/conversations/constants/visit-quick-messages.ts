export const visitQuickStates = ['unknown_number', 'waiting_reply', 'unconfirmed', 'confirmed', 'no_visit'] as const
export type VisitQuickState = (typeof visitQuickStates)[number]

/** Which quick messages a conversation's chips offer, in order. The first ones it can fill show. */
export const VISIT_QUICK_CHIP_COMMANDS: Record<VisitQuickState, readonly string[]> = {
  unknown_number: ['who'],
  waiting_reply: ['newtime', 'moved', 'link'],
  unconfirmed: ['confirm', 'link', 'joining', 'how'],
  confirmed: ['joining', 'how', 'link'],
  no_visit: [],
}
