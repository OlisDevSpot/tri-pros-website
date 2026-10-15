import z from 'zod'

import { QUICK_MESSAGE_COMMAND_PATTERN } from '@/shared/modules/voip/quick-messages/constants/defaults'
import { findSectionErrors } from '@/shared/services/voip/lib/sms-merge-template'

const storedQuickMessageSchema = z.object({
  id: z.string().min(1).max(64),
  command: z.string().regex(QUICK_MESSAGE_COMMAND_PATTERN, 'Use 2 to 20 lowercase letters, numbers or dashes.'),
  name: z.string().trim().min(1, 'Give it a name.').max(60),
  groupName: z.string().trim().min(1, 'Pick a group.').max(40),
  body: z.string().trim().min(1, 'The text is empty.').max(1600).superRefine((body, ctx) => {
    const errors = findSectionErrors(body)
    if (errors.length > 0) {
      ctx.addIssue({ code: 'custom', message: errors.join(' ') })
    }
  }),
})

/** The whole list, in order. Saving checks it here, whichever editor sent it. */
export const quickMessagesConfigSchema = z.object({
  messages: z.array(storedQuickMessageSchema).max(50).superRefine((messages, ctx) => {
    const seen = new Map<string, string>()
    for (const message of messages) {
      const taken = seen.get(message.command)
      if (taken) {
        ctx.addIssue({ code: 'custom', message: `That command is taken by ${taken}.` })
        return
      }
      seen.set(message.command, message.name)
    }
  }),
})
export type QuickMessagesConfig = z.infer<typeof quickMessagesConfigSchema>
