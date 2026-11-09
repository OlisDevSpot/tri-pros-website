import type { Actor } from '@/shared/domains/permissions/actor'

/**
 * An Office TV account can read the analytics report but cannot enter the dashboard. Code asks this,
 * never `role === 'office-tv'`, so the role name stays out of every caller.
 */
export function isOfficeTv(actor: Pick<Actor, 'ability'>): boolean {
  return actor.ability.cannot('access', 'Dashboard') && actor.ability.can('read', 'AnalyticsReport')
}
