# Public site media list

The media Tri Pros collects for the public site, and the ledger of every AI file standing in for one. Kept for the public site transformation epic (#426; its tracker's rows PS-R5, PS-R6 and PS-R7). Each item is there to answer one of the validator's three questions: **are they real**, **who is coming to my house**, **what happens after I call**.

Every `Need` below is Claude's proposal of 2026-12-17, waiting on Oliver's yes.

- **Required**: a page cannot be honest or finished without it.
- **Strong**: lifts trust a lot; the page works without it.
- **Nice**: only when it is easy to get on a day we are already shooting.

## How to shoot it

- Every scene twice: wide (landscape) for desktop and tall (portrait) for phones. Video in 4K, 5 to 10 seconds of steady footage before and after any action.
- A before/after pair is the same spot, the same angle and the same time of day. Photograph the "before" on the day of the home visit, from a spot that can be found again.
- Branded shirts or polos on everyone, clean, the same colour.
- A signed release from every homeowner who appears or whose home is named, before the shoot.
- No other company's watermark or logo in frame.
- Originals go into the project media library, tagged before, during or after; the site takes its copies from there.

## People

| # | Item | Answers | Used on | Need | Have today |
|---|---|---|---|---|---|
| P1 | A real headshot of each person on the about page (Sean Phil, Sheron Gershelis, Ariel Ohayon, Ethan Porat, Tal Fitlovich, Bar Abudi): same backdrop, same light, branded polo | Who is coming | About, the consultation step | Required | One (Sean). Still needed: Sheron Gershelis, Ariel Ohayon, Ethan Porat, Tal Fitlovich, Bar Abudi. Their photos today are stock stand-ins; until each is shot, that person shows with no photo (tracker PS-R5) |
| P2 | A photo of each person who goes to homes, standing, as the homeowner will see them at the door | Who is coming | Contact, the confirmation after a request | Required | — |
| P3 | The whole team together, branded, at the office or on a job | Are they real | Homepage, about | Required | — |
| P4 | Sean on camera, 30 to 60 seconds: who we are and what happens at a consultation | Who is coming, what happens | Homepage, about, contact | Strong | — |
| P5 | Two lines of real bio per person, in their own words | Who is coming | About | Required | Two of six |
| P6 | Sean's story in photos: earlier jobs, the family, two generations | Are they real | About | Nice | — |

## Homeowners

| # | Item | Answers | Used on | Need | Have today |
|---|---|---|---|---|---|
| H1 | Real written reviews with the homeowner's permission to quote them, first name and city | Are they real | Homepage, trade pages | Required | The Google reviews, not yet quoted; the site's three testimonials are invented and come down in the search fixes plan (#421) |
| H2 | Three homeowners on video in their finished room, 30 to 60 seconds each: what it was like before, what it is like now | Are they real | Homepage chapters, portfolio | Strong | — |
| H3 | Homeowners living in the finished space (cooking, on the patio), not posing | Are they real | Homepage chapters | Strong | — |
| H4 | A consultation in a real home: our person and a homeowner at the table with the tablet | What happens | Homepage, contact | Required | — |

## The work

| # | Item | Answers | Used on | Need | Have today |
|---|---|---|---|---|---|
| W1 | True before/after pairs, one or more for each trade we sell most (roof, exterior paint, windows, heating and cooling, insulation, kitchen, bathroom, yard) | Are they real | Homepage chapters, trade pages, portfolio | Required | Two true pairs (the Altura yard, one funnel kitchen) |
| W2 | The crew at work in branded shirts, mid-job: photos | Are they real, who is coming | Homepage, trade pages, about | Required | During-construction photos of Altura and Olympia, unbranded |
| W3 | The same on video: walking a job site, talking with the homeowner | Are they real | Homepage hero or chapters | Strong | — |
| W4 | Short films of real projects, 60 to 90 seconds, cut from the Altura, Olympia and Monique footage | Are they real | Portfolio, homepage | Strong | Raw footage, uncut |
| W5 | A hero film: 10 to 20 seconds of one finished home, slow and quiet, that loops | The wow | Homepage hero | Required (AI may stand in, on the ledger) | — |
| W6 | Energy proof: a thermal camera before and after, and a real bill comparison with consent | Are they real | The energy chapter | Strong | — |
| W7 | A whole job in time-lapse | The wow | Homepage, portfolio | Nice | — |
| W8 | Drone shots of finished roofs and exteriors | The wow | Trade pages | Nice | — |
| W9 | The steps of a job: the walkthrough, the permit on the wall, an inspection, the final walk | What happens | About, the process section | Nice | AI stills (`public/process/*-stage.jpeg`) |
| W10 | Twelve or more different before photos of kitchens we went on to remodel, landscape, the room as the homeowner lived in it (no mid-build shots) | Are they real | The homepage's wall of old kitchens (homepage tracker, HP-D1) | Required | Fourteen: the two funnel photos and twelve from the production portfolio (picasso ×6, bastion ×3, axiom ×2, tableau ×1), sized and staged outside the repo (homepage tracker, Log, round fourteen). They come from six kitchens, so more kitchens would still make a better wall; Oliver to confirm the bastion and axiom photos are ours to use. The need was added 2026-12-18 after Oliver saw the wall repeat photos |

## The company

| # | Item | Answers | Used on | Need | Have today |
|---|---|---|---|---|---|
| C1 | The office: the front with the sign, and inside | Are they real | About, contact, the Google profile | Strong | — |
| C2 | A short walk through the office on video | Are they real | About | Strong | — |
| C3 | A branded truck and a yard sign in front of a job | Are they real | Homepage, about | Nice | — |
| C4 | Proof of each credential we claim: the state licence lookup, the insurance certificate, the BBB seal, each as its issuer's own art or a link to its lookup | Are they real | Footer, about | Required | Unverified awards and certifications on the about page |

## Not worth collecting

- Stock lifestyle photos, and renders shown as finished work.
- Staged handshakes and people pointing at blueprints.
- Badges for awards or certifications we do not hold.
- A long company film. Nobody watches past a minute.
- Photos of work we do not sell: commercial buildings, custom luxury homes, solar.

## AI replacement ledger

Every AI file that ships on a public page gets a row. The row is removed when the real replacement ships.

| File | Used on | Stands in for | Real replacement |
|---|---|---|---|
| `public/process/{design,pre-construction,construction,handover}-stage.jpeg` | About, the process section (`about/process-overview.tsx`); on the site before this ledger existed | The steps of a job (W9) | — |
