import { countSmsSegments } from '@/shared/services/voip/lib/sms-segments'

export function unknownFieldWarning(label: string): string {
  return `${label} isn't a field, so it goes out exactly as typed.`
}

/** "Keep [Visit link] and [Visit time]: this text needs them." Null when nothing is missing. */
export function keepFieldsMessage(labels: readonly string[]): string | null {
  if (labels.length === 0) {
    return null
  }
  const list = labels.length === 1 ? labels[0] : `${labels.slice(0, -1).join(', ')} and ${labels.at(-1)}`
  return `Keep ${list}: this text needs ${labels.length === 1 ? 'it' : 'them'}.`
}

/** "161 characters · 2 texts", with the reason when an emoji puts the text on 70-character segments. */
export function segmentCountCopy(body: string): string {
  const { chars, segments, encoding } = countSmsSegments(body)
  const count = `${chars} characters · ${segments} ${segments === 1 ? 'text' : 'texts'}`
  return encoding === 'ucs2' ? `${count} (an emoji makes each text hold 70 characters)` : count
}
