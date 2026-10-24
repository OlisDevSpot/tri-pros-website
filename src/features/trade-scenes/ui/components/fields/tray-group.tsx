'use client'

import type { ReactNode } from 'react'

import { useMemo, useState } from 'react'

import { TrayGroupContext } from '@/features/trade-scenes/contexts/tray-group-context'
import { Accordion } from '@/shared/components/ui/accordion'

interface TrayGroupProps {
  children: ReactNode
}

// One tray open at a time across a section: opening one closes the last, and a pick closes its own.
export function TrayGroup({ children }: TrayGroupProps) {
  const [openTray, setOpenTray] = useState('')
  const group = useMemo(() => ({ closeTray: () => setOpenTray('') }), [])
  return (
    <Accordion type="single" collapsible value={openTray} onValueChange={setOpenTray}>
      <TrayGroupContext value={group}>{children}</TrayGroupContext>
    </Accordion>
  )
}
