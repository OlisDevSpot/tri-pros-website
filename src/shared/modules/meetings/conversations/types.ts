import type { HomeownerConfirmation, MeetingOutcome, MeetingType } from '@/shared/constants/enums/meetings'
import type { VoipMessageStatus } from '@/shared/constants/enums/voip'
import type { StatusTone } from '@/shared/constants/status-tones'
import type {
  MeetingMessageKind,
  MeetingMessageStatus,
  PausableVisitMessageKind,
  VisitMessageSequenceKind,
  VisitMessageSkipReason,
  VisitMessageTemplateKey,
  VisitStepReason,
} from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitMeterSignal, VisitTextedState } from '@/shared/modules/meetings/conversations/constants/visit-meter'
import type { VisitReplyMatch, VisitStepActionId } from '@/shared/modules/meetings/conversations/constants/visit-steps'
import type { TextingBlockedReason } from '@/shared/modules/voip/conversations/constants/texting'
import type { TwilioFailureCode } from '@/shared/modules/voip/messages/constants/twilio-failure'

/** The part of a visit message the rules read. A `meeting_messages` row satisfies it. */
export interface VisitMessageFact {
  kind: MeetingMessageKind
  status: MeetingMessageStatus
  reason: string | null
  forScheduledFor: string
  createdAt: string
}

export interface VisitMessageVars {
  firstName: string
  /** null when no specialist is assigned yet. */
  specialistName: string | null
  /** null when the setter is nobody or the company itself; the texts then speak as the company. */
  coordinatorName: string | null
  visitDate: string
  visitTime: string
  arrivalWindow: string
  visitLink: string
  visitNote: string
}

export type VisitStepReasonCode = VisitStepReason | VisitMessageSkipReason | TwilioFailureCode

export type VisitMessageStepState
  = | 'sent'
    | 'failed'
    | 'sending'
    | 'skipped'
    | 'not_applicable'
    | 'scheduled'
    | 'due'
    | 'not_sent'

export interface VisitMessageStep {
  kind: VisitMessageSequenceKind
  /** ISO instant; null for the visit summary, which a person sends. */
  plannedFor: string | null
  state: VisitMessageStepState
  reason: VisitStepReasonCode | null
  /** Set on a scheduled or due step when the run will record a skip instead of sending. */
  skipReason: VisitMessageSkipReason | null
  late: boolean
  variant: 'confirmed' | 'unconfirmed' | null
  row: VisitMessageFact | null
}

export interface VisitMessagePlanInput {
  meeting: {
    scheduledFor: string
    /** When scheduledFor was last set; a time moved after a run's instant is never that run's business. */
    scheduledForSetAt: string
    meetingType: MeetingType
    meetingOutcome: MeetingOutcome
    confirmedAt: string | null
    homeownerConfirmedAt: string | null
    /** False when the owner is the system account. */
    hasRep: boolean
  }
  /** Every visit message in the meeting's reschedule chain. */
  messages: readonly VisitMessageFact[]
  contact: { hasPhone: boolean, doNotContact: boolean }
  pausedKinds: readonly PausableVisitMessageKind[]
  now: Date
}

/** The homeowner's three signals for a visit, in the order they happen. A list computes it in batched queries. */
export interface VisitMeter {
  texted: VisitTextedState
  opened: boolean
  /** False until the home visit page ships, so the Opened strip never waits on a page nobody can open. */
  visitPageLive: boolean
  confirmed: { via: HomeownerConfirmation | 'office', at: string } | null
  /** An inbound text with nothing sent after it. */
  waitingReply: { text: string, at: string } | null
  nextReminder: { at: string } | null | 'skipped'
}

/** The meter with the times the visit sheet prints under each strip. */
export interface VisitMeterDetail extends VisitMeter {
  textedAt: string | null
  openedAt: string | null
}

/** What `deriveVisitMeter` reads. The DAL gathers these per meeting, for its current time. */
export interface VisitMeterFacts {
  /** The summary's step for the current time, with Twilio's latest status for its text. `at` is when it was delivered, else when it was sent. */
  summary: { status: 'pending' | 'sent' | 'failed', voipStatus: VoipMessageStatus | null, at: string } | null
  firstPageOpenAt: string | null
  visitPageLive: boolean
  homeownerConfirmedAt: string | null
  homeownerConfirmedVia: HomeownerConfirmation | null
  confirmedAt: string | null
  lastInbound: { body: string, at: string } | null
  lastOutboundAt: string | null
  reminder: Pick<VisitMessageStep, 'state' | 'plannedFor' | 'skipReason'> | null
}

export interface VisitMeterStrip {
  signal: VisitMeterSignal
  label: string
  tone: StatusTone
  /** How the aria-label says this signal: "yes", "not yet", "sending", "failed", "replied, no YES". */
  spoken: string
  done: boolean
}

/** A step as the visit sheet reads it: the planner's step plus its wording and who did what. */
export interface VisitSheetStep extends VisitMessageStep {
  templateKey: VisitMessageTemplateKey
  /** This visit's saved edit for `templateKey` if there is one, else the team template, in `{{token}}` form. */
  body: string
  overridden: boolean
  /** The other day-before wording's saved edit, which will not go out now that the wording has flipped. */
  staleOverrideFor: VisitMessageTemplateKey | null
  /** The text exactly as it went out, once sent. */
  sentBody: string | null
  deliveredAt: string | null
  sentByFirstName: string | null
  skippedBy: { firstName: string | null, at: string } | null
}

/** A conversation the visit is linked to, as far as the viewer's lines reach. */
export interface VisitSheetConversation {
  conversationId: string
  line: { id: string, label: string }
  isMainLine: boolean
  messageCount: number
}

/** A visit text still to go out, shown at the end of the conversation. */
export interface ComingUpItem {
  kind: PausableVisitMessageKind
  meetingId: string
  plannedFor: string
  /** Rendered for this visit, as it would go out now. */
  body: string
}

export interface VisitSheetData {
  meetingId: string
  customerId: string | null
  customerName: string | null
  scheduledFor: string
  meter: VisitMeterDetail
  steps: VisitSheetStep[]
  invite: { invitedAt: string | null, refusedAt: string | null }
  /** This visit's values, for the editor's preview and the quick messages. */
  vars: VisitMessageVars
  /** False while the phone that failed is still the one on file, so Send again would fail the same way. */
  phoneChangedSinceFailure: boolean
  texting: { ok: true } | { ok: false, reason: TextingBlockedReason }
  /** Main line first. */
  conversations: VisitSheetConversation[]
  comingUp: ComingUpItem[]
  /** Keyed by the inbound text's id: whether that YES confirmed this visit. */
  replyMatches: Record<string, VisitReplyMatch>
}

export interface VisitStepView {
  title: string
  status: string
  tone: StatusTone
  meta: string[]
  actions: VisitStepActionId[]
  /** An editable step whose text was changed for this visit. */
  edited: boolean
  /** Set when an edit was made for the other wording and will not go out. */
  staleEdit: string | null
}

export interface VisitInviteView {
  status: string
  meta: string | null
  tone: StatusTone
  editEmail: boolean
}

export interface VisitStepHandlers {
  onSend: (mode: 'send' | 'resend') => Promise<void>
  onSkip: (kind: PausableVisitMessageKind) => Promise<void>
  onUndo: (kind: PausableVisitMessageKind) => Promise<void>
  onSaveText: (templateKey: VisitMessageTemplateKey, body: string) => Promise<void>
  onResetText: (templateKey: VisitMessageTemplateKey) => Promise<void>
  onEditPhone: () => void
  onEditEmail: () => void
}
