/* Consultancy page: the services as tabs, and the code examples. */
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
