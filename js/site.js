/* Connects the page to the blocks: scrolling, the home page logos, picking a business, pointer, pause button. */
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
  var pause = document.querySelector(".pause");
  var hub = document.querySelector(".hub"), spot = hub && hub.querySelector(".hub-stage");
  var names = ["land"], pos = 0, goal = 1, inkNow = "";
  sections.forEach(function (s) { names.push(s.dataset.stage); });
  B.warm(names);
  // coming from the home page, where the blocks already built this business
  try {
    var came = JSON.parse(sessionStorage.getItem("khayyam-blocks") || "null"); sessionStorage.removeItem("khayyam-blocks");
    if (came && came.stage === names[1]) { pos = 1; time = came.time; }
  } catch (e) {}

  /* ----- bakery pictures: they stand where the blocks would, and the cake keeps turning ----- */
  var treats = {}, layer = null;
  [].slice.call(document.querySelectorAll("main .treat")).forEach(function (img) {
    var k = img.dataset.treat; if (treats[k]) return;
    if (!layer) { layer = document.createElement("div"); layer.className = "treats"; layer.setAttribute("aria-hidden", "true"); canvas.after(layer); }
    var e = img.cloneNode(); e.alt = ""; e.removeAttribute("class"); layer.appendChild(e);
    treats[k] = { el: e, w: -1 };
  });
  // The film holds the colours in its upper half and the see-through part in its lower half.
  var spin = null;
  function turning() {
    if (!treats.cake || spin || still || (navigator.connection && navigator.connection.saveData)) return;
    var c = document.createElement("canvas"), g = c.getContext("webgl", { premultipliedAlpha: true }), v = document.createElement("video"); if (!g) return;
    spin = { v: v, draw: null }; c.width = c.height = 760; c.dataset.treat = "cake"; c.setAttribute("role", "img"); c.setAttribute("aria-label", treats.cake.el.alt);
    v.muted = v.loop = v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "auto";
    var P = g.createProgram();
    [[g.VERTEX_SHADER, "attribute vec2 p; varying vec2 u; void main(){ u = p * .5 + .5; gl_Position = vec4(p, 0., 1.); }"],
     [g.FRAGMENT_SHADER, "precision mediump float; varying vec2 u; uniform sampler2D t; void main(){ float y = clamp(1. - u.y, .002, .998) * .5; float a = texture2D(t, vec2(u.x, y + .5)).g; a = clamp((a - .012) / .976, 0., 1.); gl_FragColor = vec4(texture2D(t, vec2(u.x, y)).rgb * a, a); }"]
    ].forEach(function (d) { var h = g.createShader(d[0]); g.shaderSource(h, d[1]); g.compileShader(h); g.attachShader(P, h); });
    g.linkProgram(P); g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), g.STATIC_DRAW);
    g.enableVertexAttribArray(0); g.bindAttribLocation(P, 0, "p"); g.vertexAttribPointer(g.getAttribLocation(P, "p"), 2, g.FLOAT, false, 0, 0);
    g.bindTexture(g.TEXTURE_2D, g.createTexture()); [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T].forEach(function (k) { g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE); }); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR);
    g.viewport(0, 0, 760, 760); var last = -1;
    spin.draw = function () {
      if (v.readyState < 2 || v.currentTime === last) return; last = v.currentTime;
      g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, v); g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      if (!c.parentNode) { c.style.cssText = treats.cake.el.style.cssText; treats.cake.el.replaceWith(c); treats.cake.el = c; }
    };
  }

  var pace = 0;
  function serve(a, b, t) {
    if (!spin) turning();
    if (spin) {
      var on = !still && !document.hidden && (a === "cake" && t < 0.6 || b === "cake" && t > 0.3);
      if (on && !spin.v.src) spin.v.src = "images/bakery/cake-turning.mp4"; // fetched only when the cake is about to show
      if (on && spin.v.paused) { var go = spin.v.play(); if (go) go.catch(function () {}); } else if (!on && !spin.v.paused) spin.v.pause();
      if (on) { spin.v.playbackRate = 1 + Math.min(2, pace * 2); spin.draw(); } // scrolling turns the cake faster
    }
    for (var k in treats) {
      var T = treats[k], big = seen && !still ? 52 / seen[2] : 1, w = (a === k ? 1 - t : 0) + (b === k ? t : 0), v = Math.max(0, Math.min(1, (w - 0.42) / 0.45)); v = v * v * (3 - 2 * v);
      var x = still ? 0 : ptr[0] * -8, y = (1 - v) * 90 * (b === k ? 1 : -0.6) + (still ? 0 : ptr[1] * 6);
      if (seen && wide.matches) x += (big - 1) * innerWidth * 0.1;
      if (v === 0 && T.w === 0) continue;
      T.w = v; T.el.style.opacity = v; T.el.style.transform = "translate(-50%, -50%) translate(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px) scale(" + ((0.86 + 0.14 * v) * big).toFixed(4) + ")";
    }
  }

  /* ----- the names standing on the sectors scene ----- */
  var tags = null;
  function label() {
    var l = B.spots; if (!l && !tags) return;
    if (!tags) { tags = document.createElement("div"); tags.className = "tags"; tags.setAttribute("aria-hidden", "true"); l.forEach(function (p) { var b = document.createElement("b"); b.textContent = p.name; tags.appendChild(b); }); canvas.after(tags); }
    tags.style.opacity = l ? Math.max(0, Math.min(1, (l[0].k - 0.8) * 5)) : 0;
    if (l) tags.hidden = l.length > 8 && !wide.matches; // no room for more names on a phone: they are in the list below
    if (l) l.forEach(function (p, i) { tags.children[i].style.transform = "translate(" + p.x.toFixed(1) + "px, " + p.y.toFixed(1) + "px) translate(-50%, " + (p.up ? "-100%" : "25%") + ")"; });
  }

  /* ----- scrolling pages: position runs 1, 2, 3 ... one step per section ----- */
  function scrollGoal() {
    var h = innerHeight, g = 1;
    for (var i = 1; i < sections.length; i++) {
      var k = (h * 0.95 - sections[i].getBoundingClientRect().top) / (h * 0.85);
      g += k < 0 ? 0 : k > 1 ? 1 : k;
    }
    return g;
  }

  // Company pages: the camera follows the page itself, so it keeps turning between the sections as well.
  var path = document.body.classList.contains("company") && KhayyamBlocks.paths[(names[names.length - 1].match(/^logo-(.+)-end$/) || [])[1]], way = 1, start = pos === 1 ? 1 : 0, veil = null;
  var even = path && path.length !== names.length; // the path runs over the whole page instead of one step per section
  if (path) { document.body.style.setProperty("--page", "var(" + KhayyamBlocks.stages[names[1]].bg + ")"); veil = document.createElement("div"); veil.className = "veil"; canvas.after(veil); }
  var seen = null; // the view last drawn
  // the view at this point of the page; a visitor from the home page starts at the view the home page ended with
  function camera(dt) {
    var v = KhayyamBlocks.along(path, way), s = KhayyamBlocks.stages[names[1]].view;
    start = still ? 0 : Math.max(0, start - dt / 1.6); var k = start * start * (3 - 2 * start);
    // close up, the buildings fade out behind the words
    var o = Math.max(0, Math.min(1, (49 - v[2]) / 11)); if (names[1] !== "city" && names[1] !== "flour") o = 0;
    if (veil._o !== o) { veil._o = o; veil.style.opacity = o; }
    return seen = k ? v.map(function (x, i) { return x + (s[i] - x) * k; }) : v;
  }
  function wayGoal() {
    if (even) { var f = sections[0].getBoundingClientRect().top, l = sections[sections.length - 1].getBoundingClientRect().top - f; return 1 + (path.length - 2) * Math.max(0, Math.min(1, -f / l)); }
    var tops = sections.map(function (s) { return s.getBoundingClientRect().top; }), i = 0;
    while (i < tops.length - 2 && tops[i + 1] <= 0) i++;
    return 1 + i + Math.max(0, Math.min(1, -tops[i] / (tops[i + 1] - tops[i])));
  }

  /* ----- one shape rebuilds straight into the next (home page logos, picker page) ----- */
  var from = "land", to = names[1], run = 0, want = to;
  function rebuild(dt, secs) {
    if (still) { from = to = want; run = 1; return; }
    if (run >= 1 && to !== want) { from = to; to = want; run = 0; }
    else if (run <= 0 && from !== want) to = want;
    var dir = to === want ? 1 : from === want ? -1 : run > 0.5 ? 1 : -1;
    run = Math.max(0, Math.min(1, run + dir * dt / secs * (to === want || from === want ? 1 : 2.4)));
  }
  function settled(name) { return (run >= 1 && to === name) || (run <= 0 && from === name); }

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
    want = stage;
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
    pick(location.hash.slice(1));
    to = want;
  }

  /* ----- home page: pointing at a company puts its picture behind the logo, a click builds its business ----- */
  var leaving = null, went = false, tagline = hub && hub.querySelector(".line"), said = tagline && tagline.textContent;
  if (hub) {
    var links = [].slice.call(hub.querySelectorAll("[data-hub]"));
    var point = function (a) {
      if (leaving) return;
      want = a ? "logo-" + a.dataset.hub : "logo"; dirty = true;
      links.forEach(function (l) { l.classList.toggle("dim", !!a && l !== a); });
      tagline.textContent = a ? a.dataset.line : said;
    };
    B.warm(links.map(function (a) { return "logo-" + a.dataset.hub; }));
    links.forEach(function (a) {
      a.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") point(a); });
      a.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") point(null); });
      a.addEventListener("focus", function () { if (a.matches(":focus-visible")) point(a); });
      a.addEventListener("blur", function () { point(null); });
      a.addEventListener("click", function (e) {
        if (went || still || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault(); if (leaving) return;
        leaving = a; want = a.dataset.to; pushAim = 0; hub.classList.add("leaving"); ink(want);
        if (pos > 1) { pos = 1; }
      });
    });
    // a click on the big logo scatters its blocks, then they build it again
    spot.addEventListener("click", function () { if (!leaving && !still && pos === 1 && settled("logo")) want = "land"; });
    addEventListener("pageshow", function (e) { // back button: put the home page together again
      if (!e.persisted) return;
      leaving = null; went = false; hub.classList.remove("leaving"); point(null); from = to = want = "logo"; run = 1;
    });
    from = to = want = "logo"; run = 1;
  }

  function ink(stage) {
    if (stage !== inkNow) { inkNow = stage; root.dataset.on = stage; }
  }

  // is a plain section (one without a picture behind it) filling the whole screen?
  var plain = [].slice.call(document.querySelectorAll("main > section:not([data-stage]):not(.gallery):not(.flow), .flow > .box")), top = document.querySelector("header"), over = false, tick = 0;
  function covered() {
    if (plain.length && tick++ % 12 === 0) over = plain.some(function (s) { var r = s.getBoundingClientRect(), h = top.getBoundingClientRect().bottom; return r.height && !(s.classList.contains("box") && wide.matches) && r.top <= h + 1 && r.bottom >= innerHeight; });
    return over;
  }

  var hubShift = [0, 0], hubZoom = 1;
  function layout() {
    B.shift = wide.matches ? [0.42, 0] : [0, 0.36];
    B.zoom = wide.matches ? 1.5 : 1.05;
    if (document.body.classList.contains("contact")) { B.zoom *= wide.matches ? 1.3 : 1.7; if (!wide.matches) B.shift = [0, 0.6]; } // the details matter more here
    if (spot) { // the big logo stands exactly where the page leaves room for it
      var r = spot.getBoundingClientRect(), H = canvas.clientHeight || innerHeight, W = innerWidth, y = r.top + scrollY;
      var unit = Math.min(r.height / 22, r.width / 43);
      hubZoom = H / unit * Math.min(W / H, 1.7) / 47;
      hubShift = [(r.left + r.width / 2) / W * 2 - 1, 1 - (y + r.height / 2) / H * 2];
    }
    B.resize(); dirty = true;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (now - last) / 1000 || 0), raw = now - last; last = now;
    var a, b, t, moving, c = 0; // c: how far the camera is on the home page's opening screen
    if (hub) {
      goal = scrollGoal();
      if (pos >= 0.8 || still) hub.classList.add("open");
      if (goal > 1.02 && !leaving && want !== "logo") point(null);
    }
    if (leaving || (hub && pos === 1 && (goal <= 1.02 || !settled("logo")) && !(want === "logo" && settled("logo")))) {
      if (want === "land" && to === "land" && run > 0.6) want = "logo";
      rebuild(dt, leaving ? 1.5 : 0.95);
      a = from; b = to; t = run; moving = !settled(want); c = 1;
      if (leaving && b === want) { var q = Math.min(1, run * 1.3); c = 1 - q * q * (3 - 2 * q); }
      if (leaving && !went && settled(want)) {
        try { sessionStorage.setItem("khayyam-blocks", JSON.stringify({ stage: want, time: time })); } catch (e) {}
        went = true; leaving.click();
      }
    } else if (picker) {
      rebuild(dt, 1.7);
      a = from; b = to; t = run; moving = !settled(want);
    } else {
      goal = scrollGoal();
      if (still) { goal = Math.round(goal); if (pos !== goal) dirty = true; pos = goal; }
      else if (pos < 1 && goal <= 1) pos = Math.min(1, pos + dt / 2.3); // opening: the logo gets built once
      else pos += (goal - pos) * (1 - Math.exp(-dt * 7));
      if (Math.abs(goal - pos) < 0.0005) pos = goal;
      var i = Math.min(names.length - 2, Math.floor(pos)); t = pos - i;
      a = names[i]; b = names[i + 1]; moving = pos !== goal;
      ink(names[Math.max(1, Math.round(pos))]);
      if (hub) c = Math.max(0, Math.min(1, 2 - pos));
      if (path) { var g = wayGoal(), was = way; way = still ? (even ? (pos > names.length - 1.5 ? path.length - 1 : 1) : pos) : pos < 1 ? pos : way + (g - way) * (1 - Math.exp(-dt * 7)); pace += (Math.abs(way - was) / Math.max(dt, 0.008) - pace) * 0.1; if (Math.abs(g - way) > 0.0005) moving = true; }
      // headings widen as their section is built
      sections.forEach(function (s, n) {
        // words fade out as they leave, so they never run under the menu
        var gone = Math.max(0, Math.min(1, (pos - n - 1) * 2.6)), box = s.firstElementChild;
        if (s.classList.contains("flow")) gone = 0; // these scroll away under the menu
        if (s._gone !== gone) { s._gone = gone; box.style.opacity = 1 - gone; }
        var h = s.querySelector("[data-stretch]"); if (!h) return;
        var w = still ? 1 : Math.max(0, 1 - Math.abs(pos - (n + 1)) * 1.4), v = Math.round(112 + 13 * w * w * (3 - 2 * w));
        if (h._w !== v) { h._w = v; h.style.fontStretch = v + "%"; }
      });
    }
    if (still && !dirty && !moving) return;
    if (!still) time += dt;
    ptr[0] += (aim[0] - ptr[0]) * 0.08; ptr[1] += (aim[1] - ptr[1]) * 0.08; push += (pushAim - push) * 0.08;
    if (!still && covered()) return; // nothing of the picture shows
    var sx = B.shift, sz = B.zoom;
    if (c) { B.shift = [sx[0] + (hubShift[0] - sx[0]) * c, sx[1] + (hubShift[1] - sx[1]) * c]; B.zoom = sz + (hubZoom - sz) * c; }
    // on a phone the last section can be taller than the screen: then its picture scrolls away with the page
    if (!wide.matches && !hub && sections.length) { var tall = -sections[sections.length - 1].getBoundingClientRect().top; if (tall > 0) B.shift = [B.shift[0], B.shift[1] + 2 * tall / innerHeight]; }
    B.draw(a, b, t, { view: path && camera(dt), time: time, ptr: still ? [0, 0] : ptr, raw: aim, push: still ? 0 : push, still: still });
    if (layer) serve(a, b, Math.max(0, Math.min(1, t)));
    label();
    B.shift = sx; B.zoom = sz; dirty = false;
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
  if (spot && window.ResizeObserver) { // the space for the logo changes when the font arrives and when the menu closes up
    var watch = new ResizeObserver(layout); watch.observe(spot); watch.observe(document.body);
  }

  // company logos lean towards the pointer
  [].slice.call(document.querySelectorAll(".hub a[data-hub], .others a")).forEach(function (a) {
    a.addEventListener("pointermove", function (e) {
      if (still || e.pointerType !== "mouse") return;
      var r = a.getBoundingClientRect();
      a.style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 26 + "deg");
      a.style.setProperty("--rx", (0.5 - (e.clientY - r.top) / r.height) * 26 + "deg");
    });
    a.addEventListener("pointerleave", function () { a.style.removeProperty("--rx"); a.style.removeProperty("--ry"); });
  });

  function setStill(v) {
    still = v; dirty = true;
    if (pause) { pause.textContent = v ? "Play motion" : "Pause motion"; }
  }
  if (pause) { pause.hidden = false; pause.addEventListener("click", function () { setStill(!still); }); }
  calm.addEventListener("change", function () { setStill(calm.matches); });
  setStill(still);
  layout();
  if (document.fonts) document.fonts.ready.then(layout);
  if (scrollY > innerHeight * 0.5) pos = scrollGoal();
  requestAnimationFrame(frame);
})();
