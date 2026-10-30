'use client'

import type { TradeSceneInputs } from '@/features/trade-scenes/types'
import type { CameraFraming, VisibleArea } from '@/shared/components/scene/types'

import { useThree } from '@react-three/fiber'

import { HOME_ANCHORS } from '@/features/trade-scenes/constants/home-anchors'
import { HOME_ORBIT, HOME_PAN } from '@/features/trade-scenes/constants/home-geometry'
import { useSceneVisibleArea } from '@/features/trade-scenes/contexts/scene-visible-area-context'
import { framingTowardPart } from '@/features/trade-scenes/lib/framing-toward-part'
import { homeFramingFor } from '@/features/trade-scenes/lib/home-framing-for'
import { homeLift } from '@/features/trade-scenes/lib/home-lift'
import { homePanBox } from '@/features/trade-scenes/lib/home-pan-box'
import { liftedFraming } from '@/features/trade-scenes/lib/lifted-framing'
import { useSceneInputs } from '@/shared/components/scene/contexts/scene-inputs-context'
import { CameraRig } from '@/shared/components/scene/ui/camera-rig'

interface HomeCameraRigProps {
  // The anchor's framing while zoomed; null shows the home.
  zoomFraming: CameraFraming | null
  // Where the zoomed kit's emphasised part sits at a peel, as an offset from the anchor; null keeps the anchor's framing.
  partFocus: ((partId: string, peel: number) => readonly [number, number, number] | null) | null
}

// Inside the canvas because the home's view depends on the canvas shape, which only the canvas knows. The canvas is
// measured before its children mount, so the first framing is already the right one and the scene opens framed.
// The canvas fills the stage, so its shape changes only with the window: a fold shifts the view and keeps the user's orbit and
// pan, except the fold that ends the crawl view, which changes the framing.
// It reads the emphasis itself, so a tap on a part moves the camera without redrawing the house.
export function HomeCameraRig({ zoomFraming, partFocus }: HomeCameraRigProps) {
  const aspect = useThree(state => state.size.width / Math.max(state.size.height, 1))
  // Shares of the stage's own measure, the one the card is placed by: a canvas still catching up with a resize then gets
  // the shares it is about to have, and nothing re-eases when it lands.
  const { area, stage } = useSceneVisibleArea()
  const visibleArea: VisibleArea = {
    left: area.left / Math.max(stage.width, 1),
    right: area.right / Math.max(stage.width, 1),
    bottom: area.bottom / Math.max(stage.height, 1),
  }
  const emphasizedPart = useSceneInputs((state: TradeSceneInputs) => state.emphasizedPart)
  // The camera follows an emphasised part as it peels; with nothing emphasised a peel drag never re-renders the rig.
  const peel = useSceneInputs((state: TradeSceneInputs) => (state.emphasizedPart === null ? 0 : state.peel))
  const focus = zoomFraming && partFocus && emphasizedPart !== null ? partFocus(emphasizedPart, peel) : null
  const framing = zoomFraming && focus ? framingTowardPart(zoomFraming, focus) : zoomFraming
  const foundationType = useSceneInputs((state: TradeSceneInputs) => state.property.foundationType)
  // Only where the open front shows the crawl: a slab home or a closed house has none to look into.
  const looksUnderFloor = useSceneInputs((state: TradeSceneInputs) => state.cameraFocus === 'under-floor' && state.homeView === 'partly-open')
  const lift = homeLift(foundationType)
  const crawlFraming = looksUnderFloor && foundationType === 'raised'
    ? liftedFraming(HOME_ANCHORS.pitched['under-floor'].framing, lift)
    : null
  // Up close a tap already leans toward a part, so a double-tap looks at a spot only on the whole home, the crawl view included.
  const pan = { box: homePanBox(lift), doubleTapDistance: zoomFraming === null ? HOME_PAN.doubleTapDistance : null }
  return <CameraRig framing={framing ?? crawlFraming ?? homeFramingFor(aspect)} orbit={HOME_ORBIT} visibleArea={visibleArea} pan={pan} />
}
