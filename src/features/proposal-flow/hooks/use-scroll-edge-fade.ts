'use client'

import type { RefObject } from 'react'

import { useEffect, useRef } from 'react'

/**
 * Keeps two custom properties on a sideways scroller, `--fade-start` and `--fade-end`: how far it can still scroll
 * each way, capped at `maxPx`. A mask built from them fades the edge only where more is hidden, shrinks to nothing as
 * the row reaches its end, and is absent on a row that does not overflow.
 */
export function useScrollEdgeFade<T extends HTMLElement>(maxPx: number): RefObject<T | null> {
  const ref = useRef<T | null>(null)

  useEffect(() => {
    const element = ref.current
    if (!element) {
      return
    }
    function update() {
      if (!element) {
        return
      }
      const start = element.scrollLeft
      const end = element.scrollWidth - element.clientWidth - start
      element.style.setProperty('--fade-start', `${Math.min(maxPx, Math.max(0, start))}px`)
      element.style.setProperty('--fade-end', `${Math.min(maxPx, Math.max(0, end))}px`)
    }
    update()
    element.addEventListener('scroll', update, { passive: true })
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => {
      element.removeEventListener('scroll', update)
      observer.disconnect()
    }
  }, [maxPx])

  return ref
}
