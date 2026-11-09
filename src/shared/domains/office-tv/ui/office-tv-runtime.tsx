'use client'

import { useDeployReload } from '@/shared/domains/office-tv/hooks/use-deploy-reload'
import { useOfficeHours } from '@/shared/domains/office-tv/hooks/use-office-hours'
import { useOfficeHoursRefresh } from '@/shared/domains/office-tv/hooks/use-office-hours-refresh'
import { useSessionUpkeep } from '@/shared/domains/office-tv/hooks/use-session-upkeep'
import { useSignedOutRedirect } from '@/shared/domains/office-tv/hooks/use-signed-out-redirect'
import { OfficeTvFreshnessBadge } from '@/shared/domains/office-tv/ui/office-tv-freshness-badge'

export function OfficeTvRuntime() {
  const { open, nextOpening } = useOfficeHours()

  useOfficeHoursRefresh(open)
  useDeployReload(open)
  useSignedOutRedirect()
  useSessionUpkeep()

  return <OfficeTvFreshnessBadge open={open} nextOpening={nextOpening} />
}
