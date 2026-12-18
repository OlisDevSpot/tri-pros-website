# Public site: free animation libraries and the reviews pattern

Research for epic #426 (Public site transformation), asked for by Oliver on 2026-12-17 while reading round three of the homepage mock (plan #431, homepage motion). Three research passes read the libraries' own sites and repos that day. Re-read a component's licence file on the day it is installed: licences change.

Nothing here is installed. The homepage mock imitates these effects in plain HTML so Oliver can judge them first.

## What the site already has

`motion` ^12, `embla-carousel-react` ^8.6, `tw-animate-css`, `react-use-measure`, Tailwind 4, React 19, Next 15. No GSAP. `components.json` already lists the Magic UI, Kibo UI and WDS registries.

## Libraries, ranked by fit

| Rank | Library | Licence | Runs on | Verdict |
|---|---|---|---|---|
| 1 | Magic UI (magicui.design) | MIT | `motion` | Use. Already a registry in `components.json`. |
| 2 | Motion Primitives (motion-primitives.com) | MIT | `motion` | Use. |
| 3 | Fancy Components (fancycomponents.dev) | MIT | `motion` | Use. |
| 4 | Cult UI (cult-ui.com) | MIT | `motion` | Use. |
| 5 | SmoothUI, UI Layouts | MIT | `motion` | Use for single pieces. |
| 6 | Aceternity UI (ui.aceternity.com) | Its own licence: commercial use allowed, no redistribution | `motion` | Fine for our own site; copy single components. |
| 7 | React Bits (reactbits.dev), Animate UI | MIT + Commons Clause | mixed; React Bits partly GSAP | Take only components with no GSAP. |
| — | Skiper UI, shadcn.io, 21st.dev, PaceUI | paid, unclear or mixed-origin | — | Avoid. |

## The pick for each homepage need

| Need on the homepage | Component | Library | Note |
|---|---|---|---|
| "It doesn't have to stay that way.": words arriving one after another | Text Animate, `blurInUp` by word | Magic UI | Each word from opacity 0, blur 10px, 20px low; 0.05s apart |
| The opening line lit by the scroll | Text Reveal | Magic UI | Scrubbed word by word |
| The circle that opens onto the finished kitchen | Scroll Expand | React Bits | Clip-path; swap its inset for a circle; no dependencies |
| Before and after by dragging | Image Comparison | Motion Primitives | |
| Dot, drawn line and label on the photo | Image Hotspots | xevrion | MIT; the line draws itself |
| The numbers counting up | Number Ticker | Magic UI | |
| Proof records stacking | Stacking Cards | Fancy Components | |
| Photo grid: pointing at one tile quiets the rest | Focus Cards | Aceternity | |
| Steps with the filling line | Timeline, Sticky Scroll Reveal | Aceternity | |
| The beam round the form card | Border Beam | Magic UI | |
| Soft light behind a heading | Spotlight New | Aceternity | |

## Reviews: how to show there are many

What makes a visitor read "a lot of reviews" is the count, not the number of cards on screen:

1. One aggregate line: the score, the stars, the total count across platforms.
2. A tab per platform with its own count (All, Google, Yelp, BBB).
3. Two slow rows of review cards moving in opposite directions.
4. A "Read all N reviews on Google" link to the source.

Build the rows on Embla (installed) with the `embla-carousel-auto-scroll` plugin (one new package, same author): it gives real touch drag on a phone, which a CSS marquee does not.

Constraints:

- A visible pause button is required (WCAG 2.2.2, moving content longer than five seconds).
- With reduced motion on, the rows stop and become a row the visitor swipes.
- Vertical moving columns fight the page scroll on a phone: rows only.
- Counts and review text come from Google and Yelp, never typed in by hand (the proof-on-every-page requirement, PS-R9, plan #432).
