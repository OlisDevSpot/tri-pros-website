/**
 * Moves existing texts and visit messages onto conversations and meeting conversations. Dry run by default; `--apply`
 * writes. Idempotent. The columns it reads go in the destructive push, so they are named in SQL, not through the schema.
 *
 *   DRIZZLE_TARGET=dev pnpm tsx --import ./scripts/lib/stub-server-only.mjs scripts/migrate-voip-conversations.ts [--apply]
 */
/* eslint-disable perfectionist/sort-imports -- load-env must run before any module that reads process.env */
import './lib/load-env'
import process from 'node:process'
import { and, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm'
import { db } from '@/shared/db'
import { customers } from '@/shared/db/schema/customers'
import { meetingMessages } from '@/shared/db/schema/meeting-messages'
import { meetings } from '@/shared/db/schema/meetings'
import { voipMessages } from '@/shared/db/schema/voip-messages'
import { dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { getMainLineDid } from '@/shared/entities/voip-dids/dal/server/queries'
import { toE164 } from '@/shared/lib/phone'
import { addRecipientConversations, insertMeetingConversations } from '@/shared/modules/meetings/conversations/dal/server/meeting-conversations'
import { eligibleVisitWhere } from '@/shared/modules/meetings/conversations/dal/server/queries'
import { upsertConversation } from '@/shared/modules/voip/conversations/dal/server/mutations'
/* eslint-enable perfectionist/sort-imports */

const APPLY = process.argv.includes('--apply')
const LEGACY_KINDS = new Set(['homeowner_reply', 'visit_cancellation'])
const SEND_KINDS = new Set(['day_before_reminder', 'rep_confirmation'])

type DropReason = 'no meeting' | 'no phone' | 'no main line'

interface AttachPlanRow {
  id: string
  meeting_id: string | null
  kind: string
  for_scheduled_for: string
  has_text: boolean
  conversation_id: string | null
  text_did: string | null
  text_e164: string | null
  conv_did: string | null
  conv_e164: string | null
  phone: string | null
}

async function rows<T>(query: ReturnType<typeof sql>): Promise<T[]> {
  const result = await db.execute(query)
  return result.rows as T[]
}

async function count(query: ReturnType<typeof sql>): Promise<number> {
  const [row] = await rows<{ count: number }>(query)
  return row!.count
}

async function kindCounts(): Promise<Map<string, number>> {
  const counted = await rows<{ kind: string, count: number }>(sql`select kind, count(*)::int as count from meeting_messages group by kind`)
  return new Map(counted.map(row => [row.kind, row.count]))
}

async function main() {
  // Texts to a number that is not one of our lines: the old handler stored them, the new one stores none, and they cannot join a conversation.
  const lineless = await rows<{ id: string }>(sql`select id from voip_messages where conversation_id is null and voip_did_id is null`)
  console.log(`texts with no line, to delete: ${lineless.length}`)

  // 1. A conversation for every line and number with texts.
  const pairs = await rows<{ voip_did_id: string, remote_e164: string }>(sql`
    select distinct voip_did_id, remote_e164 from voip_messages
    where conversation_id is null and voip_did_id is not null and remote_e164 is not null`)
  console.log(`conversations to open for texts: ${pairs.length}`)
  // These stay without a conversation, so the final check reports SOME; the count tells the operator why.
  console.log(`texts with a line but no number, left without a conversation: ${await count(sql`
    select count(*)::int as count from voip_messages where conversation_id is null and voip_did_id is not null and remote_e164 is null`)}`)

  // 2. Visit messages not yet on a meeting conversation: the legacy kinds and email rows go, the rest attach.
  const unattached = await rows<{ id: string, meeting_id: string | null, kind: string, channel: string | null, voip_message_id: string | null }>(sql`
    select id, meeting_id, kind, channel, voip_message_id from meeting_messages where meeting_conversation_id is null`)
  const legacy = unattached.filter(row => LEGACY_KINDS.has(row.kind) || row.channel === 'email')
  const toAttach = unattached.filter(row => !legacy.includes(row))
  console.log(`legacy visit messages to delete: ${legacy.length}; visit messages to attach: ${toAttach.length}`)

  // The attach below, predicted from reads alone, so a run that would lose rows or break the send index refuses before it writes.
  const mainLine = dalVerifySuccess(await getMainLineDid())
  const attachIds = new Set(toAttach.map(row => row.id))
  const attachPlan = (await rows<AttachPlanRow>(sql`
    select mm.id, mm.meeting_id, mm.kind, mm.for_scheduled_for::text as for_scheduled_for,
      vm.id is not null as has_text, vm.conversation_id, vm.voip_did_id as text_did, vm.remote_e164 as text_e164,
      vc.voip_did_id as conv_did, vc.remote_e164 as conv_e164, c.phone
    from meeting_messages mm
    left join voip_messages vm on vm.id = mm.voip_message_id
    left join voip_conversations vc on vc.id = vm.conversation_id
    left join meetings m on m.id = mm.meeting_id
    left join customers c on c.id = m.customer_id
    where mm.meeting_conversation_id is null`)).filter(row => attachIds.has(row.id))
  const drops: Record<DropReason, number> = { 'no meeting': 0, 'no phone': 0, 'no main line': 0 }
  let onLinelessText = 0
  const sendKeys: string[] = []
  for (const row of attachPlan) {
    let line: string | null = null
    if (row.has_text) {
      if (row.conversation_id) {
        line = `${row.conv_did}|${row.conv_e164}`
      }
      else if (!row.text_did) {
        onLinelessText++
        continue
      }
      else if (row.text_e164) {
        line = `${row.text_did}|${row.text_e164}`
      }
    }
    if (!line && row.meeting_id && mainLine) {
      const remoteE164 = toE164(row.phone)
      line = remoteE164 ? `${mainLine.id}|${remoteE164}` : null
    }
    if (!line || !row.meeting_id) {
      drops[!row.meeting_id ? 'no meeting' : !mainLine ? 'no main line' : 'no phone']++
      continue
    }
    if (SEND_KINDS.has(row.kind)) {
      sendKeys.push(`${row.meeting_id}|${line}|${row.kind}|${row.for_scheduled_for}`)
    }
  }
  // Mirrors meeting_messages_send_uniq, keyed by line and number because the conversations may not exist yet.
  const taken = new Set((await rows<{ key: string }>(sql`
    select concat_ws('|', mc.meeting_id, vc.voip_did_id, vc.remote_e164, mm.kind, mm.for_scheduled_for::text) as key
    from meeting_messages mm
    join meeting_conversations mc on mc.id = mm.meeting_conversation_id
    join voip_conversations vc on vc.id = mc.conversation_id
    where mm.kind in ('day_before_reminder', 'rep_confirmation')`)).map(row => row.key))
  let collisions = 0
  for (const key of sendKeys) {
    if (taken.has(key)) {
      collisions++
    }
    else {
      taken.add(key)
    }
  }
  console.log(`visit messages to drop: ${drops['no meeting']} with no meeting, ${drops['no phone']} with no phone, ${drops['no main line']} for no main line`)
  console.log(`kept visit messages on a text with no line: ${onLinelessText}`)
  console.log(`attaches that would collide on the send index: ${collisions}`)

  // 3. A visit message with a text keeps no reason: the text carries it.
  console.log(`reasons to clear on visit messages that have a text: ${await count(sql`
    select count(*)::int as count from meeting_messages where voip_message_id is not null and reason is not null`)}`)

  const refusals = [
    // Paused and manual skips would be deleted with the rest, silently.
    drops['no main line'] > 0 && `${drops['no main line']} visit messages would be dropped because no main line is configured; set the main line first`,
    // The restrict reference would refuse the text delete, and every re-run would stop at the same place.
    onLinelessText > 0 && `${onLinelessText} kept visit messages point at texts with no line (their line was deleted); those texts cannot be deleted`,
    collisions > 0 && `${collisions} visit messages would collide on meeting_messages_send_uniq when attached`,
  ].filter((reason): reason is string => Boolean(reason))

  if (!APPLY) {
    if (refusals.length > 0) {
      console.log(`\n--apply would refuse:\n- ${refusals.join('\n- ')}`)
    }
    console.log('\nDry run. Re-run with --apply to write.')
    process.exit(0)
  }
  if (refusals.length > 0) {
    console.error(`Refused, nothing written:\n- ${refusals.join('\n- ')}`)
    process.exit(1)
  }

  const before = await kindCounts()

  // Legacy rows first: deleting a line sets its texts' voip_did_id to null, so a legacy row may point at a text that now looks lineless, and that restrict reference refuses the delete.
  if (legacy.length > 0) {
    await db.delete(meetingMessages).where(inArray(meetingMessages.id, legacy.map(row => row.id)))
  }
  if (lineless.length > 0) {
    await db.delete(voipMessages).where(inArray(voipMessages.id, lineless.map(row => row.id)))
  }

  for (const pair of pairs) {
    const conversation = await upsertConversation({ voipDidId: pair.voip_did_id, remoteE164: pair.remote_e164 })
    await db.execute(sql`
      update voip_messages set conversation_id = ${conversation.id}
      where conversation_id is null and voip_did_id = ${pair.voip_did_id} and remote_e164 = ${pair.remote_e164}`)
  }

  const dropped: Array<{ id: string, kind: string }> = []
  for (const row of toAttach) {
    let conversationId: string | null = null
    if (row.voip_message_id) {
      const [text] = await db.select({ conversationId: voipMessages.conversationId }).from(voipMessages).where(eq(voipMessages.id, row.voip_message_id))
      conversationId = text?.conversationId ?? null
    }
    if (!conversationId && row.meeting_id && mainLine) {
      const [owner] = await db.select({ phone: customers.phone }).from(meetings).innerJoin(customers, eq(customers.id, meetings.customerId)).where(eq(meetings.id, row.meeting_id))
      const remoteE164 = toE164(owner?.phone)
      conversationId = remoteE164 ? (await upsertConversation({ voipDidId: mainLine.id, remoteE164 })).id : null
    }
    // A visit message with no visit or no number recorded `no_phone`, which the plan now shows from live data.
    if (!conversationId || !row.meeting_id) {
      dropped.push({ id: row.id, kind: row.kind })
      continue
    }
    const [meetingConversation] = await insertMeetingConversations([{ meetingId: row.meeting_id, conversationId }])
    await db.update(meetingMessages).set({ meetingConversationId: meetingConversation!.meetingConversationId }).where(eq(meetingMessages.id, row.id))
  }
  if (dropped.length > 0) {
    await db.delete(meetingMessages).where(inArray(meetingMessages.id, dropped.map(row => row.id)))
  }

  await db.update(meetingMessages).set({ reason: null }).where(and(isNotNull(meetingMessages.voipMessageId), isNotNull(meetingMessages.reason)))

  // Upcoming visits get their conversations, as booking now gives them.
  await addRecipientConversations(eligibleVisitWhere(new Date()))

  // Parity, read against the old columns while they still exist. Each must hold, or the move was wrong.
  const after = await kindCounts()
  const removed = [...legacy, ...dropped]
  const countMismatches = [...new Set([...before.keys(), ...after.keys()])].filter(kind =>
    (before.get(kind) ?? 0) - removed.filter(row => row.kind === kind).length !== (after.get(kind) ?? 0))
  const wrongMeeting = await count(sql`
    select count(*)::int as count from meeting_messages mm
    join meeting_conversations mc on mc.id = mm.meeting_conversation_id
    where mm.meeting_id is not null and mc.meeting_id <> mm.meeting_id`)
  const wrongConversation = await count(sql`
    select count(*)::int as count from voip_messages vm
    join voip_conversations vc on vc.id = vm.conversation_id
    where vm.voip_did_id is not null and (vc.voip_did_id <> vm.voip_did_id or vc.remote_e164 <> vm.remote_e164)`)
  const reasonsLeft = await count(sql`
    select count(*)::int as count from meeting_messages where voip_message_id is not null and reason is not null`)
  const [left] = await db.select({ id: voipMessages.id }).from(voipMessages).where(isNull(voipMessages.conversationId)).limit(1)
  const [leftMessages] = await db.select({ id: meetingMessages.id }).from(meetingMessages).where(isNull(meetingMessages.meetingConversationId)).limit(1)

  console.log(`applied. visit messages dropped for having no number: ${dropped.length}.`)
  console.log(`parity: kind counts ${countMismatches.length ? `WRONG for ${countMismatches.join(', ')}` : 'ok'}; visit messages on another meeting: ${wrongMeeting}; texts on another line or number: ${wrongConversation}; reasons left beside a text: ${reasonsLeft}`)
  console.log(`texts without a conversation: ${left ? 'SOME' : 'none'}. visit messages without a meeting conversation: ${leftMessages ? 'SOME' : 'none'}`)
  const failed = countMismatches.length > 0 || wrongMeeting > 0 || wrongConversation > 0 || reasonsLeft > 0 || left || leftMessages
  process.exit(failed ? 1 : 0)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
