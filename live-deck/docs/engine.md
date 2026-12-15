# The engine: Stage

Everything here was read from `engine/stage.js` and `engine/stage.css`, and the starter deck (`starter/`) uses most of it. When this page and the code disagree, the code wins: fix this page.

## Contents

- Files and load order
- Slides, steps and notes
- Morphs and entrances
- Plain steps
- The camera, the pointer and click rings
- Counters, typing and connector lines
- Media
- Slides that play by themselves
- Star fields, chrome and the slide number
- The cover's iris
- Keys, clicks and URL options
- The presenter window
- `window.stage`, for tools
- Changing the engine

## Files and load order

```html
<head>
  <link rel="stylesheet" href="stage.css" />   <!-- the engine's rules -->
  <link rel="stylesheet" href="theme.css" />   <!-- the look: fonts, the --deck-* colours and timings -->
  <link rel="stylesheet" href="deck.css" />    <!-- the talk's layout: shared pieces, then one block per slide -->
</head>
<body>
  <main class="stage"> <section class="slide" ...> ... </section> ... </main>
  <script src="deck.js"></script>       <!-- builds markup from the talk's data -->
  <script src="stage.js"></script>      <!-- reads the page as it stands, so it runs after deck.js -->
  <script src="presenter.js"></script>  <!-- the presenter window -->
</body>
```

The stage is 1920 x 1080 and scales to fit the window, letterboxed. Design every slide in those pixels.

`stage.css` reads these variables from `theme.css`, each with a neutral fallback:

- colours: `--deck-text`, `--deck-heading`, `--deck-muted`, `--deck-bg`, `--deck-accent` (click rings, the presenter's highlights), `--deck-edge` (frame borders);
- the font: `--deck-font` (the theme may also name `--deck-font-display` and `--deck-font-label`, which `check-open` loads too);
- timings: `--deck-ease`, `--deck-move` (a morph, 760 ms), `--deck-enter` (an entrance, 640 ms), `--deck-exit` (an element leaving, 240 ms), `--deck-dissolve` (the page's dissolve, 380 ms), `--deck-stagger` (one delay level, 90 ms) and `--deck-rise` (an entrance's travel, 40 px).

The theme loads its fonts with `@font-face` from files inside the deck, each with its licence, so the deck opens offline. `new-talk.mjs` copies a theme in: `themes/plain` (Inter, one accent, neutral greys) or `themes/ify` (the ifylab design system's tokens and fonts).

## Slides, steps and notes

```html
<section class="slide" id="pricing" data-steps="3" data-title="Pricing, step by step">
  <h2 class="h1">Three plans</h2>
  <div data-at="1">Shown from step 1 on</div>
  <div data-until="1">Shown up to step 1, then gone</div>
  <div data-only="2">Shown only at step 2</div>
  <aside class="notes">
    <p data-step="0">What the presenter says on arrival.</p>
    <p data-step="1">What they say at step 1.</p>
    <p data-step="2">And at step 2.</p>
  </aside>
</section>
```

- `id` names the slide in URLs (`index.html#pricing/2`), in the tools' output and in transition types. Use short, stable ids: the tools and the reviewer refer to `pricing/2`.
- `data-steps="N"` is the number of presses the slide takes, steps 0 to N-1 (default 1).
- `data-at="k"` shows an element from step k; `data-until="k"` shows it up to and including step k; both together make a window. `data-only="k j"` shows it at those steps alone (spaces or commas). An element that is off carries `data-off` and is `display: none`, so it takes no space.
- `data-title` is the slide's name in the presenter window.
- Notes: one `<p data-step="k">` per step; the presenter window highlights the current step's line. A `<p>` without `data-step` is a note for the whole slide.

## Morphs and entrances

Every change of step or slide runs inside `document.startViewTransition`, with transition types `forward` or `back`, `step` or `slide`, `from-<old slide id>` and `to-<new slide id>`. Elements with a view-transition name are animated from their old box to their new one; everything else is in the page's own snapshot (`root`), which dissolves in 380 ms.

| Attribute | Effect |
|---|---|
| `data-morph="name"` | The element's view-transition name. Two elements with the same name, on two steps or two slides, move and resize into each other. A name must be unique among the elements shown at one time. |
| `data-enter="rise"` / `"fade"` / `"heading"` | The element enters and leaves on its own instead of riding the page's dissolve. `rise`: up 40 px and in over 640 ms. `fade`: in place. `heading`: the old title leaves in 140 ms and the new one arrives at 120 ms, so two titles never print over each other. Without `data-morph`, the element gets an automatic name (`e1`, `e2`, ...). An empty value means `rise`. |
| `data-delay="1"` ... `"5"` | Delays the entrance (and a paired move) by one `--deck-stagger` (90 ms) per level. |
| `data-vt-class="grow"` | On both ends of a pair: a card that grows into a larger ground (an agenda card into its section slide). Both faces fill the moving box and swap in 160 ms. |
| `data-vt-class="chrome"` | Furniture that stays put across slides (a footer, a logo), above the content during transitions. |
| `data-loose` | On a growing card: each child without its own name or entrance gets one (`l1`, `l2`, ...), so the card's text fades in place instead of stretching with the card. |
| `data-crisp` | On a morphing text element: it scales from whichever snapshot is larger, so it stays sharp. It applies only when the text keeps its colour; a title that changes colour cross-fades as usual. |

The entrance classes `d1` to `d5` delay `::view-transition-group(*.dN)` too, so a delayed element's move starts late as well as its fade. How these combine, and the timings that held, are in `motion.md`.

## Plain steps

`data-plain="1 3"` on a slide runs steps 1 and 3 without a view transition: going forward into a listed step, and back out of it. The change happens live in the page, so CSS transitions play at full resolution: a camera move, a pointer glide, a state that fades over another. Elements with `data-enter` that appear on a plain step get the class `just-on`, which `stage.css` animates as a rise; elements without `data-enter` simply appear. Loop steps and the `?static` mode always run plain.

## The camera, the pointer and click rings

```html
<div class="frame wt" data-ring="1:new:640 3:create:640">
  <div class="camera" data-base="1.25" data-zoom="2:dialog:1.6">
    <div class="state" data-s="0"> ... a scene, with targets marked data-v="new" ... </div>
    <div class="state" data-s="1 2"> ... </div>
  </div>
  <div class="wt-pointer"></div>
</div>
```

- `.frame` is the window: `overflow: hidden`, a border in `--deck-edge`. Give it a position and size in `deck.css`.
- `.camera` holds the scene at its natural size. `--scene-w` (CSS, default 760 px) is the width the scene lays out at; `data-base` scales it to fit the frame. A narrower `--scene-w` with a larger `data-base` makes the scene's text bigger in the same frame.
- `data-zoom="k:target:x"` (several, space-separated): at step k, zoom by x more (default 1.6) and centre on `[data-v=target]`. The camera clamps, so the scene always covers the frame: a zoom near an edge centres less than asked.
- `.state` children are the screens of the walkthrough, stacked. Which one shows at which step is the deck's CSS (the starter uses `data-s` and rules per step); they hand over with a 420 ms cross-fade by default. `motion.md` says why to sequence them instead.
- `data-ring="k:target:ms"` on the frame: at step k, after ms, a 72 px ring in the accent shows a click on `[data-v=target]` (or on the frame itself when the target is empty). The ring is skipped if the deck has moved on, so two quick presses never ring the old target.
- `.wt-pointer` is the deck's drawn pointer (the screen grab has none). The deck positions it per step (the starter uses `--p0`, `--p1`, ... and a 620 ms glide); the engine presses it (scale 0.84 over 180 ms) as each ring shows.

## Counters, typing and connector lines

- `data-count="42"`: when its step arrives, the number counts up from `data-from` (default 0) over `data-dur` ms (default 1400), easing out, with `data-decimals` places (default 0), formatted en-US. In `?static` it shows the final value.
- `data-type="30"`: types the element's text at 30 characters a second when it appears, after `data-type-delay` ms; `data-type-target="<selector>"` types a child instead. Use it sparingly: a typed request or prompt reads as fake (show it whole).
- `.links`: an SVG whose `path` children draw themselves (a 900 ms stroke, 120 ms apart) on step 1 of their slide. For another step, copy the rule in `stage.css` into `deck.css` with that step.

## Media

- **Videos** play only while their slide is on screen and pause when it leaves. Entering their slide rewinds them to 0. `data-autoplay` starts one on arrival; without it the presenter clicks it. Give every video `muted playsinline` and a `poster`.
- **GIFs** marked `data-restart` get a new `?r=<time>` address each time their slide is entered, so they start from their first frame. Give the `img` its `width` and `height`, so nothing moves while it loads.
- In `?static` (captures, PDF), videos stay on their poster and GIFs are not restarted.

## Slides that play by themselves

`data-loop="2:2400 3:2400 4:3000"` on a slide plays those steps on a timer, each for its time in ms, and starts again for as long as the slide is on screen. The loop counts as one press: Next leaves it from any of its steps, Previous goes to the step before it, and arriving at it from either side starts it at its first step. Any move cancels the timer, so a press during a hold never races the loop. Loop steps run as plain steps. `?static` and `?noloop` never play loops: there the steps go by hand, which is what the capture tool uses.

## Star fields, chrome and the slide number

- `.stars` draws a fixed field of 140 small dots (a fixed seed, so every render matches). `data-clear="l,t,r,b l,t,r,b"` lists boxes in slide pixels that stay free of stars, plus a 16 px margin, so no dot lands on text.
- `data-chrome="dark"` (any words) on a slide is copied to `<html data-chrome>`, for rules such as a footer that turns light on dark slides or hides on a clip.
- Every element with `data-slide-number` shows the current slide's number.
- The page's `<html>` carries `data-slide` and `data-step` too, and the classes `ready` (after the font loads), `static` and `blackout`. The engine owns these names: never use them for the deck's own classes.

## The cover's iris

Leaving the slide whose id is `cover`, the next slide opens as an iris from a point on it; coming back, it closes onto that point. Set the point in `deck.css` with `--iris-x` and `--iris-y` (percentages of the stage). Named entrances ignore the iris's clip, so on the way out of the cover they wait 420 ms, until it has opened.

## Keys, clicks and URL options

| Input | Action |
|---|---|
| Space, Right, Down, Page Down, Enter, N; a click on the slide | next step |
| Left, Up, Page Up, Backspace, P; a right-click | previous step |
| Home, End | first slide, last slide |
| a number, then Enter | go to that slide |
| F | full screen |
| B or . | black screen, and back |
| S | open the presenter window |

| URL | Effect |
|---|---|
| `#<slide id>/<step>` | open at that step (the address follows the deck as it moves) |
| `?static` | no motion at all: every step renders at rest, counters at their end (captures, PDF) |
| `?noloop` | loops do not play by themselves |
| `?motion` | keep the morphs even when the operating system asks for reduced motion |
| `?presenter` | the presenter view (opened by S) |

## The presenter window

S opens it as a second window. It shows the slide's position and title, the notes with the current step's line highlighted, the current step and the next one, a timer (click it to restart it) and the clock. On a loop it shows every loop line as current and the slide after the loop as next. It warns when the operating system has turned motion off. Its keys drive the deck. It talks to the deck through `postMessage` (`stage-state` from the deck, `stage-cmd` to it). Each side takes messages only from the other window; a deck that has reloaded adopts the presenter window again at its next command.

## `window.stage`, for tools

```js
stage.go(i, k, { instant, force, loop }); // slide index i, step k
stage.next(); stage.prev();
stage.state;  // { index, id, step, steps }
stage.list(); // [{ index, id, steps, plain: [k...], loop: "k:ms ..." }]
```

The tools in `deck/tools/` drive the deck through these and through key presses, never by reaching into its markup, so they work for any talk.

## Changing the engine

The engine's home is `hub/live-deck/engine/`. Each talk owns the copy `new-talk.mjs` made, and `VENDOR.json` in the talk's folder records the hub commit it came from and a hash of each copied file, so a change cannot break an older talk. Make the change for a reason, film every transition it could touch, and log it in `METHOD.md`, so the next talk can take it or leave it.
