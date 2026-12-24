/* Khayyam Enterprises: one set of blocks that rebuilds itself into each business.
   Plain WebGL2, no libraries. Shapes are made in the "shapes" section below.
   Pages drive it through data-stage="..." in the HTML, using the names in STAGES. */
(function () {
  "use strict";

  // Phones get fewer, larger blocks; bigger screens get finer ones. D scales the block size in the round shapes.
  var small = Math.min(innerWidth, screen.width) <= 820, N = small ? 3249 : 7200, D = small ? 1 : 0.68;
  var STRIDE = 10; // x y z, sx sy sz, r g b, flag

  /* ---------- colours and camera for each shape ---------- */
  // Backgrounds and company colours are the variables at the top of style.css.
  // view: turn, tilt, size (bigger number = further away), look-at height
  var STAGES = {
    land:   { bg: "--haze", view: [0.0, 0.16, 47, 10.5] },
    logo:   { bg: "--haze", view: [0.0, 0.10, 47, 10.5] },
    "logo-construction": { bg: "--construction-pale", view: [0.0, 0.10, 47, 10.5] },
    "logo-trader":       { bg: "--trader-pale", view: [0.0, 0.10, 47, 10.5] },
    "logo-bakery":       { bg: "--bakery-pale", view: [0.0, 0.10, 47, 10.5] },
    "logo-consultancy":  { bg: "--consultancy-pale", view: [0.0, 0.10, 47, 10.5] },
    city:   { bg: "--construction-bg", view: [0.62, 0.46, 59, 6.0] },
    "city-crane":  { shape: "city", bg: "--construction-bg", view: [1.15, 0.20, 42, 9.0] },
    flour:  { bg: "--trader-bg", view: [-0.42, 0.24, 43, 7.5] },
    "flour-sacks": { shape: "flour", bg: "--trader-bg", view: [0.6, 0.42, 43, 8.5] },
    cake:   { bg: "--bakery-bg", view: [0.45, 0.30, 43, 8.0] },
    pastry: { bg: "--bakery-bg", view: [-0.38, 0.62, 41, 2.0] },
    model:  { bg: "--consultancy-bg", view: [0.34, 0.20, 47, 9.0] },
    fit:    { bg: "--consultancy-bg", view: [0.58, 0.34, 46, 6.5] },
    data:   { bg: "--consultancy-bg", view: [0.72, 0.46, 50, 5.0] }
  };

  // the same logos, standing a little further back, at the end of each company page
  ["construction", "trader", "bakery", "consultancy"].forEach(function (k) {
    STAGES["logo-" + k + "-end"] = { shape: "logo-" + k, bg: "--" + k + "-pale", view: [0.0, 0.10, 54, 10.5] };
  });

  /* ---------- helpers ---------- */
  function rng(seed) {
    return function () {
      seed = (seed + 0x6d2b79f5) | 0;
      var t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hex(h) {
    if (h.slice(0, 2) === "--") h = getComputedStyle(document.documentElement).getPropertyValue(h).trim();
    var n = parseInt(h.slice(1), 16);
    return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  function mix(a, b, t) { return a + (b - a) * t; }
  function mix3(a, b, t) { return [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]; }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function ease(t) { return t * t * (3 - 2 * t); }

  function Shape() { this.items = []; }
  Shape.prototype.add = function (x, y, z, sx, sy, sz, c, flag) {
    this.items.push([x, y, z, sx, sy, sz, c[0], c[1], c[2], flag || 0]);
  };
  // Every shape must hold exactly N blocks. Spare ones shrink to nothing inside the shape.
  Shape.prototype.pack = function (seed) {
    var r = rng(this.seed || seed), it = this.items, i, j, t, own = it.length;
    if (own > N) { console.warn("shape has " + own + " blocks, limit is " + N); it.length = N; }
    while (it.length < N) {
      t = it[Math.floor(r() * Math.min(own, N))].slice();
      t[3] = t[4] = t[5] = 0; t[9] = 0;
      it.push(t);
    }
    if (this.seed) r = rng(this.seed); // the logos share one order, so the triangle stays put between them
    for (i = N - 1; i > 0; i--) { j = Math.floor(r() * (i + 1)); t = it[i]; it[i] = it[j]; it[j] = t; }
    var out = new Float32Array(N * STRIDE);
    for (i = 0; i < N; i++) out.set(it[i], i * STRIDE);
    return out;
  };

  /* ---------- shapes ---------- */
  var WHITE = hex("#f7f9fa"), PALE = hex("#e3e9ed"), BLUE = hex("#33699a"), SKY = hex("#7fa9cc"),
      GREY = hex("#74777b"), DEEP = hex("#1d3f60"), CREAM = hex("#fbf3df"), CRUST = hex("#a55a1c"),
      CRUSTD = hex("#7c3d10"), GOLD = hex("#f0b04a"), GLASS = hex("#9db4c6"),
      IVORY = hex("#fff6e6"), SPONGE = hex("#f2c56b"), CHOC = hex("#5a2c17"), BERRY = hex("#c9304a"), PINK = hex("#f4a9b4"), LEAF = hex("#4f8a4c");

  // Fills a space with blocks of size u, keeping only the ones on the outside.
  // inside(x, y, z) says what is solid, colour(x, y, z) paints it.
  function carve(s, box, u, inside, colour, at) {
    var ax = Math.ceil(box[1] / u - 0.01), az = Math.ceil(box[4] / u - 0.01), i, k;
    for (i = -ax; i <= ax; i++) for (var y = u / 2; y <= box[2]; y += u) for (k = -az; k <= az; k++) {
      var x = i * u, z = k * u;
      if (!inside(x, y, z)) continue;
      if (inside(x + u, y, z) && inside(x - u, y, z) && inside(x, y + u, z) && inside(x, y, z + u) && inside(x, y, z - u)) continue;
      s.add(at[0] + x, at[1] + y, at[2] + z, u, u, u, colour(x, y, z));
    }
  }
  // A line of blocks between two points; "order" (0 to 1) says when it gets built.
  function line(s, a, b, w, gap, c, order) {
    var d = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(d / gap));
    for (var i = 0; i <= n; i++) s.add(mix(a[0], b[0], i / n), mix(a[1], b[1], i / n), mix(a[2], b[2], i / n), w, w, w, c, step(order + 0.06 * i / n));
  }
  function step(order) { return 0.02 + clamp(order) * 0.43; } // stored in the block's flag, see the shader

  function logo(name) {
    var s = new Shape(), L = window.KHAYYAM_LOGO, H = L.front.length, W = L.front[0].length, c = 21 / H, r = rng(4);
    function put(g, col, z, d) {
      for (var j = 0; j < H; j++) for (var i = 0; i < W; i++) {
        if (g[j][i] !== "#") continue;
        var t = 0.94 + r() * 0.12;
        s.add((i - W / 2 + 0.5) * c, (H - j - 0.5) * c, z, c * 0.98, c * 0.98, d, [col[0] * t, col[1] * t, col[2] * t]);
      }
    }
    put(L.front, hex("--brand"), 1.2, 2.6);
    if (name) put(L.back[name], hex("--" + name), -0.6, 1.3);
    // spare blocks wait, shrunk to nothing, behind the triangle
    while (s.items.length < N) s.add((r() - 0.5) * 8, r() * 9, -0.6, 0, 0, 0, name ? hex("--" + name) : BLUE);
    s.seed = 31;
    return s;
  }

  var SHAPES = {
    land: function () {
      var s = new Shape(), n = 57;
      for (var i = 0; i < n; i++) for (var j = 0; j < n; j++)
        s.add((i - 28) * 1.05, 0.05, (j - 28) * 0.7 , 0.8, 0.1, 0.5, (i + j) % 7 ? PALE : SKY);
      return s;
    },

    logo: function () { return logo(); },
    "logo-construction": function () { return logo("construction"); },
    "logo-trader": function () { return logo("trader"); },
    "logo-bakery": function () { return logo("bakery"); },
    "logo-consultancy": function () { return logo("consultancy"); },

    city: function () {
      var s = new Shape(), r = rng(21), lots = 9, pitch = 3.7, i, j, f, q;
      for (i = 0; i < lots; i++) for (j = 0; j < lots; j++) {
        var x = (i - 4) * pitch + (i > 5 ? 1.2 : i > 2 ? 0 : -1.2), z = (j - 4) * pitch + (j > 5 ? 1.2 : j > 2 ? 0 : -1.2);
        s.add(x, 0.06, z, 3.3, 0.12, 3.3, PALE);
        var pick = r(), near = 1 - Math.min(1, Math.hypot(i - 4, j - 4) / 6);
        if (i === 6 && j === 6) continue; // the crane's plot
        if (pick < 0.17) { // empty plot with its boundary marked
          [[0, 1.5, 3, 0.14], [0, -1.5, 3, 0.14], [1.5, 0, 0.14, 3], [-1.5, 0, 0.14, 3]].forEach(function (b) {
            s.add(x + b[0], 0.3, z + b[1], b[2], 0.45, b[3], BLUE);
          });
          continue;
        }
        var floors = Math.round(3 + r() * 5 + near * r() * 17), col = pick > 0.84 ? BLUE : pick > 0.7 ? SKY : WHITE;
        for (f = 0; f < floors; f++) for (q = 0; q < 4; q++)
          s.add(x + (q & 1 ? 0.62 : -0.62), 0.5 + f * 0.78, z + (q & 2 ? 0.62 : -0.62), 1.12, small ? 0.6 : 0.36, 1.12, col);
        if (!small) for (f = 0; f < floors; f++) s.add(x, 0.8 + f * 0.78, z, 2.16, 0.42, 2.16, col === WHITE ? GLASS : DEEP); // window bands
        s.add(x, 0.3 + floors * 0.78, z, 1.7, 0.3, 1.7, GREY);
      }
      // tower crane over a half-built frame
      var cx = 2 * pitch + 1.2, cz = 2 * pitch + 1.2, k;
      for (k = 0; k < 24; k++) s.add(cx + 1.2, 0.4 + k * 0.72, cz + 1.2, k % 2 ? 0.42 : 0.62, 0.7, k % 2 ? 0.42 : 0.62, GOLD);
      for (k = -5; k < 17; k++) s.add(cx + 1.2 - k * 0.72, 17.6, cz + 1.2, 0.7, k % 2 ? 0.34 : 0.5, 0.42, GOLD);
      s.add(cx + 1.2 + 3.6, 16.9, cz + 1.2, 1.2, 1.1, 1.0, GREY);
      s.add(cx + 1.2 - 9, 14, cz + 1.2, 0.09, 6.8, 0.09, GREY);
      s.add(cx + 1.2 - 9, 10.4, cz + 1.2, 1.7, 0.3, 0.7, BLUE);
      for (f = 0; f < 5; f++) {
        s.add(cx - 0.3, 0.9 + f * 1.3, cz - 0.3, 2.3, 0.18, 2.3, PALE);
        for (q = 0; q < 4; q++) s.add(cx - 0.3 + (q & 1 ? 0.95 : -0.95), 0.35 + f * 1.3, cz - 0.3 + (q & 2 ? 0.95 : -0.95), 0.2, 1.1, 0.2, GREY);
      }
      return s;
    },

    flour: function () {
      var s = new Shape(), r = rng(8), i;
      // sacks: pillow shapes, a blue band round the middle
      function sack(cx, cy, cz, turn) {
        var hx = 4.1, hy = 1.55, hz = 2.5, u = 0.52 * D, na = Math.ceil(8 / D), nb = Math.ceil(3 / D), nc = Math.ceil(5 / D), a, b, c, co = Math.cos(turn), si = Math.sin(turn);
        function inside(x, y, z) {
          return Math.pow(Math.abs(x / hx), 4) + Math.pow(Math.abs(y / hy), 2.4) + Math.pow(Math.abs(z / hz), 4) <= 1;
        }
        for (a = -na; a <= na; a++) for (b = -nb; b <= nb; b++) for (c = -nc; c <= nc; c++) {
          var x = a * u, y = b * u, z = c * u;
          if (!inside(x, y, z)) continue;
          if (inside(x + u, y, z) && inside(x - u, y, z) && inside(x, y + u, z) && inside(x, y - u, z) && inside(x, y, z + u) && inside(x, y, z - u)) continue;
          s.add(cx + x * co + z * si, cy + y, cz - x * si + z * co, u, u, u, Math.abs(x) < 0.8 ? SKY : Math.abs(x) > 3.4 && Math.abs(x) < 3.8 ? PALE : CREAM);
        }
      }
      sack(-10.5, 1.6, -5, 0); sack(-1.6, 1.6, -5.4, 0); sack(-6.2, 4.75, -5.2, 0); sack(-6, 7.9, -5.2, 0);
      // a heap of maida, with more pouring on to it
      var H = 8.2, R = 9.5, hx = 6.5, hz = 3;
      while (s.items.length < N - 330) {
        var q = Math.sqrt(r()), an = r() * 6.2832, w = (0.5 + r() * 0.42) * (small ? 1 : 0.78);
        var top = H * Math.pow(1 - q, 1.15) + Math.sin(an * 3) * 0.25 * q;
        var t = 0.93 + r() * 0.07;
        s.add(hx + Math.cos(an) * q * R, Math.max(w / 2, top - w * 0.3), hz + Math.sin(an) * q * R, w, w, w, [t, t, t * 0.985]);
      }
      for (i = 0; i < 330; i++) {
        var p = Math.sqrt(r()) * 0.85, o = r() * 6.2832, g = 0.16 + r() * 0.22;
        s.add(hx + Math.cos(o) * p, r() * 15, hz + Math.sin(o) * p, g, g, g, WHITE, 1);
      }
      return s;
    },

    cake: function () {
      // three tiers on a stand, with one slice cut out and served
      var s = new Shape(), r = rng(13), k, a, u = 0.62 * D;
      var tiers = [[8.2, 0, 5.4], [5.7, 5.4, 9.9], [3.4, 9.9, 13.6]];
      function wedge(x, z) { var an = Math.atan2(z, x); return an > 0.55 && an < 1.35; } // the missing slice faces the viewer
      function solid(x, y, z) {
        if (y < 0) return true;
        var d = Math.hypot(x, z);
        for (var i = 0; i < 3; i++) if (y >= tiers[i][1] && y < tiers[i][2]) return d <= tiers[i][0] && !(i === 0 && d > 0.6 && wedge(x, z) );
        return false;
      }
      function layers(y) { return y < 0.7 ? CHOC : y % 1.86 > 1.24 ? IVORY : SPONGE; }
      function paint(x, y, z) {
        var d = Math.hypot(x, z), i = y < 5.4 ? 0 : y < 9.9 ? 1 : 2, T = tiers[i], an = Math.atan2(z, x);
        var drip = T[2] - y < 0.7 + 1.5 * Math.pow(0.5 + 0.5 * Math.sin(an * (i ? 7 : 11) + i * 2), 2), t = 0.96 + r() * 0.05;
        var c = i === 0 && d < T[0] - 0.7 && y < T[2] - 0.7 ? layers(y) : drip ? CHOC : i === 1 ? PINK : IVORY;
        return [c[0] * t, c[1] * t, c[2] * t];
      }
      carve(s, [-8.68, 8.68, 14, -8.68, 8.68], u, solid, paint, [-1.5, 2.6, -1.5]);
      // berries round each edge, candles on top
      [[7.2, 5.4, 16], [4.8, 9.9, 11]].forEach(function (R) {
        for (k = 0; k < R[2]; k++) {
          a = k / R[2] * 6.2832;
          if (R[1] < 6 && a > 0.45 && a < 1.45) continue;
          s.add(-1.5 + Math.cos(a) * R[0], R[1] + 3.1, -1.5 + Math.sin(a) * R[0], 0.95, 0.95, 0.95, BERRY);
          s.add(-1.5 + Math.cos(a) * R[0], R[1] + 3.75, -1.5 + Math.sin(a) * R[0], 0.4, 0.35, 0.4, LEAF);
        }
      });
      for (k = 0; k < 5; k++) {
        a = k / 5 * 6.2832 + 0.3;
        var cx = -1.5 + Math.cos(a) * 2, cz = -1.5 + Math.sin(a) * 2;
        for (var h = 0; h < 5; h++) s.add(cx, 16.5 + h * 0.5, cz, 0.42, 0.5, 0.42, h % 2 ? IVORY : BLUE);
        s.add(cx, 19.3, cz, 0.5, 0.8, 0.5, GOLD); s.add(cx, 19.8, cz, 0.24, 0.5, 0.24, IVORY);
      }
      // the stand
      carve(s, [-9.3, 9.3, 0.7, -9.3, 9.3], 0.93, function (x, y, z) { return y < 0.7 && Math.hypot(x, z) < 9.5; }, function () { return WHITE; }, [-1.5, 1.7, -1.5]);
      for (k = 0; k < 6; k++) s.add(-1.5, 0.2 + k * 0.32, -1.5, 5.5 - k * 0.55, 0.36, 5.5 - k * 0.55, PALE);
      // the slice on its plate
      carve(s, [-3.6, 3.6, 0.4, -3.6, 3.6], 0.72, function (x, y, z) { return y < 0.4 && Math.hypot(x, z) < 3.8; }, function () { return WHITE; }, [9.4, 0, 9]);
      carve(s, [-3.1, 3.1, 4.6, -1.86, 1.86], u, function (x, y, z) { return y < 4.4 && x > -3 && x < 3 && Math.abs(z) < (x + 3.2) * 0.31; },
        function (x, y) { return y > 3.6 || x > 2.2 ? (y > 3.6 ? CHOC : IVORY) : layers(y); }, [9.4, 0.7, 9]);
      s.add(10.6, 5.7, 9, 1, 1, 1, BERRY);
      return s;
    },

    pastry: function () {
      // a tray of pastries: doughnuts, cupcakes, croissants and cake slices
      var s = new Shape(), r = rng(5), u = 0.46 * D, i;
      function tint(c) { var t = 0.94 + r() * 0.09; return [c[0] * t, c[1] * t, c[2] * t]; }
      for (i = 0; i < 9; i++) for (var j = 0; j < 7; j++) s.add((i - 4) * 3.1, 0.15, (j - 3) * 3.1, 3.0, 0.3, 3.0, (i + j) % 2 ? WHITE : PALE);
      function doughnut(x, z, icing) {
        carve(s, [-2.76, 2.76, 2, -2.76, 2.76], u, function (a, y, b) { return Math.pow(Math.hypot(a, b) - 1.85, 2) + Math.pow(y - 0.85, 2) < 0.85; },
          function (a, y) { return y > 1 ? (r() < 0.13 ? (r() < 0.5 ? GOLD : SKY) : tint(icing)) : tint(CRUST); }, [x, 0.3, z]);
      }
      function cupcake(x, z, cream) {
        carve(s, [-1.84, 1.84, 4.6, -1.84, 1.84], u, function (a, y, b) {
          var d = Math.hypot(a, b); return y < 1.9 ? d < 1.25 + y * 0.25 : d < 1.95 * Math.sqrt(Math.max(0, 1 - (y - 1.9) / 2.7)) + (Math.floor(y / 0.92) % 2 ? 0.12 : -0.12);
        }, function (a, y, b) { return y < 1.9 ? (Math.floor((Math.atan2(b, a) + 4) * 3.2) % 2 ? CRUST : CHOC) : tint(cream); }, [x, 0.3, z]);
        s.add(x, 5, z, 0.9, 0.9, 0.9, BERRY);
      }
      function croissant(x, z, turn) {
        var co = Math.cos(turn), si = Math.sin(turn);
        for (var k = -10; k <= 10; k++) {
          var a = k / 10 * 1.45, w = 2.3 * Math.cos(a * 0.92) + 0.45, px = Math.sin(a) * 3, pz = Math.cos(a) * 2.6 - 1.6, c = tint(k % 3 ? CRUST : GOLD);
          for (var m = 0; m < 3; m++) { // rounded section
            var ww = w * [1, 0.82, 0.5][m], hh = w * 0.26;
            s.add(x + px * co + pz * si, 0.3 + hh * (m + 0.5), z - px * si + pz * co, 0.62, hh, ww, m === 2 ? mix3(c, GOLD, 0.35) : c);
          }
        }
      }
      function slice(x, z, top) {
        carve(s, [-2.76, 2.76, 3.4, -1.84, 1.84], u, function (a, y, b) { return y < 3.3 && a > -2.6 && a < 2.6 && Math.abs(b) < (a + 2.9) * 0.33; },
          function (a, y) { return y > 2.7 ? tint(top) : a > 1.9 ? IVORY : y % 1.4 > 0.92 ? IVORY : tint(SPONGE); }, [x, 0.3, z]);
        s.add(x + 1.2, 4, z, 0.85, 0.85, 0.85, BERRY);
      }
      doughnut(-10, -6, PINK); slice(-3.3, -6.3, CHOC); cupcake(3.4, -6, IVORY); croissant(10, -6, 0.2);
      cupcake(-10, 0.2, PINK); croissant(-3.6, 0.2, -0.3); doughnut(3.6, 0.2, CHOC); slice(10, 0, PINK);
      croissant(-10, 6.2, 0.35); doughnut(-3.4, 6.3, IVORY); slice(3.6, 6.2, CHOC); cupcake(10, 6.2, IVORY);
      return s;
    },

    model: function () {
      // a path model, built in the order a researcher draws it: factors, their measures, then the arrows
      var s = new Shape(), r = rng(3), A = hex("--consultancy-dark"), B = hex("--consultancy"), i, j;
      function factor(x, y, c, order) {
        for (var a = -5; a <= 5; a++) for (var b = -5; b <= 5; b++) {
          var d = Math.hypot(a, b); if (d > 5.3) continue;
          s.add(x + a * 0.5, y + b * 0.5, 0, 0.5, 0.5, d > 4.2 ? 2 : 1.3, d > 4.2 ? WHITE : c, step(order));
        }
      }
      function measure(x, y, order) {
        for (var a = 0; a < 4; a++) for (var b = 0; b < 3; b++) s.add(x + (a - 1.5) * 0.55, y + (b - 1) * 0.55, 0, 0.54, 0.54, 1.1, b === 1 && a > 0 && a < 3 ? B : WHITE, step(order));
      }
      function arrow(a, b, w, c, order) {
        var dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy); dx /= d; dy /= d;
        line(s, [a[0], a[1], 0], [b[0] - dx * w, b[1] - dy * w, 0], w, w * 0.9, c, order);
        for (var k = 1; k <= 3; k++) [-1, 1].forEach(function (q) {
          s.add(b[0] - dx * k * w * 0.8 - dy * q * k * w * 0.62, b[1] - dy * k * w * 0.8 + dx * q * k * w * 0.62, 0, w, w, w, c, step(order + 0.08));
        });
        s.add(b[0], b[1], 0, w, w, w, c, step(order + 0.08));
      }
      var F = [[-8, 15.4], [-8, 4.6], [1.8, 10], [11.2, 10]];
      factor(-8, 15.4, A, 0.12); factor(-8, 4.6, A, 0.2); factor(1.8, 10, SKY, 0.28); factor(11.2, 10, GOLD, 0.36);
      [[0, [[-16, 18], [-16, 15.4], [-16, 12.8]]], [1, [[-16, 7.2], [-16, 4.6], [-16, 2]]], [2, [[-1.6, 17.4], [1.8, 17.4], [5.2, 17.4]]], [3, [[18.6, 12.8], [18.6, 10], [18.6, 7.2]]]].forEach(function (m, n) {
        var f = F[m[0]];
        m[1].forEach(function (q, k) {
          measure(q[0], q[1], 0.46 + n * 0.03);
          var dx = q[0] - f[0], dy = q[1] - f[1], d = Math.hypot(dx, dy), side = Math.abs(dx) > Math.abs(dy) * 1.2 && n !== 2;
          arrow([f[0] + dx / d * 3, f[1] + dy / d * 3], side ? [q[0] - Math.sign(dx) * 1.4, q[1]] : [q[0], q[1] - 1.1], 0.24, WHITE, 0.62 + k * 0.03);
        });
      });
      function link(a, b, order) {
        var p = F[a], q = F[b], dx = q[0] - p[0], dy = q[1] - p[1], d = Math.hypot(dx, dy);
        arrow([p[0] + dx / d * 3.1, p[1] + dy / d * 3.1], [q[0] - dx / d * 3.1, q[1] - dy / d * 3.1], 0.5, GOLD, order);
      }
      link(0, 2, 0.78); link(1, 2, 0.82); link(2, 3, 0.9);
      // the data it all stands on
      for (i = 0; i < 44; i++) for (j = 0; j < 36; j++) {
        var h = 0.12 + (r() < 0.12 ? r() * 0.9 : 0);
        s.add((i - 21.5) * 1.05, h / 2, (j - 17.5) * 1.05 + 1, 0.5, h, 0.5, mix3(B, A, r() * 0.7), step(0));
      }
      return s;
    },

    fit: function () {
      // observations, then the plane that fits them
      var s = new Shape(), r = rng(17), A = hex("--consultancy-dark"), B = hex("--consultancy"), i, j;
      function plane(x, z) { return 6.6 + x * 0.36 - z * 0.12; }
      function normal() { return Math.sqrt(-2 * Math.log(1 - r())) * Math.cos(6.2832 * r()); }
      for (i = 0; i < 420; i++) {
        var x = (r() - 0.5) * 25, z = (r() - 0.5) * 21, p = plane(x, z), y = Math.max(0.5, p + normal() * 1.9);
        s.add(x, y, z, 0.62, 0.62, 0.62, y > p ? WHITE : A, step(r() * 0.35));
        s.add(x, (y + p) / 2, z, 0.1, Math.abs(y - p), 0.1, A, step(0.85));
      }
      for (i = 0; i < 27; i++) for (j = 0; j < 23; j++)
        if (i % 2 === 0 || j % 2 === 0) s.add(i - 13, plane(i - 13, j - 11), j - 11, i % 2 ? 1 : 0.3, 0.14, j % 2 ? 1 : 0.3, GOLD, step(0.45 + i / 27 * 0.35));
      line(s, [-14, 0.2, 12], [14, 0.2, 12], 0.34, 0.33, WHITE, 0); line(s, [-14, 0.2, 12], [-14, 0.2, -12], 0.34, 0.33, WHITE, 0); line(s, [-14, 0.2, 12], [-14, 14, 12], 0.34, 0.33, WHITE, 0.05);
      for (i = 0; i < 28; i++) for (j = 0; j < 24; j++) s.add(i - 13.5, 0.05, j - 11.5, 0.86, 0.1, 0.86, B, step(0));
      return s;
    },

    data: function () {
      // a bell curve in two directions: 57 x 57 bars
      var s = new Shape(), r = rng(2), A = hex("--consultancy-dark"), B = hex("--consultancy");
      for (var i = 0; i < 57; i++) for (var j = 0; j < 57; j++) {
        var x = (i - 28) / 9.2, z = (j - 28) / 9.2, g = Math.exp(-(x * x + z * z - 0.9 * x * z) / 1.6);
        var h = 0.18 + 14 * g * (0.9 + r() * 0.2);
        var c = g < 0.45 ? mix3(B, A, g / 0.45) : mix3(A, GOLD, (g - 0.45) / 0.5);
        s.add((i - 28) * 0.6, h / 2, (j - 28) * 0.6, 0.44, h, 0.44, [clamp(c[0]), clamp(c[1]), clamp(c[2])], 2);
      }
      return s;
    }
  };

  /* ---------- shaders ---------- */
  var VERT = `#version 300 es
  precision highp float;
  layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNor;
  layout(location=2) in vec3 p0; layout(location=3) in vec3 s0; layout(location=4) in vec3 c0; layout(location=5) in float f0;
  layout(location=6) in vec3 p1; layout(location=7) in vec3 s1; layout(location=8) in vec3 c1; layout(location=9) in float f1;
  layout(location=10) in vec3 rnd;
  uniform mat4 uVP; uniform float uT, uTime, uTumble, uPush; uniform vec3 uPtr, uShade; uniform bool uShadow; uniform vec2 uShift;
  out vec3 vCol;
  void alive(inout vec3 p, inout vec3 s, float f){
    if (f > .5 && f < 1.5) { p.y = mod(p.y - uTime * 12., 15.) + 7.4; s *= smoothstep(22.4, 18., p.y); s.y *= 2.; }
    if (f > 1.5) { s.y *= 1. + .13 * sin(uTime * 1.3 + p.x * .33 + p.z * .22); p.y = s.y * .5; }
  }
  vec3 turn(vec3 v, float a, float b){
    float c = cos(a), s = sin(a); v = vec3(c*v.x + s*v.z, v.y, c*v.z - s*v.x);
    c = cos(b); s = sin(b); return vec3(v.x, c*v.y - s*v.z, s*v.y + c*v.z);
  }
  void main(){
    vec3 pa = p0, sa = s0, pb = p1, sb = s1;
    alive(pa, sa, f0); alive(pb, sb, f1);
    // low blocks land first, so things get built from the ground up
    float wait = rnd.x * .3 + clamp(pb.y / 20., 0., 1.) * .5;
    if (f1 > .001 && f1 < .5) wait = rnd.x * .1 + f1 / .45 * .7; // or in the order the shape asks for
    float t = clamp(uT * 1.8 - wait, 0., 1.); t = t*t*(3. - 2.*t);
    float air = sin(3.14159 * t) * uTumble * smoothstep(0., .5, length(pb - pa)); // blocks that stay put do not jump
    vec3 p = mix(pa, pb, t), s = mix(sa, sb, t);
    p += air * vec3((rnd.y - .5) * 9., 3. + rnd.z * 7., (rnd.x - .5) * 9.);
    vec3 away = p - uPtr; float near = 1. - smoothstep(0., 5.2, length(away));
    p += normalize(away + 1e-3) * near * uPush * 2.6;
    float ra = air * (rnd.y - .5) * 7. + near * uPush * (rnd.z - .5) * 2., rb = air * (rnd.z - .5) * 7.;
    vec3 n = turn(aNor, ra, rb), w = p + turn(aPos * s, ra, rb);
    w.y = max(w.y, 0.);
    vec3 col = mix(c0, c1, t);
    if (uShadow) { w.xz += vec2(.55, -.42) * w.y; w.y = 0.; vCol = uShade; }
    else {
      float l = .80 + .24 * max(n.y, 0.) + .13 * max(n.z, 0.) - .17 * max(n.x, 0.) - .12 * max(-n.x, 0.);
      vCol = col * l * mix(.86, 1., smoothstep(0., 3., w.y));
    }
    gl_Position = uVP * vec4(w, 1.);
    gl_Position.xy += uShift * gl_Position.w;
  }`;
  var FRAG = `#version 300 es
  precision mediump float; in vec3 vCol; out vec4 o; void main(){ o = vec4(vCol, 1.); }`;

  function cube() {
    var v = [], f = [[0, 1, 2], [1, 2, 0], [2, 0, 1]], q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    f.forEach(function (ax) {
      [1, -1].forEach(function (sg) {
        q.forEach(function (c) {
          var p = [0, 0, 0], n = [0, 0, 0];
          p[ax[0]] = sg / 2; p[ax[1]] = c[0] * sg / 2; p[ax[2]] = c[1] / 2; n[ax[0]] = sg;
          v.push(p[0], p[1], p[2], n[0], n[1], n[2]);
        });
      });
    });
    return new Float32Array(v);
  }

  /* ---------- engine ---------- */
  function Blocks(canvas) {
    var gl = canvas.getContext("webgl2", { antialias: true, alpha: false, powerPreference: "high-performance" });
    if (!gl) return null;
    var prog = gl.createProgram();
    [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]].forEach(function (d) {
      var s = gl.createShader(d[0]); gl.shaderSource(s, d[1]); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    });
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;
    gl.useProgram(prog);
    var U = {};
    ["uVP", "uT", "uTime", "uTumble", "uPush", "uPtr", "uShade", "uShadow", "uShift"].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    function buf(data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
    gl.bindVertexArray(gl.createVertexArray());
    buf(cube());
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
    var r = rng(77), rand = new Float32Array(N * 3).map(function () { return r(); });
    buf(rand); gl.enableVertexAttribArray(10); gl.vertexAttribPointer(10, 3, gl.FLOAT, false, 12, 0); gl.vertexAttribDivisor(10, 1);

    var cache = {}, seed = 100, bound = [null, null];
    Object.keys(STAGES).forEach(function (k) { var S = STAGES[k]; S.c = hex(S.bg); S.d = S.c.map(function (v) { return v * 0.86; }); });
    function shape(name) { name = STAGES[name].shape || name; return cache[name] || (cache[name] = buf(SHAPES[name]().pack(seed++))); }
    function bind(name, slot) {
      name = STAGES[name].shape || name;
      if (bound[slot] === name) return;
      bound[slot] = name;
      gl.bindBuffer(gl.ARRAY_BUFFER, shape(name));
      [[3, 0], [3, 12], [3, 24], [1, 36]].forEach(function (a, i) {
        var loc = 2 + slot * 4 + i;
        gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, a[0], gl.FLOAT, false, STRIDE * 4, a[1]); gl.vertexAttribDivisor(loc, 1);
      });
    }
    gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE);

    var W = 1, H = 1, quality = 1, me = this;
    this.shift = [0, 0]; this.zoom = 1;
    this.resize = function () {
      W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
      var d = Math.min(window.devicePixelRatio || 1, 2) * quality;
      canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
      gl.viewport(0, 0, canvas.width, canvas.height);
    };
    this.lighter = function () { if (quality > 0.5) { quality *= 0.75; me.resize(); } };
    this.warm = function (names) { names.forEach(shape); };

    // a, b: shape names. t: 0..1 between them. o: {time, ptr:[x,y], push, still}
    this.draw = function (a, b, t, o) {
      bind(a, 0); bind(b, 1);
      var A = STAGES[a], B = STAGES[b], k = ease(clamp(t)), v = A.view.map(function (x, i) { return mix(x, B.view[i], k); });
      if (a === "land") A = { c: B.c, d: B.d, view: A.view }; // a page opens on its own colour
      var bg = mix3(A.c, B.c, ease(clamp(t * 1.6 - 0.2))), sh = mix3(A.d, B.d, ease(clamp(t * 1.6 - 0.2)));
      var sway = o.still ? 0 : Math.sin(o.time * 0.35) * 0.07;
      var yaw = v[0] + sway + o.ptr[0] * 0.16, tilt = v[1] - o.ptr[1] * 0.07, asp = W / H;
      tilt = Math.max(0.05, tilt);
      var fov = 0.42, f = 1 / Math.tan(fov / 2), dist = v[2] * me.zoom / (2 * Math.tan(fov / 2)) / Math.min(asp, 1.7) ;
      // camera basis
      var cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
      var F = [-sy * ct, -st, -cy * ct], R = [cy, 0, -sy], Up = [-sy * st, ct, -cy * st];
      var E = [-F[0] * dist, v[3] - F[1] * dist, -F[2] * dist], zn = 5, zf = dist * 2 + 100;
      function dot(p, q) { return p[0] * q[0] + p[1] * q[1] + p[2] * q[2]; }
      var X = f / asp, Z = (zf + zn) / (zn - zf), ZW = 2 * zf * zn / (zn - zf), M = new Float32Array(16), i;
      for (i = 0; i < 3; i++) { M[i * 4] = R[i] * X; M[i * 4 + 1] = Up[i] * f; M[i * 4 + 2] = -F[i] * Z; M[i * 4 + 3] = F[i]; }
      M[12] = -dot(R, E) * X; M[13] = -dot(Up, E) * f; M[14] = dot(F, E) * Z + ZW; M[15] = -dot(F, E);
      // pointer, on a plane through the middle of the shape
      var px = (o.ptr[0] - me.shift[0]) * dist / X, py = (o.ptr[1] - me.shift[1]) * dist / f;
      gl.uniformMatrix4fv(U.uVP, false, M);
      gl.uniform1f(U.uT, t); gl.uniform1f(U.uTime, o.time); gl.uniform1f(U.uTumble, o.still ? 0 : 1); gl.uniform1f(U.uPush, o.push);
      gl.uniform3f(U.uPtr, R[0] * px + Up[0] * py, v[3] + Up[1] * py, R[2] * px + Up[2] * py);
      gl.uniform3f(U.uShade, sh[0], sh[1], sh[2]); gl.uniform2f(U.uShift, me.shift[0], me.shift[1]);
      gl.clearColor(bg[0], bg[1], bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform1i(U.uShadow, 1); gl.disable(gl.CULL_FACE); gl.depthMask(false); gl.disable(gl.DEPTH_TEST);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N);
      gl.uniform1i(U.uShadow, 0); gl.enable(gl.CULL_FACE); gl.depthMask(true); gl.enable(gl.DEPTH_TEST);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, 36, N);
    };
    this.ok = true;
  }

  window.KhayyamBlocks = { create: function (c) { var b = new Blocks(c); return b && b.ok ? b : null; }, stages: STAGES };
})();
