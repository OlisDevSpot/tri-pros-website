import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

export interface QuickMessageDraft {
  command: string
  name: string
  groupName: string
  /** In `{{token}}` form, like every SMS template. */
  body: string
}

export interface QuickMessage extends QuickMessageDraft {
  id: string
  sortOrder: number
}

/** One entry of a whole-list save. A new quick message has no id yet; the array order is the saved order. */
export type QuickMessageSaveItem = QuickMessageDraft & { id?: string }

/** What a conversation can fill, supplied by whoever knows the conversation (the visit side today). */
export interface QuickMessageContext<TVars> {
  tokens: readonly MergeToken<TVars>[]
  /** Empty strings for whatever the conversation does not have, so a quick message that needs it is held back. */
  vars: TVars
  /** The commands the chips offer, in order. The first ones the conversation can fill show. */
  chipCommands: readonly string[]
  /** Why a quick message whose fields this conversation can't fill is held back. */
  explainMissing: (missing: readonly MergeToken<TVars>[]) => string
}

export interface QuickMenuItem {
  message: QuickMessage
  disabledReason: string | null
}

export interface QuickMenuGroup {
  groupName: string
  items: QuickMenuItem[]
}

export interface QuickMessageCheck {
  draft: QuickMessageDraft
  errors: Partial<Record<keyof QuickMessageDraft, string>>
  warnings: string[]
}
