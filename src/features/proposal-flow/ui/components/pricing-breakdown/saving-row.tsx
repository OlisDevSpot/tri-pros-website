'use client'

import type { ReactNode } from 'react'

import { GiftIcon } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'

import { cn } from '@/shared/lib/utils'

interface Props {
  label: string
  value: ReactNode
  /** Longer text about the saving; it sits under the label and never runs under the value. */
  description?: string
  /** A saving whose offer has lapsed stays listed, struck through. */
  expired?: boolean
  children?: ReactNode
}

export function SavingRow({ label, value, description, expired = false, children }: Props) {
  const [open, setOpen] = useState(false)
  const [isLong, setIsLong] = useState(false)
  const descriptionRef = useRef<HTMLParagraphElement>(null)
  const descriptionId = useId()

  // Whether two lines hold the text depends on the column's width, so it is measured, and only while clamped: open, the text always fits its own box.
  useEffect(() => {
    const el = descriptionRef.current
    if (!el || open) {
      return
    }
    const observer = new ResizeObserver(() => setIsLong(el.scrollHeight > el.clientHeight + 1))
    observer.observe(el)
    return () => observer.disconnect()
  }, [open, description])

  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-5 gap-y-1">
      <span className={cn('flex min-w-0 items-center gap-2 font-bold whitespace-nowrap', expired && 'text-muted-foreground line-through')}>
        <GiftIcon aria-hidden className="size-3.5 shrink-0" />
        <span title={label} className="truncate">
          {/* The strike-through alone says nothing to a screen reader. */}
          {expired && <span className="sr-only">Expired: </span>}
          {label}
        </span>
      </span>
      <span className={cn('inline-flex items-center gap-1 font-bold whitespace-nowrap tabular-nums', expired && 'text-muted-foreground line-through')}>{value}</span>
      {description && (
        <p ref={descriptionRef} id={descriptionId} className={cn('col-start-1 pl-5.5 text-sm leading-[1.45] text-muted-foreground', !open && 'line-clamp-2')}>{description}</p>
      )}
      {description && isLong && (
        <button
          type="button"
          aria-expanded={open}
          aria-controls={descriptionId}
          onClick={() => setOpen(prev => !prev)}
          // The pseudo-element brings the tap target to 44px without spacing the rows apart.
          className="relative col-start-1 ml-5.5 min-h-8 justify-self-start rounded-sm text-sm font-bold text-primary outline-none after:absolute after:-inset-x-2 after:-inset-y-1.5 after:content-[''] hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {open ? 'Less' : 'More'}
        </button>
      )}
      {children && <div className="col-start-1 pl-5.5">{children}</div>}
    </div>
  )
}
