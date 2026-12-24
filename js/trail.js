/* Home page: a dot leaves the group's logo and draws a line down the page as the visitor scrolls.
   It takes each company's colour on arrival and stops at the Contact button. */
(function () {
  "use strict";
  var hub = document.querySelector(".hub"), end = document.querySelector("[data-trail-end]"), main = document.querySelector("main");
  if (!hub || !end || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  var NS = "http://www.w3.org/2000/svg", stops = [].slice.call(document.querySelectorAll(".part[id]")), last = end.closest(".part");
  function make(tag, cls, to) { var e = document.createElementNS(NS, tag); e.setAttribute("class", cls); to.appendChild(e); return e; }
  var svg = document.createElementNS(NS, "svg"); svg.setAttribute("class", "trail"); svg.setAttribute("aria-hidden", "true");
  main.insertBefore(svg, main.firstChild);
  var line = make("path", "trail-line", svg);
  var marks = stops.map(function (s) { var g = make("g", "trail-stop", svg); g.dataset.at = s.id; make("circle", "", g).setAttribute("r", 8); return g; });
  var dot = make("g", "trail-dot", svg); make("circle", "", dot).setAttribute("r", 11);

  var W, H, startY, endY, endS, hold, table = [], total = 0, now = null, at = null, prev = 0, seen = -1, offset = 0;

  function top(e) { return e.getBoundingClientRect().top + scrollY; }
  function build() {
    W = document.documentElement.clientWidth; H = innerHeight;
    var phone = W <= 820, m = top(main), side = phone ? W - 11 : W * 0.49, far = phone ? 16 : W * 0.95;
    hold = phone ? 0.4 : 0.5;
    var cue = hub.querySelector(phone ? ".line" : ".down").getBoundingClientRect(), b = end.getBoundingClientRect();
    startY = cue.bottom + scrollY + (phone ? 16 : 10);
    endY = b.top + scrollY + b.height / 2;
    endS = Math.min(document.documentElement.scrollHeight - H, top(last));
    var p = [[W / 2, startY]];
    stops.forEach(function (s, i) {
      var y = top(s), next = i + 1 < stops.length ? top(stops[i + 1]) : endS;
      p.push([side, y + hold * H]); s._y = y + hold * H;
      marks[i].setAttribute("transform", "translate(" + side + " " + (s._y - m) + ")");
      // straight down beside the words, then a sweep across the page while the blocks change
      p.push([side, y + (hold + 0.3) * H]);
      if (next - y > 1.1 * H) p.push([far, (y + 0.3 * H + next) / 2 + hold * H]);
    });
    if (phone) p.push([side, endY - 46]);
    var x = b.right + 14, d = "M" + p[0][0] + " " + (p[0][1] - m);
    for (var i = 1; i < p.length; i++) d += curve(p[i - 1], p[i], m);
    // into the side of the Contact button
    var z = p[p.length - 1];
    d += "C" + z[0] + " " + (endY - m) + " " + z[0] + " " + (endY - m) + " " + x + " " + (endY - m);
    svg.setAttribute("width", W); svg.setAttribute("height", main.offsetHeight);
    line.setAttribute("d", d); total = line.getTotalLength(); table = [];
    for (var k = 0, n = 500; k <= n; k++) { var q = line.getPointAtLength(total * k / n); table.push([q.y + m, q.x]); }
    line.style.strokeDasharray = total + " " + total;
    now = null; seen = -1; offset = m;
  }
  function curve(a, b, m) { var h = (a[1] + b[1]) / 2 - m; return "C" + a[0] + " " + h + " " + b[0] + " " + h + " " + b[0] + " " + (b[1] - m); }
  function mix(a, b, k) { return a + (b - a) * Math.max(0, Math.min(1, k)); }

  // how far along the line the dot is for a scroll position
  function along(s) {
    if (s >= endS - 1) return total;
    var f = mix((startY) / H, hold, s / (0.8 * H));
    f = mix(f, (endY - endS) / H, (s - endS + 0.6 * H) / (0.6 * H));
    var y = s + f * H, lo = 0, hi = table.length - 1;
    while (hi - lo > 1) { var c = (lo + hi) >> 1; if (table[c][0] <= y) lo = c; else hi = c; }
    var r = table[hi][0] - table[lo][0];
    return total * (lo + (r > 0 ? Math.max(0, Math.min(1, (y - table[lo][0]) / r)) : 0)) / (table.length - 1);
  }

  function frame(t) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (t - prev) / 1000 || 0); prev = t;
    var goal = along(scrollY), was = now;
    now = now === null ? goal : now + (goal - now) * (1 - Math.exp(-dt * 14));
    if (Math.abs(goal - now) < 0.3) now = goal;
    if (seen !== scrollY) { seen = scrollY; svg.style.setProperty("--cut", Math.max(0, scrollY - offset) + "px"); } // the line fades out below the menu
    if (now === was) return;
    var q = line.getPointAtLength(now), y = q.y + top(main), here = "";
    line.style.strokeDashoffset = total - now;
    dot.setAttribute("transform", "translate(" + q.x + " " + q.y + ")");
    stops.forEach(function (s, i) { var on = y >= s._y - 4; marks[i].classList.toggle("on", on); if (on) here = s.id; });
    var done = now >= total - 2; if (done) here = "";
    if (here !== at) { at = here; svg.dataset.at = here; }
    end.classList.toggle("reached", done);
  }
  build();
  addEventListener("resize", build);
  if (document.fonts) document.fonts.ready.then(build);
  requestAnimationFrame(frame);
})();
