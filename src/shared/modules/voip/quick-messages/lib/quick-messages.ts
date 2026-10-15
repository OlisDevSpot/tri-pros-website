import type {
  QuickMenuGroup,
  QuickMessage,
  QuickMessageCheck,
  QuickMessageContext,
  QuickMessageDraft,
  QuickMessageSaveItem,
} from '@/shared/modules/voip/quick-messages/types'
import type { MergeToken } from '@/shared/services/voip/lib/sms-merge-template'

import { unknownFieldWarning } from '@/shared/modules/voip/core/lib/sms-editor-copy'
import {
  QUICK_MESSAGE_CHIP_LIMIT,
  QUICK_MESSAGE_COMMAND_PATTERN,
  QUICK_MESSAGE_GROUPS,
} from '@/shared/modules/voip/quick-messages/constants/defaults'
import {
  findSectionErrors,
  fromFieldLabels,
  listMergeTokens,
  renderMergeTemplate,
  resolveMergeSections,
  unknownFieldLabels,
} from '@/shared/services/voip/lib/sms-merge-template'

// Sections drop out on their own when their field is empty, so only plain fields can leave a hole.
function missingTokens<TVars>(body: string, context: QuickMessageContext<TVars>): MergeToken<TVars>[] {
  return listMergeTokens(resolveMergeSections(body, context.tokens, context.vars)).flatMap((name) => {
    const token = context.tokens.find(candidate => candidate.token === name)
    return token && token.resolve(context.vars).trim() === '' ? [token] : []
  })
}

export function quickDisabledReason<TVars>(message: Pick<QuickMessage, 'body'>, context: QuickMessageContext<TVars>): string | null {
  const missing = missingTokens(message.body, context)
  return missing.length === 0 ? null : context.explainMissing(missing)
}

export function fillQuickMessage<TVars>(body: string, context: QuickMessageContext<TVars>): string {
  return renderMergeTemplate(body, context.tokens, context.vars)
}

/** Groups in the team's order, then any group the team added, each sorted by its saved order. */
export function groupQuickMessages<T extends QuickMessageDraft>(messages: readonly (T & { sortOrder?: number })[]): { groupName: string, items: T[] }[] {
  const ordered = [...messages].sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  const names = [...new Set<string>([...QUICK_MESSAGE_GROUPS, ...ordered.map(message => message.groupName)])]
  return names
    .map(groupName => ({ groupName, items: ordered.filter(message => message.groupName === groupName) }))
    .filter(group => group.items.length > 0)
}

export function pickQuickChips<TVars>(messages: readonly QuickMessage[], context: QuickMessageContext<TVars>): QuickMessage[] {
  return context.chipCommands
    .flatMap(command => messages.filter(message => message.command === command))
    .filter(message => quickDisabledReason(message, context) === null)
    .slice(0, QUICK_MESSAGE_CHIP_LIMIT)
}

export function quickMenuGroups<TVars>(messages: readonly QuickMessage[], context: QuickMessageContext<TVars>, query: string): QuickMenuGroup[] {
  const wanted = query.trim().toLowerCase()
  return groupQuickMessages(messages)
    .map(group => ({
      groupName: group.groupName,
      items: group.items
        .filter(message => !wanted || message.command.includes(wanted) || message.name.toLowerCase().includes(wanted))
        .map(message => ({ message, disabledReason: quickDisabledReason(message, context) })),
    }))
    .filter(group => group.items.length > 0)
}

function toSaveItem(message: QuickMessageSaveItem): QuickMessageSaveItem {
  const { id, command, name, groupName, body } = message
  return id ? { id, command, name, groupName, body } : { command, name, groupName, body }
}

// The display order is the saved order, so every whole-list edit returns the list grouped.
function savedOrder(messages: readonly QuickMessage[]): QuickMessageSaveItem[] {
  return groupQuickMessages(messages).flatMap(group => group.items.map(toSaveItem))
}

function regroup(items: readonly QuickMessageSaveItem[]): QuickMessageSaveItem[] {
  return groupQuickMessages(items.map((item, index) => ({ ...item, sortOrder: index }))).flatMap(group => group.items.map(toSaveItem))
}

export function addQuickMessage(messages: readonly QuickMessage[], draft: QuickMessageDraft): QuickMessageSaveItem[] {
  return regroup([...savedOrder(messages), draft])
}

export function replaceQuickMessage(messages: readonly QuickMessage[], id: string, draft: QuickMessageDraft): QuickMessageSaveItem[] {
  return regroup(savedOrder(messages).map(item => item.id === id ? { ...toSaveItem(draft), id } : item))
}

export function removeQuickMessage(messages: readonly QuickMessage[], id: string): QuickMessageSaveItem[] {
  return savedOrder(messages).filter(item => item.id !== id)
}

/** The whole list after moving one quick message a place within its group. At either end of its group it stays. */
export function moveQuickMessage(messages: readonly QuickMessage[], id: string, direction: -1 | 1): QuickMessageSaveItem[] {
  const groups = groupQuickMessages(messages).map(group => group.items.map(toSaveItem))
  for (const items of groups) {
    const from = items.findIndex(item => item.id === id)
    const to = from + direction
    if (from !== -1 && to >= 0 && to < items.length) {
      items.splice(to, 0, ...items.splice(from, 1))
    }
  }
  return groups.flat()
}

/** Checks the Manage editor's fields, taking the text in `[Field]` form. The server checks the command again on save. */
export function checkQuickMessage<TVars>(
  input: { name: string, command: string, groupName: string, text: string },
  others: readonly QuickMessage[],
  editingId: string | null,
  tokens: readonly MergeToken<TVars>[],
): QuickMessageCheck {
  const command = input.command.trim().replace(/^\//, '').toLowerCase()
  const body = fromFieldLabels(input.text.trim(), tokens)
  const errors: QuickMessageCheck['errors'] = {}

  if (!input.name.trim()) {
    errors.name = 'Give it a name.'
  }
  if (!QUICK_MESSAGE_COMMAND_PATTERN.test(command)) {
    errors.command = 'Use 2 to 20 lowercase letters, numbers or dashes.'
  }
  else {
    const taken = others.find(message => message.command === command && message.id !== editingId)
    if (taken) {
      errors.command = `That command is taken by ${taken.name}.`
    }
  }
  if (!input.groupName.trim()) {
    errors.groupName = 'Pick a group.'
  }
  const sectionErrors = findSectionErrors(body)
  if (!body) {
    errors.body = 'The text is empty.'
  }
  else if (sectionErrors.length > 0) {
    errors.body = sectionErrors.join(' ')
  }

  return {
    draft: { name: input.name.trim(), command, groupName: input.groupName.trim(), body },
    errors,
    warnings: unknownFieldLabels(input.text, tokens).map(unknownFieldWarning),
  }
}
