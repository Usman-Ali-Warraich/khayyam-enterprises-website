/* Connects the page to the blocks: scrolling, picking a business, pointer, pause button. */
(function () {
  "use strict";
  var root = document.documentElement, canvas = document.getElementById("blocks");
  if (!canvas || !window.KhayyamBlocks) return;
  var B = KhayyamBlocks.create(canvas);
  if (!B) return; // no WebGL: the page keeps its plain coloured sections
  root.classList.add("live");

  var calm = matchMedia("(prefers-reduced-motion: reduce)"), wide = matchMedia("(min-width: 821px)");
  var still = calm.matches, dirty = true, time = 0, last = 0, slow = 0, shown = 0;
  var ptr = [0, 0], aim = [0, 0], push = 0, pushAim = 0;
  var sections = [].slice.call(document.querySelectorAll("[data-stage]"));
  var picker = document.querySelector("[data-picker]");
  var header = document.querySelector("header"), pause = document.querySelector(".pause");
  var names = ["land"], home = !!document.querySelector(".hero"), pos = 0, goal = 1, inkNow = "";
  sections.forEach(function (s) { names.push(s.dataset.stage); });
  B.warm(names);

  /* ----- scrolling pages: position runs 1, 2, 3 ... one step per section ----- */
  function scrollGoal() {
    var h = innerHeight, g = 1;
    for (var i = 1; i < sections.length; i++) {
      var k = (h * 0.95 - sections[i].getBoundingClientRect().top) / (h * 0.85);
      g += k < 0 ? 0 : k > 1 ? 1 : k;
    }
    return g;
  }

  /* ----- picker page: one shape rebuilds straight into the next ----- */
  var from = "land", to = names[1], run = 0, next = null;
  function pick(id, focus) {
    var tabs = [].slice.call(picker.querySelectorAll("[role=tab]"));
    var tab = tabs.filter(function (t) { return t.dataset.id === id; })[0] || tabs[0];
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1;
      document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
    });
    if (focus) tab.focus();
    var stage = document.getElementById(tab.getAttribute("aria-controls")).dataset.stage;
    if (stage !== to || next) next = stage;
    ink(stage); dirty = true;
  }
  if (picker) {
    picker.addEventListener("click", function (e) {
      var t = e.target.closest("[role=tab]"); if (!t) return;
      history.replaceState(null, "", "#" + t.dataset.id); pick(t.dataset.id);
    });
    picker.addEventListener("keydown", function (e) {
      var tabs = [].slice.call(picker.querySelectorAll("[role=tab]")), i = tabs.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (i < 0 || !d) return;
      e.preventDefault(); var t = tabs[(i + d + tabs.length) % tabs.length];
      history.replaceState(null, "", "#" + t.dataset.id); pick(t.dataset.id, true);
    });
    addEventListener("hashchange", function () { pick(location.hash.slice(1)); });
    pick(location.hash.slice(1)); if (next) { to = next; next = null; }
  }

  function ink(stage) { if (stage !== inkNow) { inkNow = stage; root.dataset.on = stage; } }

  function layout() {
    B.shift = wide.matches ? [0.42, 0] : [0, 0.36];
    B.zoom = wide.matches ? 1.5 : 1.05;
    B.resize(); dirty = true;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - last) / 1000 || 0), raw = now - last; last = now;
    var a, b, t, moving;
    if (picker) {
      if (run < 1) run = still ? 1 : Math.min(1, run + dt / (next ? 0.7 : 1.7));
      if (run >= 1 && next) { from = to; to = next; next = null; run = still ? 1 : 0; dirty = true; }
      a = from; b = to; t = run; moving = run < 1;
    } else {
      goal = scrollGoal();
      if (still) { goal = Math.round(goal); if (pos !== goal) dirty = true; pos = goal; }
      else if (pos < 1 && goal <= 1) pos = Math.min(1, pos + dt / 2.3); // opening: the logo gets built once
      else pos += (goal - pos) * (1 - Math.exp(-dt * 7));
      if (Math.abs(goal - pos) < 0.0005) pos = goal;
      var i = Math.min(names.length - 2, Math.floor(pos)); t = pos - i;
      a = names[i]; b = names[i + 1]; moving = pos !== goal;
      ink(names[Math.max(1, Math.round(pos))]);
      // headings widen as their section is built
      sections.forEach(function (s, n) {
        // words fade out as they leave, so they never run under the menu
        var gone = Math.max(0, Math.min(1, (pos - n - 1) * 2.6)), box = s.firstElementChild;
        if (s._gone !== gone) { s._gone = gone; box.style.opacity = 1 - gone; }
        var h = s.querySelector("[data-stretch]"); if (!h) return;
        var w = still ? 1 : Math.max(0, 1 - Math.abs(pos - (n + 1)) * 1.4), v = Math.round(78 + 47 * w * w * (3 - 2 * w));
        if (h._w !== v) { h._w = v; h.style.fontStretch = v + "%"; }
      });
    }
    if (still && !dirty && !moving) return;
    if (!still) time += dt;
    ptr[0] += (aim[0] - ptr[0]) * 0.08; ptr[1] += (aim[1] - ptr[1]) * 0.08; push += (pushAim - push) * 0.08;
    // on the opening screen the logo stands in the middle, above the name
    var c = home && pos < 2 ? Math.min(1, 2 - pos) : 0, sx = B.shift.slice();
    B.shift = [sx[0] * (1 - c), sx[1] + (wide.matches ? 0.3 * c : -0.06 * c)];
    B.draw(a, b, t, { time: time, ptr: still ? [0, 0] : ptr, push: still ? 0 : push, still: still });
    B.shift = sx; dirty = false;
    // drop the resolution on slower devices
    if (++shown > 40 && !still) { slow = raw > 30 ? slow + 1 : Math.max(0, slow - 1); if (slow > 25) { slow = 0; B.lighter(); } }
  }

  addEventListener("pointermove", function (e) {
    aim = [e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2]; pushAim = 1;
  }, { passive: true });
  addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") pushAim = 0; });
  addEventListener("pointercancel", function () { pushAim = 0; });
  document.addEventListener("pointerleave", function () { pushAim = 0; });
  addEventListener("resize", layout); wide.addEventListener("change", layout);

  function setStill(v) {
    still = v; dirty = true;
    if (pause) { pause.textContent = v ? "Play motion" : "Pause motion"; }
  }
  if (pause) { pause.hidden = false; pause.addEventListener("click", function () { setStill(!still); }); }
  calm.addEventListener("change", function () { setStill(calm.matches); });
  setStill(still);
  layout();
  if (scrollY > innerHeight * 0.5) pos = scrollGoal();
  requestAnimationFrame(frame);
})();
