import type { DalReturn } from '@/shared/dal/server/types'

import { loadAnalyticsFacts } from '@/features/analytics/dal/server/load-analytics-facts'
import { buildLeadRecords } from '@/features/analytics/lib/build-lead-records'
import { listLeadPlaces } from '@/features/analytics/lib/list-lead-places'
import { dalDbOperation, dalVerifySuccess } from '@/shared/dal/server/lib/helpers'
import { listLeadSources } from '@/shared/entities/lead-sources/dal/server/queries'
import { PARTICIPANT_ROLES } from '@/shared/entities/meetings/constants/internal-user-roles'
import { listUsersByRoles } from '@/shared/entities/users/dal/server/queries'

export interface AnalyticsFilterOptions {
  // Archived sources stay listed so their old leads keep a name.
  leadSources: { id: string, name: string, archived: boolean }[]
  cities: string[]
  zips: string[]
  // Name only: the report labels closers, and an Office TV must not receive emails or images.
  closers: { id: string, name: string }[]
}

export async function getAnalyticsFilterOptions(now: Date): Promise<DalReturn<AnalyticsFilterOptions>> {
  return dalDbOperation(async () => {
    const [facts, sources, users] = await Promise.all([loadAnalyticsFacts(), listLeadSources(), listUsersByRoles(PARTICIPANT_ROLES)])
    return {
      leadSources: dalVerifySuccess(sources).map(s => ({ id: s.id, name: s.name, archived: s.archivedAt !== null })),
      closers: dalVerifySuccess(users).map(u => ({ id: u.id, name: u.name })),
      ...listLeadPlaces(buildLeadRecords(dalVerifySuccess(facts), now)),
    }
  })
}
