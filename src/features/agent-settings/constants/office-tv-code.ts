export const OFFICE_TV_CODE_LENGTH = 8

// A string, not a RegExp literal: input-otp rebuilds the pattern with `new RegExp(string)`, which would drop an `i` flag and reject lowercase typing. Charset is the device-authorization plugin's (no I, O, 0, 1).
export const OFFICE_TV_CODE_PATTERN = '^[A-HJ-NP-Za-hj-np-z2-9]+$'
