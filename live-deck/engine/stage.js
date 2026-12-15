// SPDX-License-Identifier: Apache-2.0
/* Stage: a live 1920x1080 deck for Edge or Chrome, opened from a folder.
 *
 * A slide is <section class="slide" id="..." data-steps="N">. Each step is a DOM
 * state: the slide carries data-step="k", and [data-at]/[data-until]/[data-only]
 * decide which elements show. Every step change runs inside
 * document.startViewTransition, so elements sharing a name (data-morph) move and
 * resize between steps and slides, like Keynote's Magic Move. Elements marked
 * data-enter rise in (or fade out) on their own. Steps listed in data-plain skip
 * the view transition so live CSS transitions (camera moves, state cross-fades)
 * play at full resolution.
 *
 * Keys: Space, Right, Down, PageDown, Enter, N = next; Left, Up, PageUp,
 * Backspace, P = previous; Home / End; a number then Enter = go to that slide;
 * F = full screen; B or . = black screen; S = presenter window.
 * ?static renders a state with no motion (thumbnails, captures).
 *
 * data-loop="5:4600 6:3400 7:3000" on a slide plays those steps by itself,
 * each for its time in ms, and starts again, for as long as the slide is on
 * screen. The loop is one press: Next leaves it, Previous goes to the step
 * before it, and arriving at it starts it at its first step. ?static and
 * ?noloop (the captures' live page) never play it: there its steps go by hand.
 */
(function () {
  "use strict";

  const W = 1920;
  const H = 1080;
  const params = new URLSearchParams(location.search);
  const STATIC = params.has("static");
  const PRESENTER = params.has("presenter");
  const LOOPS = !STATIC && !params.has("noloop");
  // Windows "Animation effects" off asks for reduced motion, which turns every
  // morph into a cut; ?motion keeps the morphs anyway (the presenter window warns).
  const FORCE_MOTION = params.has("motion");
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const stage = document.querySelector(".stage");
  const slides = Array.from(document.querySelectorAll(".stage > .slide"));
  let cur = -1;
  let step = 0;
  let running = null;
  let typed = "";
  let presenter = null;

  if (STATIC) root.classList.add("static");

  // Anything a script builds (deck.js) is in the page before this file runs:
  // the names, steps and media below are read from the page as it stands.

  // Shared-element names; entering elements get a unique name and a class.
  // vtBase keeps each element's own classes, which the crisp step adds to.
  let auto = 0;
  const vtBase = new WeakMap();
  for (const el of document.querySelectorAll("[data-morph]")) {
    el.style.viewTransitionName = el.dataset.morph;
    vtBase.set(el, (el.dataset.vtClass || "").trim());
  }
  for (const el of document.querySelectorAll("[data-enter]")) {
    if (!el.dataset.morph) el.style.viewTransitionName = "e" + ++auto;
    const cls = [vtBase.get(el) || "", el.dataset.enter || "rise"];
    if (el.dataset.delay) cls.push("d" + el.dataset.delay);
    vtBase.set(el, cls.join(" ").trim());
    el.style.setProperty("--d", el.dataset.delay || "0");
  }
  // Text inside a card that grows into the next slide (data-loose) fades in
  // place instead of riding the card's snapshot; it keeps the card's entrance.
  for (const card of document.querySelectorAll("[data-loose]")) {
    const own = (vtBase.get(card) || "").split(/\s+/).filter((c) => c && c !== "grow" && c !== "chrome");
    for (const el of card.children) {
      if (el.dataset.morph || el.dataset.enter) continue;
      el.style.viewTransitionName = "l" + ++auto;
      vtBase.set(el, [...own, "loose"].join(" "));
    }
  }
  for (const el of document.querySelectorAll("[data-morph],[data-enter],[data-loose] > *")) {
    if (vtBase.get(el)) el.style.viewTransitionClass = vtBase.get(el);
  }

  // Static star field for galaxy grounds (deterministic). data-clear lists
  // boxes ("left,top,right,bottom" in slide px) that stay free of stars, so no
  // dot lands on text; the same seed keeps every other star where it was.
  for (const el of document.querySelectorAll(".stars")) {
    let seed = 7;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const clear = (el.dataset.clear || "").split(/\s+/).filter(Boolean).map((b) => b.split(",").map(Number));
    const hit = (x, y) => clear.some(([l, t, r, b]) => x > l - 16 && x < r + 16 && y > t - 16 && y < b + 16);
    const dots = [];
    for (let tries = 0; dots.length < 140 && tries < 2000; tries++) {
      const a = (0.25 + rnd() * 0.6).toFixed(2);
      const x = Math.round(rnd() * W);
      const y = Math.round(rnd() * H);
      const big = rnd() < 0.15;
      if (!hit(x, y)) dots.push(`${x}px ${y}px 0 ${big ? 1 : 0}px rgba(229,231,235,${a})`);
    }
    el.style.boxShadow = dots.join(",");
  }

  function fit() {
    root.style.setProperty("--fit", String(Math.min(innerWidth / W, innerHeight / H)));
  }
  addEventListener("resize", fit);
  fit();

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const stepsOf = (i) => Math.max(1, Number(slides[i].dataset.steps) || 1);
  const plainSteps = (i) => new Set((slides[i].dataset.plain || "").split(/[\s,]+/).filter(Boolean).map(Number));

  // The loop that step k of slide i belongs to (data-loop), or null.
  function loopOf(i, k) {
    const spec = LOOPS && slides[i] ? (slides[i].dataset.loop || "").trim() : "";
    if (!spec) return null;
    const rows = spec.split(/\s+/).map((r) => r.split(":").map(Number));
    const steps = rows.map((r) => r[0]);
    if (!steps.includes(k)) return null;
    return { steps, first: steps[0], last: steps[steps.length - 1], hold: (n) => rows[steps.indexOf(n)][1] || 3000 };
  }
  // Arriving at any step of a loop starts the loop at its first step.
  const entry = (i, k) => (loopOf(i, k) ? loopOf(i, k).first : k);

  function visibleAt(el, k) {
    if (el.dataset.only != null) return el.dataset.only.split(/[\s,]+/).map(Number).includes(k);
    const at = el.dataset.at != null ? Number(el.dataset.at) : -1;
    const until = el.dataset.until != null ? Number(el.dataset.until) : Infinity;
    return k >= at && k <= until;
  }

  // Apply state (i, k). Returns the elements that just became visible.
  function render(i, k, plain) {
    const s = slides[i];
    const newSlide = i !== cur;
    if (newSlide) slides.forEach((x, j) => x.toggleAttribute("data-off", j !== i));
    const shown = [];
    for (const el of s.querySelectorAll("[data-at],[data-until],[data-only]")) {
      const was = !el.hasAttribute("data-off");
      const on = visibleAt(el, k);
      el.toggleAttribute("data-off", !on);
      if (on && (!was || newSlide)) shown.push(el);
    }
    if (newSlide) shown.push(s);
    s.dataset.step = String(k);
    cur = i;
    step = k;
    root.dataset.slide = s.id;
    root.dataset.step = String(k);
    root.dataset.chrome = s.dataset.chrome || "";
    for (const n of document.querySelectorAll("[data-slide-number]")) n.textContent = String(i + 1);
    if (!STATIC) history.replaceState(null, "", "#" + s.id + "/" + k);
    if (plain && !STATIC) {
      for (const el of shown) {
        if (el === s || !el.matches("[data-enter]")) continue;
        el.classList.remove("just-on");
        void el.offsetWidth;
        el.classList.add("just-on");
      }
    }
    camera(s, k, newSlide || !plain);
    return shown;
  }

  // Camera: a .frame (the window, overflow hidden) holds a .camera holding a
  // scene at its natural size. data-base scales the scene to fit the frame;
  // data-zoom="2:approve:1.7" zooms at step 2 onto [data-v=approve] by 1.7x more.
  // Plain steps animate the move with a CSS transition (sharp at every frame).
  function camera(s, k, instant) {
    for (const cam of s.querySelectorAll(".camera")) {
      const base = Number(cam.dataset.base) || 1;
      const frame = cam.parentElement;
      const rule = (cam.dataset.zoom || "")
        .split(/\s+/)
        .filter(Boolean)
        .map((r) => r.split(":"))
        .find((r) => Number(r[0]) === k);
      let transform = `translate(0px, 0px) scale(${base})`;
      const target = rule && cam.querySelector(`[data-v="${rule[1]}"]`);
      if (target) {
        let x = 0;
        let y = 0;
        for (let n = target; n && n !== cam; n = n.offsetParent) {
          x += n.offsetLeft;
          y += n.offsetTop;
        }
        const z = base * (Number(rule[2]) || 1.6);
        const cx = x + target.offsetWidth / 2;
        const cy = y + target.offsetHeight / 2;
        const tx = clamp(frame.clientWidth / 2 - z * cx, Math.min(0, frame.clientWidth - z * cam.offsetWidth), 0);
        const ty = clamp(frame.clientHeight / 2 - z * cy, Math.min(0, frame.clientHeight - z * cam.offsetHeight), 0);
        transform = `translate(${tx}px, ${ty}px) scale(${z})`;
      }
      if (instant) {
        cam.style.transition = "none";
        cam.style.transform = transform;
        void cam.offsetWidth;
        cam.style.transition = "";
      } else {
        cam.style.transform = transform;
      }
    }
  }

  // Live effects for elements that just appeared: counters, typing, click rings,
  // and media (videos play only on their own slide; GIFs restart on entry).
  let mediaSlide = -1;
  function media() {
    const s = slides[cur];
    for (const v of document.querySelectorAll("video")) {
      const here = s.contains(v) && !v.closest("[data-off]");
      if (!here) {
        if (!v.paused) v.pause();
        continue;
      }
      if (STATIC) continue;
      if (mediaSlide !== cur) {
        try {
          v.currentTime = 0;
        } catch {}
      }
      if (v.hasAttribute("data-autoplay") && v.paused) v.play().catch(() => {});
    }
    if (mediaSlide !== cur && !STATIC) {
      for (const img of s.querySelectorAll("img[data-restart]")) {
        const src = (img.getAttribute("src") || "").split("?")[0];
        if (src) img.setAttribute("src", src + "?r=" + Date.now());
      }
    }
    mediaSlide = cur;
  }

  function effects(shown) {
    media();
    const within = (sel) => [...new Set(shown.flatMap((el) => [...(el.matches(sel) ? [el] : []), ...el.querySelectorAll(sel)]))];
    for (const el of within("[data-count]")) {
      if (!visibleAt(el, step) || el.closest("[data-off]")) continue;
      count(el);
    }
    for (const el of within("[data-type]")) {
      if (el.closest("[data-off]")) continue;
      type(el);
    }
    // data-ring="2:approve:860": at step 2, ring [data-v=approve] after 860 ms.
    const s = slides[cur];
    for (const el of s.querySelectorAll("[data-ring]")) {
      for (const rule of el.dataset.ring.split(/\s+/)) {
        const [k, name, delay] = rule.split(":");
        const target = name ? el.querySelector(`[data-v="${name}"]`) : el;
        if (Number(k) !== step || !target) continue;
        const at = cur;
        // Skip the ring if the deck has moved on: two quick presses never ring the old target.
        setTimeout(() => {
          if (cur === at && step === Number(k)) ring(target);
        }, Number(delay) || 0);
      }
    }
  }

  // data-count="0.995" data-from="1.29" data-decimals="3": counts from -> to.
  function count(el) {
    const to = Number(el.dataset.count);
    const from = Number(el.dataset.from) || 0;
    const dec = Number(el.dataset.decimals) || 0;
    const fmt = new Intl.NumberFormat("en-US", { minimumFractionDigits: dec, maximumFractionDigits: dec });
    if (STATIC) {
      el.textContent = fmt.format(to);
      return;
    }
    const t0 = performance.now();
    const dur = Number(el.dataset.dur) || 1400;
    const tick = (t) => {
      const p = Math.min(1, (t - t0) / dur);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt.format(from + (to - from) * e);
      if (p < 1) requestAnimationFrame(tick);
    };
    el.textContent = fmt.format(from);
    requestAnimationFrame(tick);
  }

  function type(el) {
    const node = el.dataset.typeTarget ? el.querySelector(el.dataset.typeTarget) : el;
    if (!node) return;
    if (node.dataset.full == null) node.dataset.full = node.textContent;
    const full = node.dataset.full;
    if (STATIC) {
      node.textContent = full;
      return;
    }
    const cps = Number(el.dataset.type) || 30;
    const t0 = performance.now() + (Number(el.dataset.typeDelay) || 0);
    node.textContent = "";
    const tick = (t) => {
      const n = Math.max(0, Math.min(full.length, Math.floor(((t - t0) / 1000) * cps)));
      node.textContent = full.slice(0, n);
      if (n < full.length) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // One 200 ms ring in the accent at 40% opacity: a click the room can see.
  function ring(el) {
    if (STATIC) return;
    const r = el.getBoundingClientRect();
    const sr = stage.getBoundingClientRect();
    const f = sr.width / W;
    const d = document.createElement("div");
    d.className = "click-ring";
    const size = 72;
    d.style.left = (r.left - sr.left) / f + r.width / f / 2 - size / 2 + "px";
    d.style.top = (r.top - sr.top) / f + r.height / f / 2 - size / 2 + "px";
    stage.appendChild(d);
    d.animate(
      [
        { transform: "scale(0.4)", opacity: 0.4 },
        { transform: "scale(1)", opacity: 0 },
      ],
      { duration: 200, easing: "ease-out" },
    ).finished.then(() => d.remove());
    // In an app walkthrough, the drawn pointer presses as the ring shows.
    el.closest(".camera")
      ?.querySelector(".wt-pointer")
      ?.animate([{ scale: "1" }, { scale: "0.84" }, { scale: "1" }], { duration: 180, easing: "ease-out" });
  }

  // A slide's loop runs on a timer: after this step's hold, the loop's next step
  // as a plain step, round and round. Any other move cancels the timer.
  let loopTimer = 0;
  function loop() {
    clearTimeout(loopTimer);
    const lp = loopOf(cur, step);
    if (!lp) return;
    const at = cur;
    const k = step;
    loopTimer = setTimeout(() => {
      if (cur === at && step === k) go(at, lp.steps[(lp.steps.indexOf(k) + 1) % lp.steps.length], { loop: true });
    }, lp.hold(k));
  }

  function go(i, k, opt = {}) {
    i = clamp(i, 0, slides.length - 1);
    k = clamp(k, 0, stepsOf(i) - 1);
    if (i === cur && k === step && !opt.force) return null;
    clearTimeout(loopTimer);
    if (running) running.skipTransition();
    const forward = i > cur || (i === cur && k > step);
    const plainSet = i === cur ? plainSteps(i) : new Set();
    const plain =
      STATIC ||
      opt.instant ||
      opt.loop ||
      cur < 0 ||
      !document.startViewTransition ||
      (reduce.matches && !FORCE_MOTION) ||
      (i === cur && (forward ? plainSet.has(k) : plainSet.has(step)));
    if (plain) {
      effects(render(i, k, true));
      if (!opt.loop) tell(); // the presenter window stays on the loop as it began
      loop();
      return null;
    }
    // Sizes of crisp morphs before the change; after it, each keeps the larger snapshot.
    const before = {};
    for (const el of document.querySelectorAll("[data-crisp]")) {
      el.style.viewTransitionClass = vtBase.get(el) || "none";
      if (!el.closest("[data-off]")) {
        before[el.dataset.morph] = { w: el.getBoundingClientRect().width, c: getComputedStyle(el).color };
      }
    }
    let shown = [];
    const update = () => {
      shown = render(i, k, false);
      for (const el of document.querySelectorAll("[data-crisp]")) {
        if (el.closest("[data-off]")) continue;
        const was = before[el.dataset.morph];
        const base = vtBase.get(el) || "";
        if (was == null) {
          el.style.viewTransitionClass = base || "none";
          continue;
        }
        if (was.c !== getComputedStyle(el).color) {
          el.style.viewTransitionClass = base || "none";
          continue;
        }
        const keep = was.w > el.getBoundingClientRect().width + 0.5 ? "keep-old" : "keep-new";
        el.style.viewTransitionClass = (base + " " + keep).trim();
      }
    };
    let t;
    try {
      const types = [forward ? "forward" : "back", i === cur ? "step" : "slide", "from-" + slides[cur].id, "to-" + slides[i].id];
      t = document.startViewTransition({ update, types });
    } catch {
      t = document.startViewTransition(update);
    }
    running = t;
    t.updateCallbackDone.then(() => {
      effects(shown);
      tell();
      loop();
    });
    t.finished.finally(() => {
      if (running === t) running = null;
    });
    return t;
  }

  // A loop counts as one step: Next goes on from its last step, Previous back
  // from its first.
  function next() {
    const lp = loopOf(cur, step);
    const k = lp ? lp.last : step;
    if (k < stepsOf(cur) - 1) return go(cur, entry(cur, k + 1));
    if (cur < slides.length - 1) return go(cur + 1, entry(cur + 1, 0));
    return null;
  }
  function prev() {
    const lp = loopOf(cur, step);
    const k = lp ? lp.first : step;
    if (k > 0) return go(cur, entry(cur, k - 1));
    if (cur > 0) return go(cur - 1, entry(cur - 1, stepsOf(cur - 1) - 1));
    return null;
  }

  function fromHash() {
    const [id, k] = decodeURIComponent(location.hash.slice(1)).split("/");
    const i = slides.findIndex((s) => s.id === id);
    return i < 0 ? { i: 0, k: 0 } : { i, k: Number(k) || 0 };
  }

  // Presenter window: notes, timer, this step and the next one, in a second window.
  function notesFor(i, k) {
    const aside = slides[i].querySelector("aside.notes");
    if (!aside) return "";
    // In a loop, every step's line is current: the loop plays them all.
    const lp = loopOf(i, k);
    const box = aside.cloneNode(true);
    for (const p of box.querySelectorAll("[data-step]")) {
      const n = Number(p.dataset.step);
      if (lp ? lp.steps.includes(n) : n === k) p.classList.add("now");
    }
    return box.innerHTML;
  }
  function nextOf(i, k) {
    const lp = loopOf(i, k);
    if (lp) k = lp.last;
    if (k < stepsOf(i) - 1) return { id: slides[i].id, k: entry(i, k + 1) };
    if (i < slides.length - 1) return { id: slides[i + 1].id, k: entry(i + 1, 0) };
    return null;
  }
  function tell() {
    if (!presenter || presenter.closed) return;
    presenter.postMessage(
      {
        type: "stage-state",
        id: slides[cur].id,
        step,
        steps: stepsOf(cur),
        index: cur,
        total: slides.length,
        title: slides[cur].dataset.title || slides[cur].id,
        notes: notesFor(cur, step),
        next: nextOf(cur, step),
        motionOff: reduce.matches && !FORCE_MOTION,
      },
      "*",
    );
  }
  function openPresenter() {
    const url = location.href.split("#")[0].split("?")[0] + "?presenter";
    presenter = window.open(url, "stage-presenter", "width=1400,height=900");
    setTimeout(tell, 600);
  }

  // Commands come only from the presenter window. A deck that has reloaded has
  // lost its reference to that window, so it adopts the first window that sends
  // it a command; while a presenter is open, any other sender is ignored.
  addEventListener("message", (e) => {
    const m = e.data || {};
    if (m.type !== "stage-cmd" || !e.source || e.source === window) return;
    if (presenter && !presenter.closed && e.source !== presenter) return;
    presenter = e.source;
    if (m.cmd === "next") next();
    else if (m.cmd === "prev") prev();
    else if (m.cmd === "hello") tell();
    else if (m.cmd === "go") go(m.i, m.k);
  });

  function blackout() {
    root.classList.toggle("blackout");
  }

  function onKey(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const k = e.key;
    if (/^[0-9]$/.test(k)) {
      typed += k;
      return;
    }
    if (k === "Enter" && typed) {
      go(Number(typed) - 1, 0);
      typed = "";
      e.preventDefault();
      return;
    }
    typed = "";
    if ([" ", "ArrowRight", "ArrowDown", "PageDown", "Enter", "n", "N"].includes(k)) {
      e.preventDefault();
      next();
    } else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace", "p", "P"].includes(k)) {
      e.preventDefault();
      prev();
    } else if (k === "Home") go(0, 0);
    else if (k === "End") go(slides.length - 1, stepsOf(slides.length - 1) - 1);
    else if (k === "f" || k === "F") {
      if (document.fullscreenElement) document.exitFullscreen();
      else root.requestFullscreen();
    } else if (k === "b" || k === "B" || k === ".") blackout();
    else if (k === "s" || k === "S") openPresenter();
  }

  if (PRESENTER) {
    window.STAGE_PRESENTER = true;
    return; // presenter.js takes over this window
  }

  if (STATIC) {
    addEventListener("hashchange", () => {
      const p = fromHash();
      go(p.i, p.k, { instant: true });
    });
  } else {
    addEventListener("keydown", onKey);
    stage.addEventListener("click", (e) => {
      if (e.button === 0) next();
    });
    stage.addEventListener("contextmenu", (e) => {
      e.preventDefault();
      prev();
    });
  }

  const start = fromHash();
  document.fonts.ready.then(() => {
    go(start.i, start.k, { instant: true, force: true });
    root.classList.add("ready");
  });

  // For captures and the presenter window.
  window.stage = {
    go,
    next,
    prev,
    get state() {
      return { index: cur, id: slides[cur] && slides[cur].id, step, steps: cur >= 0 ? stepsOf(cur) : 0 };
    },
    list: () => slides.map((s, i) => ({ index: i, id: s.id, steps: stepsOf(i), plain: [...plainSteps(i)], loop: s.dataset.loop || "" })),
  };
})();
