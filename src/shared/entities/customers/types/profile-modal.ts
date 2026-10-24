export type CustomerProfileTab = 'overview' | 'meetings' | 'projects' | 'conversation'

/** The tabs a meeting reference can open. */
export type CustomerProfileMeetingTab = Extract<CustomerProfileTab, 'meetings' | 'conversation'>

export type NewSheetChoice = 'proposal' | 'meeting' | 'note'

export type NewSheetStep = 'menu' | 'proposal'

export interface ProfileCommands {
  canAddMeeting: boolean
  canAddProposal: boolean
  meetingOpen: boolean
  noteOpen: boolean
  openMeeting: () => void
  openNote: () => void
  setMeetingOpen: (open: boolean) => void
  setNoteOpen: (open: boolean) => void
}
