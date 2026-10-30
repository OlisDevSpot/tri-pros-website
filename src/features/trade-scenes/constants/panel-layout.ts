// A column that scrolls inside the card. The bleed is the card's own padding (`--panel-padding`), so the scrollbar sits
// at the card's edge and the fields' focus rings keep room inside the scroller. The fades sit over the padding at rest,
// so nothing is dimmed until it scrolls under an edge; then the content thins out there instead of cutting off flat.
export const PANEL_SCROLL_CLASS = '-mx-(--panel-padding) min-h-0 overflow-y-auto scrollbar-gutter-stable px-(--panel-padding) pt-3 pb-4 [mask-image:linear-gradient(to_bottom,transparent,black_0.75rem,black_calc(100%_-_1rem),transparent)]'
