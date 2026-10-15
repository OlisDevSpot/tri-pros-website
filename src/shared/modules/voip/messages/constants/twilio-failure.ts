/** How a Twilio refusal is recorded on a text or a call: `twilio:<code>`, the code being Twilio's own. */
export type TwilioFailureCode = `twilio:${string}`

// Twilio refuses a send to a number that opted out at the carrier; that is do-not-contact, not a fault.
export const TWILIO_OPTED_OUT: TwilioFailureCode = 'twilio:21610'
