'use client'

import { useEffect } from 'react'

import { getSession } from '@/shared/domains/auth/client'

// Runs at all hours: this request is the only one that renews the session and stores the cookie,
// and the TV's queries are paused overnight.
export function useSessionUpkeep() {
  useEffect(() => {
    const renew = () => {
      void getSession().catch(() => {})
    }
    renew()
    const timer = setInterval(renew, 6 * 60 * 60_000)
    return () => clearInterval(timer)
  }, [])
}
