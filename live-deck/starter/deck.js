// SPDX-License-Identifier: Apache-2.0
/* deck.js: this talk's own scripts, run before stage.js.
 *
 * Builders: an element marked data-build="<name>" is filled by build[name] below,
 * so content that repeats (the overview between parts, the presenters) is written
 * once. Everything a builder writes is in the page before stage.js reads it, so
 * builders can use data-morph, data-enter, data-at and the rest.
 *
 * Media slots: a .media whose file fails to load shows its data-placeholder text;
 * a clip that is missing shows its poster as a still, tagged "Clip to come".
 */
(function () {
  "use strict";

  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  // Names appear on the cover (and a people slide, if the talk has one), nowhere else.
  const PRESENTERS = [
    ["Presenter One", "Role, team"],
    ["Presenter Two", "Role, team"],
  ];

  // The parts of the talk: one overview card each, opening into the part's section slide.
  const PARTS = [
    ["Steps", "One press, one change on screen."],
    ["Product screens", "Real screens, a camera, a pointer."],
    ["Media", "Recordings and clips, played in place."],
  ];

  const build = {
    presenters(el) {
      el.innerHTML = PRESENTERS.map(([name, role]) => `<div class="person"><b>${esc(name)}</b><span>${esc(role)}</span></div>`).join("");
    },
    // data-done="N": parts 1 to N are behind us (dimmed). Part N + 1 is next: its
    // card carries the names its section slide uses (part-K, part-K-title), so the
    // card grows into the section ground and its title becomes the section title.
    // data-loose lets the card's other text fade in place instead of stretching.
    // The grid itself carries data-enter (index.html), and the named card and title
    // rise with it: a named element is not in the snapshot of what holds it, so
    // without its own entrance it would arrive apart from the grid. Only the next
    // card is named: the grid's snapshot is taken before the card's, so the rest of
    // the grid fades out under the card as it grows.
    overview(el) {
      const done = Number(el.dataset.done || 0);
      el.innerHTML = PARTS.map(([title, line], i) => {
        const k = i + 1;
        const next = k === done + 1;
        const cls = k <= done ? " done" : next ? " next" : "";
        const card = next ? ` data-morph="part-${k}" data-vt-class="grow" data-loose data-enter="rise"` : "";
        const head = next ? ` data-morph="part-${k}-title" data-crisp data-enter="rise"` : "";
        return `<article class="card${cls}"${card}>
          <span class="eyebrow">Part ${k}${k <= done ? " · done" : ""}</span>
          <h3${head}>${esc(title)}</h3>
          <p>${esc(line)}</p>
        </article>`;
      }).join("");
    },
  };

  for (const el of document.querySelectorAll("[data-build]")) {
    for (const name of el.dataset.build.split(/\s+/)) {
      if (build[name]) build[name](el);
      else console.error(`deck.js: no builder named "${name}"`);
    }
  }

  // Placeholders. A missing clip is marked data-clip (tools/check-clips.mjs reads it):
  // clips are usually kept outside git, and a fresh copy should say what it lacks.
  const still = (video, slot) => {
    const img = new Image();
    img.alt = "";
    img.addEventListener("error", () => slot.classList.add("missing"), { once: true });
    img.src = video.getAttribute("poster");
    video.replaceWith(img);
    slot.classList.add("still");
  };
  for (const el of document.querySelectorAll(".media img, .media video")) {
    const slot = el.closest(".media");
    const mark = () => {
      if (el.tagName === "VIDEO") slot.dataset.clip = el.getAttribute("src");
      if (el.tagName === "VIDEO" && el.getAttribute("poster")) still(el, slot);
      else slot.classList.add("missing");
    };
    el.addEventListener("error", mark, { once: true });
    if (el.tagName === "IMG" && el.complete && !el.naturalWidth && el.getAttribute("src")) mark();
    if (el.tagName === "VIDEO" && (el.error || el.networkState === 3)) mark();
  }
})();
