export const FIGURE = {
  crossfadeSeconds: 0.4,
  // Same reason as the rain: a frame after an idle gap must not jump the pose.
  maxFrameSeconds: 0.05,
} as const
