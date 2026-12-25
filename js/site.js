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

  function serve(a, b, t) {
    if (!spin) turning();
    if (spin) {
      var on = !still && !document.hidden && (a === "cake" && t < 0.6 || b === "cake" && t > 0.3);
      if (on && !spin.v.src) spin.v.src = "images/bakery/cake-turning.mp4"; // fetched only when the cake is about to show
      if (on && spin.v.paused) { var go = spin.v.play(); if (go) go.catch(function () {}); } else if (!on && !spin.v.paused) spin.v.pause();
      if (on) spin.draw();
    }
    for (var k in treats) {
      var T = treats[k], w = (a === k ? 1 - t : 0) + (b === k ? t : 0), v = Math.max(0, Math.min(1, (w - 0.42) / 0.45)); v = v * v * (3 - 2 * v);
      var x = still ? 0 : ptr[0] * -8, y = (1 - v) * 90 * (b === k ? 1 : -0.6) + (still ? 0 : ptr[1] * 6);
      if (v === 0 && T.w === 0) continue;
      T.w = v; T.el.style.opacity = v; T.el.style.transform = "translate(-50%, -50%) translate(" + x.toFixed(1) + "px, " + y.toFixed(1) + "px) scale(" + (0.86 + 0.14 * v).toFixed(4) + ")";
    }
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
  var links = [], turn = 0.95, spinning = 1, grow = 0, hold = -9, dimmed = false, orbit = { cx: 0, cy: 0, x: 0, y: 0 }, ring, ring2;
  if (hub) {
    links = [].slice.call(hub.querySelectorAll("[data-hub]"));
    var point = function (a) {
      if (leaving) return;
      want = a ? "logo-" + a.dataset.hub : "logo"; dirty = true;
      dimmed = !!a;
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
    hub.addEventListener("click", function (e) {
      var r = spot.getBoundingClientRect(), d = Math.abs(e.clientX - r.left - r.width / 2) / (r.height * 0.4);
      if (!e.target.closest("a") && d < 1 && e.clientY < r.top + r.height * 0.66 && !leaving && !still && pos === 1 && settled("logo")) want = "land";
    });
    // a finger on the screen holds the companies still for a moment, so a tap finds its target
    hub.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") hold = time + 3.5; }, { passive: true });
    ring = document.createElementNS("http://www.w3.org/2000/svg", "svg"); ring.setAttribute("class", "ring"); ring.setAttribute("aria-hidden", "true");
    ring.innerHTML = "<ellipse/>"; hub.firstElementChild.prepend(ring); ring2 = ring.cloneNode(true); ring2.setAttribute("class", "ring near"); hub.firstElementChild.appendChild(ring2);
    addEventListener("pageshow", function (e) { // back button: put the home page together again
      if (!e.persisted) return;
      leaving = null; went = false; hub.classList.remove("leaving"); point(null); from = to = want = "logo"; run = 1;
    });
    from = to = want = "logo"; run = 1;
  }

  /* the four companies circle the logo like planets: large in front of it, small as they pass behind */
  function circle(dt) {
    var held = links.filter(function (a) { return a.matches(":hover, :focus-visible"); })[0];
    spinning += ((held || time < hold || still || document.hidden ? 0 : 1) - spinning) * (1 - Math.exp(-dt * 6));
    turn += dt * spinning * 6.2832 / 46;
    grow += ((hub.classList.contains("open") ? 1 : 0) - grow) * (still ? 1 : 1 - Math.exp(-dt * 2.6));
    if (held && !still && held.matches(":focus-visible:not(:hover)")) { // the keyboard brings a company round to the front
      var way = Math.PI / 2 - turn - links.indexOf(held) * Math.PI / 2; turn += Math.atan2(Math.sin(way), Math.cos(way)) * (1 - Math.exp(-dt * 5));
    }
    links.forEach(function (a, i) {
      var th = still ? [3.32, 6.1, 2.12, 1.02][i] : turn + i * Math.PI / 2, x = Math.cos(th) * orbit.x * grow, y = Math.sin(th) * orbit.y * grow, near = (Math.sin(th) + 1) / 2, up = a._up = (a._up || 0) + ((a === held ? 1 : 0) - (a._up || 0)) * (still ? 1 : 1 - Math.exp(-dt * 9));
      var s = (0.56 + 0.44 * near); s += (Math.max(s, 0.92) * 1.08 - s) * up;
      a.style.transform = "translate(-50%, -50%) translate(" + (orbit.cx + x).toFixed(2) + "px, " + (orbit.cy + y).toFixed(2) + "px) scale(" + (s * (0.4 + 0.6 * grow)).toFixed(4) + ")";
      a.style.zIndex = up > 0.05 ? 4 : near > 0.5 ? 3 : 0; a.style.opacity = Math.min(1, grow * 1.4) * (dimmed && a !== held ? 0.35 : 0.78 + 0.22 * Math.max(up, Math.min(1, near * 1.7)));
      a.style.pointerEvents = near < 0.5 && Math.abs(x) < orbit.logo && !up ? "none" : ""; // hidden behind the logo
      a.lastElementChild.style.opacity = Math.max(up, Math.min(1, (near - (wide.matches ? 0.55 : 0.68)) * 6));
    });
    ring.style.opacity = ring2.style.opacity = grow;
  }

  function ink(stage) {
    if (stage !== inkNow) { inkNow = stage; root.dataset.on = stage; }
  }

  var hubShift = [0, 0], hubZoom = 1;
  function layout() {
    B.shift = wide.matches ? [0.42, 0] : [0, 0.36];
    B.zoom = wide.matches ? 1.5 : 1.05;
    if (document.body.classList.contains("contact")) { B.zoom *= wide.matches ? 1.3 : 1.7; if (!wide.matches) B.shift = [0, 0.6]; } // the details matter more here
    if (spot) { // the big logo stands exactly where the page leaves room for it
      var r = spot.getBoundingClientRect(), H = canvas.clientHeight || innerHeight, W = innerWidth, y = r.top + scrollY;
      var unit = Math.min(r.height * 0.60 / 22, r.width * 0.62 / 25);
      hubZoom = H / unit * Math.min(W / H, 1.7) / 47;
      var box = hub.firstElementChild.getBoundingClientRect(), size = links[0].offsetHeight;
      orbit.x = wide.matches ? Math.min(W * 0.36, r.height * 1.15) : W * 0.335; orbit.y = Math.max(r.height * 0.1, Math.min(r.height * 0.24, orbit.x * 0.62, r.height - unit * 22 - size * 0.5 + 6));
      orbit.logo = unit * 13;
      var base = (r.height + unit * 22 - orbit.y - size * 0.5) / 2; // where the logo stands; the orbit goes round its foot
      hubShift = [(r.left + r.width / 2) / W * 2 - 1, 1 - (y + base - unit * 11) / H * 2];
      orbit.cx = r.left - box.left + r.width / 2; orbit.cy = r.top - box.top + base - unit * 0.6;
      [ring, ring2].forEach(function (g) {
        var e = g.firstElementChild; g.style.left = orbit.cx - orbit.x - 4 + "px"; g.style.top = orbit.cy - orbit.y - 4 + "px"; g.setAttribute("width", orbit.x * 2 + 8); g.setAttribute("height", orbit.y * 2 + 8);
        e.setAttribute("cx", orbit.x + 4); e.setAttribute("cy", orbit.y + 4); e.setAttribute("rx", orbit.x); e.setAttribute("ry", orbit.y);
      });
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
      // headings widen as their section is built
      sections.forEach(function (s, n) {
        // words fade out as they leave, so they never run under the menu
        var gone = Math.max(0, Math.min(1, (pos - n - 1) * 2.6)), box = s.firstElementChild;
        if (s._gone !== gone) { s._gone = gone; box.style.opacity = 1 - gone; }
        var h = s.querySelector("[data-stretch]"); if (!h) return;
        var w = still ? 1 : Math.max(0, 1 - Math.abs(pos - (n + 1)) * 1.4), v = Math.round(112 + 13 * w * w * (3 - 2 * w));
        if (h._w !== v) { h._w = v; h.style.fontStretch = v + "%"; }
      });
    }
    if (still && !dirty && !moving) return;
    var open = hub && !leaving && pos < 1.5;
    if (open) circle(dt);
    if (!still) time += dt;
    ptr[0] += (aim[0] - ptr[0]) * 0.08; ptr[1] += (aim[1] - ptr[1]) * 0.08; push += (pushAim - push) * 0.08;
    var sx = B.shift, sz = B.zoom;
    if (c) { B.shift = [sx[0] + (hubShift[0] - sx[0]) * c, sx[1] + (hubShift[1] - sx[1]) * c]; B.zoom = sz + (hubZoom - sz) * c; }
    B.draw(a, b, t, { time: time, ptr: still ? [0, 0] : ptr, raw: aim, push: still ? 0 : push, still: still, clear: open });
    if (hub) { var bc = open ? "rgb(" + B.bg.map(function (v) { return Math.round(v * 255); }) + ")" : ""; if (root._bc !== bc) { root._bc = bc; root.style.background = bc; } }
    if (layer) serve(a, b, Math.max(0, Math.min(1, t)));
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

  // company logos lean towards the pointer
  [].slice.call(document.querySelectorAll(".others a")).forEach(function (a) {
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
