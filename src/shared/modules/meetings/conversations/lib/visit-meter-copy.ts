import type { StatusTone } from '@/shared/constants/status-tones'
import type { VisitMeterSignal } from '@/shared/modules/meetings/conversations/constants/visit-meter'
import type { VisitMeter, VisitMeterDetail, VisitMeterStrip } from '@/shared/modules/meetings/conversations/types'

import { formatBusinessWeekday, formatBusinessWeekdayTime } from '@/shared/lib/business-time'
import { VISIT_METER_SIGNAL_LABELS, visitMeterSignals } from '@/shared/modules/meetings/conversations/constants/visit-meter'

type StripState = Pick<VisitMeterStrip, 'tone' | 'spoken' | 'done'>

const DONE: StripState = { tone: 'success', spoken: 'yes', done: true }

const TEXTED_STATE: Record<VisitMeter['texted'], StripState> = {
  delivered: DONE,
  sending: { tone: 'pending', spoken: 'sending', done: false },
  failed: { tone: 'danger', spoken: 'failed', done: false },
  // Orange, not grey: the office owes this one.
  not_sent: { tone: 'attention', spoken: 'not yet', done: false },
}

const CONFIRMED_BY: Record<NonNullable<VisitMeter['confirmed']>['via'], string> = {
  sms_reply: 'Confirmed by text',
  in_app: 'Confirmed on the page',
  office: 'Confirmed by the office',
}

function stripState(meter: VisitMeter, signal: VisitMeterSignal): StripState {
  const delivered = meter.texted === 'delivered'
  if (signal === 'texted') {
    return TEXTED_STATE[meter.texted]
  }
  if (signal === 'opened') {
    return meter.opened ? DONE : { tone: delivered && meter.visitPageLive ? 'pending' : 'idle', spoken: 'not yet', done: false }
  }
  if (meter.confirmed) {
    return DONE
  }
  if (meter.waitingReply) {
    return { tone: 'action', spoken: 'replied, no YES', done: false }
  }
  return { tone: delivered ? 'pending' : 'idle', spoken: 'not yet', done: false }
}

export function meterStrips(meter: VisitMeter): VisitMeterStrip[] {
  return visitMeterSignals.map(signal => ({ signal, label: VISIT_METER_SIGNAL_LABELS[signal], ...stripState(meter, signal) }))
}

/** "2 of 3 signals: Texted yes, Opened page not yet, Confirmed not yet" */
export function meterAriaLabel(meter: VisitMeter): string {
  const strips = meterStrips(meter)
  const done = strips.filter(strip => strip.done).length
  return `${done} of ${strips.length} signals: ${strips.map(strip => `${strip.label} ${strip.spoken}`).join(', ')}`
}

/** The card's one line. First match wins, in the order a dispatcher has to act on them. */
export function meterStatusLine(meter: VisitMeter): { text: string, tone: StatusTone } {
  if (meter.texted === 'failed') {
    return { text: 'Visit summary failed', tone: 'danger' }
  }
  if (meter.texted === 'not_sent') {
    return { text: 'Visit summary not sent', tone: 'attention' }
  }
  if (meter.texted === 'sending') {
    return { text: 'Sending visit summary…', tone: 'info' }
  }
  if (meter.waitingReply) {
    return { text: `Replied: "${meter.waitingReply.text.replace(/\s+/g, ' ').trim()}"`, tone: 'action' }
  }
  if (meter.confirmed) {
    return { text: `${CONFIRMED_BY[meter.confirmed.via]} · ${formatBusinessWeekday(meter.confirmed.at)}`, tone: 'success' }
  }
  if (meter.nextReminder === 'skipped') {
    return { text: 'Awaiting YES · reminder skipped', tone: 'pending' }
  }
  return { text: meter.nextReminder ? `Awaiting YES · reminder ${formatBusinessWeekdayTime(meter.nextReminder.at)}` : 'Awaiting YES', tone: 'pending' }
}

/** The words under each strip in the visit sheet: "Delivered Fri", "Sat 11:09 AM", "Not yet". */
export function meterLegendLabels(meter: VisitMeterDetail): Record<VisitMeterSignal, string> {
  const texted: Record<VisitMeter['texted'], string> = {
    delivered: meter.textedAt ? `Delivered ${formatBusinessWeekday(meter.textedAt)}` : 'Delivered',
    sending: 'Sending…',
    failed: 'Failed',
    not_sent: 'Not yet',
  }
  return {
    texted: texted[meter.texted],
    opened: meter.openedAt ? formatBusinessWeekdayTime(meter.openedAt) : 'Not yet',
    confirmed: meter.confirmed ? formatBusinessWeekdayTime(meter.confirmed.at) : meter.waitingReply ? 'Replied, no YES' : 'Not yet',
  }
}
