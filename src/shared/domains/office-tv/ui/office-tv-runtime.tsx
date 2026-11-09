'use client'

import { useEffect } from 'react'

import { useDeployReload } from '@/shared/domains/office-tv/hooks/use-deploy-reload'
import { useOfficeHours } from '@/shared/domains/office-tv/hooks/use-office-hours'
import { useOfficeHoursRefresh } from '@/shared/domains/office-tv/hooks/use-office-hours-refresh'
import { useSessionUpkeep } from '@/shared/domains/office-tv/hooks/use-session-upkeep'
import { useSignedOutRedirect } from '@/shared/domains/office-tv/hooks/use-signed-out-redirect'
import { writeTvModeCookie } from '@/shared/domains/office-tv/lib/tv-mode-cookies'
import { OfficeTvFreshnessBadge } from '@/shared/domains/office-tv/ui/office-tv-freshness-badge'

export function OfficeTvRuntime() {
  const { open, nextOpening } = useOfficeHours()

  // The cookie's 400 days restart on every load, so a TV that stays paired never lapses.
  useEffect(() => {
    writeTvModeCookie()
  }, [])

  useOfficeHoursRefresh(open)
  useDeployReload(open)
  useSignedOutRedirect()
  useSessionUpkeep()

  return <OfficeTvFreshnessBadge open={open} nextOpening={nextOpening} />
}
