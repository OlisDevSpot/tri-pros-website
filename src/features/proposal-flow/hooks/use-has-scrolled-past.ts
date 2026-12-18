import { useEffect, useState } from 'react'
import { useScrollRoot } from '@/features/proposal-flow/contexts/scroll-context'

/**
 * True once the node's bottom edge is at or above a line `line` px under the scroller's top. Read on scroll, not by an
 * observer: a jump from far below to far above crosses no observer threshold and would leave the answer stale.
 */
export function useHasScrolledPast(node: HTMLElement | null, line: number) {
  const { rootEl } = useScrollRoot()
  const [past, setPast] = useState(false)

  useEffect(() => {
    if (!node || !rootEl) {
      return
    }
    const read = () => setPast(node.getBoundingClientRect().bottom <= rootEl.getBoundingClientRect().top + line)
    rootEl.addEventListener('scroll', read, { passive: true })
    // Observing also reads once at the start, and again whenever the node's own height changes.
    const observer = new ResizeObserver(read)
    observer.observe(node)
    return () => {
      rootEl.removeEventListener('scroll', read)
      observer.disconnect()
    }
  }, [node, rootEl, line])

  return past
}
