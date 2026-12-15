// SPDX-License-Identifier: Apache-2.0
/* Presenter window for Stage: opened with S from the deck. Shows the
 * current step and the next one (the deck itself, rendered with ?static), the
 * speaker notes with this step's line highlighted, a timer and the clock. Keys
 * here drive the deck in the other window. */
(function () {
  "use strict";
  if (!window.STAGE_PRESENTER) return;
  const deck = window.opener;
  const base = location.href.split("#")[0].split("?")[0] + "?static";
  document.documentElement.classList.add("presenter");
  document.body.innerHTML = `
    <div class="pv">
      <header class="pv-bar">
        <span class="pv-pos" id="pv-pos">Waiting for the deck</span>
        <span class="pv-timer" id="pv-timer" title="Click to restart">00:00</span>
        <span class="pv-clock" id="pv-clock"></span>
      </header>
      <p class="pv-warn" id="pv-warn" hidden>This computer's animation effects are off, so the deck cuts instead of morphing. Add ?motion after index.html in the deck's address, or turn them on: on Windows, Settings &gt; Accessibility &gt; Visual effects &gt; Animation effects; on a Mac, turn off System Settings &gt; Accessibility &gt; Display &gt; Reduce motion.</p>
      <section class="pv-now"><div class="pv-label">Now</div><div class="pv-screen"><iframe id="pv-cur" tabindex="-1"></iframe></div></section>
      <section class="pv-next"><div class="pv-label">Next</div><div class="pv-screen"><iframe id="pv-next" tabindex="-1"></iframe></div>
        <div class="pv-notes" id="pv-notes"></div></section>
    </div>`;
  const $ = (id) => document.getElementById(id);
  let t0 = Date.now();
  $("pv-timer").addEventListener("click", () => (t0 = Date.now()));
  setInterval(() => {
    const s = Math.floor((Date.now() - t0) / 1000);
    $("pv-timer").textContent = String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
    $("pv-clock").textContent = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  }, 500);

  function show(frame, id, k) {
    const url = base + "#" + id + "/" + k;
    if (frame.dataset.url !== url) {
      frame.dataset.url = url;
      frame.src = url;
    }
  }

  addEventListener("message", (e) => {
    const m = e.data || {};
    if (m.type !== "stage-state" || e.source !== deck) return;
    $("pv-warn").hidden = !m.motionOff;
    $("pv-pos").textContent = `Slide ${m.index + 1} of ${m.total}  ·  step ${m.step + 1} of ${m.steps}  ·  ${m.title}`;
    show($("pv-cur"), m.id, m.step);
    if (m.next) show($("pv-next"), m.next.id, m.next.k);
    $("pv-notes").innerHTML = m.notes || "<p class='pv-empty'>No notes for this slide.</p>";
    const now = $("pv-notes").querySelector(".now");
    if (now) now.scrollIntoView({ block: "center" });
  });

  addEventListener("keydown", (e) => {
    const k = e.key;
    const send = (cmd) => deck && !deck.closed && deck.postMessage({ type: "stage-cmd", cmd }, "*");
    if ([" ", "ArrowRight", "ArrowDown", "PageDown", "Enter", "n", "N"].includes(k)) {
      e.preventDefault();
      send("next");
    } else if (["ArrowLeft", "ArrowUp", "PageUp", "Backspace", "p", "P"].includes(k)) {
      e.preventDefault();
      send("prev");
    }
  });

  function fitFrames() {
    for (const f of document.querySelectorAll(".pv-screen")) {
      f.style.setProperty("--s", String(f.clientWidth / 1920));
    }
  }
  addEventListener("resize", fitFrames);
  fitFrames();
  if (deck) deck.postMessage({ type: "stage-cmd", cmd: "hello" }, "*");
})();
