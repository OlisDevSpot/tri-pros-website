'use client'

import { Loader2Icon } from 'lucide-react'
import { useEffect, useState } from 'react'

import { device } from '@/shared/domains/auth/client'
import { OFFICE_TV_CLIENT_ID } from '@/shared/domains/office-tv/constants/office-tv'
import { formatUserCode } from '@/shared/domains/office-tv/lib/format-user-code'
import { enterTvMode } from '@/shared/domains/office-tv/lib/tv-mode-cookies'

const DEVICE_GRANT = 'urn:ietf:params:oauth:grant-type:device_code'
const DEFAULT_INTERVAL_S = 5
const MAX_RETRY_MS = 30_000

// better-fetch rejects on a dropped connection; treat it like an error with no OAuth name.
function thrown() {
  return { data: null, error: { error: undefined } }
}

export function OfficeTvPairing() {
  const [userCode, setUserCode] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const later = (fn: () => void, ms: number) => {
      timer = setTimeout(fn, ms)
    }

    async function request(retryMs = 2000) {
      setUserCode(null)
      const { data, error } = await device.code({ client_id: OFFICE_TV_CLIENT_ID }).catch(thrown)
      if (cancelled) {
        return
      }
      if (error || !data) {
        later(() => request(Math.min(retryMs * 2, MAX_RETRY_MS)), retryMs)
        return
      }
      setUserCode(data.user_code)
      // better-auth reports `interval` in seconds; one extra second keeps clear of its slow_down guard.
      poll(data.device_code, (data.interval ?? DEFAULT_INTERVAL_S) + 1)
    }

    function poll(deviceCode: string, intervalS: number) {
      later(async () => {
        const { data, error } = await device.token({
          grant_type: DEVICE_GRANT,
          device_code: deviceCode,
          client_id: OFFICE_TV_CLIENT_ID,
        }).catch(thrown)
        if (cancelled) {
          return
        }
        if (data) {
          enterTvMode()
          return
        }
        // better-auth spreads the APIError body onto the client error, so the OAuth name is `error.error`.
        const name = (error as { error?: string } | null)?.error
        if (name === 'expired_token' || name === 'access_denied') {
          request()
          return
        }
        poll(deviceCode, name === 'slow_down' ? intervalS + 5 : intervalS)
      }, intervalS * 1000)
    }

    request()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [])

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-10 bg-background px-8 text-center text-foreground">
      {userCode
        ? (
            <>
              <p className="font-mono text-[12vw] leading-none font-semibold tracking-widest tabular-nums">
                {formatUserCode(userCode)}
              </p>
              <p className="max-w-3xl text-2xl text-muted-foreground">
                On your phone: Settings → Office TVs → Pair a TV, then enter this code.
              </p>
            </>
          )
        : <p className="text-3xl text-muted-foreground">Connecting…</p>}
      <Loader2Icon className="size-6 animate-spin text-muted-foreground" aria-hidden />
    </main>
  )
}
