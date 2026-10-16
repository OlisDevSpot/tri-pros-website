import assert from 'node:assert/strict'

import { SCENE_BURST } from '@/shared/components/scene/constants/scene-burst'
import { createSceneInputs } from '@/shared/components/scene/lib/create-scene-inputs'

const first = createSceneInputs({ a: 1 })
const second = createSceneInputs({ a: 1 })
first.setState({ a: 2 })
assert.equal(first.getState().a, 2, 'setState is readable through getState')
assert.equal(second.getState().a, 1, 'two open scenes do not share inputs')

assert.equal(SCENE_BURST.seconds, 10)

console.log('verify-scene-inputs: ok')
