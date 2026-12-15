# Visual design for a room and a screen share

A slide is 1920 x 1080 and is read from the back of a room, and through a screen share, where a viewer sees it at about a third of its size. These rules held for both. On top of them, follow the brand guide of whatever the talk represents.

## Contents

- Look like what the talk represents
- Sizes
- Contrast
- Layout and wrapping
- Status, badges and "not"
- Charts and numbers
- Screenshots and frames
- Logos
- Decoration
- Photos of people
- The pointer and the zoom in a walkthrough

## Look like what the talk represents

- Put the look in the tokens at the top of `deck.css`: background, surface, text, heading, muted text, edge, accent, and a dark ground for section slides. Take them from the product's own design tokens or the organization's brand guide.
- A talk about a product looks like the product: its font, colours, icon set (copy the icons' SVG paths from the product's own library), card radius, card shadow and badge style.
- With no brand to follow: one accent colour, one font family, neutral greys, a dark ground for section slides. The starter's tokens are such a set.
- Never borrow another brand's look, including an AI vendor's.

## Sizes

- **Anything the presenter points at is at least 22 px**; metadata (the footer, citations, a disclaimer) at least 20 px. Slide titles in the starter are 52 to 64 px.
- **Product screens shrink.** In a camera at a base scale of 0.625, an app's 14 px text is about 9 px on the slide. Zoom in (about 1.9x) when a step is about a dialog's words.

## Contrast

Measure, don't judge by eye: `uv run tools/contrast.py <text colour> <background>` (hex or `oklch(...)`, as theme tokens are written).

- **Text:** at least 4.5:1 under 24 px (18.66 px bold); 3:1 for larger text.
- **Marks that carry meaning on their own** (chart marks, icons, an outline that alone shows a control): at least 3:1.
- **Card edges.** A border that works on a laptop (1.24:1 against white) vanishes on a projector. An edge of 1.52:1 held around cards that also had a tinted fill.
- **Grey.** A light grey (2.56:1 on white) is for decoration and for chart bars that carry a label, never for meaning. A done item, a "from" number or an axis takes the muted text colour.
- **The product's own colours.** A product may draw white on a light accent (2.49:1 was measured on one). Show the product as it draws itself, note the case in the talk's README, and leave the fix to the product.

## Layout and wrapping

- Keep a consistent frame: the starter puts content 96 px from the left and the top.
- **Rows that line up across columns** (credits, a grid of cards): give every item one row height (`grid-auto-rows`), sized for the longest text allowed. Pick the font size by measuring the longest real text in the deck's font: one title was 212 px wide at 20 px in a 200 px column, and 192 px at 18 px.
- **Wrapping.** `text-wrap: balance` on headings and `pretty` on body text. `text-wrap` acts only on a block container: on an inline span after a block title it does nothing, so make the span `display: block`. Keep a URL on one line.
- A title that morphs keeps the same number of lines at both ends (`motion.md`).

## Status, badges and "not"

- **One badge style** for every status (Beta, Pilot, In progress, Coming soon), at the badge's own size; never plain text or prose. Smaller local copies creep in: three appeared at 16 to 17 px during one talk's rounds.
- **"Not" takes a ban icon.** A strikethrough on "No web search" reads as "not no".

## Charts and numbers

- Colour carries meaning or goes: the thing the talk is about in the accent, the rest in grey.
- A legend key matches its mark: a dot for a dot, a bar for a bar.
- One number that matters, counted up on its step (`data-count`), reads better than a table.
- Citations: `outline-and-research.md`.

## Screenshots and frames

- No shadow on a screenshot. A frame around a product screen takes the product's own card shadow and radius, not a custom lift.
- Crop a screenshot to what the step is about, at native size, never scaled up.

## Logos

- Logos in a row carry equal weight. Never round, recolour, crop or redraw a vendor's mark.
- Wordmarks from one vendor's set share one height, not one width, so their letters match.
- A logo you don't have yet is a labelled empty tile ("logo to add"), never a drawn imitation.

## Decoration

- A pattern behind the content, such as a star field, keeps every mark off text (`data-clear` on `.stars`).
- No emoji, no placeholder Latin, no filler statistics.

## Photos of people

- Side by side, headshots are cropped alike, or the row looks random. Read each photo's eye line, the point between the eyes and the pupil distance (by eye on a sheet with a 10 px grid, if no face detector is available). Then crop a square in which the pupils are 70 px apart in 300, with the eyes 38% from the top, clamped to the photo. A photo already that tight keeps its full frame.
- Keep each photo's own colours.
- Presenters appear at the same size, in the order the presenters agree.

## The pointer and the zoom in a walkthrough

- Put the pointer's tip just right of the label it clicks, inside the row, never on the word: at a small scale the arrow covers the label and the row below.
- Near a tooltip or the frame's edge, use a smaller pointer (26 px against 32 px elsewhere).
- Centre a zoom on what must be read, then check its longest line in the step's render: keep about 30 px clear of the frame's edge. Moving one zoom's centre 20 px took its longest line from 7 px to about 32 px inside the edge.
- The camera clamps so the scene always fills the frame. Content that spans the scene's width fits only at a mild zoom (three cards across an app fit at 1.27x).
