export const userRoles = ['user', 'homeowner', 'agent', 'super-admin', 'dispatcher', 'office-tv'] as const
export type UserRole = (typeof userRoles)[number]
