// Life in a scene (flow, residents, weather) runs this long after the last input, then the canvas stops drawing.
// Motion swells in over the first share of a burst and winds down over the last, so nothing starts or stops dead.
export const SCENE_BURST = { seconds: 10, swellUntil: 0.05, settleFrom: 0.7 } as const
