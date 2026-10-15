import { formatPhone } from '@/shared/lib/phone'

/** What a line is called in a conversation's header and the line switcher: its label, else its number. */
export function lineLabel(line: { label: string | null, e164: string }): string {
  return line.label?.trim() || formatPhone(line.e164)
}
