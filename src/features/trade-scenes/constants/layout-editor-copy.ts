// The two layers' names are the view switch's labels, read from SCENE_VIEW_LABELS where they show.
export const LAYOUT_EDITOR_COPY = {
  mode: {
    title: 'Mode',
    orbit: 'Orbit',
    draw: 'Draw',
    hint: 'Press D to switch',
  },
  tool: {
    title: 'Tool',
    ground: 'Ground',
    fence: 'Fence',
    hint: 'One drag draws one straight length; a corner is two drags.',
  },
  brush: {
    title: 'Brush',
    hint: 'A stroke paints both rows at once; No change leaves that layer alone.',
    keep: 'Keep',
    noChange: 'No change',
  },
  region: {
    title: 'Region',
    perimeter: 'Perimeter',
    area: 'Area',
    clear: 'Clear',
  },
  fenceLine: {
    title: 'Fence',
    length: 'Length',
    side: 'Side',
    interior: 'Inside the lot',
    clear: 'Clear',
    none: 'None',
  },
  fences: {
    title: 'Fences',
    front: 'Front',
    back: 'Back',
    left: 'Left',
    right: 'Right',
    none: 'None',
    mixed: 'Mixed',
  },
  layout: {
    title: 'Layout',
    undo: 'Undo',
    reset: 'Reset to default',
    copyLink: 'Copy link',
    copied: 'Link copied',
    tooLong: 'This layout is too long for a link.',
  },
} as const
