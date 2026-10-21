// A column that scrolls inside the panel beside the scene. The bleed puts the scrollbar at the panel's edge and leaves
// the fields' focus rings room inside the scroller. The fades sit over the padding at rest, so nothing is dimmed until
// it scrolls under an edge; then the content thins out there instead of cutting off flat.
export const PANEL_SCROLL_CLASS = '-mx-5 min-h-0 overflow-y-auto px-5 pt-3 pb-4 [mask-image:linear-gradient(to_bottom,transparent,black_0.75rem,black_calc(100%_-_1rem),transparent)]'
