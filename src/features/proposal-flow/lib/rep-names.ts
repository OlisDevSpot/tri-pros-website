import { displayFirstName } from '@/shared/lib/display-first-name'

interface NamedRep {
  name: string
  nickname: string | null
}

export function joinFirstNames(reps: NamedRep[]): string {
  return reps.map(rep => displayFirstName(rep)).filter(Boolean).join(' and ')
}

/** Copy that names the reps; with none (no meeting, or only the system user) it names the team instead. */
export function repsPhrase(reps: NamedRep[], { sentenceStart = false }: { sentenceStart?: boolean } = {}): string {
  return joinFirstNames(reps) || (sentenceStart ? 'Our team' : 'our team')
}

// "Our team" (no reps) takes the singular, like one rep.
export function repsVerb(reps: NamedRep[], singular: string, plural: string): string {
  return reps.length > 1 ? plural : singular
}
