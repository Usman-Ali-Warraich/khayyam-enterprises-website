/* Consultancy page: the services as tabs, the code examples, and the small sample dashboard. */
(function () {
  "use strict";
  var bar = document.querySelector(".svc-tabs"); if (!bar) return;
  var tabs = [].slice.call(bar.querySelectorAll("[role=tab]"));
  function pick(i, focus, quiet) {
    tabs.forEach(function (t, k) {
      var on = k === i, p = document.getElementById(t.getAttribute("aria-controls"));
      t.setAttribute("aria-selected", on); t.tabIndex = on ? 0 : -1; p.hidden = !on; p.classList.toggle("in", on && !quiet);
    });
    if (focus) tabs[i].focus({ preventScroll: true });
    if (!quiet) bar.scrollTo({ left: tabs[i].offsetLeft - bar.offsetLeft - 30, behavior: "smooth" });
  }
  bar.hidden = false;
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { pick(i); });
    t.addEventListener("keydown", function (e) {
      var n = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key]; if (n === undefined) return;
      e.preventDefault(); pick((n + tabs.length) % tabs.length, true);
    });
  });
  function byHash() { var i = tabs.findIndex(function (t) { return "#" + t.getAttribute("aria-controls") === location.hash; }); if (i >= 0) { pick(i, false, true); document.getElementById("services").scrollIntoView(); } return i >= 0; }
  addEventListener("hashchange", byHash);
  if (!byHash()) pick(0, false, true);

  /* sample dashboard: made-up numbers for two made-up branches */
  var box = document.querySelector("[data-dash]"), svg = box.querySelector("svg"), NS = "http://www.w3.org/2000/svg";
  var A = [42, 38, 45, 51, 64, 78, 60], B = [30, 33, 29, 36, 48, 55, 47], days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"], price = [640, 520], time = [0.94, 0.88];
  function el(n, a, txt) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); if (txt) e.textContent = txt; return svg.appendChild(e); }
  var bars = days.map(function (d, i) { var x = 14 + i * 90; el("text", { x: x + 33, y: 222, "text-anchor": "middle", "class": "sm" }, d); return [el("rect", { x: x, width: 66, fill: i === 5 ? "#d4722a" : "#1f7a5c" }), el("text", { x: x + 33, "text-anchor": "middle", "class": "sm" })]; });
  el("line", { x1: 0, x2: 640, y1: 198, y2: 198, stroke: "#0f2a45", "stroke-width": 2 });
  var buttons = [].slice.call(box.querySelectorAll("button")), out = [].slice.call(box.querySelectorAll("[data-n]"));
  function show(k) {
    var v = A.map(function (a, i) { return k === 0 ? a + B[i] : k === 1 ? a : B[i]; }), sum = function (l) { return l.reduce(function (p, q) { return p + q; }, 0); }, a = sum(A), b = sum(B), wa = k === 2 ? 0 : a, wb = k === 1 ? 0 : b;
    bars.forEach(function (r, i) { var h = v[i] / 140 * 172; r[0].style.y = 198 - h + "px"; r[0].style.height = h + "px"; r[0].setAttribute("y", 198 - h); r[0].setAttribute("height", h); r[1].setAttribute("y", 190 - h); r[1].textContent = v[i]; });
    out[0].textContent = sum(v); out[1].textContent = Math.round((wa * price[0] + wb * price[1]) / (wa + wb)); out[2].textContent = Math.round((wa * time[0] + wb * time[1]) / (wa + wb) * 100) + "%";
    buttons.forEach(function (x, i) { x.setAttribute("aria-pressed", i === k); });
  }
  buttons.forEach(function (x, i) { x.addEventListener("click", function () { show(i); }); });
  show(0);
})();

/* code examples: each one types itself when it is chosen, or when it first comes on screen */
(function () {
  "use strict";
  var lab = document.querySelector(".lab"); if (!lab) return;
  var bar = lab.querySelector(".lab-tabs"), tabs = [].slice.call(bar.querySelectorAll("[role=tab]")), calm = matchMedia("(prefers-reduced-motion: reduce)");
  function pick(i, focus) {
    tabs.forEach(function (t, k) { t.setAttribute("aria-selected", k === i); t.tabIndex = k === i ? 0 : -1; document.getElementById(t.getAttribute("aria-controls")).hidden = k !== i; });
    if (focus) tabs[i].focus({ preventScroll: true });
  }
  bar.hidden = false; pick(0);
  tabs.forEach(function (t, i) {
    t.addEventListener("click", function () { pick(i); });
    t.addEventListener("keydown", function (e) { var d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); pick((i + d + tabs.length) % tabs.length, true); } });
  });
  if (calm.matches || !window.IntersectionObserver) return;
  lab.classList.add("ready");
  new IntersectionObserver(function (e, o) { if (e[0].isIntersecting) { lab.classList.add("run"); o.disconnect(); } }, { threshold: 0.15 }).observe(lab.querySelector(".codes-box"));
})();
