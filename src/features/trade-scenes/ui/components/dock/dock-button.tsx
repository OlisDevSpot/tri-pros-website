'use client'

import type { LucideIcon } from 'lucide-react'
import type { ComponentProps } from 'react'

import { Button } from '@/shared/components/ui/button'
import { cn } from '@/shared/lib/utils'

interface DockButtonProps extends Omit<ComponentProps<typeof Button>, 'children'> {
  icon: LucideIcon
  label: string
}

export function DockButton({ icon: Icon, label, className, ...props }: DockButtonProps) {
  return (
    <Button variant="outline" className={cn('size-14 flex-col gap-0.5 px-1 text-xs font-semibold', className)} {...props}>
      <Icon aria-hidden className="size-5" />
      {label}
    </Button>
  )
}
