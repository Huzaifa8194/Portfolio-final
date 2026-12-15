# Huzaifa Imran: design context

## Reference

Studied: **Yehor Herasymenko '26** (Awwwards Site of the Day, 11 Dec 2026, 7.41). Taken: the
*grammar* of a curved wall of project screens that bends with scroll, and a full-screen flood
of color between pages. Not taken: its palette, type, layout or copy.

## Brief

- Subject: Huzaifa Imran, UI/UX designer and frontend engineer, Islamabad. In 2026 he designed
  and built seven product sites for DigiInn360, a cybersecurity company; before that, 30+ client
  products (travel, AI SaaS, legal LMS, automotive, mining, immigration).
- Audience: product and security companies hiring a designer who also ships the front end.
- Job: get hired or contracted. Primary action: email.

## Concepts considered

| | Idea | Anchor | O/F/Fe/P |
|---|---|---|---|
| **A. Name** | The site is printed in security ink. Daylight shows paper and intaglio; a UV torch shows the hidden ink | *Huzaifa* = Hudhayfah ibn al-Yaman, *sahib al-sirr*, the keeper of the secret; he designs for a security firm | 5 / 5 / 3 / 1 |
| B. Place | Margalla Hills contour map as the grid | Islamabad | 2 / 3 / 4 / 4 |
| C. Material | A long exposure of every interface he captured | the screen captures | 3 / 3 / 3 / 4 |

Picked A: the name and the work point at the same thing (secrets kept, then shown on purpose),
and security printing is a real material of his field.

## Concept card

```
Idea:        A portfolio printed like a banknote. Read it in daylight; sweep the UV torch to see what it hides.
Metaphor:    Security printing: guilloche, intaglio line engraving, microprint, serial numbers, UV ink.
Signature:   The UV torch over the Specimen wall: every capture is engraved as intaglio line work in
             banknote green and fluoresces in true color inside the torch (engine/gl/shaders.ts).
Emotion:     Holding a torch in a vault: illicit, electric, precise.
Motion verb: Engrave and fluoresce. Lines print in from hairline; light switches hard (expo.inOut).
Screenshot:  The hero: HUZAIFA IMRAN in wide caps on sage paper, a two-tone rosette turning behind,
             and a violet torch circle where حذيفة and "the keeper of the secret" glow pink and yellow.
```

## System

- **Palette (day), revised:** paper `#e4e5dc`, ink `#1d2b25`, rosette ink `#557064`, faded
  rose rosette `#b98c84`, muted `#56615a`, serial oxblood `#9b3a31` (the one accent, serials only).
  **UV (night):** a dim lamp-lit room, not a rave: ground `#17161c`, ink `#ecebf0`, muted
  `#a8a5b3`, one fluorescence `#a8e2c8` (pale mint, as real note fibres glow), pale ivory
  `#e6dfcf` only for the Arabic. Glows are faint halos (about 20% alpha). Engraved prints run
  lighter (ink at 82%, softer tone curve) so the wall reads as paper, not a dark block. The first
  pass used neon pink/yellow/cyan on violet and near-black ink; the owner found it too loud.
  One switch (`html[data-light]`) moves every text color through `--c-fg`.
- **Type:** Panchang 800/500 (display, uppercase, tracking -0.035em, leading 0.86), Switzer
  400/500/600 (text and UI), Martian Mono (serials, labels), Reem Kufi 600 (the hidden Arabic).
- **Grid:** 12 columns, fluid gutter, 4 on phones; content hangs from columns 1, 5 and 9.
- **Shape:** square everywhere. Round only where print is round: rosettes, the torch, the light switch pill.
- **Frame:** microprint border; corners = mark (TL), nav (TR), page serial (BL), UV switch (BR).
  TL/TR/BL step aside on scroll down.
- **Hover roles:** nav = letter roll; rows and buttons = ink floods up from the bottom; prints =
  fluoresce (GL uHover) plus caption underline; inline links = underline floods.

## Driver

`motion/torch.ts` owns one torch position. Inputs: pointer, touch, an idle Lissajous sweep after
3 s of stillness (stops under reduced motion), and the lights switch. Outputs: CSS mask vars on
every `[data-uv-layer]`, `glGlobals` for every GL plane, and the `#torch` ring. Idle motion:
the sweep and the two rosette layers turning against each other (moiré).

## Sections

```
HOME   hero (poster: name, denomination "14", lede, hint)  +  hidden ink layer
       specimen wall (4 staggered columns of engraved prints, curved by the vertex shader)
       statement + three real facts
       the series ledger (rows flood with ink; a print follows the pointer)
CASE   serial + title + lede + meta  +  hidden ink (serial, facts)
       hero recording (video, pause control) or engraved capture
       problem / idea, facts, chapters, plates (engraved gallery), launch film, inks, next note
ABOUT  "Keeper of secrets" + حذيفة + the name story, bio, skills, record, archive of 28
404    "Counterfeit": no serial
```

## Genericness test

- A generic model would land on dark mode + acid accent for a security designer. Changed to
  daylight security paper, with the dark UV state as the *revealed* layer.
- A generic portfolio grid of screenshots: changed to engraved prints, so the work only shows
  its colors when the visitor looks for it.

## Reduced motion / no GL

No smooth scroll, no GL, no reveals. Prints show as grayscale-green CSS-filtered images that
turn to color on hover/focus. The torch still follows the pointer (direct manipulation) but
never drifts on its own.
