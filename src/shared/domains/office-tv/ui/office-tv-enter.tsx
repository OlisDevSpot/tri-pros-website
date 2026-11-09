'use client'

import { Loader2Icon } from 'lucide-react'
import { useEffect } from 'react'

import { enterTvMode } from '@/shared/domains/office-tv/lib/tv-mode-cookies'

export function OfficeTvEnter() {
  useEffect(() => {
    enterTvMode()
  }, [])

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background text-muted-foreground">
      <Loader2Icon className="size-10 animate-spin" aria-label="Opening the TV home" />
    </main>
  )
}
