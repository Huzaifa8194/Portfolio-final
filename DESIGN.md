# Huzaifa Imran: design context

## Reference

Studied: **Yehor Herasymenko '26** (Awwwards Site of the Day, 11 Dec 2026, 7.41). Taken: the
grammar of a wall of real project screens you move across, and one continuous move from a
thumbnail into its page. Not taken: its palette, type, layout or copy.

## Brief

- Subject: Huzaifa Imran, UI/UX designer and frontend engineer, Islamabad. In 2026 he designed
  and built seven product sites for DigiInn360, a cybersecurity company; before that, 30+ client
  products (travel, AI SaaS, legal LMS, automotive, mining, immigration).
- Audience: product and security companies hiring a designer who also ships the front end.
- Job: get hired or contracted. Primary action: email.
- Owner feedback on v1 (security print + UV torch): too loud in contrast and color; concept
  replaced. Owner chose the sector plan from three options.

## Concepts considered (round 2)

| | Idea | Anchor | O/F/Fe/P |
|---|---|---|---|
| **A. Name + place** | The site is a city plan of what he built, laid out like Islamabad's sector grid | *Imran* is from Arabic *ʿumrān*: building, settling land, the making of a city. He works in Islamabad, a city planned on a lettered grid of square sectors (F-7, G-9), each with four sub-sectors, a central markaz, and green belts between | 4 / 5 / 4 / 1 |
| B. Material | The site wears its own handoff spec; hovering peels the redlines off | designer who ships code | 3 / 4 / 4 / 4 |
| C. Process | Each project resolves from wireframe to the real screen on scroll | how he works | 3 / 3 / 4 / 4 |

## Concept card

```
Idea:        Imran means building. The site is the plan of a city made of the products he built.
Metaphor:    Islamabad's master plan: lettered rows of square sectors, four sub-sectors and a
             markaz each, green belts between, the Margalla Hills along the north edge.
Signature:   A procedural 3D Islamabad (three.js). After the loader the camera starts straight
             above the survey sheet with the fourteen screens lying in it, then swoops down to the
             hills view while the city grows outward from the markaz and the Margalla Hills rise.
             Scrolling lowers the camera back to the flat plan, where every plot carries its
             project's screen and a pin. Opening a plot dives the camera onto it; the page then
             grows from the plot's own rectangle.
Emotion:     calm, exact, a little proud. A city seen from the hills on a clear morning.
Motion verb: settle like a plan sheet; zoom like a survey camera.
Screenshot:  the name over a white low-rise city, the Blue Area skyline, the forested Margalla ridge.
```

## Mapping

| City | Site |
|---|---|
| Row of sectors | Series. Row A: 2026 security products. Row B: 2024/25 client work |
| Sector code (A-1) | Project address, used in nav, list, case header, transition label |
| Four sub-sectors (A-1/1 to /4) | The four parts of a case study: problem, idea, plates, film and inks |
| Markaz (centre) | The case hero recording or screen |
| Green belt | Breathing room between sections, drawn as pale green bands |
| Margalla Hills | Contour lines along the north (top) edge of the plan |
| Unplotted land | The 404 |

## System

- **Light from the scene:** someone at a desk in daylight, looking over a plan sheet. Light ground.
- **Color strategy:** restrained. Neutrals tinted green-grey from the plan sheet, one accent.
  - sheet `#eef0ec` (ground), sheet-2 `#e3e7e1` (alternate bands)
  - graphite `#1f2523` (ink), muted `#5a635e` (secondary text, 5.6:1 on sheet)
  - line `rgb(31 37 35 / 0.14)`
  - belt `#cfdacd` (green belts), contour `#8fa894` (ridge lines)
  - margalla `#3e6b52` (the one accent: codes, active state, focus ring)
  - curtain: the destination's own screen; otherwise graphite
- **Type:** Archivo (Google, variable width and weight) for display, expanded to 118 to 125
  width at weight 560 to 640, tracking -0.03em; plan labels and codes in Archivo at 112 width,
  tabular figures. Switzer 400/500 for text and UI. Reem Kufi for the single Arabic word عمران.
  No monospace: codes are lettering, not code.
- **Grid:** 12 columns, gutter clamp(18px, 2vw, 40px), outer margin = gutter. Plan: 7 sectors per
  row, square plots.
- **Shape:** sectors and images square-cornered (a plan has no radius); buttons pill (r = 999px),
  the only round thing besides the north arrow.
- **Motion:** one easing family (expo out / inOut, matching cubic-bezier(0.23, 1, 0.32, 1)).
  Hover 180 to 240ms, press scale 0.97 at 120ms, reveals 0.9 to 1.2s, the camera 0.8s. Hovers
  gated behind (hover: hover) and (pointer: fine).
- **Idle:** cloud shadows drift across the plan (60 to 80s loops). Stops under reduced motion.

## Sections

```
HOME (desktop)
+--------------------------------------------------------------+
| (HI) Huzaifa Imran                         Work  About  Email |
|  HUZAIFA                                                     |
|  IMRAN          ~ ~ contour ridge ~ ~                        |
|  عمران  building, settling land   [tilted plan of 14 plots]  |
|  lede                              clouds drifting           |
| Plan / Index                                     N  33.68°N   |
+--------------------------------------------------------------+
 scroll: camera lowers, plan flattens to 2 rows x 7, labels show
+--------------------------------------------------------------+
| Legend: row A, row B, archive | statement                    |
+--------------------------------------------------------------+
| Register of plots: code | name | kind | year  (+ preview)    |
+--------------------------------------------------------------+
| Footer: "Have a site to build?"  Email me (pill)  links      |

CASE: code + title / title block (kind, year, role, stack, live) / location map (2x7, own
plot filled) / markaz (hero) / A-1/1 problem / A-1/2 idea / facts / A-1/3 plates (asymmetric) /
A-1/4 film + inks / next sector.
ABOUT: name and its meaning / short bio / what I do / record / outlying plots (archive).
404: unplotted land, an empty sector outline, back to the plan.
```

## Genericness test

- A generic model would put the portfolio on a dark ground with a bento grid. Here the grid is
  a real city's planning system, and it carries the navigation (codes, rows, sub-sectors).
- The city is not a generic skyline: low-rise sectors with a markaz each, avenues in the green
  belts, one strip of towers (the Blue Area along Jinnah Avenue), forested hills to the north.
- Every plot keeps a real DOM link (the pins), so the 3D layer never holds the only way in.

## The city (city/index.ts)

One driver: `progress` (0 hills view, 1 plan view, from the pinned survey scroll) and `intro`
(0 survey sheet from above, 1 built). Camera, building heights, screen colour, pins, the north
arrow and the altitude/heading readout all read them. Built and checked in passes, model,
textures, lighting, details; `?stage=1..4` renders a single pass for checking.
- Model: 15 x 8 sectors (9 x 6 on phones), 4 sub-sectors, markaz towers, Blue Area, avenues,
  hills from one height function, 14 plots as graphite slabs with a screen.
- Textures: belt green, building white, screens tinted to the plan's greens and shown in true
  colour on hover and in the plan view.
- Lighting: afternoon sun from the south-west with shadows (desktop), hemisphere fill, fog to
  the sheet colour, contact darkening at the base of buildings and trees.
- Details: drifting cloud shadows, contour lines on the hills, a forest on the hills, traffic on
  the avenues (idle motion), buildings grow in from the centre in the intro.
- Phones: no shadows, fewer sectors, the plan turns a quarter so the plots run down the screen.
- Renders only while the survey is on screen; a few frames a second under the loader.

## Reduced motion and no JS

No WebGL is created. The CSS plan renders flat and readable in normal flow, no pin, no tilt, no
clouds; transitions are a 0.2s fade; all text visible. Without WebGL (but with motion) the CSS
plan keeps its tilted-model scroll.

## The whole site is the city (scenes)

One engine (`city/index.ts`), three scenes, each a track of camera keyframes on one scroll progress:

- **Home:** hero over the hills, then a street-level tour of three plots (DigiInn360, Aegis Shield, BestCarEvents), each with its own card. Then the camera pulls out to all fourteen plots with pins to pick from, then the map key (labels on Row A, Row B, the Blue Area, Centaurus, Faisal Mosque, the hills, a green belt, a markaz), then the outlying plots, then Plot X-1 (contact).
  - Outlying plots: the archive under survey flags, with screens captured from each live site (`public/archive`, December 2026; Cross Road Adventures was blocked and The Menu Portal didn't load, so both have flags only).
  - Plot X-1: staked out, with a sign.
- **Case:** one fixed canvas behind the page, and a scroll walk through the project's own sector:
  1. Orbit over the plot (the title).
  2. A notice board printed with the problem.
  3. Over the screen (the idea and the figures).
  4. Kiosks along the plot, one per part of the page.
  5. Billboards of the gallery on the far kerb.
  6. A pull-back over houses painted in the project's palette (colours and films).
  7. The flight along the avenues to the next plot, with a km countdown, ending top-down over it.
- **About:** the city from the west. Skills are four tinted districts, with the legend and the districts highlighting each other. The record is a route drawn sector to sector, oldest station first.

Every sector answers the pointer: a hover frame and a tip with its Islamabad-style name (F-7 and so on).
- Plots open their case study.
- Flags open the live site.
- Plot X-1 opens email.
- Landmarks explain themselves.
- On touch, the first tap names a sector and a second tap opens it.

Islamabad detail, all instanced and flat-coloured:
- Street lamps on every avenue.
- Markaz shops with coloured awnings and signs.
- A mosque with a dome and minaret in every sector.
- Roundabouts.
- Billboards of the fourteen front pages.
- The red metro bus and its stations on Jinnah Avenue.
- Rickshaws and taxis in the traffic.
- People walking in each markaz and around each plot.
- Black kites on thermals, shown in the low views only.
- Landmarks: Faisal Mosque, F-9 Park with a cricket ground, the Pakistan Monument, Centaurus, Daman-e-Koh, the TV mast and Rawal Lake.
