'use client'

import { ArrowLeftIcon } from 'lucide-react'

import { SCENE_COPY } from '@/features/trade-scenes/constants/home-scene-copy'
import { Button } from '@/shared/components/ui/button'

interface BackToHomeButtonProps {
  onBack: () => void
}

export function BackToHomeButton({ onBack }: BackToHomeButtonProps) {
  return (
    <Button variant="outline" className="min-h-11" onClick={onBack}>
      <ArrowLeftIcon aria-hidden />
      {SCENE_COPY.backToHome}
    </Button>
  )
}
