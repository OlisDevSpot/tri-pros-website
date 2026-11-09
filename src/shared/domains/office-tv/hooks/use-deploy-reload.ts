'use client'

import { useEffect } from 'react'

import { DEPLOY_VERSION_PATH } from '@/shared/domains/office-tv/constants/office-tv'

// eslint-disable-next-line node/prefer-global/process
const BUILT_SHA = process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA

export function useDeployReload(open: boolean) {
  useEffect(() => {
    if (!open || !BUILT_SHA) {
      return
    }
    const timer = setInterval(async () => {
      try {
        const response = await fetch(DEPLOY_VERSION_PATH, { cache: 'no-store' })
        const { sha } = await response.json() as { sha: string | null }
        if (sha && sha !== BUILT_SHA) {
          window.location.reload()
        }
      }
      catch {
        // Offline or a bad deploy: stay on the running build and ask again next time.
      }
    }, 5 * 60_000)
    return () => clearInterval(timer)
  }, [open])
}
