'use client'

import type { PortfolioMatch } from '@/shared/modules/projects/core/types'

import { CalendarIcon, MapPinIcon, TargetIcon } from 'lucide-react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { OptimizedImage } from '@/shared/modules/media/core/components/display/optimized-image'
import { PhotoLightbox } from '@/shared/modules/media/core/components/display/photo-lightbox'
import { usePortfolioProjectDetail } from '@/shared/modules/projects/core/hooks/use-portfolio-project-detail'

import { MediaChip } from './media-chip'
import { ResultsFeaturedTray } from './results-featured-tray'

interface Props {
  matches: PortfolioMatch[]
  /** The stage's kicker: "Closest match · {trade}", or "Recent work" for the fallback. */
  kicker: string
  /** Why this project is the match, in the homeowner's terms; null when it stands in for one. */
  matchNote: string | null
}

export function ResultsFeatured({ matches, kicker, matchNote }: Props) {
  const match = matches[0]
  // Fetches the featured project and the carousel's first few ahead, so a card tap opens on loaded photos.
  const detail = usePortfolioProjectDetail(matches, 0)
  const [photoIndex, setPhotoIndex] = useState<number | null>(null)
  const seeAllRef = useRef<HTMLButtonElement>(null)

  const photos = useMemo(() => detail.data?.media.all.filter(file => !file.mimeType.startsWith('video/')) ?? [], [detail.data])
  const closeGallery = useCallback(() => {
    setPhotoIndex(null)
    seeAllRef.current?.focus()
  }, [])

  // The chapter's placeholder while the match list loads: the stage's own box, so nothing jumps.
  if (!match) {
    return <Skeleton aria-hidden className="aspect-4/5 w-full rounded-2xl @min-[700px]/proposal:aspect-video" />
  }

  const { project, heroImage } = match.row

  return (
    // Clip, not hidden: a box with an aspect ratio still grows for a long story only while it is not a scroll container.
    <figure className="relative m-0 grid aspect-4/5 items-end overflow-clip rounded-2xl text-on-media shadow-raised-lg @min-[700px]/proposal:aspect-video">
      <OptimizedImage file={heroImage} alt={project.title} fill sizes="(max-width: 700px) 100vw, 920px" />
      {/* The veil reaches full strength under the story: on a phone the story fills most of the frame, so it starts higher. */}
      <div aria-hidden className="absolute inset-0 bg-linear-to-b from-transparent via-scrim/80 via-20% to-scrim/95 @min-[700px]/proposal:from-20% @min-[700px]/proposal:via-scrim/75 @min-[700px]/proposal:via-48%" />
      <figcaption className="relative grid gap-3.5 p-5 @min-[700px]/proposal:grid-cols-[minmax(0,1fr)_auto] @min-[700px]/proposal:items-end @min-[700px]/proposal:p-7.5">
        <div className="grid gap-2.5">
          <p className="text-xs leading-tight font-bold tracking-[0.14em] text-(--presentation-accent) uppercase">{kicker}</p>
          <h3 className="font-sans text-3xl leading-[1.1] font-medium text-balance @min-[700px]/proposal:text-4xl">{project.title}</h3>
          {project.description && <p className="line-clamp-3 max-w-[46ch] text-base text-on-media-muted">{project.description}</p>}
          <div className="mt-1 flex flex-wrap gap-2">
            {project.city && (
              <MediaChip>
                <MapPinIcon aria-hidden />
                {project.city}
              </MediaChip>
            )}
            {project.projectDuration && (
              <MediaChip>
                <CalendarIcon aria-hidden />
                {project.projectDuration}
              </MediaChip>
            )}
            {matchNote && (
              <MediaChip>
                <TargetIcon aria-hidden />
                {matchNote}
              </MediaChip>
            )}
          </div>
        </div>
        <ResultsFeaturedTray photos={photos} shownId={heroImage.id} isPending={detail.isPending} onOpen={setPhotoIndex} seeAllRef={seeAllRef} />
      </figcaption>
      {/* The page's container query makes its box the containing block for fixed children; the lightbox covers the viewport from body. */}
      {photoIndex !== null && createPortal(
        <PhotoLightbox photos={photos} currentIndex={photoIndex} onClose={closeGallery} onNavigate={setPhotoIndex} title={project.title} topInset="safe-area" />,
        document.body,
      )}
    </figure>
  )
}
