'use client'

import type { RefObject } from 'react'

import { useLayoutEffect, useState } from 'react'

interface StageSize {
  width: number
  height: number
}

// Read once before the first paint, then on every resize, so nothing placed by the stage's shape draws a frame at 0×0.
export function useStageSize(ref: RefObject<HTMLElement | null>): StageSize {
  const [size, setSize] = useState<StageSize>({ width: 0, height: 0 })

  useLayoutEffect(() => {
    const element = ref.current
    if (element === null) {
      return
    }
    const read = () => {
      const width = element.clientWidth
      const height = element.clientHeight
      // eslint-disable-next-line react-hooks-extra/no-direct-set-state-in-use-effect -- the size exists only once laid out, and must land before paint
      setSize(current => current.width === width && current.height === height ? current : { width, height })
    }
    read()
    const observer = new ResizeObserver(read)
    observer.observe(element)
    return () => observer.disconnect()
  }, [ref])

  return size
}
