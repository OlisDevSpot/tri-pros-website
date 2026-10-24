/** The header on an automatic text no one labelled. The server fills it when it has nothing better. */
export const CONVERSATION_SYSTEM_LABEL_AUTOMATIC = 'Automatic text'

export const COMPOSER_HINT = 'Enter to send, Shift+Enter for a new line'

export function noConversationCopy(firstName: string | null) {
  return `No conversation with ${firstName ?? 'them'} on your line yet.`
}
