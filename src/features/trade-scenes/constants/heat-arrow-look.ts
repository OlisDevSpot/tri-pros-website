// Working numbers, tuned at the owner's review. Size is the arrow's length in metres: the whole home is seen from far
// off, the roof section up close. Drawn additively with no depth test, so it goes last to lay its glow over the scene.
export const HEAT_ARROW_LOOK = {
  size: { home: 0.55, kit: 0.22 },
  edgeFade: 0.12,
  colors: { head: '#e4572e', tip: '#f7d38a', tail: '#f48a3c' },
  renderOrder: 10,
  // A long stall (a background tab, a slow first frame) moves the arrows one short step instead of jumping them along.
  maxFrameSeconds: 0.05,
} as const
