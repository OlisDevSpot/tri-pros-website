import type { LucideIcon } from 'lucide-react'
import type { CustomerProfileTab, NewSheetChoice } from '@/shared/entities/customers/types/profile-modal'
import { ActivityIcon, CalendarIcon, FileTextIcon, FolderIcon, MessagesSquareIcon, StickyNoteIcon } from 'lucide-react'
import { BREAKPOINTS } from '@/shared/constants/css-breakpoints'

// The rail needs 380px beside a usable pane; below md the profile is the phone arrangement.
export const PROFILE_RAIL_MEDIA_QUERY = `(min-width: ${BREAKPOINTS.md}px)`

export const PROFILE_NEW_SHEET_ID = 'customer-profile-new-sheet'

export const PROFILE_NEW_SHEET_TITLE_ID = 'customer-profile-new-sheet-title'

export const PROFILE_TAB_LABELS: Record<CustomerProfileTab, string> = {
  overview: 'Overview',
  meetings: 'Meetings',
  projects: 'Projects',
  conversation: 'Conversation',
}

export const PROFILE_TAB_ICONS: Record<CustomerProfileTab, LucideIcon> = {
  overview: ActivityIcon,
  meetings: CalendarIcon,
  projects: FolderIcon,
  conversation: MessagesSquareIcon,
}

/** The phone tab bar's columns: New, Overview and Meetings, plus Conversation and Projects for a viewer who can read them. */
export const PROFILE_TAB_BAR_COLUMNS: Record<3 | 4 | 5, string> = {
  3: 'grid-cols-3',
  4: 'grid-cols-4',
  5: 'grid-cols-5',
}

export const NEW_SHEET_ITEMS: { id: NewSheetChoice, label: string, description?: string, icon: LucideIcon }[] = [
  { id: 'proposal', label: 'New proposal', description: 'Attach it to a meeting', icon: FileTextIcon },
  { id: 'meeting', label: 'Add meeting', icon: CalendarIcon },
  { id: 'note', label: 'Add note', icon: StickyNoteIcon },
]
