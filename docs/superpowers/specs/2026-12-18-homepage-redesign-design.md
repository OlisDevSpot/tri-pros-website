# Homepage redesign: the validator's story told in motion

> Epic #431 (Homepage redesign). Tracker with the requirements: [`docs/plans/2026-12-18-homepage-redesign-epic.md`](../../plans/2026-12-18-homepage-redesign-epic.md). Rules it inherits: the public site tracker, [`docs/plans/2026-10-02-public-site-transformation-epic.md`](../../plans/2026-10-02-public-site-transformation-epic.md) (epic #426).
> Source of the decisions: the UI exploration of 2026-12-17 and 18, fifteen rounds of a throwaway mock, each read by Oliver. The last build is `tri-pros-homepage-mock.html` in his Downloads folder `tri-pros-homepage-patterns/`; every round's source and the measuring scripts are in `~/claude-archive/2026-12-17-homepage-patterns/`. The mock is the reference for look and timing. It is not code to port.
> Status: written 2026-12-18 and approved by Oliver the same day. Amended after approval with the three fixes he asked for on the round-fourteen mock (the entrance's pace, HP-D2; the hammer on scroll, HP-D6; the early scroll, HP-D7); the round-fifteen pace waits on his read.

## 1. Goal

A homeowner who has just had a call from Tri Pros, or saw us on Yelp, Google or social media, opens the homepage to check us out before letting us into their home. The owner's words for the page today: "really missing a few key wow factors"; for what it must do: make people feel "I wish that were me" and "these guys can fix my situation". This spec rebuilds the page as one story that visitor scrolls through, on a phone first, and ends every part of it on one action: the free consultation.

## 2. Decisions already made

Every row below is Oliver's, from the tracker; the ID finds it there. They are not reopened by this spec.

### The page as a whole

| ID | Decision |
|---|---|
| PS-D9 | The live hero, nav bar and the drape exit stay. The hero is only tightened; every new section is built in the live site's look. |
| PS-D3, PS-D19 | The page is written for the visitor who is checking us out. It opens on one real kitchen, before and after. |
| PS-D4, PS-D30 | The wow is motion. All of it is built with `motion/react` by the patterns in Motion's own docs. One scene runs on one engine: nothing in a scene is animated with `clip-path` beside a transform. |
| PS-D36 | In a scroll story, what shows is decided by where the scroll is, never by a timer. A line the visitor must read gets a held stretch of scroll. |
| PS-D35, HP-D4 | Mouse-wheel scrolling is eased with the `lenis` package, set up as in the amended-path repo (`src/shared/components/shell/page-glide.tsx` there), on every public page. Touch scrolling is left to the phone. |
| PS-D29, HP-D2 | The page loads as a designed entrance that starts at once, and it is a sequence: the pieces of the hero arrive one after another. Nothing pops, hides again or shifts. The order is round thirteen's; the pace is quicker and groups overlap ("way too slow. Some sections can appear in parallel"), about one second in all. |
| HP-D5 | The entrance is plain CSS; everything tied to scroll or a pointer is `motion/react`. The CSS must be "readable and not spaghetti code … properly set up since we're using both". |
| HP-D3 | The homepage's fixed photos are files in `public/`, copied from the production portfolio and sized with Sharp. The homepage makes no round trip to R2 for them. |
| HP-D7 | Scrolling before the page has finished loading never glitches. No set-up waits for the first scroll; what is under the hero is in the page before any script runs. |
| HP-R2 | While a plan this page leans on has not shipped, a section shows less, never a stand-in. |
| PS-D12 | Every pinned section sits below the nav bar and has the whole screen to itself. |
| PS-D13, PS-D18 | Every section is designed for dark and light, phone first. |
| PS-D24, PS-D25 | The phone has its own layouts. A pinned section on a phone starts moving as it scrolls into view. |
| PS-R1 to PS-R9 | Facts only from the company constants; one action, the free consultation; Class B; real people and real media; proof on the page. |
| PS-C1 to PS-C4 | Readable by an older visitor (no text under 16px), phone first, LCP under 2.5s on a mid-range phone, reduced motion respected, WCAG AA in both schemes. |

### Section by section

| ID | Decision |
|---|---|
| PS-D17 | **Hero proof**: one quiet row of type, no boxes: Google, Yelp, BBB and the GoGreen approved-contractor mark. No years or project counts in the hero. The Free Consultation button keeps today's look. On a phone the proof row sits above the buttons and the hero may run a little past one screen. |
| PS-D21 | **Headline text arrives with motion**, word after word. |
| PS-D11 | **Kept from round one**: larger text, the Free Consultation and Call buttons, the phone bottom bar, the sentence that lights with the scroll, the pinned before-and-after scene, the review sheet sliding up, the step list that follows the scroll, the proof section sliding over the reviews with cards that stick and overlap. |
| PS-D14, PS-D33 | **The kitchen story**: the opening line sits over moving columns of old-kitchen photos; one of those photos grows out of the wall to become the story's photo; the expanding circle reveals the finished kitchen, never a flat colour; the changes are named in full; no second photo section follows it. |
| HP-D1 | **The wall is made of different before-kitchens of ours**, never one photo twice, from the production portfolio (HP-D3). |
| PS-D20 | **A label on a photo** is a pulsing dot on the spot, a line, and the label placed where there is room, by rules that hold on every screen. |
| PS-D31 | **The story's timeline dot is never ahead of the lit word.** |
| PS-D26, PS-D37 | **The kitchen story on a phone** is one container that transforms and stays full screen; every new thing gets its own badge at its dot while the photo pans; no list under the caption. |
| PS-D34 | **On a phone**, "Tri Pros in numbers" is centred both ways and "What homeowners say" is centred. |
| PS-D22 | **"What homeowners say"** is a carousel of many reviews that shows how many there are: the score, the count, a count per platform. |
| PS-D10, PS-D28 | **Proof** is shown across Google, Yelp and BBB together. The GoGreen proof builds the program's value and links to the State Treasurer's page. |
| PS-D27 | **"What we build"** shows kitchens, bathrooms, patios, pavers, yards, in that order. No pools. |
| PS-D23, PS-D32, HP-D6 | **Over the "What we build" tiles** the pointer becomes a hammer on a small gradient disc that follows the mouse and taps. It shows whenever a tile is under the pointer, also when the page scrolled the tile there and the mouse did not move. |
| PS-D15 | **"Recent work"** is the revolving gallery of today's homepage (moves by itself, slows on hover), with real projects and better cards. |
| PS-D16 | **The homepage form** follows the kitchens funnel's contact step: the first fields show, the rest opens once they are filled; the button reads "Get in touch" and stays grey until the form is complete. |

### Open when this was written

- **The wall's photos** (HP-D1): settled. Fourteen different photos (twelve from the production portfolio, the two funnel photos), accepted by Oliver; sized copies wait in `~/claude-archive/2026-12-18-homepage-epic/staged/home/wall/`.
- **The entrance's new pace** (HP-D2): built in round fifteen, not yet read by Oliver.
- **The hammer icon** (PS-D32), turned round in round fourteen, and **the GoGreen link** (PS-D28) were built to his words and never confirmed in so many words.
- **A real phone** has not been used by anyone to check smoothness. Every check ran in a desktop browser at phone size.

## 3. Content

The page top to bottom. "Source" is where the words or numbers come from; nothing is typed into a component.

| # | Section | What the visitor gets | Source |
|---|---|---|---|
| 1 | **Hero** (kept) | Today's photo, heading and paragraph ("for discerning homeowners", commercial wording removed); the social icons; the proof row; Free Consultation and View Portfolio; "In-home · no obligation"; the licence line (desktop). | Heading and paragraph: `home-hero.tsx` as fixed by the facts plan (#427). Proof row: `reviews` in `src/shared/constants/company/reviews.ts` (one decimal), the GoGreen mark from the trust proof plan (#432). Licence: `licenses.ts`. Button words: PS-R2. |
| 2 | **The kitchen story** | "Anyone can say they do good work. Here is one kitchen, before and after." → "The kitchen they lived with. Oak from another decade, one small window, nowhere to sit." (badges: oak cabinets, boxed-in ceiling, one small window, old tile floor) → "It doesn't have to stay that way." → "Same room. Same window. Everything else is new." (desktop) → "The kitchen they have now." (badges: new lighting, cabinets, backsplash, island and countertops, sink and faucet, handles, floor, appliances) → "Yours could be next. We come to you, look at the space, and tell you plainly what it takes." with the Free Consultation button. A timeline under it: Before · The change · What's new · Your turn. | A new constants file, `src/features/landing/constants/home-kitchen-story.ts`: the lines, the two photos, each badge's label and its spot on the photo as a fraction of width and height. Photos: funnel kitchen pair 2 (`public/funnels/kitchens/before-2.webp`, `after-2.webp`), the one true kitchen pair on hand. The wall: fourteen before-kitchen photos, twelve from the production portfolio as static copies and the two funnel photos (HP-D1, HP-D3; media list W10); two columns of seven on a phone, three columns of five, five and four on a desktop, and the story's photo is one of the tiles. |
| 3 | **Tri Pros, in numbers** | Three numbers that count up with the scroll: years of combined experience, projects delivered, dollars of work completed. Under them: the licence number, Class B, bonded and insured. | `companyInfo` in `company-info.ts` (`combinedYearsExperience`, `numProjects`, `valueOfProjectsInDollars`), set true by the facts plan (#427): 31, 1,300, $35M. `licenses.ts`. |
| 4 | **What homeowners say** | A full-screen life-after photo; a sheet slides up over it: the combined score, "across N reviews on Google and Yelp", a count per platform that filters, a carousel of real reviews word for word, "Read all N reviews on Google". | Score and counts: `reviews.ts`. The reviews themselves: read from Google (PS-D7), delivered by the trust proof plan (#432). No review is ever typed in. |
| 5 | **Check us before you call us** | Four cards that stick and overlap as the visitor scrolls: the state licence (number, classification, bonded, "Look it up at the state board"), insurance (the three coverages), the GoGreen approved-contractor card (State of California-backed, run by the State Treasurer's Office, the link), BBB (rating, accredited since). | `licenses.ts`, `insurances.ts`, `reviews.bbb`, `stats.ts` (accredited since 2021). GoGreen wording and link: PS-D28 and the GoGreen tracker; its constant comes with #432. |
| 6 | **What we build** | A photo grid: Kitchens, Bathrooms, Patios, Pavers, Yards. "See all projects". The hammer cursor on desktop. | A new constants file, `src/features/landing/constants/home-trade-tiles.ts`: label, photo, link. Photos: real jobs (media list W1); the bathroom photo must be confirmed as a Tri Pros job first. |
| 7 | **Recent work** | A row of real projects that drifts by itself and slows under the pointer. Each card: photo, what it was, the city, one fact (how long it took). | A curated list in a constants file, `src/features/landing/constants/home-recent-work.ts`: for each project its title, what it was, city, how long it took, its portfolio link, and a photo copied into `public/` (HP-D3). The facts are copied from the project's public page and must match it. **Claude's reading of HP-D3**: the first draft read these from the database at page load, which fetches each photo from R2; say so if Recent work should follow the database instead. |
| 8 | **From first visit to final walkthrough** | Four steps, pinned: the list at one side lights the current step, its photo wipes in at the other. Discovery and planning · Pre-construction · Construction · Completion and handover. Ends on the Free Consultation button. | Today these words are typed inside `about/process-overview.tsx`. They move to a constants file both pages read (`src/features/landing/constants/process-steps.ts`). Photos: `public/process/*-stage.jpeg` are AI stills and stay on the replacement ledger until W9 is shot. |
| 9 | **Let's look at your home.** | "Free consultation · In-home · No obligation". The short form: name, phone, zip code, "What are you thinking about?" (chips), then email and notes, both optional. "Get in touch". The phone number beside it. | Chips: the trades list the contact plan (#429) settles. Phone: `contactInfo.phone`. Consent line: as on the funnel's contact step. |
| — | **Phone bottom bar** | Call and Free Consultation, always there on a phone once the hero's own buttons have scrolled away; hidden while the closing form is on screen. | `contactInfo.phone`; the button scrolls to section 9. |

The footer is unchanged by this epic. Its wrong copy ("for over 5 years", "NARI Member", "Commercial Projects") belongs to the facts plan (#427) and the search fixes plan (#421).

## 4. Architecture

### 4.1 Where it lives

- The route stays `src/app/(frontend)/(site)/page.tsx`, a server component. It reads no data: every section renders from constants and static files.
- Sections stay in `src/features/landing/ui/components/home/`, one component per file, each a folder when it has parts (`kitchen-story/`, `reviews/`, `proof/`, `process/`).
- Copy and geometry go in `src/features/landing/constants/`; pure helpers in `src/features/landing/lib/`.
- The scroll building blocks start feature-local, in `src/features/landing/ui/components/home/scroll/`, and are promoted to `src/shared/` only when a second page uses them.

### 4.2 Scroll scenes

Each scene is one pinned stage inside a tall section. The section's height is the scene's length in screens; the stage is `position: sticky` under the nav bar (`top: var(--navbar-bottom)`, height `calc(100svh - var(--navbar-bottom))`; `(site)/layout.tsx` sets both variables and tells consumers to clear the bar with `--navbar-bottom`, which includes the phone's top safe area).

- Progress comes from `useScroll({ target: sectionRef, offset: [...] })`. Every moving thing is a `motion` element whose `style` takes a value made with `useTransform(scrollYProgress, [stops], [values])`.
- Only `opacity`, `transform` and `filter` are animated. Motion's docs say these run on the GPU through the browser's scroll timeline when `scrollYProgress` reaches the style directly or through `useTransform` (motion.dev, `react-use-scroll`, Performance). That is the property the mock's smoothness came from.
- **No `clip-path` in a scene** (PS-D30). The mock measured why: Chrome ran clip-path animations on the main thread, one frame behind the transforms beside them, and that was the jitter. The three effects that look like clipping are built from transforms:
  - **A window that grows** (the photo out of the wall, the card to full screen): a frame that scales, holding a child that scales by the inverse, so the picture inside stays still while its window grows.
  - **The circle**: a round frame that scales up, holding the after photo scaled by the inverse.
  - **A wipe** (the step photos): a wrapper that slides in one way while its image slides the other.
- **Timeline of the kitchen story**, as fractions of the scene (the mock's numbers, both layouts): opening line's words to 0.135 · the photo grows from its wall tile 0.15–0.25 · "The kitchen they lived with" in 0.24–0.265, out 0.40–0.42, its badges from 0.27 · the photo dims 0.42–0.47 · the sentence, word by word, from 0.48 · its underline 0.548–0.565 · **held, nothing changes, to 0.62** · the circle 0.62–0.72 · "The kitchen they have now" 0.735–0.76 · new badges from 0.745 (desktop, one after another) or across the pan 0.75–0.90 (phone) · "Yours could be next" from 0.95. The timeline dot reaches its stops at 0.24, 0.42, 0.72 and 0.945.
- **Under the desktop hero**: the hero is out of the flow on a desktop and lifts away as the page scrolls (the drape, PS-D9), so the story's section starts behind it. The story's first tenth is a lead-in: the timeline above starts where the hero has cleared, and the stage is not shown at the very top of the page.
- **Length**: 1080vh on desktop, lead-in included. On a phone 1120vh, with the scroll re-timed so "What's new" gets about a quarter of it, because the badges need the room.
- **Labels on a photo** (PS-D20): a label's place is worked out once per screen size by a pure function (`lib/place-photo-labels.ts`): each label tries a set of spots around its dot and takes the first that is on the photo, clear of the caption and the timeline, clear of the other labels and dots, with a line that crosses nothing. Nothing about a label is computed while scrolling. On a phone a label is shown for exactly the stretch of the pan in which all of it is on screen.
- **Layout switch** at 1024px (`lg`), by CSS where it can be and by one media-query hook where the timeline differs. Bindings are rebuilt on a real resize, not on the phone's address bar moving.
- **Read from the installed Motion 12.43** (2026-12-18, `bindToMotionValue` and `canAccelerateScroll` in its source): a scroll-driven value reaches the browser's scroll timeline only for `opacity`, `clipPath`, `filter`, `transform` and `backgroundColor`, only on an HTML element, and with a `target` only when the offset is one of Motion's presets. So every moving element takes one `transform` string from one `useTransform`; `x`, `y` and `scale` as separate values, a chained or function `useTransform`, and SVG elements are not used in a scene. A growing window's two scales are sampled stops, because a scale and its inverse are not linear in between. Where progress comes from (a `target` with a preset offset, or the page's scroll with each scene's range worked out from its position, as the mock did) is settled by plan 1's first task with the browser's animation trace.

### 4.3 Wheel easing

- `lenis` is added to `package.json` (agreed in PS-D35). A `PageGlide` client component copies the amended-path one: `lerp: 0.1`, `smoothWheel: true`, `syncTouch: false`, `anchors: true`, `stopInertiaOnNavigate: true`, `autoToggle: true`, `allowNestedScroll: true`, `autoRaf: true`, its reset on a new page, `lenis` pinned at 1.3.30, loaded with a dynamic import and only when `(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)`.
- `globals.css` gets the `html.lenis` rules from amended-path. They matter here: the app sets `scroll-behavior: smooth` on every element (the `*` rule in its base layer, `globals.css:1113`), which fights Lenis unless `html.lenis` turns it off.
- **Mounted once for every public page** (HP-D4), in `src/app/(frontend)/(site)/layout.tsx`, so the homepage, about, contact, portfolio and services pages behave the same. The funnels, the proposal page and the signed-in app have their own layouts and are not touched.
- Before it ships, each public page is scrolled once with it on: a page with its own inner scroller or a sticky map needs `data-lenis-prevent` on that element.

### 4.4 The entrance

- **It is CSS, not `motion/react`** (HP-D5). The hero is server-rendered with its entrance in the stylesheet, so it starts at first paint, before any script has loaded. An entrance that waits for the page's scripts starts late (the round-eight complaint), and one that starts in the same frame as heavy script work loses its first frames (the round-twelve finding).
- **How it is set up, so the two engines never tangle:**
  - One rule decides which engine owns a motion: what plays once when the page loads is CSS; what follows the scroll or a pointer is `motion/react`. No element is animated by both.
  - The CSS is one utility in `globals.css`, `entrance-piece`, written the way the existing `press-motion` utility is: two keyframes (rise, and a plain fade for the licence line), a delay read from `--entrance-delay`, and its own reduced-motion rule inside. The repo keeps all its CSS in `globals.css` with `@utility`; there are no CSS modules, and this adds none.
  - The order lives in one constants file, `src/features/landing/constants/home-entrance.ts`: the named pieces in order, each with its start and the gap between repeats (heading words, icons, trust marks). A pure helper turns a piece and its index into the `style` that sets `--entrance-delay`.
  - A piece in the hero is then one class and one call: `className="entrance-piece" style={entranceDelay('headingWord', i)}`. Changing the pace is an edit to the constants file, never to a selector.
  - The mock's first attempt is the cautionary case: its delays were set by `nth-child` selectors that lost to a more specific rule, so nothing was staggered and nothing said so. Delays here are data on the element, not selector order.
- **The sequence** (round fifteen; groups overlap instead of queueing): the three nav pieces 0, 0.04, 0.08s (0.5s each) · the heading word by word from 0.05s, 0.03s apart · beside it the social icons from 0.10s, 0.025s apart · the paragraph 0.20s · the trust marks from 0.28s, 0.03s apart · the two buttons 0.36 and 0.40s · the note 0.46s · the licence line and scroll hint fade for 0.5s from 0.5s. Each piece rises for 0.55s. About one second in all.
- The heading is split into words on the server; the coloured word is one piece.
- **No set-up waits for the first scroll** (HP-D7). The first draft of this line said the scenes are bound "when the entrance has played, or at the first wheel, touch, key or scroll"; the mock did exactly that and it is the glitch Oliver hit: an early scroll paid for the whole set-up in one frozen frame, over sections that were not there yet. The rules instead:
  - Every section under the hero is server-rendered in the state it has at the top of its scroll, visible and laid out by CSS alone. A scroll before any script has run shows a still page, never a blank or a half-built one.
  - Scenes bind when their scripts arrive, each scene its own client component so the work comes in short pieces; none of it is deferred to an input event.
  - Wheel easing is installed before the scenes bind, so the first wheel step moves like every later one.
  - The entrance is CSS and starts at first paint (above). If the measurement in §7 shows the scenes' set-up dropping entrance frames, the set-up is cut smaller or moved after the entrance's last piece has started; it is never moved onto the first input.
- Fonts come from `next/font` in the root layout, as today; the entrance adds no font wait of its own. (The mock had to hold the hero's text until its fonts arrived because it loaded them itself.)
- The hero's photo is today a 1600×914 PNG set as a CSS background. It becomes a sized, preloaded image so the page's largest paint is inside the budget (PS-C3).

### 4.5 Phone

- The kitchen story is one container: the photo over the text for the old kitchen, then the photo grows to the whole screen and stays there; the after photo pans sideways at a steady speed, resting at both ends, while each badge shows at its dot.
- Numbers are centred both ways; the reviews heading is centred.
- The bottom bar is `position: fixed` with `inset-inline: 0; bottom: 0` and the safe-area padding; it never sets a height from `vh`.
- Pinned stages size with `svh`, so the address bar moving does not resize a scene.

### 4.6 Reduced motion

With `prefers-reduced-motion: reduce` the page is a plain page in reading order: no pinning, no wheel easing, no entrance. The kitchen story becomes: the opening line, the before photo with its caption, the after photo with its caption and the eight new things as a list, then the button. Numbers show their final values. The reviews carousel does not move by itself.

### 4.7 Accessibility

- Every word in a scene is real text in the document, in reading order, whatever the scroll shows.
- The timeline's four stops are buttons that scroll to their part of the story.
- Badges are text; their dots are decoration.
- Carousels have a pause control and are reachable by keyboard; the hammer cursor is decoration over real links and never hides the focus ring.
- No text under 16px; contrast AA in dark and light.

## 5. Data access

**Reads used as they are**

- The company constants in `src/shared/constants/company/`. The homepage reads nothing from the database.

**Writes used as they are**: none.

**Required changes someone runs first** (none of them is this epic's to build; each gates the task named):

| Change | Owner | Gates |
|---|---|---|
| The true numbers, Class B, the button's words, commercial off the hero | The facts plan (#427) | Sections 1, 3 and 5 read the same constants and are right the day #427 ships. Nothing waits. |
| Real reviews read from Google, and the route for it (PS-D7, still open) | The trust proof plan (#432) | The review cards in section 4. |
| A GoGreen constant (the mark's words, the link) | The trust proof plan (#432) | The GoGreen mark in the hero row and the GoGreen card in section 5. |
| A short consultation request: its input (name, phone, zip, interest, optional email and notes) and where it lands as a lead | The contact plan (#429) | The form in section 9. |
| The homepage's photos copied from the production portfolio into `public/` and sized with Sharp (HP-D3): the before-kitchens for the wall, the trade tiles, the recent-work cards | Plan 1 for the wall, plan 2 for the rest; the photos are picked with Oliver | The wall in section 2; sections 6 and 7. |

**UI adaptations at the edge**: a recent-work card with no duration on its project page shows its city alone.

## 6. Error handling and edge cases

- **The wall without enough real photos**: the story opens on the line over the one before photo, held still and dimmed, and that photo grows into the story. No photo appears twice and nothing is cropped to look like another. The moving wall switches on when the constants file lists twelve or more.
- **Reviews not yet readable from Google**: section 4 shows the score, the counts per platform and "Read all N reviews on Google", and no cards. A typed-in review is never a stand-in.
- **The short request not yet built**: section 9 shows the heading, the phone number and a Free Consultation button that goes to `/contact`. The bottom bar's button does the same.
- **A photo fails to load**: the stage keeps its dark background; captions and badges still read.
- **A very short phone** (640px tall): the floor's dot in the after photo sits inside the caption line. Known from round eleven, left as it is.
- **Browser without scroll timelines**: Motion falls back to its own scroll listener; the page works and may be less smooth. Checked in Safari on an iPhone before sign-off.
- **A resize or a rotation mid-story**: bindings and label places are rebuilt, and the story lands on the same fraction of its timeline.
- **Arriving with a `#` link or a restored scroll position**: no entrance is played over a page that opens mid-way; scenes are bound at once.
- **Scrolling in the first second**: the page moves as it does later (§4.4). The mock still stutters on a wheel inside its first 0.15s; the real page has no such window because its sections are in the HTML.

## 7. Verification

Run on the lane's preview, at 390×780, 390×640, 360×720, 430×880 and 1440×860, in dark and light, and with reduced motion on at 390×780.

| Check | Passes when |
|---|---|
| Entrance filmstrip (painted frames from load) | Every piece is drawn from its first frame; no gap over 50ms inside the entrance; nothing appears, hides and appears again. Also at a CPU slowed four times. |
| Early scroll | A wheel (desktop) and a swipe (phone) at 0.25s, 0.5s, 1s and 2s after navigation, also at a CPU slowed four times: no frame over 50ms after the input, the scroll never steps backwards, nothing under the hero is blank, and the page lands where the same input lands on a settled page. |
| Hammer on scroll | Pointer parked, page wheeled until a tile is under it: the hammer and the tile's highlight are on without a mouse move, change tile as the next one arrives, and go off past the grid. |
| Layout shift on load | Zero, six loads each size. |
| Animation trace over a full scroll | Every scroll animation runs on the compositor; none animates `clip-path`. |
| Wheel | A 400px wheel step is eased; with reduced motion on it is not. |
| Kitchen story badges | All eight new badges fully shown at each phone size, none cut, none overlapping another, the caption or the timeline; at most four at once. Desktop: no overlaps at 1024×768, 1280×720, 1366×650, 1440×860, 1920×1000, 2560×1300. |
| Fast scroll | Scrolling the story in two seconds shows every caption and badge in passing, and scrolling back takes them away. |
| Reduced motion | The page reads top to bottom with nothing pinned and nothing moving by itself. |
| Type and contrast | No text under 16px; AA in both schemes (`pnpm theme:check` for the tokens). |
| No sideways scroll | At every size. |
| Speed | LCP under 2.5s on a mid-range phone profile on 4G. |
| A real phone | Oliver scrolls the story on his own iPhone and on an Android. This is the one check no script stands in for. |
| `pnpm tsc`, `pnpm lint` | Clean. |

The measuring scripts written for the mock (`~/claude-archive/2026-12-17-homepage-patterns/scripts/`: the filmstrip, the trace, the load check, the badge count, the early scroll, the hammer on scroll) are the starting point; the first plan turns them into one script under `scripts/perf/` that takes a URL.

## 8. Files

**Create**

- `src/features/landing/ui/components/home/scroll/` — the pinned stage, the growing window, the circle, the wipe, the scroll-lit sentence
- `src/features/landing/ui/components/home/kitchen-story/` — the section and its parts (wall, photo, captions, badges, timeline)
- `src/features/landing/ui/components/home/` — `numbers.tsx`, `reviews/`, `proof/`, `trade-tiles.tsx`, `recent-work.tsx`, `process/`, `consultation.tsx`, `phone-action-bar.tsx`
- `src/shared/components/navigation/page-glide.tsx` — wheel easing, shared because every public page gets it
- `src/features/landing/constants/` — `home-kitchen-story.ts`, `home-trade-tiles.ts`, `home-recent-work.ts`, `process-steps.ts`, `home-entrance.ts`
- `src/features/landing/lib/place-photo-labels.ts`
- `scripts/perf/homepage-motion-check.mjs`
- `public/home/` — the homepage's photos, copied from the production portfolio and sized with Sharp (each at the widths it is shown at, WebP)

**Modify**

- `src/app/(frontend)/(site)/page.tsx` — the new section order
- `src/app/(frontend)/(site)/layout.tsx` — wheel easing for every public page
- `src/features/landing/ui/components/home/home-hero.tsx` — the proof row, the note, the entrance in CSS, the heading in words
- `src/features/landing/ui/components/about/process-overview.tsx` — reads `process-steps.ts`
- `src/app/(frontend)/globals.css` — the `html.lenis` rules, the `entrance-piece` utility and its keyframes
- `package.json` — `lenis`

**Delete**, once nothing else imports them

- `home/value-proposition.tsx`, `home/services-preview.tsx`, `home/past-projects.tsx`, `home/photo-card.tsx`, `home/testimonials.tsx`, `src/features/landing/data/value-prop.ts`
- `BottomCTA` leaves the homepage only; `/portfolio/projects` still uses it.

## 9. How it splits

Two plans under the epic (HP-W1), each through the normal loop with its own task list:

1. **Foundation and the kitchen story**: wheel easing on every public page, the scroll building blocks, the hero's tightening and entrance, the phone bottom bar, the kitchen story on a phone and a desktop, reduced motion for all of it, the measuring script.
2. **Everything below it**: numbers, the reviews sheet, the proof cards, what we build, recent work, how a project goes, the consultation ending, the old sections deleted, the speed budget signed off.

Plan 2 waits on plan 1 only. Both read constants the facts plan (#427) corrects; neither waits for it.

## 10. Out of scope and follow-ups

**Out of scope**: the other public pages; the nav bar and footer beyond what #427 and #421 fix; the reviews route, the GoGreen constant and the short request's backend (owned as in §5); new photography; a hero film (media list W5).

**Follow-ups**

- The process steps' words move out of `process-overview.tsx` into a constants file (done here); the same is owed for the hard-coded lines in `cta.tsx` ("Join 500+ satisfied homeowners", "Limited project slots available for 2026"), which the facts plan (#427) should take.
- The scroll building blocks move to `src/shared/` when a second page uses them.
- Recent work is a hand-kept list. When the portfolio grows, a script that rebuilds the list and its photos from the public projects is the next step.
- The floor's dot under the caption on a 640px-tall phone.
