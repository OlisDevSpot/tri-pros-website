// Setup fields (DB-backed)
export const meetingTypes = ['Fresh', 'Follow-up', 'Rehash', 'Project'] as const
export type MeetingType = (typeof meetingTypes)[number]

/** Meeting types shown in the create meeting form. Follow-up and Rehash are outcomes, not creation types. */
export const creatableMeetingTypes = ['Fresh', 'Project'] as const
export type CreatableMeetingType = (typeof creatableMeetingTypes)[number]

export const meetingDecisionMakersPresentOptions = [
  'All present',
  'Partially present (only wife)',
  'Partially present (only husband)',
  'Partially present (missing family member)',
  'None present',
] as const
export type MeetingDecisionMakersPresent = (typeof meetingDecisionMakersPresentOptions)[number]

// Decision-tree / intake form fields (DB-backed)
export const meetingPainTypes = [
  'Has urgent fixes',
  'Home has physical damages',
  'High maintenance / utility costs',
  'Home has inefficiencies',
  'Very old home',
  'Had bad past experience',
  'Fearful of construction',
  'Doesn\'t trust themselves with decision',
  'Has financial / budget constraints',
  'Social (competition / status / family)',
  'Home is not place of rest / comfort',
] as const
export type MeetingPainType = (typeof meetingPainTypes)[number]

// Order drives the dropdown: unset first, then the negatives as one contiguous
// block, then the neutral follow-up — which sits right before the derived
// neutrals (proposal_created/sent), so all neutrals group together and no
// neutral ever falls among the reds.
export const selectableMeetingOutcomes = [
  'not_set',
  'not_good',
  'pns',
  'npns',
  'ftd',
  'no_show',
  'lost_to_competitor',
  'cancelled',
  'nra',
  'follow_up_needed',
  'reschedule_needed',
] as const
export type SelectableMeetingOutcome = (typeof selectableMeetingOutcomes)[number]

/** Derived outcomes — set automatically, visible but disabled in dropdowns. */
export const derivedMeetingOutcomes = [
  'proposal_created',
  'proposal_sent',
  'converted_to_project',
  'additional_work',
  'rescheduled',
] as const
export type DerivedMeetingOutcome = (typeof derivedMeetingOutcomes)[number]

// Meeting outcomes — composite of selectable + derived
// Green = good (revenue), Yellow = neutral, Red = bad (lost), Grey = unknown
export const meetingOutcomes = [
  ...selectableMeetingOutcomes,
  ...derivedMeetingOutcomes,
] as const
export type MeetingOutcome = (typeof meetingOutcomes)[number]

export const meetingOutcomeSentiments = ['positive', 'neutral', 'negative', 'unset'] as const
export type MeetingOutcomeSentiment = (typeof meetingOutcomeSentiments)[number]

/**
 * THE canonical classifier for a meeting outcome's sentiment. Every color map,
 * stat bucket, and negative/positive branch in the app derives from this — do
 * not re-encode outcome sentiment anywhere else.
 *
 * - unset:    no decision recorded yet (not_set). Never colored like a neutral
 *             result; never requires a reason.
 * - neutral:  a real, in-progress / non-terminal result (follow-up, proposal
 *             created/sent). Each keeps its own distinct hue.
 * - positive: revenue outcome (new project or additional work).
 * - negative: lost / failed meeting.
 */
export const MEETING_OUTCOME_SENTIMENT: Record<MeetingOutcome, MeetingOutcomeSentiment> = {
  not_set: 'unset',
  follow_up_needed: 'neutral',
  reschedule_needed: 'neutral',
  rescheduled: 'negative',
  proposal_created: 'neutral',
  proposal_sent: 'neutral',
  converted_to_project: 'positive',
  additional_work: 'positive',
  not_good: 'negative',
  pns: 'negative',
  npns: 'negative',
  ftd: 'negative',
  no_show: 'negative',
  lost_to_competitor: 'negative',
  cancelled: 'negative',
  nra: 'negative',
}

export function isNegativeOutcome(outcome: MeetingOutcome): boolean {
  return MEETING_OUTCOME_SENTIMENT[outcome] === 'negative'
}

export const meetingSits = ['sat', 'not_sat', 'unknown'] as const
export type MeetingSit = (typeof meetingSits)[number]

/**
 * Whether the rep physically met the homeowner. Orthogonal to sentiment: a lost
 * or pending deal still sat. not_set is unknown and never counts as a sit.
 */
export const MEETING_OUTCOME_SIT: Record<MeetingOutcome, MeetingSit> = {
  not_set: 'unknown',
  not_good: 'sat',
  pns: 'sat',
  npns: 'sat',
  ftd: 'sat',
  lost_to_competitor: 'sat',
  follow_up_needed: 'sat',
  proposal_created: 'sat',
  proposal_sent: 'sat',
  converted_to_project: 'sat',
  additional_work: 'sat',
  no_show: 'not_sat',
  cancelled: 'not_sat',
  reschedule_needed: 'not_sat',
  rescheduled: 'not_sat',
  nra: 'not_sat',
}

export function isSit(outcome: MeetingOutcome): boolean {
  return MEETING_OUTCOME_SIT[outcome] === 'sat'
}

/**
 * A project meeting serves an existing project (visits, upsells — additional_work
 * only ever happens here); every other meeting works a lead toward its sale, so
 * only those can book the lead or count as its sit.
 */
export function isProjectMeeting(meeting: { meetingType: MeetingType }): boolean {
  return meeting.meetingType === 'Project'
}

/**
 * An agent must document a reason (stored as a customer note) whenever they set
 * a non-positive, decided outcome. That is every negative outcome plus
 * follow_up_needed. not_set (unset) and the positive outcomes never require one.
 */
export function outcomeRequiresReason(outcome: MeetingOutcome): boolean {
  return isNegativeOutcome(outcome) || outcome === 'follow_up_needed' || outcome === 'reschedule_needed'
}

/** Outcomes that flag a meeting as needing agent attention (action queue). */
export const ATTENTION_OUTCOMES: MeetingOutcome[] = meetingOutcomes.filter(outcomeRequiresReason)

/** Outcomes that represent a decided/terminal state (anything but not_set). */
export const DECIDED_OUTCOMES: MeetingOutcome[] = meetingOutcomes.filter(o => o !== 'not_set')

/** Outcomes that keep a meeting "live" — everything except the outcomes that mean this row's visit never happens. */
export const LIVE_MEETING_OUTCOMES: MeetingOutcome[]
  = meetingOutcomes.filter(o => o !== 'cancelled' && o !== 'no_show' && o !== 'rescheduled')

// rescheduled is absent on purpose: its replacement is the meeting a later reschedule moves.
/**
 * Outcomes where the meeting did NOT physically occur — the only states a
 * Reschedule (the visit moves to a new meeting) may start from. Orthogonal to sentiment: it
 * cuts across unset / neutral / negative, so it cannot derive from the
 * sentiment map. Single source for the UI action gate AND the server guard.
 */
export const DID_NOT_OCCUR_OUTCOMES = [
  'not_set',
  'reschedule_needed',
  'no_show',
  'cancelled',
] as const satisfies readonly MeetingOutcome[]

export function canRescheduleFromOutcome(outcome: MeetingOutcome): boolean {
  return (DID_NOT_OCCUR_OUTCOMES as readonly MeetingOutcome[]).includes(outcome)
}

/** UI reason shown when a meeting can't be rescheduled because it already happened. */
const CANNOT_RESCHEDULE_REASON = 'This meeting already happened — book a new meeting instead of rescheduling.'

/** UI and server reason for a rescheduled original: the visit lives on the replacement now. */
export const RESCHEDULED_ORIGINAL_REASON = 'This visit was moved; reschedule the new meeting instead.'

/** Why a meeting with this outcome can't be rescheduled, or null when it can. */
export function rescheduleBlockedReason(outcome: MeetingOutcome): string | null {
  if (canRescheduleFromOutcome(outcome)) {
    return null
  }
  return outcome === 'rescheduled' ? RESCHEDULED_ORIGINAL_REASON : CANNOT_RESCHEDULE_REASON
}

/** Every way a homeowner can confirm a visit themselves. The office's own confirmation is `confirmedAt`. */
export const homeownerConfirmationOptions = ['sms_reply', 'in_app'] as const
export type HomeownerConfirmation = (typeof homeownerConfirmationOptions)[number]
