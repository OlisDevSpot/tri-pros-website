'use client'

import type { ReactNode } from 'react'

import { Suspense } from 'react'
import { ErrorBoundary } from 'react-error-boundary'

interface AssetBoundaryProps {
  fallback: ReactNode
  children: ReactNode
}

// A model can fail mid-meeting (offline, 404, decoder error); the stand-in draws for both the failure and the
// wait, and the error stops here instead of taking the canvas down.
export function AssetBoundary({ fallback, children }: AssetBoundaryProps) {
  return (
    <ErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>{children}</Suspense>
    </ErrorBoundary>
  )
}
