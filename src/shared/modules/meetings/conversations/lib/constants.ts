// A child of a meeting conversation: the field `conversations.visitMessages` of the `Meeting` subject, and no grant is defined against this name.
// The distinct entityName exists for error messages.
export const MEETING_MESSAGE = 'MeetingMessage' as const

// A child of Meeting: it is the field `conversations` of the `Meeting` subject, and no grant is defined against this name.
export const MEETING_CONVERSATION = 'MeetingConversation' as const
