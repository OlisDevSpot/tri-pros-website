'use client'

import { Loader2Icon } from 'lucide-react'
import Link from 'next/link'
import { useEffect, useState } from 'react'

import { ROOTS } from '@/shared/config/roots'
import { device } from '@/shared/domains/auth/client'
import { OFFICE_TV_CLIENT_ID } from '@/shared/domains/office-tv/constants/office-tv'
import { formatUserCode } from '@/shared/domains/office-tv/lib/format-user-code'
import { isWithinOfficeHours, nextOfficeOpening } from '@/shared/domains/office-tv/lib/office-hours'
import { enterTvMode } from '@/shared/domains/office-tv/lib/tv-mode-cookies'
import { formatBusinessWeekdayTime } from '@/shared/lib/business-time'

const DEVICE_GRANT = 'urn:ietf:params:oauth:grant-type:device_code'
const DEFAULT_INTERVAL_S = 5
const MAX_RETRY_MS = 30_000

// better-fetch rejects on a dropped connection; treat it like an error with no OAuth name.
function thrown() {
  return { data: null, error: { error: undefined } }
}

export function OfficeTvPairing() {
  const [userCode, setUserCode] = useState<string | null>(null)
  const [pausedUntil, setPausedUntil] = useState<Date | null>(null)
  const [session, setSession] = useState(0)

  // A TV remote sends Enter and arrows, a phone sends a tap; either wakes a paused screen.
  useEffect(() => {
    if (!pausedUntil) {
      return
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    const resume = () => {
      clearTimeout(timer)
      setPausedUntil(null)
      setSession(n => n + 1)
    }
    timer = setTimeout(resume, Math.max(pausedUntil.getTime() - Date.now(), 0))
    window.addEventListener('keydown', resume)
    window.addEventListener('click', resume)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('keydown', resume)
      window.removeEventListener('click', resume)
    }
  }, [pausedUntil])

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

    // Outside office hours a TV nobody watches must not keep the database awake all night.
    function renew() {
      const now = new Date()
      if (isWithinOfficeHours(now)) {
        request()
        return
      }
      setUserCode(null)
      setPausedUntil(nextOfficeOpening(now))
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
        // Any other OAuth name means the code is dead for good (expired, denied, or consumed by a lost response).
        if (name && name !== 'authorization_pending' && name !== 'slow_down') {
          renew()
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
  }, [session])

  return (
    <main className="relative flex min-h-dvh flex-col items-center justify-center gap-10 bg-background px-8 text-center text-foreground">
      {pausedUntil
        ? <p className="text-3xl text-muted-foreground">{`Pairing paused until ${formatBusinessWeekdayTime(pausedUntil)}`}</p>
        : userCode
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
      {!pausedUntil && <Loader2Icon className="size-6 animate-spin text-muted-foreground" aria-hidden />}
      <Link
        href={ROOTS.officeTv.leave()}
        prefetch={false}
        // A D-pad arrow would focus the only focusable element and Enter would then leave TV mode; touch and mouse still work.
        tabIndex={-1}
        className="absolute right-4 bottom-4 text-sm text-muted-foreground/70 underline-offset-4 hover:underline"
      >
        Not a TV? Leave
      </Link>
    </main>
  )
}
