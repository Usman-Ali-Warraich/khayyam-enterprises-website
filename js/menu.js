/* Menu bar: the Businesses drop-down, the Menu button on phones, and the links to the parts of a company page. */
(function () {
  "use strict";
  document.documentElement.classList.add("menus");
  var header = document.querySelector("header"), menu = header.querySelector(".menu"), nav = document.getElementById("nav");
  var drop = nav.querySelector(".drop"), more = drop.querySelector("button"), late, since = 0;

  function open(v) { clearTimeout(late); drop.classList.toggle("open", v); more.setAttribute("aria-expanded", v); }
  // the mouse opens it on hover, so a click just after that does not close it again
  more.addEventListener("click", function (e) { var v = drop.classList.contains("open"); if (!(v && e.timeStamp - since < 500)) open(!v); });
  drop.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse" && !drop.classList.contains("open")) { since = e.timeStamp; open(true); } else clearTimeout(late); });
  drop.addEventListener("pointerleave", function (e) { if (e.pointerType === "mouse") { clearTimeout(late); late = setTimeout(function () { open(false); }, 180); } });
  drop.addEventListener("focusout", function (e) { if (!drop.contains(e.relatedTarget)) open(false); });

  function panel(v) { nav.classList.toggle("open", v); menu.setAttribute("aria-expanded", v); menu.textContent = v ? "Close" : "Menu"; }
  menu.hidden = false;
  menu.addEventListener("click", function () { panel(!nav.classList.contains("open")); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    if (drop.classList.contains("open")) { open(false); if (drop.contains(document.activeElement)) more.focus(); }
    if (nav.classList.contains("open")) { panel(false); menu.focus(); }
  });
  document.addEventListener("pointerdown", function (e) { if (!header.contains(e.target)) { panel(false); open(false); } });
  addEventListener("pageshow", function (e) { if (e.persisted) { panel(false); open(false); } });

  // parts of this page: show the ones that have something in them, mark the one on screen
  var secs = header.querySelector(".secs"); if (!secs) return;
  var links = [].slice.call(secs.querySelectorAll("a")).filter(function (a) {
    var t = document.querySelector(a.getAttribute("href")); a.hidden = !t || t.hidden; a._to = t; return !a.hidden;
  }), now = null;
  function mark() {
    var on = links[0], line = header.offsetHeight + innerHeight * 0.35;
    links.forEach(function (a) { if (a._to.getBoundingClientRect().top <= line) on = a; });
    if (on === now) return;
    if (now) now.removeAttribute("aria-current");
    now = on; on.setAttribute("aria-current", "true");
    secs.scrollTo({ left: on.offsetLeft - secs.offsetLeft - 40, behavior: "smooth" });
  }
  addEventListener("scroll", mark, { passive: true }); addEventListener("resize", mark); mark();
})();
