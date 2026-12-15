# Motion

Each rule here came from filming a transition and reading the film (`node tools/capture.mjs`, `review.md`). Most are already the engine's defaults; the rest are patterns in the starter's `deck.css` and `deck.js`. When a film looks wrong, look for the rule here before inventing one.

## Contents

- The timings that held
- Exits are quick, entrances wait
- Titles
- Cards that grow into the next slide
- Named elements, their containers and their siblings
- Text that stays sharp, line counts and boxes
- The cover's iris
- Product screens: states, the camera and the pointer
- A control that opens into a section
- A block that replaces another
- Slides that play by themselves
- View-transition selectors
- Reduced motion and screen shares
- What films cannot show

## The timings that held

| Motion | Timing |
|---|---|
| A paired move (a morph) | 760 ms, ease-out (`--deck-move` and `--deck-ease`, from the theme) |
| An entrance (`data-enter="rise"`) | 640 ms, rising 40 px |
| A stagger (`data-delay`) | 90 ms per level, 1 to 5 |
| The page's own dissolve (`root`) | 380 ms; the old page stays opaque underneath, so nothing dims |
| An element leaving without a partner | 240 ms, never delayed |
| A title swap (`data-enter="heading"`) | the old leaves in 140 ms; the new arrives at 120 ms over 360 ms |
| A count-up (`data-count`) | 1400 ms, easing out |
| Bars that grow | 900 ms, starting about 120 ms after the step |
| A camera move on a plain step | 820 ms |
| A walkthrough click | pointer glide 620 ms, ring at 640 ms, next screen from 700 ms (below) |

They held through six review rounds and a fresh-eyes review of every film. Keep them unless a film shows a reason to change one. A theme sets the main ones (`--deck-*` in `theme.css`, listed in `engine.md`); the .ify theme maps them to the ifylab motion tokens.

## Exits are quick, entrances wait

The browser's default fades unpaired elements over the whole move. Before the engine set its own rules, about 38 of 58 films showed the old slide lingering for up to 700 ms behind the new one. So an element without a partner leaves in 240 ms and never waits, and entrance delays apply only to entrances and paired moves. `stage.css` does this with `::view-transition-old(*):only-child` and `::view-transition-new(*):only-child`.

## Titles

- Give titles that change between slides `data-enter="heading"`: the old one is gone before the new one is readable, so two titles never print over each other.
- When a morph flies through a title's position, give the title `data-delay="5"` so it lands after the morph.

## Cards that grow into the next slide

The pattern: an agenda card becomes the ground of its section slide (the starter's agenda and part slides).

- Both ends carry the same `data-morph` and `data-vt-class="grow"`. Both faces fill the moving box (`height: 100%` on the ground) and swap in 160 ms, so the card never overhangs its box mid-flight.
- `data-loose` on the card lets its small text fade in place instead of stretching with the card.
- The title inside the card morphs on its own (`data-morph="part-1-title" data-crisp`) into the section's title, so it stays sharp.
- A card that travels far: delay its loose text (`data-enter="fade" data-delay="5"`), or the text arrives before its card.
- Put the dark fill on a ground element inside the slide (`.section-bg`), not on the slide: the slide itself is not named, so its fill would not move with the card.
- Coming back, the ground shrinks into the card. Check that film too: a card whose text has no partner on the slide before it fades in after it lands.

## Named elements, their containers and their siblings

A named element is lifted out of its container's snapshot and animated as its own group. Two consequences, both found in films of the starter's agenda:

- **A named element and the content around it run on different schedules.** The agenda's cards arrived with the page, under the cover's iris, while the next card, named for its grow, waited as named entrances do after the iris (420 ms): it arrived visibly late. Give the container and the named child the same entrance (`data-enter` on both), so they arrive together, and check the film.
- **Groups paint in document order.** When every card was named, the sibling after the growing card painted over it as it grew. Name only the card that grows; leave its siblings in their container's snapshot, which paints under the card.
- **A named child of a named group needs its own, higher z-index**, or the group's fill hides it in every transition while still renders look fine. (`stage.css` puts `chrome` groups at z-index 10; a named child of the chrome takes 11.)

## Text that stays sharp, line counts and boxes

- `data-crisp` on a morphing title scales it from the larger snapshot, so it never blurs. It works only when the text keeps its colour.
- A morphing title has the same number of lines at both ends: a morph from one line to two jumps. Use a `<br />` in both, or shorten one.
- A named element needs a real box. One at 0 x 0 snapshots as nothing and vanishes in one frame: give it a size and translate its children instead.

## The cover's iris

Leaving the cover, the next slide opens as an iris from the cover's mark; coming back, it closes onto it. Set the centre with `--iris-x` and `--iris-y` so it sits on the mark. Named entrances ignore the iris's clip, so the engine holds them 420 ms; anything named on the slide after the cover arrives then.

## Product screens: states, the camera and the pointer

- **States hand over in sequence.** The old state fades out in 160 ms and the new one fades in after 140 ms. An overlapping cross-fade prints two layouts at once. The exception: two screenshots that are nearly identical can cross-fade. The engine's default is a 420 ms cross-fade; the sequence is a rule per slide in `deck.css`.
- **A walkthrough click takes about a second, in a fixed order.** The pointer glides to the control in 620 ms; the ring shows at 640 ms (the delay in `data-ring`); the next screen fades in from 700 ms over the old one, which stays opaque underneath and goes at about 1060 ms, so the background never shows through. When the same step also moves the camera, the ring still lands on its target: on the ease-out the camera is 99% there at 640 ms.
- **The caption** rises at the start of the step and names where the pointer is going.
- **The press.** As the ring shows, the pointer presses (scale 0.84 over 180 ms). On a screen share a 200 ms ring can fall between frames; the press still reads as a click.
- **A ring belongs to its step.** The engine rings only if the deck is still on the step that scheduled it. Before that rule, two quick presses rang the old target, and leaving within 640 ms drew a quarter disc in the stage's corner.
- **The pointer's first position.** The position for step 0 repeats the first place the pointer shows, or it travels in from the corner on the step the frame arrives.

## A control that opens into a section

To make a button in a product screen open into the next section (the click becomes the transition):

- A transparent hotspot over the control carries the next slide's morph name and `data-vt-class="grow"`.
- It shows only on the last step (`data-only`), so nothing earlier morphs into it.
- A transparent face loses the start: the 160 ms swap leaves the box half clear while it moves fastest, so it seems to appear mid-slide. Make the new face opaque from its first frame, and hold the section's title until the box has passed it.
- Scope a rule for this one move with both transition types, `from-<id>` and `to-<id>`. With `from-` alone, the way back changes too.

## A block that replaces another

When one block gives way to another on the same slide (a method line replaced by its numbers), the outgoing block cross-fades over the incoming one in a view transition. Make that step plain, and give each entering child its own `data-at`: on a plain step only elements whose visibility changes get the entrance, so the children of a container that carries `data-at` appear without their rise.

## Slides that play by themselves

- `data-loop` plays the listed steps as plain steps, so cameras, pointers, rings and captions move exactly as they do by hand.
- Start the first note with "[It plays on its own and loops; Next moves on.]", so the presenter knows not to press through it.
- Put the ring that shows a click near the end of its step's hold, just before the result, not at the start.
- On the wrap, the first state must hand over like the others: give it the same 140 ms delay, or two layouts print at once. `node tools/film-wraps.mjs` films each wrap.
- A GIF already loops when its loop count is 0. Read it with Pillow: `Image.open(f).info["loop"]`.

## View-transition selectors

In view-transition pseudo-element selectors, a name or a class counts as a type selector, `*` counts as nothing, and `:only-child` counts as a class. So `::view-transition-new(*.rise):only-child` counts (0,1,2) and beats `::view-transition-new(*):only-child` (0,1,1); a rule that also names the root's transition type, `html:active-view-transition-type(from-cover)::view-transition-new(*):only-child`, counts (0,2,2) and beats both. None of them touch `root`, whose old and new images are always paired. Work out the specificity before adding a rule, then film it.

## Reduced motion and screen shares

- With the operating system's animation effects off (on Windows: Settings, Accessibility, Visual effects, Animation effects), the browser asks for reduced motion and the engine turns every morph into a cut. Present with `?motion`, and check the presenting computer the day before. The presenter window warns when motion is off.
- A screen share sends fewer frames than the slide draws, so a short effect such as the 200 ms ring can fall between them. Give anything the audience must see a second cue, as the pointer's press backs up the ring.

## What films cannot show

`capture.mjs` pauses every animation and seeks it to fixed times, so films are exact for view transitions and CSS transitions. Click rings and loops run on real-time timers: a film shows a ring at a random frame or not at all. Test their timing live, in the browser, including a quick double press and leaving a slide in the middle of a step.
