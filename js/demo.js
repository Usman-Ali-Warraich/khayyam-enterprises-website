/* Consultancy page: a small regression on sample data. Drag a point (or use the arrow keys) and the line is fitted again. */
(function () {
  "use strict";
  var box = document.querySelector("[data-demo]"); if (!box) return;
  var NS = "http://www.w3.org/2000/svg", svg = box.querySelector("svg"), eq = box.querySelector("[data-eq]"), r2 = box.querySelector("[data-r2]"), says = box.querySelector("[data-says]");
  var L = 56, R = 624, T = 16, B = 344; // plot area; x runs 0 to 10, y runs 0 to 50
  var start = [[1, 11], [2, 17], [2.8, 13], [3.6, 22], [4.5, 21], [5.4, 29], [6.2, 26], [7.1, 35], [8.2, 34], [9.2, 42]], pts;
  function px(x) { return L + x / 10 * (R - L); } function py(y) { return B - y / 50 * (B - T); }
  function el(n, a, to) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); (to || svg).appendChild(e); return e; }
  for (var g = 0; g <= 50; g += 10) { el("line", { x1: L, x2: R, y1: py(g), y2: py(g), "class": g ? "grid" : "axis" }); el("text", { x: L - 10, y: py(g) + 5, "text-anchor": "end" }).textContent = g; }
  for (g = 0; g <= 10; g += 2) el("text", { x: px(g), y: B + 24, "text-anchor": "middle" }).textContent = g;
  el("text", { x: (L + R) / 2, y: B + 50, "text-anchor": "middle" }).textContent = "Hours of training";
  el("text", { x: 14, y: (T + B) / 2, "text-anchor": "middle", transform: "rotate(-90 14 " + (T + B) / 2 + ")" }).textContent = "Test score";
  var gaps = start.map(function () { return el("line", { "class": "gap" }); }), fit = el("line", { "class": "fit" });
  var dots = start.map(function (_, i) {
    var d = el("g", { "class": "pt", tabindex: 0, role: "img" }); el("circle", { r: 22, "class": "hit" }, d); el("circle", { r: 9 }, d);
    d.addEventListener("pointerdown", function (e) { d.setPointerCapture(e.pointerId); d.classList.add("held"); e.preventDefault(); d.focus({ preventScroll: true }); });
    d.addEventListener("pointermove", function (e) {
      if (!d.hasPointerCapture(e.pointerId)) return;
      var q = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
      put(i, (q.x - L) / (R - L) * 10, (B - q.y) / (B - T) * 50);
    });
    ["pointerup", "pointercancel"].forEach(function (n) { d.addEventListener(n, function () { d.classList.remove("held"); }); });
    d.addEventListener("keydown", function (e) {
      var k = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0] }[e.key]; if (!k) return;
      e.preventDefault(); put(i, pts[i][0] + k[0], pts[i][1] + k[1]);
    });
    return d;
  });
  function put(i, x, y) { pts[i] = [Math.max(0, Math.min(10, x)), Math.max(0, Math.min(50, y))]; draw(); }
  function draw() {
    var n = pts.length, mx = 0, my = 0, sxy = 0, sxx = 0, syy = 0;
    pts.forEach(function (p) { mx += p[0] / n; my += p[1] / n; });
    pts.forEach(function (p) { sxy += (p[0] - mx) * (p[1] - my); sxx += (p[0] - mx) * (p[0] - mx); syy += (p[1] - my) * (p[1] - my); });
    var b = sxx ? sxy / sxx : 0, a = my - b * mx, R2 = sxx && syy ? sxy * sxy / (sxx * syy) : 0;
    // keep the line inside the plot
    var x0 = 0, x1 = 10; if (b) { var u = -a / b, v = (50 - a) / b; x0 = Math.max(0, Math.min(u, v)); x1 = Math.min(10, Math.max(u, v)); }
    set(fit, x0, a + b * x0, x1, a + b * x1);
    pts.forEach(function (p, i) {
      dots[i].setAttribute("transform", "translate(" + px(p[0]) + " " + py(p[1]) + ")");
      dots[i].setAttribute("aria-label", "Person " + (i + 1) + ": " + p[0].toFixed(1) + " hours, score " + p[1].toFixed(0));
      set(gaps[i], p[0], p[1], p[0], Math.max(0, Math.min(50, a + b * p[0])));
    });
    eq.textContent = "Score = " + a.toFixed(1) + (b < 0 ? " \u2212 " : " + ") + Math.abs(b).toFixed(1) + " \u00d7 hours";
    r2.textContent = "R\u00b2 = " + R2.toFixed(2);
    says.textContent = "In this sample, each extra hour goes with a score about " + Math.abs(b).toFixed(1) + " points " + (b < 0 ? "lower" : "higher") + ". Hours of training account for " + Math.round(R2 * 100) + "% of the differences in scores.";
  }
  function set(l, x1, y1, x2, y2) { l.setAttribute("x1", px(x1)); l.setAttribute("y1", py(y1)); l.setAttribute("x2", px(x2)); l.setAttribute("y2", py(y2)); }
  function reset() { pts = start.map(function (p) { return p.slice(); }); draw(); }
  box.querySelector("button").addEventListener("click", reset);
  reset(); box.hidden = false;
})();
