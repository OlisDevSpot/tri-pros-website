import { VISIT_MESSAGE_TOKENS } from '@/shared/modules/meetings/conversations/constants/templates'

/** The fields staff type into a visit text or a quick message. The visit note is set on the meeting and said once, in the summary. */
export const VISIT_TEXT_FIELD_TOKENS = VISIT_MESSAGE_TOKENS.filter(token => token.token !== 'visit_note')

/** The fields only a visit can fill. A conversation without one says "Needs a visit". */
export const VISIT_ONLY_FIELDS: readonly string[] = ['coordinator_name', 'specialist_name', 'visit_date', 'visit_time', 'arrival_window', 'visit_link']
