'use client'

import { useEffect, useState } from 'react'

import { isWithinOfficeHours, nextOfficeOpening } from '@/shared/domains/office-tv/lib/office-hours'

function read() {
  const now = new Date()
  return { open: isWithinOfficeHours(now), nextOpening: nextOfficeOpening(now) }
}

export function useOfficeHours(): { open: boolean, nextOpening: Date } {
  // Seeded after mount so the server render and the first client render agree.
  const [state, setState] = useState<{ open: boolean, nextOpening: Date }>(() => ({
    open: true,
    nextOpening: new Date(0),
  }))

  useEffect(() => {
    setState(read())
    const timer = setInterval(() => setState(read()), 60_000)
    return () => clearInterval(timer)
  }, [])

  return state
}
