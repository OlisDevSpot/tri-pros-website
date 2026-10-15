import { defineEntitySpec } from '@/shared/dal/server/lib/define-spec'
import {
  insertMeetingSchema,
  meetings,
  selectMeetingSchema,
} from '@/shared/db/schema'
import { MEETING } from '@/shared/entities/meetings/lib/constants'
import { visitMessageOverridesSchema } from '@/shared/modules/meetings/conversations/schemas/visit-message-overrides'

// A meeting's customer is fixed at booking; no update writes it.
// The jsonb column infers as any JSON; the shape is checked here and the wording by the crud update hook.
const updateMeetingSchema = insertMeetingSchema.omit({ customerId: true }).partial().extend({ visitMessageOverridesJSON: visitMessageOverridesSchema.nullable().optional() })

const SERVER_OWNED_COLUMNS = {
  shareToken: true,
  homeownerConfirmedAt: true,
  homeownerConfirmedVia: true,
  homeownerInvitedAt: true,
  homeownerInviteRefusedAt: true,
  newTimeRequestedAt: true,
  rescheduledFromId: true,
  scheduledForSetAt: true,
} as const

/**
 * The crud router's schemas. Only server code writes these columns, and Zod strips an unknown key,
 * so a client that sends one writes nothing. A new meeting has no per-visit wording either: it is only ever edited on an
 * existing visit, where the update hook checks it. The DAL keeps the full schemas: it parses after the hooks run.
 */
export const meetingClientSchemas = {
  insert: insertMeetingSchema.omit({ ...SERVER_OWNED_COLUMNS, visitMessageOverridesJSON: true }),
  update: updateMeetingSchema.omit(SERVER_OWNED_COLUMNS),
}

export const meetingServerSpec = defineEntitySpec({
  entityName: MEETING,
  subject: MEETING,
  conditionColumns: [],
  table: meetings,
  schemas: {
    insert: insertMeetingSchema,
    update: updateMeetingSchema,
    select: selectMeetingSchema,
  },
})
