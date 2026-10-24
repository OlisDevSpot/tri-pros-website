import type { PausableVisitMessageKind } from '@/shared/modules/meetings/conversations/constants/kinds'
import type { VisitSheetData, VisitSheetStep } from '@/shared/modules/meetings/conversations/types'

/** The sheet as it will read once a skip lands, so the row changes on click. The settle refetch replaces it. */
export function applySkip(data: VisitSheetData, kind: PausableVisitMessageKind, now: Date): VisitSheetData {
  const at = now.toISOString()
  return {
    ...data,
    comingUp: data.comingUp.filter(item => item.kind !== kind),
    meter: kind === 'day_before_reminder' ? { ...data.meter, nextReminder: 'skipped' } : data.meter,
    steps: data.steps.map((step): VisitSheetStep => step.kind !== kind
      ? step
      : {
          ...step,
          state: 'skipped',
          reason: 'manual',
          skipReason: null,
          row: { kind, status: 'skipped', reason: 'manual', forScheduledFor: data.scheduledFor, createdAt: at },
          skippedBy: { firstName: 'you', at },
        }),
  }
}

export function applyUnskip(data: VisitSheetData, kind: PausableVisitMessageKind): VisitSheetData {
  const step = data.steps.find(candidate => candidate.kind === kind)
  return {
    ...data,
    meter: kind === 'day_before_reminder' ? { ...data.meter, nextReminder: step?.plannedFor ? { at: step.plannedFor } : null } : data.meter,
    steps: data.steps.map((candidate): VisitSheetStep => candidate.kind !== kind
      ? candidate
      : { ...candidate, state: 'scheduled', reason: null, row: null, skippedBy: null }),
  }
}
