'use client'

import { useEffect, useState } from 'react'

// One row-width either side: the next page of a swipe is fetched before it shows, and nothing further out is.
const ROW_MARGIN = '0px 100%'

// Whether an item of a horizontally scrolling row has come near the row's visible part. It latches, so an item that has shown never goes back.
export function useNearInRow(item: Element | null, row: Element | null): boolean {
  const [near, setNear] = useState(false)

  useEffect(() => {
    if (!item || !row || near) {
      return
    }
    const observer = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setNear(true)
      }
    }, { root: row, rootMargin: ROW_MARGIN })
    observer.observe(item)
    return () => observer.disconnect()
  }, [item, row, near])

  return near
}
