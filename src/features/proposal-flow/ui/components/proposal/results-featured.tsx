'use client'

import type { PortfolioMatch } from '@/shared/modules/projects/core/types'

import { CalendarIcon, MapPinIcon } from 'lucide-react'
import { useCallback, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Skeleton } from '@/shared/components/ui/skeleton'
import { OptimizedImage } from '@/shared/modules/media/core/components/display/optimized-image'
import { PhotoLightbox } from '@/shared/modules/media/core/components/display/photo-lightbox'
import { usePortfolioProjectDetail } from '@/shared/modules/projects/core/hooks/use-portfolio-project-detail'

import { MediaChip } from './media-chip'
import { ResultsFeaturedTray } from './results-featured-tray'

// Over the bare photo a chip carries its own ground; over the veil it is glass.
const CHIP_GROUND = 'bg-scrim/65 @min-[700px]/proposal:bg-on-media/15'

interface Props {
  matches: PortfolioMatch[]
  /** The stage's kicker: "Closest match · {trade}", or "Recent work" for the fallback. */
  kicker: string
}

export function ResultsFeatured({ matches, kicker }: Props) {
  const match = matches[0]
  // Fetches the featured project and the carousel's first few ahead, so a card tap opens on loaded photos.
  const detail = usePortfolioProjectDetail(matches, 0)
  const [photoIndex, setPhotoIndex] = useState<number | null>(null)
  const openerRef = useRef<HTMLButtonElement | null>(null)

  const photos = useMemo(() => detail.data?.media.all.filter(file => !file.mimeType.startsWith('video/')) ?? [], [detail.data])
  const closeGallery = useCallback(() => {
    setPhotoIndex(null)
    openerRef.current?.focus()
  }, [])

  // The chapter's placeholder while the match list loads: the stage's own box, so nothing jumps.
  if (!match) {
    return <Skeleton aria-hidden className="aspect-4/5 w-full rounded-2xl @min-[700px]/proposal:aspect-video" />
  }

  const { project, heroImage } = match.row

  return (
    <figure className="relative m-0 grid aspect-4/5 items-end rounded-2xl text-on-media shadow-raised-lg @min-[700px]/proposal:aspect-video">
      <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
        <OptimizedImage file={heroImage} alt={project.title} fill sizes="(max-width: 700px) 100vw, 920px" />
        {/* The veil reaches full strength under the story: on a phone the story fills most of the frame, so it starts higher. */}
        <div aria-hidden className="absolute inset-0 bg-linear-to-b from-transparent via-scrim/80 via-20% to-scrim/95 @min-[700px]/proposal:from-20% @min-[700px]/proposal:via-scrim/75 @min-[700px]/proposal:via-48%" />
      </div>
      <figcaption className="z-1 grid gap-3.5 p-5 @min-[700px]/proposal:grid-cols-[minmax(0,1fr)_auto] @min-[700px]/proposal:items-end @min-[700px]/proposal:p-7.5">
        <div className="grid gap-2.5">
          <p className="text-xs leading-tight font-bold tracking-[0.14em] text-(--presentation-accent) uppercase">{kicker}</p>
          <h3 className="font-sans text-3xl leading-[1.1] font-medium text-balance @min-[700px]/proposal:text-4xl">{project.title}</h3>
          {project.description && <p className="line-clamp-3 max-w-[46ch] text-base text-on-media-muted">{project.description}</p>}
          {/* On a phone the facts sit at the photo's top left, out of the story's column, where no veil backs them; from 700px they close the story. */}
          <div className="absolute inset-x-4 top-4 flex flex-wrap gap-2 @min-[700px]/proposal:static @min-[700px]/proposal:mt-1">
            {project.city && <MediaChip icon={<MapPinIcon aria-hidden />} className={CHIP_GROUND}>{project.city}</MediaChip>}
            {project.projectDuration && <MediaChip icon={<CalendarIcon aria-hidden />} className={CHIP_GROUND}>{project.projectDuration}</MediaChip>}
          </div>
        </div>
        <ResultsFeaturedTray
          photos={photos}
          shownId={heroImage.id}
          isPending={detail.isPending}
          onOpen={(index, opener) => {
            openerRef.current = opener
            setPhotoIndex(index)
          }}
        />
      </figcaption>
      {/* The page's container query makes its box the containing block for fixed children; the lightbox covers the viewport from body. */}
      {photoIndex !== null && createPortal(
        <PhotoLightbox photos={photos} currentIndex={photoIndex} onClose={closeGallery} onNavigate={setPhotoIndex} title={project.title} topInset="safe-area" />,
        document.body,
      )}
    </figure>
  )
}
