import type { DalReturn, ScopedContext } from '@/shared/dal/server/types'
import type { QuickMessagesConfig } from '@/shared/modules/voip/quick-messages/schemas/quick-messages-config'
import type { QuickMessage, QuickMessageSaveItem } from '@/shared/modules/voip/quick-messages/types'

import { randomUUID } from 'node:crypto'

import { dalDbOperation, dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { ThrowableDalError } from '@/shared/dal/server/types'
import { appSettingCrud } from '@/shared/entities/app-settings/dal/server/crud'
import { QUICK_MESSAGE_DEFAULTS } from '@/shared/modules/voip/quick-messages/constants/defaults'
import { VOIP_QUICK_MESSAGES_FEATURE } from '@/shared/modules/voip/quick-messages/constants/feature'
import { quickMessagesConfigSchema } from '@/shared/modules/voip/quick-messages/schemas/quick-messages-config'

export interface QuickMessageList {
  messages: QuickMessage[]
  /** The version the editor saw; null while the team still uses the defaults. */
  updatedAt: string | null
}

const STALE_SAVE = 'Someone else changed the quick messages. Reload to see their version, then make your change again.'

// Stable ids, so an editor keeps its place in a list that has never been saved.
function defaultMessages(): QuickMessagesConfig['messages'] {
  return QUICK_MESSAGE_DEFAULTS.map(draft => ({ ...draft, id: `default-${draft.command}` }))
}

export const quickMessageService = {
  async list(ctx: ScopedContext): Promise<DalReturn<QuickMessageList>> {
    return dalDbOperation(async () => {
      const row = dalVerifySuccess(await appSettingCrud.getById(ctx, { id: VOIP_QUICK_MESSAGES_FEATURE }))
      const messages = row ? quickMessagesConfigSchema.parse(row.configJson).messages : defaultMessages()
      return { messages: messages.map((message, index) => ({ ...message, sortOrder: index })), updatedAt: row?.updatedAt ?? null }
    })
  },

  /** The whole list, in its new order. Refused when the list changed since the editor read it: the last save wins only over what it saw. */
  async save(ctx: ScopedContext, input: { messages: QuickMessageSaveItem[], baseUpdatedAt: string | null }): Promise<DalReturn<null>> {
    return dalDbOperation(async () => {
      const row = dalVerifySuccess(await appSettingCrud.getById(ctx, { id: VOIP_QUICK_MESSAGES_FEATURE }))
      if ((row?.updatedAt ?? null) !== input.baseUpdatedAt) {
        throw new ThrowableDalError({ type: 'precondition-failed', reason: STALE_SAVE })
      }
      const configJson = { messages: input.messages.map(message => ({ id: message.id ?? randomUUID(), command: message.command, name: message.name, groupName: message.groupName, body: message.body })) }
      dalVerifySuccess(row
        ? await appSettingCrud.update(ctx, { id: VOIP_QUICK_MESSAGES_FEATURE, data: { configJson, updatedByUserId: ctx.actor.userId } })
        : await appSettingCrud.create(ctx, { feature: VOIP_QUICK_MESSAGES_FEATURE, configJson, updatedByUserId: ctx.actor.userId }))
      return null
    })
  },

  /** Back to the defaults in code: the row goes. */
  async reset(ctx: ScopedContext): Promise<DalReturn<null>> {
    return dalDbOperation(async () => {
      if (dalVerifySuccess(await appSettingCrud.getById(ctx, { id: VOIP_QUICK_MESSAGES_FEATURE }))) {
        dalVerifySuccess(await appSettingCrud.delete(ctx, { id: VOIP_QUICK_MESSAGES_FEATURE }))
      }
      return null
    })
  },
} as const
