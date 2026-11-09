'use client'

import { unstable_rethrow } from 'next/navigation'
import { Component, useEffect } from 'react'

import { isWithinOfficeHours, nextOfficeOpening } from '@/shared/domains/office-tv/lib/office-hours'

const RELOAD_AFTER_MS = 60_000

// The kiosk can't see Next's default error page, so a failed render (a database blip during a reload) would strand the TV.
function Reconnecting() {
  useEffect(() => {
    // Overnight a render failure must not keep the database awake with a reload a minute.
    const now = new Date()
    const wait = isWithinOfficeHours(now) ? RELOAD_AFTER_MS : nextOfficeOpening(now).getTime() - now.getTime()
    const timer = setTimeout(() => window.location.reload(), wait)
    return () => clearTimeout(timer)
  }, [])

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background text-center text-foreground">
      <p className="text-3xl text-muted-foreground">Reconnecting…</p>
    </main>
  )
}

export class OfficeTvErrorBoundary extends Component<{ children: React.ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError(error: unknown) {
    // Redirects and not-found are control flow Next handles itself.
    unstable_rethrow(error)
    return { failed: true }
  }

  render() {
    return this.state.failed ? <Reconnecting /> : this.props.children
  }
}
