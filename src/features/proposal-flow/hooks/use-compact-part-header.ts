import { useEffect, useState } from 'react'

import { SCOPE_HEADER_COMPACT_AFTER_PX, SCOPE_HEADER_TRANSITION_MS } from '@/features/proposal-flow/constants/scope-sticky'
import { useScrollRoot } from '@/features/proposal-flow/contexts/scroll-context'

interface Nodes {
  /** The part: its top edge is the line the header pins at. */
  part: HTMLElement | null
  /** The sticky header, whose height is held while its panel is compact. */
  header: HTMLElement | null
  /** What the header paints; it is the piece that shrinks. */
  panel: HTMLElement | null
}

/**
 * Whether a part's pinned header is compact. The header keeps its full height in the flow the whole time (it is held
 * before the panel starts to shrink and let go only after it has grown back), so the text under it never moves. The
 * panel's live height is published on the part, for the phase titles that stick under it, and returned once at rest.
 */
export function useCompactPartHeader({ part, header, panel }: Nodes): { compact: boolean, headHeight: number } {
  const { rootEl } = useScrollRoot()
  const [compact, setCompact] = useState(false)
  const [headHeight, setHeadHeight] = useState(0)

  useEffect(() => {
    if (!part || !header || !panel || !rootEl) {
      return
    }
    let current = false
    let frame = 0
    let release: ReturnType<typeof setTimeout> | undefined
    let settle: ReturnType<typeof setTimeout> | undefined

    const read = () => {
      frame = 0
      // Read on scroll, not by an observer: a jump from far below to far above crosses no observer threshold.
      const next = part.getBoundingClientRect().top <= rootEl.getBoundingClientRect().top - SCOPE_HEADER_COMPACT_AFTER_PX
      if (next === current) {
        return
      }
      current = next
      clearTimeout(release)
      if (next) {
        // An unreleased height is still the full one; measuring mid-return would hold a shorter box.
        if (!header.style.minHeight) {
          header.style.minHeight = `${panel.offsetHeight}px`
        }
      }
      else {
        release = setTimeout(() => {
          header.style.minHeight = ''
        }, SCOPE_HEADER_TRANSITION_MS + 100)
      }
      setCompact(next)
    }
    const schedule = () => {
      frame ||= requestAnimationFrame(read)
    }

    // The style follows the panel frame by frame; React hears the height once it has come to rest.
    const publish = new ResizeObserver(() => {
      const height = panel.offsetHeight
      part.style.setProperty('--scope-part-head-h', `${height}px`)
      clearTimeout(settle)
      settle = setTimeout(() => setHeadHeight(height), SCOPE_HEADER_TRANSITION_MS + 50)
    })
    publish.observe(panel)
    // Observing also reads once at the start, and again when the part's own size changes.
    const resize = new ResizeObserver(schedule)
    resize.observe(part)
    rootEl.addEventListener('scroll', schedule, { passive: true })

    return () => {
      rootEl.removeEventListener('scroll', schedule)
      resize.disconnect()
      publish.disconnect()
      cancelAnimationFrame(frame)
      clearTimeout(release)
      clearTimeout(settle)
      header.style.minHeight = ''
      part.style.removeProperty('--scope-part-head-h')
    }
  }, [part, header, panel, rootEl])

  return { compact, headHeight }
}
