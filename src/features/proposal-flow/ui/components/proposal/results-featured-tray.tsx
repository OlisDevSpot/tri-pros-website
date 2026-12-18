'use client'

import type { RefObject } from 'react'
import type { ProjectMediaFile } from '@/shared/db/schema'

import { ChevronRightIcon, ImagesIcon } from 'lucide-react'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { OptimizedImage } from '@/shared/modules/media/core/components/display/optimized-image'

interface Props {
  /** Every photo of the project, in gallery order. */
  photos: ProjectMediaFile[]
  /** The photo the stage already shows, kept out of the thumbs. */
  shownId: number
  isPending: boolean
  onOpen: (index: number) => void
  seeAllRef: RefObject<HTMLButtonElement | null>
}

export function ResultsFeaturedTray({ photos, shownId, isPending, onOpen, seeAllRef }: Props) {
  const next = photos.filter(photo => photo.id !== shownId).slice(0, 3)
  // The stage and the thumbs show up to four photos; the last thumb stands for the rest once there are more.
  const hidden = photos.length > 4 ? photos.length - 3 : 0

  // The tray's own box while the photos load, so the story beside it never moves.
  if (isPending) {
    return <Skeleton aria-hidden className="h-25 w-64 justify-self-start rounded-xl bg-on-media/15 @min-[700px]/proposal:justify-self-end" />
  }
  if (photos.length === 0) {
    return null
  }

  return (
    <div className="grid gap-2 justify-self-start rounded-xl border border-on-media/20 bg-on-media/10 p-2 backdrop-blur-md @min-[700px]/proposal:justify-self-end">
      {next.length > 0 && (
        <div className="grid grid-cols-[repeat(3,4.75rem)] gap-1.5">
          {next.map((photo, i) => {
            const isMore = hidden > 0 && i === next.length - 1
            return (
              <button
                key={photo.id}
                type="button"
                aria-haspopup="dialog"
                aria-label={isMore ? `See ${hidden} more photos` : `See photo ${photos.indexOf(photo) + 1}`}
                onClick={() => onOpen(photos.indexOf(photo))}
                className="relative h-14 overflow-hidden rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <OptimizedImage file={photo} alt="" fill sizes="76px" />
                {isMore && <span className="absolute inset-0 grid place-items-center bg-scrim/60 text-base font-bold text-on-media tabular-nums">{`+${hidden}`}</span>}
              </button>
            )
          })}
        </div>
      )}
      <button
        ref={seeAllRef}
        type="button"
        aria-haspopup="dialog"
        onClick={() => onOpen(0)}
        // The row is short on purpose; the pseudo-element brings its tap target to 44px without growing the tray.
        className="relative flex min-w-60 items-center justify-between gap-2.5 rounded-md px-0.5 text-sm font-bold text-on-media outline-none after:absolute after:-inset-x-2 after:-top-2 after:-bottom-3 after:content-[''] focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <span className="inline-flex items-center gap-1.5 tabular-nums">
          <ImagesIcon aria-hidden className="size-3.5" />
          {`${photos.length} ${photos.length === 1 ? 'photo' : 'photos'}`}
        </span>
        <span className="inline-flex items-center gap-1">
          {photos.length === 1 ? 'See it' : 'See all'}
          <ChevronRightIcon aria-hidden className="size-3.5" />
        </span>
      </button>
    </div>
  )
}
