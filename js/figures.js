/* Consultancy page: the moving figures. Each figure is one set of data points that rearranges itself
   from one view to the next. All numbers are samples. In the HTML: <div data-figure="name"><canvas>, with one
   button per view (data-say holds its caption). */
(function () {
  "use strict";
  var boxes = [].slice.call(document.querySelectorAll("[data-figure]")); if (!boxes.length || !window.IntersectionObserver) return;
  document.documentElement.classList.add("figures");
  var calm = matchMedia("(prefers-reduced-motion: reduce)");
  var WHITE = [233, 244, 239], GREEN = [63, 185, 138], PALE = [150, 214, 188], GOLD = [243, 188, 92], RUST = [232, 128, 88], DEEP = [38, 104, 80], SKY = [150, 196, 232], TAU = Math.PI * 2;

  function clamp(x, a, b) { return Math.max(a === undefined ? 0 : a, Math.min(b === undefined ? 1 : b, x)); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function mix3(a, b, k) { return [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)]; }
  function ease(x) { x = clamp(x); return x * x * (3 - 2 * x); }
  function out(x) { x = clamp(x); return 1 - Math.pow(1 - x, 3); }
  function at(t, from, long) { return ease((t - from) / long); }
  function css(c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + (a === undefined ? 1 : a) + ")"; }
  function random(s) { return function () { s = (s + 0x6D2B79F5) | 0; var t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function table(n, seed) { // six numbers per point; the last two are normally distributed
    var r = random(seed), l = [];
    for (var i = 0; i < n; i++) { var a = r() * TAU, q = Math.sqrt(-2 * Math.log(1 - r() * 0.985)); l.push([r(), r(), r(), r(), Math.cos(a) * q, Math.sin(a) * q]); }
    return l;
  }
  var N = 300, R = table(N, 11);

  /* ----- drawing helpers. P turns a point in space into a place on the canvas ----- */
  function line(c, P, pts, col, w, a, dash) {
    if (a <= 0) return; c.beginPath(); pts.forEach(function (p, i) { var q = P(p[0], p[1], p[2] || 0); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
    c.strokeStyle = css(col, a); c.lineWidth = w; c.setLineDash(dash || []); c.stroke(); c.setLineDash([]);
  }
  function face(c, P, pts, col, a) {
    if (a <= 0) return; c.beginPath(); pts.forEach(function (p, i) { var q = P(p[0], p[1], p[2] || 0); if (i) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); }); c.closePath(); c.fillStyle = css(col, a); c.fill();
  }
  function text(c, P, p, s, o) { // o: a(lpha), align, size, col, weight, dy
    o = o || {}; var al = o.a === undefined ? 1 : o.a; if (al <= 0.01) return;
    var q = P(p[0], p[1], p[2] || 0), px = P.font * (o.size || 1);
    c.font = (o.weight || 600) + " " + px.toFixed(1) + 'px "Mona Sans", system-ui, sans-serif'; c.textAlign = o.align || "center"; c.textBaseline = "middle"; c.fillStyle = css(o.col || WHITE, al); c.fillText(s, q[0], q[1] + (o.dy || 0) * px);
  }
  function label(c, P, x, y, s, a) { c.font = "600 " + (P.font * 0.92).toFixed(1) + 'px "Mona Sans", system-ui, sans-serif'; c.textAlign = "center"; c.textBaseline = "middle"; c.fillStyle = css(WHITE, a); c.fillText(s, x, y); }
  function cut(pts, k) { // the first part of a line, for lines that draw themselves
    if (k >= 1) return pts; var n = (pts.length - 1) * clamp(k), i = Math.floor(n), f = n - i, l = pts.slice(0, i + 1), a = pts[i], b = pts[i + 1];
    if (b) l.push([mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2] || 0, b[2] || 0, f)]); return l;
  }
  function bar(c, P, x, z, w, d, h, col, a, base) { // an upright block, lit from the left
    var y0 = base || 0, y1 = y0 + h; if (h < 0.002) h = 0.002;
    face(c, P, [[x + w, y0, z + d], [x + w, y0, z - d], [x + w, y1, z - d], [x + w, y1, z + d]], mix3(col, [6, 30, 22], 0.5), a);
    face(c, P, [[x - w, y0, z + d], [x + w, y0, z + d], [x + w, y1, z + d], [x - w, y1, z + d]], mix3(col, [6, 30, 22], 0.22), a);
    face(c, P, [[x - w, y1, z + d], [x + w, y1, z + d], [x + w, y1, z - d], [x - w, y1, z - d]], mix3(col, [255, 255, 255], 0.18), a);
  }
  function curve(a, b, u) { // an S-shaped way from a to b
    var k = ease(u); return [mix(a[0], b[0], u), mix(a[1], b[1], k), mix(a[2] || 0, b[2] || 0, k)];
  }
  function way(a, b, n) { var l = []; for (var i = 0; i <= (n || 24); i++) l.push(curve(a, b, i / (n || 24))); return l; }

  /* ----- a surface fitted through a cloud of points ----- */
  function hills(x, z) { return 0.62 * Math.exp(-((x - 0.28) * (x - 0.28) + (z + 0.12) * (z + 0.12)) / 0.16) + 0.34 * Math.exp(-((x + 0.52) * (x + 0.52) + (z - 0.42) * (z - 0.42)) / 0.1) + 0.1 * (x + 1) / 2; }
  function heat(h) { return h < 0.3 ? mix3([28, 104, 78], [70, 190, 144], h / 0.3) : mix3([70, 190, 144], GOLD, clamp((h - 0.3) / 0.38)); }
  function fitted(t) { var k = at(t, 0.9, 2.8); return k + Math.sin(k * Math.PI) * 0.1 * Math.sin(t * 5); }
  function surface(n) {
    var m = n + 1, H = new Float32Array(m * m), base = new Float32Array(m * m), Q = [], order = [], i, j;
    for (i = 0; i < m; i++) for (j = 0; j < m; j++) { base[i * m + j] = hills(i / n * 2 - 1, j / n * 2 - 1); if (i < n && j < n) order.push([0, i * m + j]); }
    return function (c, P, t, k) {
      var f = fitted(t), flat = (1 - f) * 0.14, x, z, a;
      for (i = 0; i < m; i++) for (j = 0; j < m; j++) { a = i * m + j; x = i / n * 2 - 1; z = j / n * 2 - 1; H[a] = base[a] * f + flat + 0.012 * Math.sin(x * 5 + t * 1.4) * Math.cos(z * 4 - t); Q[a] = P(x, H[a], z); }
      order.forEach(function (o) { o[0] = Q[o[1]][2] + Q[o[1] + m + 1][2]; }); order.sort(function (a, b) { return b[0] - a[0]; });
      c.lineWidth = 0.7; c.strokeStyle = css([210, 245, 228], 0.26 * k);
      order.forEach(function (o) {
        var a = o[1], q = Q[a], tilt = ((H[a] - H[a + m]) * 0.16 - (H[a] - H[a + 1]) * 0.1) * n;
        c.beginPath(); c.moveTo(q[0], q[1]); q = Q[a + m]; c.lineTo(q[0], q[1]); q = Q[a + m + 1]; c.lineTo(q[0], q[1]); q = Q[a + 1]; c.lineTo(q[0], q[1]); c.closePath();
        c.fillStyle = css(mix3(heat((H[a] + H[a + m + 1]) / 2), tilt > 0 ? [0, 24, 16] : [255, 255, 255], clamp(Math.abs(tilt) * 0.7, 0, 0.3)), k); c.fill(); c.stroke();
      });
    };
  }
  function cloud(i, t) {
    var r = R[i], x = r[0] * 1.9 - 0.95, z = r[1] * 1.9 - 0.95, y = hills(x, z) + r[4] * 0.045 + 0.035, fall = out((t - r[2] * 0.9) / 0.8);
    return [x, mix(1.25, y, fall), z, 0.017, mix3(WHITE, GOLD, clamp((y - 0.45) * 2.4)), fall];
  }

  function hidden(q, e, t) { // is the surface between this point and the eye?
    var f = fitted(t); for (var i = 1; i < 14; i++) { var x = q[0] + e[0] * i * 0.07, z = q[2] + e[2] * i * 0.07; if (Math.abs(x) > 1 || Math.abs(z) > 1) return false; if (q[1] + e[1] * i * 0.07 < hills(x, z) * f + (1 - f) * 0.14 - 0.015) return true; } return false;
  }

  var SCENES = {};

  /* ----- data analysis and data science ----- */
  var GROUPS = [[-0.55, 0.62, 0.25, GREEN, "Small orders, every week"], [0.6, 0.78, -0.2, GOLD, "Large orders, now and then"], [0.15, 0.17, 0.5, SKY, "New customers"]];
  function past(x) { return 0.36 + 0.24 * (x + 1.1) + 0.07 * Math.sin(x * 9) + 0.035 * Math.sin(x * 23 + 1); }
  var NOW = 0.12, paths = table(34, 5).map(function (r, n) {
    var g = random(90 + n), y = past(NOW), v = (r[4] * 0.0065), l = [[NOW, y, 0]];
    for (var i = 1; i <= 26; i++) { y += 0.0115 + v + (g() - 0.5) * 0.045 + 0.012 * Math.sin(i * 0.9); l.push([NOW + i / 26 * 1.0, y, 0]); } return l;
  });
  var middle = paths[0].map(function (_, i) { var l = paths.map(function (p) { return p[i][1]; }).sort(function (a, b) { return a - b; }); return [paths[0][i][0], l[17], 0]; });
  SCENES.analysis = [
    { cam: [0.62, 0.42, 0.29], zoom: 0.88, spin: 0.16, p: cloud, hides: hidden, back: surface(22),
      over: function (c, P, t, k) { text(c, P.flat, [-1.18, 0.97], "R\u00b2 = " + (0.87 * clamp(fitted(t))).toFixed(2), { a: k, align: "left", size: 1.7, weight: 750, col: GOLD }); } },
    { cam: [-0.5, 0.26, 0.44], spin: 0.12,
      p: function (i, t) {
        var g = GROUPS[i % 3], r = R[i], s = i % 3 === 1 ? 0.15 : 0.18, k = at(t, 1.2 + r[2] * 1.6, 0.6);
        return [g[0] + r[4] * s, g[1] + r[5] * s * 0.72, g[2] + (r[3] * 2 - 1) * s * 1.7, 0.019, mix3([190, 205, 200], g[3], k), 1];
      },
      back: function (c, P, t, k) {
        for (var i = -5; i <= 5; i++) { line(c, P, [[i / 5, -0.12, -1], [i / 5, -0.12, 1]], DEEP, 1, 0.9 * k); line(c, P, [[-1, -0.12, i / 5], [1, -0.12, i / 5]], DEEP, 1, 0.9 * k); }
        GROUPS.forEach(function (g, n) { var m = centre(n, t); for (var i = n; i < N; i += 9) { var q = SCENES.analysis[1].p(i, t); line(c, P, [m, q], g[3], 1, 0.34 * k * at(t, 1.6, 1.4)); } });
      },
      over: function (c, P, t, k) {
        GROUPS.forEach(function (g, n) {
          var m = centre(n, t), q = P(m[0], m[1], m[2]), r = P.unit * 0.04 * (1 + 0.12 * Math.sin(t * 3 + n));
          c.beginPath(); c.arc(q[0], q[1], r, 0, TAU); c.fillStyle = css(g[3], k); c.fill(); c.lineWidth = 3; c.strokeStyle = css(WHITE, k); c.stroke();
          text(c, P, [g[0], g[1] + (n === 2 ? -0.34 : 0.43), g[2]], g[4], { a: k * at(t, 2.6 + n * 0.3, 0.7), col: mix3(g[3], WHITE, 0.45) });
        });
      } },
    { cam: [0, 0.02, 0.56], tall: 1.35, spin: 0,
      p: function (i, t) {
        var r = R[i], n, x, u;
        if (i < 170) { x = -1.12 + i / 169 * (NOW + 1.12); return [x, past(x), 0, 0.0125, PALE, out((t - i / 170 * 1.2) / 0.5)]; }
        n = paths[i % 34]; u = (r[0] + t * 0.12) % 1; x = u * 26; var a = n[Math.floor(x)], b = n[Math.min(26, Math.floor(x) + 1)], f = x % 1;
        return [mix(a[0], b[0], f), mix(a[1], b[1], f), 0, 0.011, GOLD, at(t, 1.4 + u * 2, 0.6) * (1 - u * 0.5)];
      },
      back: function (c, P, t, k) {
        for (var i = 0; i <= 4; i++) line(c, P, [[-1.12, i * 0.27], [1.12, i * 0.27]], DEEP, 1, k);
        paths.forEach(function (p, n) { line(c, P, cut(p, at(t, 1.3 + (n % 7) * 0.08, 2.4)), GOLD, 1.2, 0.3 * k); });
        var l = []; for (i = 0; i <= 90; i++) { var x = mix(-1.12, NOW, i / 90); l.push([x, past(x), 0]); }
        line(c, P, cut(l, at(t, 0, 1.4)), GREEN, 3.5, k); line(c, P, [[NOW, -0.03], [NOW, 1.2]], WHITE, 1.5, 0.7 * k, [5, 6]);
        line(c, P, cut(middle, at(t, 1.5, 2.4)), GOLD, 4, k);
      },
      over: function (c, P, t, k) {
        text(c, P, [NOW - 0.05, 1.17], "What happened", { a: k, align: "right" }); text(c, P, [NOW + 0.05, 1.17], "What may come next", { a: k * at(t, 1.3, 0.6), align: "left", col: GOLD });
        text(c, P, [-1.12, -0.09], "January", { a: 0.8 * k, align: "left", size: 0.9 }); text(c, P, [NOW, -0.09], "Today", { a: 0.8 * k, size: 0.9 }); text(c, P, [1.12, -0.09], "December", { a: 0.8 * k, align: "right", size: 0.9 });
      } }
  ];
  function centre(n, t) { var g = GROUPS[n], s = [[0.5, 0.2, -0.6], [-0.4, 0.2, -0.5], [-0.7, 0.8, 0.6]][n], k = at(t, 0.8, 2.2); return [mix(s[0], g[0], k), mix(s[1], g[1], k), mix(s[2], g[2], k)]; }

  /* ----- surveys and research ----- */
  var SHARE = [18, 30, 48, 111, 93], TONE = [RUST, [238, 176, 142], [176, 196, 192], PALE, GREEN], WORDS = ["Strongly|disagree", "Disagree", "Not sure", "Agree", "Strongly|agree"], seat = [];
  SHARE.forEach(function (n, a) { for (var i = 0; i < n; i++) seat.push([a, i]); });
  var mixed = seat.map(function (s, i) { return [R[i][3], s]; }).sort(function (a, b) { return a[0] - b[0]; }).map(function (x) { return x[1]; });
  var NODE = { a: [-0.42, 0.84], b: [-0.42, 0.2], c: [0.52, 0.52] }, SMALL = [["Speed", -1.12, 1.04, "a"], ["Accuracy", -1.12, 0.84, "a"], ["Courtesy", -1.12, 0.64, "a"], ["Fairness", -1.12, 0.31, "b"], ["Clarity", -1.12, 0.09, "b"], ["Returns", 1.12, 0.68, "c"], ["Referrals", 1.12, 0.36, "c"]];
  function chosen(i) { return i % 5 === Math.floor(R[Math.floor(i / 5)][2] * 5); } // one person at random out of every five neighbours
  function spotOf(i) { return [(i % 20) / 19 * 2.1 - 1.05 + (R[i][0] - 0.5) * 0.07, 0, Math.floor(i / 20) / 14 * 1.9 - 0.95 + (R[i][1] - 0.5) * 0.08]; }
  SCENES.research = [
    { cam: [0.3, 0.5, 0.2], spin: 0.05, people: true,
      p: function (i, t) {
        var s = spotOf(i), d = Math.sqrt(s[0] * s[0] + s[2] * s[2]), k = chosen(i) ? at(t, 0.8 + d * 1.5, 0.5) : 0, hop = k * 0.13 + (chosen(i) ? 0.018 * Math.sin(t * 2.4 + i) : 0);
        return [s[0], hop, s[2], 0.022, mix3([112, 160, 142], GOLD, k), 1];
      },
      back: function (c, P, t, k) {
        [0, 1].forEach(function (n) { var r = ((t * 0.32 + n * 0.5) % 1) * 1.5, l = []; for (var i = 0; i <= 60; i++) l.push([Math.cos(i / 60 * TAU) * r, -0.05, Math.sin(i / 60 * TAU) * r]); line(c, P, l, GOLD, 2, (1 - r / 1.5) * 0.7 * k); });
      },
      over: function (c, P, t, k) { text(c, P.flat, [-1.18, 0.97], Math.round(60 * at(t, 0.8, 2.4)) + " of 300 asked", { a: k, align: "left", size: 1.5, weight: 750, col: GOLD }); } },
    { cam: [0.22, 0.1, 0.46], spin: 0.03,
      p: function (i, t) {
        var s = mixed[i], n = s[1], x = -1 + s[0] * 0.5 + (n % 6 - 2.5) * 0.062, y = 0.05 + Math.floor(n / 6) * 0.052, k = out((t - 0.2 - n / 111 * 2) / 0.7);
        return [x, mix(1.5, y, k), 0, 0.024, TONE[s[0]], clamp(k * 3)];
      },
      back: function (c, P, t, k) { face(c, P, [[-1.28, 0, 0.12], [1.28, 0, 0.12], [1.28, 0, -0.12], [-1.28, 0, -0.12]], DEEP, k); },
      over: function (c, P, t, k) {
        SHARE.forEach(function (n, a) {
          var g = at(t, 0.3, 2.4), x = -1 + a * 0.5; text(c, P, [x, 0.13 + Math.ceil(n / 6) * 0.052], Math.round(n / 3 * g) + "%", { a: k * at(t, 1, 0.6), size: 1.3, weight: 750, col: mix3(TONE[a], WHITE, 0.3) });
          WORDS[a].split("|").forEach(function (w, j) { text(c, P, [x, -0.09], w, { a: 0.9 * k, size: 0.88, dy: j * 1.15 }); });
        });
        text(c, P.flat, [-1.18, 0.97], "\u201cI would come again\u201d", { a: k, align: "left", size: 1.25, weight: 700 });
      } },
    { cam: [-0.16, 0.06, 0.56], tall: 1.6, spin: 0.04,
      p: function (i, t) {
        var u = (R[i][0] + t * (0.13 + 0.05 * R[i][1])) % 1, a, b, w, col;
        if (i < 120) { a = NODE.a; b = NODE.c; w = 0.055; col = GOLD; } else if (i < 190) { a = NODE.b; b = NODE.c; w = 0.034; col = GOLD; } else { var s = SMALL[i % 7], m = NODE[s[3]]; a = s[3] === "c" ? m : [s[1], s[2]]; b = s[3] === "c" ? [s[1], s[2]] : m; w = 0.008; col = PALE; }
        var q = curve(a, b, u); return [q[0], q[1] + R[i][4] * w * 0.5, R[i][5] * w, 0.012, col, Math.min(1, u * 8, (1 - u) * 8) * at(t, i < 190 ? 1.4 : 0.6, 0.9)];
      },
      back: function (c, P, t, k) {
        var g = at(t, 0.5, 1.6); SMALL.forEach(function (s) { line(c, P, cut(way(NODE[s[3]], [s[1], s[2]]), g), PALE, 1.5, 0.6 * k); });
        line(c, P, cut(way(NODE.a, NODE.c), at(t, 1.3, 1)), GOLD, P.unit * 0.026, 0.3 * k); line(c, P, cut(way(NODE.b, NODE.c), at(t, 1.6, 1)), GOLD, P.unit * 0.015, 0.3 * k);
      },
      over: function (c, P, t, k) {
        [["a", "Service|quality", GREEN], ["b", "Price|fairness", GREEN], ["c", "Customer|loyalty", GOLD]].forEach(function (d, n) {
          var g = out((t - n * 0.25) / 0.7), m = NODE[d[0]], q = P(m[0], m[1], 0), r = Math.max(P.unit * 0.2, P.font * 2.75) * g * (1 + 0.02 * Math.sin(t * 2 + n)), f = c.createRadialGradient(q[0] - r * 0.35, q[1] - r * 0.4, r * 0.1, q[0], q[1], r + 1);
          f.addColorStop(0, css(mix3(d[2], WHITE, 0.45), k)); f.addColorStop(0.5, css(d[2], k)); f.addColorStop(1, css(mix3(d[2], [6, 40, 28], 0.45), k)); c.beginPath(); c.arc(q[0], q[1], Math.max(0, r), 0, TAU); c.fillStyle = f; c.fill();
          d[1].split("|").forEach(function (w, j) { text(c, P, m, w, { a: k * at(t, 0.4 + n * 0.25, 0.4), dy: (j - 0.5) * 1.15, col: [8, 36, 27], weight: 750, size: 0.98 }); });
        });
        SMALL.forEach(function (s, n) { var q = P(s[1], s[2], 0), w = P.font * 5.1, h = P.font * 1.75; q[0] = clamp(q[0], w / 2 + 1, P.wide - w / 2 - 1); var g = at(t, 0.5 + n * 0.08, 0.5) * k; c.fillStyle = css([20, 76, 58], g); c.strokeStyle = css(PALE, g); c.lineWidth = 1.5; c.beginPath(); c.rect(q[0] - w / 2, q[1] - h / 2, w, h); c.fill(); c.stroke(); label(c, P, q[0], q[1], s[0], g); });
        text(c, P, [0.08, 0.86], (0.52 * at(t, 1.8, 1.4)).toFixed(2), { a: k * at(t, 1.6, 0.5), size: 1.5, weight: 780, col: GOLD }); text(c, P, [0.08, 0.17], (0.31 * at(t, 2.1, 1.4)).toFixed(2), { a: k * at(t, 1.9, 0.5), size: 1.3, weight: 780, col: GOLD });
      } }
  ];

  /* ----- automation and dashboards ----- */
  var FILES = [["Sales", 0.92], ["Inventory", 0.52], ["Costs", 0.12]], CORE = [-0.05, 0.52], REPORT = [0.92, 0.6], ASIDE = [0.34, 0.0];
  function sheet(c, P, x, y, w, h, a) { face(c, P, [[x - w, y - h, 0.03], [x + w * 0.55, y - h, 0.03], [x + w, y - h, 0.03], [x + w, y + h * 0.6, 0.03], [x + w * 0.55, y + h, 0.03], [x - w, y + h, 0.03]], WHITE, a); face(c, P, [[x + w * 0.55, y + h, 0.031], [x + w, y + h * 0.6, 0.031], [x + w * 0.55, y + h * 0.6, 0.031]], PALE, a); }
  function wrong(i) { return i % 25 === 7; }
  var BR = [GREEN, PALE, GOLD], NAMES = ["Branch A", "Branch B", "Branch C"], DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], BASE = [[42, 38, 45, 51, 64, 78, 60], [30, 33, 29, 36, 48, 55, 47], [22, 25, 31, 27, 35, 49, 41]];
  function orders(b, d, t) { var n = Math.floor(t / 2.6), f = ease((t / 2.6 - n) * 2.2); function v(m) { return BASE[b][d] * (1 + 0.17 * Math.sin(m * 1.9 + d * 1.3 + b * 2.1)); } return mix(v(n), v(n + 1), f); }
  function board(small) {
    return function (c, P, t, k) {
      var i, l = [], z = -0.78;
      face(c, P, [[-1, 0.42, z], [1, 0.42, z], [1, 1.1, z], [-1, 1.1, z]], [20, 76, 58], 0.9 * k); for (i = 1; i < 4; i++) line(c, P, [[-1, 0.42 + i * 0.17, z], [1, 0.42 + i * 0.17, z]], [60, 130, 104], 1, 0.7 * k);
      for (i = 0; i <= 60; i++) { var u = i / 60, q = u * 7 + t * 0.55; l.push([-0.96 + u * 1.92, 0.72 + 0.1 * Math.sin(q) + 0.055 * Math.sin(q * 2.3 + 1) + 0.12 * u, z + 0.01]); }
      face(c, P, l.concat([[0.96, 0.42, z + 0.01], [-0.96, 0.42, z + 0.01]]), GOLD, 0.18 * k); line(c, P, l, GOLD, small ? 2 : 3.5, k);
      var e = P(l[60][0], l[60][1], z); c.beginPath(); c.arc(e[0], e[1], P.unit * 0.024 * (1 + 0.3 * Math.sin(t * 4)), 0, TAU); c.fillStyle = css(WHITE, k); c.fill();
      face(c, P, [[-1.1, 0, 0.62], [1.1, 0, 0.62], [1.1, 0, -0.6], [-1.1, 0, -0.6]], [24, 84, 64], 0.95 * k);
      for (var b = 2; b >= 0; b--) for (var d = 0; d < 7; d++) { var g = out((t - 0.2 - d * 0.1 - b * 0.12) / 0.9); bar(c, P, -0.9 + d * 0.3, 0.36 - b * 0.38, 0.095, 0.11, orders(b, d, t) / 100 * 0.52 * g, BR[b], k); }
    };
  }
  SCENES.automation = [
    { cam: [0.14, 0.07, 0.5], tall: 1.45, spin: 0.04, square: true,
      p: function (i, t) {
        var r = R[i], f = FILES[i % 3], u = (r[0] + t * 0.115) % 1, a = [-1.0, f[1] + (r[1] - 0.5) * 0.14, 0.05], q, col = WHITE, al = Math.min(1, u * 14, (1 - u) * 14) * at(t, 0.5, 0.8);
        if (u < 0.45) q = curve(a, [CORE[0] - 0.24, CORE[1] + (r[1] - 0.5) * 0.36, 0.05], u / 0.45);
        else if (u < 0.55) { q = [mix(CORE[0] - 0.24, CORE[0] + 0.24, (u - 0.45) / 0.1), CORE[1] + (r[1] - 0.5) * 0.36, 0.05]; al = 0; }
        else { q = curve([CORE[0] + 0.24, CORE[1] + (r[1] - 0.5) * 0.36, 0.05], wrong(i) ? [ASIDE[0] + 0.12, ASIDE[1], 0.05] : [REPORT[0] - 0.24 + (i % 4) * 0.15, REPORT[1] + 0.02, 0.05], (u - 0.55) / 0.45); col = wrong(i) ? RUST : GOLD; }
        return [q[0], q[1], q[2], wrong(i) && u > 0.5 ? 0.024 : 0.0125, col, al];
      },
      back: function (c, P, t, k) {
        FILES.forEach(function (f) { line(c, P, way([-0.9, f[1]], [CORE[0] - 0.2, CORE[1]]), GREEN, P.unit * 0.05, 0.2 * k); }); line(c, P, way([CORE[0] + 0.2, CORE[1]], [REPORT[0] - 0.2, REPORT[1]]), GREEN, P.unit * 0.09, 0.2 * k); line(c, P, way([CORE[0] + 0.2, CORE[1]], [ASIDE[0] + 0.1, ASIDE[1]]), RUST, 2, 0.6 * k, [5, 6]);
      },
      over: function (c, P, t, k) {
        FILES.forEach(function (f, n) { var g = k * at(t, n * 0.15, 0.5); sheet(c, P, -1.04, f[1], 0.135, 0.135, g); for (var i = 0; i < 4; i++) face(c, P, [[-1.13, f[1] + 0.045 - i * 0.04, 0.04], [-1.13 + 0.18 * (0.45 + 0.5 * ((n * 3 + i * 5) % 4) / 3), f[1] + 0.045 - i * 0.04, 0.04], [-1.13 + 0.18 * (0.45 + 0.5 * ((n * 3 + i * 5) % 4) / 3), f[1] + 0.026 - i * 0.04, 0.04], [-1.13, f[1] + 0.026 - i * 0.04, 0.04]], i === Math.floor(t * 3 + n) % 4 ? GREEN : [176, 206, 194], g); text(c, P, [-1.04, f[1] - 0.195, 0.04], f[0], { a: g, size: 0.88 }); });
        var h = 0.27, w = 0.25, x = CORE[0], y = CORE[1]; bar(c, P, x, 0, w, 0.1, h * 2, GREEN, k, y - h);
        ["Collect", "Check", "Calculate"].forEach(function (s, n) { var on = Math.floor(t * 1.1) % 3 === n; text(c, P, [x, y + 0.13 - n * 0.13, 0.11], s, { a: k, col: on ? [255, 255, 255] : [10, 48, 35], weight: on ? 800 : 650, size: 1.06 }); });
        text(c, P, [x, y + h + 0.1, 0.1], "Every Monday, 8:00", { a: k, size: 0.95 });
        sheet(c, P, REPORT[0], REPORT[1], 0.27, 0.37, k); text(c, P, [REPORT[0] - 0.22, REPORT[1] + 0.27, 0.04], "Report", { a: k, col: [8, 36, 27], weight: 780, align: "left" });
        [0.36, 0.6, 0.5, 0.86].forEach(function (v, n) { var b = 0.36 * v * out((t - 2 - n * 0.35) / 2.2) * (0.94 + 0.06 * Math.sin(t * 1.3 + n)), l = REPORT[0] - 0.22 + n * 0.115; face(c, P, [[l, REPORT[1] - 0.16, 0.04], [l + 0.085, REPORT[1] - 0.16, 0.04], [l + 0.085, REPORT[1] - 0.16 + b, 0.04], [l, REPORT[1] - 0.16 + b, 0.04]], n === 3 ? [222, 132, 40] : [31, 122, 92], k); });
        [0, 1].forEach(function (n) { var g = at(t, 4 + n * 0.5, 0.7), l = REPORT[0] - 0.22, yy = REPORT[1] - 0.23 - n * 0.055; line(c, P, [[l, yy, 0.04], [l + (n ? 0.28 : 0.42) * g, yy, 0.04]], [150, 184, 170], P.unit * 0.02, k * g); });
        text(c, P, [ASIDE[0] + 0.12, ASIDE[1] - 0.1], "2 rows for a person to check", { a: k * at(t, 2.4, 0.7), col: [246, 176, 146], size: 0.95 });
      } },
    { cam: [0.42, 0.36, 0.4], zoom: 0.88, spin: 0.09, square: true, back: board(false),
      p: function (i, t) { var b = i % 3, d = Math.floor(i / 3) % 7, r = R[i], u = (r[0] + t * 0.3) % 1, top = orders(b, d, t) / 100 * 0.52; return [-0.9 + d * 0.3 + (r[1] - 0.5) * 0.14, mix(top + 0.42, top + 0.01, u * u), 0.36 - b * 0.38 + (r[2] - 0.5) * 0.16, 0.0085, mix3(BR[b], WHITE, 0.4), i < 130 ? Math.min(1, u * 5, (1 - u) * 6) * at(t, 1.2, 0.8) * 0.9 : 0]; },
      over: function (c, P, t, k) {
        var sum = [0, 0, 0]; BR.forEach(function (_, b) { DAYS.forEach(function (_, d) { sum[b] += orders(b, d, t); }); });
        DAYS.forEach(function (d, i) { text(c, P, [-0.9 + i * 0.3, 0, 0.74], d, { a: 0.9 * k, size: 0.85 }); });
        text(c, P.flat, [-1.18, 0.95], Math.round((sum[0] + sum[1] + sum[2]) * at(t, 0, 1.4)).toLocaleString("en"), { a: k, align: "left", size: 2.1, weight: 780, col: WHITE }); text(c, P.flat, [-1.18, 0.95], "orders this week", { a: 0.85 * k, align: "left", dy: 1.75 });
        NAMES.forEach(function (s, b) { var q = P.flat(1.18, 0.97, 0), y = q[1] + b * P.font * 1.6, z = P.font * 0.8; c.fillStyle = css(BR[b], k); c.fillRect(q[0] - z, y - z / 2, z, z); c.font = "600 " + P.font + 'px "Mona Sans", system-ui, sans-serif'; c.textAlign = "right"; c.textBaseline = "middle"; c.fillStyle = css(WHITE, k); c.fillText(s, q[0] - z * 1.6, y); });
      } }
  ];

  /* ----- training ----- */
  var BINS = 19, stack = [], pile = R.map(function (r) { var b = clamp(Math.round(r[4] * 2.6) + 9, 0, BINS - 1); stack[b] = (stack[b] || 0) + 1; return [b, stack[b] - 1]; });
  var TEAM = [[0, 0]]; [5, 10].forEach(function (n, k) { for (var i = 0; i < n; i++) TEAM.push([i / n * TAU + k * 0.31, 0.44 + k * 0.42]); });
  function member(n, t) { var m = TEAM[n], a = m[0] + t * (n > 5 ? 0.05 : -0.07) * (n ? 1 : 0); return [Math.cos(a) * m[1] * 1.12, 0.16 + (n === 0 ? 0.34 : n < 6 ? 0.15 : 0), Math.sin(a) * m[1]]; }
  var YEARS = [[62, 7], [71, 9], [69, 6], [84, 12], [97, 16]];
  var candles = (function () { var g = random(23), y = 0.42, l = []; for (var i = 0; i < 40; i++) { var o = y; y += 0.0085 + Math.sin(i * 0.42) * 0.026 + (g() - 0.5) * 0.062; l.push([o, y, Math.max(o, y) + g() * 0.032, Math.min(o, y) - g() * 0.032, 0.35 + g() * 0.65]); } return l; })();
  (function () { // use the full height of the chart
    var a = Math.min.apply(null, candles.map(function (d) { return d[3]; })), b = Math.max.apply(null, candles.map(function (d) { return d[2]; }));
    candles.forEach(function (d) { for (var i = 0; i < 4; i++) d[i] = 0.32 + (d[i] - a) / (b - a) * 0.72; });
  })();
  function average(n) { var l = []; candles.forEach(function (_, i) { if (i < n - 1) return; var s = 0; for (var j = 0; j < n; j++) s += candles[i - j][1]; l.push([-1.1 + i * 0.0565, s / n, 0]); }); return l; }
  var fast = average(5), slow = average(15);
  SCENES.training = [
    { cam: [0.24, 0.1, 0.46], spin: 0.04,
      p: function (i, t) {
        var b = pile[i], x = (b[0] - 9) * 0.118, y = 0.03 + b[1] * 0.0208, k = clamp((t - i / N * 3.4) / 1.1), f = k * k, w = Math.round(f * 7) / 7;
        return [mix(0, x, f) + (k < 1 ? Math.sin(f * 22 + i) * 0.03 * (1 - f) : 0), mix(1.24, y, f), 0, 0.0205, mix3(WHITE, Math.abs(b[0] - 9) < 3 ? GREEN : Math.abs(b[0] - 9) < 6 ? PALE : GOLD, k), k > 0 ? 1 : 0];
      },
      back: function (c, P, t, k) {
        face(c, P, [[-1.2, 0, 0.1], [1.2, 0, 0.1], [1.2, 0, -0.1], [-1.2, 0, -0.1]], DEEP, k);
        for (var a = 0; a < 5; a++) for (var b = 0; b <= a + 2; b++) { var q = P((b - (a + 2) / 2) * 0.15, 1.12 - a * 0.075, 0); c.beginPath(); c.arc(q[0], q[1], P.unit * 0.008, 0, TAU); c.fillStyle = css(PALE, 0.5 * k); c.fill(); }
      },
      over: function (c, P, t, k) {
        var l = []; for (var i = 0; i <= 80; i++) { var x = i / 80 * 2.3 - 1.15; l.push([x, 0.035 + 0.96 * Math.exp(-Math.pow(x / 0.118 / 2.6, 2) / 2), 0.05]); } line(c, P, cut(l, at(t, 3.4, 1.8)), GOLD, 4, k);
        text(c, P, [0, -0.1], "Average", { a: k * at(t, 4, 0.6) });
      } },
    { cam: [0.4, 0.5, 0.16], zoom: 1.08, spin: 0.02,
      p: function (i, t) {
        var a, b, u, q, r = R[i];
        if (i < 128) { var n = i % 16, m = member(n, t), h = Math.floor(i / 16) / 8 * TAU + t * 0.7, w = n === 0 ? 0.2 : n < 6 ? 0.135 : 0.1; return [m[0] + Math.cos(h) * w, m[1] - 0.05, m[2] + Math.sin(h) * w, 0.0095, n === 0 ? GOLD : n < 6 ? GREEN : PALE, 1]; }
        n = 1 + i % 15; a = member(n > 5 ? 1 + (n - 6) % 5 : 0, t); b = member(n, t); u = (r[0] + t * 0.24) % 1; if (i % 3 === 0) u = 1 - u; q = curve(a, b, u);
        return [q[0], q[1] + Math.sin(u * Math.PI) * 0.07, q[2], 0.009, i % 3 === 0 ? SKY : GOLD, at(t, 1, 1) * Math.min(1, u * 6, (1 - u) * 6)];
      },
      back: function (c, P, t, k) {
        [0.44, 0.86].forEach(function (r) { var l = []; for (var i = 0; i <= 72; i++) l.push([Math.cos(i / 72 * TAU) * r * 1.12, 0, Math.sin(i / 72 * TAU) * r]); line(c, P, l, DEEP, 2, k); });
        for (var n = 1; n < 16; n++) { var a = member(n > 5 ? 1 + (n - 6) % 5 : 0, t), b = member(n, t), l = []; for (var i = 0; i <= 12; i++) { var q = curve(a, b, i / 12); l.push([q[0], q[1] + Math.sin(i / 12 * Math.PI) * 0.07, q[2]]); } line(c, P, cut(l, at(t, 0.5 + (n > 5 ? 0.7 : 0), 0.9)), PALE, 1.5, 0.5 * k); }
      },
      over: function (c, P, t, k) {
        TEAM.map(function (_, n) { var m = member(n, t); return [P(m[0], m[1], m[2]), n]; }).sort(function (a, b) { return b[0][2] - a[0][2]; }).forEach(function (o) { var n = o[1], r = o[0][3] * (n === 0 ? 0.085 : n < 6 ? 0.055 : 0.036) * out((t - (n ? (n < 6 ? 0.4 : 0.9) : 0)) / 0.7), col = n === 0 ? GOLD : n < 6 ? GREEN : PALE; person(c, o[0][0], o[0][1], r, col, k); });
        text(c, P.flat, [-1.18, 0.97], "Direction goes out, feedback comes back", { a: k, align: "left", size: 1.02 });
      } },
    { cam: [0.34, 0.16, 0.44], spin: 0.04, square: true,
      p: function (i, t) { var y = i % 5, r = R[i], u = (r[0] + t * 0.22) % 1; return [-0.88 + y * 0.44 + (r[1] - 0.5) * 0.18, u * YEARS[y][0] / 100 * 0.92, 0.12, 0.008, WHITE, 0.6 * Math.min(1, u * 5, (1 - u) * 5) * at(t, 1.6, 0.8) * (i < 110 ? 1 : 0)]; },
      back: function (c, P, t, k) {
        face(c, P, [[-1.2, 0, 0.3], [1.2, 0, 0.3], [1.2, 0, -0.3], [-1.2, 0, -0.3]], [24, 84, 64], k);
        YEARS.forEach(function (y, n) { var g = out((t - n * 0.18) / 1), x = -0.88 + n * 0.44; bar(c, P, x, -0.02, 0.135, 0.12, y[0] / 100 * 0.92 * g, GREEN, k); bar(c, P, x, 0.17, 0.08, 0.04, y[1] / 100 * 0.92 * 1.9 * g * at(t, 0.8 + n * 0.18, 0.8), GOLD, k); });
      },
      over: function (c, P, t, k) {
        YEARS.forEach(function (y, n) { var x = -0.88 + n * 0.44; text(c, P, [x, -0.09, 0.3], "Year " + (n + 1), { a: 0.9 * k, size: 0.9 }); text(c, P, [x, y[0] / 100 * 0.92 + 0.09], Math.round(y[1] / y[0] * 100 * at(t, 1.2 + n * 0.18, 0.9)) + "%", { a: k * at(t, 1 + n * 0.18, 0.5), size: 1.2, weight: 750, col: GOLD }); });
        text(c, P.flat, [-1.18, 0.97], "Sales, profit and profit margin", { a: k, align: "left", size: 1.15, weight: 700 });
      } },
    { cam: [0, 0.02, 0.5], tall: 1.4, spin: 0, square: true,
      p: function (i, t) { var n = i % 40, r = Math.floor(i / 40), g = at(t, 0.3 + n * 0.09, 0.4), v = candles[n][4] * 7; return [-1.1 + n * 0.0565, 0.012 + r * 0.03, 0, 0.0125, [104, 158, 140], r < v ? g * 0.85 : 0]; },
      back: function (c, P, t, k) {
        for (var i = 0; i < 5; i++) line(c, P, [[-1.14, 0.28 + i * 0.2], [1.14, 0.28 + i * 0.2]], DEEP, 1, k);
        candles.forEach(function (d, n) { var g = at(t, 0.3 + n * 0.09, 0.35); if (!g) return; var x = -1.1 + n * 0.0565, up = d[1] >= d[0], col = up ? GREEN : RUST, m = (d[0] + d[1]) / 2, a = mix(m, d[0], g), b = mix(m, d[1], g); line(c, P, [[x, mix(m, d[3], g)], [x, mix(m, d[2], g)]], col, 1.8, k); face(c, P, [[x - 0.019, a], [x + 0.019, a], [x + 0.019, b + (up ? 0.004 : -0.004)], [x - 0.019, b + (up ? 0.004 : -0.004)]], col, k); });
      },
      over: function (c, P, t, k) {
        line(c, P, cut(fast, (t - 0.8) / 3.4), GOLD, 3, k); line(c, P, cut(slow, (t - 1.6) / 2.8), SKY, 3, k);
        text(c, P.flat, [-1.18, 0.97], "5-day average", { a: k, align: "left", col: GOLD }); text(c, P.flat, [-1.18, 0.97], "15-day average", { a: k, align: "left", col: SKY, dy: 1.45 }); text(c, P, [1.12, -0.07], "Volume", { a: 0.85 * k, align: "right", size: 0.9 });
      } }
  ];
  function person(c, x, y, r, col, a) {
    if (r <= 0) return; c.fillStyle = css(col, a); c.beginPath(); c.arc(x, y - r * 1.5, r * 0.72, 0, TAU); c.fill();
    c.beginPath(); c.arc(x, y + r * 0.35, r * 1.12, Math.PI, 0); c.lineTo(x + r * 1.12, y + r * 0.7); c.lineTo(x - r * 1.12, y + r * 0.7); c.closePath(); c.fill();
  }

  /* ----- from a question to a decision: five small scenes ----- */
  var mark = (function () { // the places of a question mark, read off a drawn letter
    var s = document.createElement("canvas"), c = s.getContext("2d", { willReadFrequently: true }), l = [], x, y; s.width = 90; s.height = 120; c.font = "800 122px Arial, sans-serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText("?", 45, 64);
    var d = c.getImageData(0, 0, 90, 120).data; for (y = 0; y < 120; y += 5) for (x = 0; x < 90; x += 5) if (d[(y * 90 + x) * 4 + 3] > 120) l.push([(x - 45) / 60, (64 - y) / 60 + 0.5]); return l;
  })();
  SCENES.question = [{ cam: [0, 0.06, 0.5], sway: 0.65, zoom: 1.2, n: 260, big: true,
    p: function (i, t) { var m = mark[i % mark.length], r = R[i], c = t % 9, k = ease((c - r[2] * 0.7) / 1.3) * (1 - ease((c - 7.7 - r[2] * 0.4) / 0.9)), a = r[0] * TAU + t * 0.3, d = 0.75 + r[1] * 0.4; return [mix(Math.cos(a) * d, m[0], k), mix(0.5 + Math.sin(a * 1.3) * 0.62, m[1], k), mix(Math.sin(a) * d, (Math.floor(i / mark.length) - 0.5) * 0.14, k), 0.036, mix3(PALE, GOLD, k), 0.45 + 0.55 * k]; } }];
  SCENES.collect = [{ cam: [0.55, 0.42, 0.42], sway: 0.18, n: 300, square: true, big: true,
    p: function (i, t) {
      var s = i % 60, layer = Math.floor(i / 60), c = (t * 0.5 + layer) % 5, x = (s % 6 - 2.5) * 0.27, z = (Math.floor(s / 6) - 4.5) * 0.17, k = out((c - s / 60 * 0.55) / 0.55), low = layerY(layer, t);
      return [x * 1.0 + (1 - k) * (R[i][0] - 0.5) * 2.2, low + (1 - k) * (0.9 + R[i][1] * 0.5), z + (1 - k) * (R[i][2] - 0.5) * 1.6, 0.04, s % 6 === 0 ? GOLD : (s * 7 + layer) % 5 === 0 ? WHITE : GREEN, clamp(k * 3) * (1 - ease((c - 4.4) / 0.6))];
    },
    back: function (c, P, t, k) { [0, 1, 2, 3, 4].map(function (n) { return [layerY(n, t), n]; }).sort(function (a, b) { return a[0] - b[0]; }).forEach(function (o) { var y = o[0] - 0.03, age = (t * 0.5 + o[1]) % 5; face(c, P, [[-0.85, y, 0.92], [0.85, y, 0.92], [0.85, y, -0.92], [-0.85, y, -0.92]], [30, 100, 76], 0.5 * k * ease(age / 0.3) * (1 - ease((age - 4.4) / 0.6))); }); } }];
  function layerY(n, t) { var c = (t * 0.5 + n) % 5; return 0.95 - ease(c / 5) * 0.95 - 0.02 * c; }
  SCENES.test = [{ cam: [0.62, 0.46, 0.34], zoom: 0.84, hides: hidden, spin: 0.22, n: 130, big: true, back: surface(14), p: function (i, t) { var q = cloud(i, t); q[3] = 0.03; return q; } }];
  SCENES.see = [{ cam: [0.52, 0.34, 0.5], sway: 0.16, n: 0, big: true, back: board(true), p: null }];
  var LEAF = []; [0.98, 0.5, 0.02].forEach(function (y, a) { [0.17, 0, -0.17].forEach(function (d, b) { LEAF.push([a, y + d, (a - 1) * 0.3 + (b - 1) * 0.22]); }); });
  var BEST = 1;
  SCENES.choose = [{ cam: [0.42, 0.16, 0.5], zoom: 1.1, sway: 0.3, n: 200, big: true,
    p: function (i, t) {
      var l = LEAF[i % 9], m = [0, [0.98, 0.5, 0.02][l[0]], (l[0] - 1) * 0.3], u = (R[i][0] + t * 0.2) % 1, c = t % 9, sure = ease((c - 3) / 1.6) * (1 - ease((c - 8.2) / 0.8)), best = i % 9 === BEST;
      var q = u < 0.5 ? curve([-0.95, 0.5, 0], m, u * 2) : curve(m, [0.85, l[1], l[2]], u * 2 - 1); return [q[0], q[1], q[2], best ? 0.032 + 0.008 * sure : 0.026, best ? mix3(PALE, GOLD, sure) : PALE, Math.min(1, u * 9, (1 - u) * 9) * (best ? 1 : 1 - 0.75 * sure)];
    },
    back: function (c, P, t, k) {
      var v = t % 9, sure = ease((v - 3) / 1.6) * (1 - ease((v - 8.2) / 0.8));
      LEAF.forEach(function (l, n) { var m = [0, [0.98, 0.5, 0.02][l[0]], (l[0] - 1) * 0.3], b = n === BEST; line(c, P, way([-0.95, 0.5, 0], m), b ? mix3(PALE, GOLD, sure) : PALE, b ? 1.5 + 4 * sure : 1.5, (b ? 0.6 + 0.4 * sure : 0.45 - 0.25 * sure) * k); line(c, P, way(m, [0.85, l[1], l[2]]), b ? mix3(PALE, GOLD, sure) : PALE, b ? 1.5 + 4 * sure : 1.5, (b ? 0.6 + 0.4 * sure : 0.45 - 0.25 * sure) * k); });
    },
    over: function (c, P, t, k) {
      var v = t % 9, sure = ease((v - 3) / 1.6) * (1 - ease((v - 8.2) / 0.8)); function ball(p, r, col, a) { var q = P(p[0], p[1], p[2]); c.beginPath(); c.arc(q[0], q[1], q[3] * r, 0, TAU); c.fillStyle = css(col, a * k); c.fill(); return q; }
      ball([-0.95, 0.5, 0], 0.085, WHITE, 1); [0, 1, 2].forEach(function (a) { ball([0, [0.98, 0.5, 0.02][a], (a - 1) * 0.3], 0.06, a ? GREEN : mix3(GREEN, GOLD, sure), a ? 1 - 0.6 * sure : 1); });
      LEAF.forEach(function (l, n) { var b = n === BEST, q = ball([0.85, l[1], l[2]], b ? 0.055 + 0.085 * sure : 0.05, b ? mix3(PALE, GOLD, sure) : PALE, b ? 1 : 1 - 0.7 * sure); if (b && sure > 0.05) { var r = q[3] * 0.14 * sure; c.beginPath(); c.moveTo(q[0] - r * 0.5, q[1]); c.lineTo(q[0] - r * 0.1, q[1] + r * 0.42); c.lineTo(q[0] + r * 0.55, q[1] - r * 0.42); c.strokeStyle = css([10, 48, 35], sure * k); c.lineWidth = r * 0.24; c.stroke(); } });
    } }];

  /* ----- one figure on the page ----- */
  function Figure(box) {
    var canvas = box.querySelector("canvas"), c = canvas.getContext("2d", { willReadFrequently: true }), scenes = SCENES[box.dataset.figure], buttons = [].slice.call(box.querySelectorAll("button")), say = box.querySelector("[data-says]");
    var now = 0, prev = -1, t = 0, tp = 0, k = 1, W = 0, H = 0, D = 1, last = 0, seen = false, going = false, taken = false, ptr = [0, 0], aim = [0, 0], turn = 0, count = scenes.reduce(function (m, s) { return Math.max(m, s.n === undefined ? N : s.n); }, 0);
    function size() { var r = canvas.getBoundingClientRect(); if (!r.width) return; D = Math.min(2, window.devicePixelRatio || 1); W = r.width; H = r.height; canvas.width = Math.round(W * D); canvas.height = Math.round(H * D); }
    function cam(s) { var sway = s.sway ? Math.sin(turn * 0.8) * s.sway : Math.sin(turn * (s.spin > 0.1 ? 0.35 : 0.5)) * (s.spin || 0) * 2.4; return [s.cam[0] + sway + ptr[0] * (s.spin || s.sway ? 0.28 : 0), s.cam[1] - ptr[1] * (s.spin || s.sway ? 0.1 : 0), s.cam[2], s.zoom || 1, s.tall && W < 520 ? s.tall : 1]; }
    function view(v, big) {
      var zoom = v[3]; var cy = Math.cos(v[0]), sy = Math.sin(v[0]), ct = Math.cos(v[1]), st = Math.sin(v[1]), unit = Math.min(W / 2.72, H / (big ? 1.62 : 1.56)) * (big ? 1.06 : 1) * zoom, far = 4.4;
      function P(x, y, z) { y = (y - v[2]) * v[4]; var X = x * cy + z * sy, Z = -x * sy + z * cy, Y = y * ct - Z * st, d = y * st + Z * ct, f = far / (far - d); return [W / 2 + X * f * unit, H * 0.52 - Y * f * unit, -d, unit * f]; }
      P.unit = unit; P.font = Math.max(12.5, Math.min(18, W * 0.0255));
      P.flat = function (x, y) { return [W / 2 + x / 1.18 * (W / 2 - 2), 26 + (0.97 - y) * unit / zoom, 0, unit]; };
      P.flat.font = P.font; P.wide = W; P.eye = [-sy * ct, st, cy * ct];
      return P;
    }
    function draw() {
      if (!W) size(); if (!W) return;
      c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H); c.lineJoin = "round"; c.lineCap = "round";
      var s = scenes[now], o = prev >= 0 && k < 1 ? scenes[prev] : null, e = ease(k), v = cam(s), i, l = [];
      if (o) { var w = cam(o); v = v.map(function (x, n) { return mix(w[n], x, e); }); }
      var P = view(v, s.big), fade = o ? clamp((k - 0.45) / 0.55) : 1, gone = o ? clamp(1 - k / 0.45) : 0;
      if (gone && o.back) o.back(c, P, tp, gone); if (fade && s.back) s.back(c, P, t, fade);
      for (i = 0; i < count && s.p; i++) {
        var q = s.p(i, t);
        if (o && o.p) { var a = o.p(i, tp), m = ease((k * 1.5 - R[i][3] * 0.5)); q = [mix(a[0], q[0], m), mix(a[1], q[1], m) + Math.sin(m * Math.PI) * 0.1, mix(a[2], q[2], m), mix(a[3], q[3], m), mix3(a[4], q[4], m), mix(a[5], q[5], m)]; }
        if (s.hides && fade > 0.6 && s.hides(q, P.eye, t)) q[5] *= 0.12;
        if (q[5] > 0.02) { var z = P(q[0], q[1], q[2]); l.push([z[2], z[0], z[1], z[3] * q[3], q[4], q[5]]); }
      }
      l.sort(function (a, b) { return b[0] - a[0]; });
      l.forEach(function (d) {
        var r = Math.max(1.1, d[3]);
        if (s.people && fade > 0.5) { person(c, d[1], d[2], r, d[4], d[5]); return; }
        c.fillStyle = css(d[4], d[5]);
        if (s.square) { c.fillRect(d[1] - r * 0.9, d[2] - r * 0.9, r * 1.8, r * 1.8); return; }
        c.beginPath(); c.arc(d[1], d[2], r, 0, TAU); c.fill(); if (r > 3) { c.beginPath(); c.arc(d[1] - r * 0.3, d[2] - r * 0.32, r * 0.36, 0, TAU); c.fillStyle = css([255, 255, 255], d[5] * 0.55); c.fill(); }
      });
      if (gone && o.over) o.over(c, P, tp, gone); if (fade && s.over) s.over(c, P, t, fade);
    }
    function frame(ms) {
      if (!going) return; requestAnimationFrame(frame);
      var dt = Math.min(0.05, (ms - last) / 1000 || 0); last = ms; t += dt; tp += dt; turn += dt; k = Math.min(1, k + dt / 1.5);
      ptr[0] += (aim[0] - ptr[0]) * 0.07; ptr[1] += (aim[1] - ptr[1]) * 0.07; draw();
      if (!taken && buttons.length && now < buttons.length - 1 && t > 9) pick(now + 1);
    }
    function pick(n, quiet) {
      if (n !== now) { prev = now; tp = t; now = n; t = 0; k = 0; }
      buttons.forEach(function (b, i) { b.setAttribute("aria-pressed", i === n); }); if (buttons[n]) { say.textContent = buttons[n].dataset.say; canvas.setAttribute("aria-label", buttons[n].dataset.say); }
      if (calm.matches) { t = tp = 7; k = 1; draw(); }
    }
    function go() { var on = seen && !document.hidden && !calm.matches; if (on && !going) { going = true; last = performance.now(); requestAnimationFrame(frame); } else if (!on) going = false; if (seen && calm.matches) { t = 7; k = 1; draw(); } }
    buttons.forEach(function (b, i) { b.addEventListener("click", function () { taken = true; pick(i); }); });
    canvas.addEventListener("pointermove", function (e) { var r = canvas.getBoundingClientRect(); aim = [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; }, { passive: true });
    canvas.addEventListener("pointerleave", function () { aim = [0, 0]; });
    pick(0);
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; go(); }, { threshold: 0.12 }).observe(canvas);
    if (window.ResizeObserver) new ResizeObserver(function () { size(); if (!going) draw(); }).observe(canvas);
    document.addEventListener("visibilitychange", go); calm.addEventListener("change", go);
    if (document.fonts) document.fonts.ready.then(function () { if (!going) draw(); });
  }
  boxes.forEach(function (b) { new Figure(b); });
})();
