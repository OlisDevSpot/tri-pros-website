import type { MeetingRep } from '@/shared/modules/meetings/core/types'

/** The homeowner met these reps; these five fields are all that leave to a share link, whatever the read carried. */
export function toShareableMeetingReps(reps: MeetingRep[]): MeetingRep[] {
  return reps.map(({ name, nickname, email, phone, headshotUrl }) => ({ name, nickname, email, phone, headshotUrl }))
}
