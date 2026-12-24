/* Shows the photos listed in photos.js: the first one is put together tile by tile over the blocks as the visitor scrolls. */
(function () {
  "use strict";
  var box = document.querySelector("[data-gallery]"), list = box && (window.KHAYYAM_PHOTOS || {})[box.dataset.gallery];
  if (!list || !list.length) return;
  function photo(p, lazy) {
    var f = document.createElement("figure"), i = document.createElement("img");
    i.src = "photos/" + p.file; i.alt = p.alt || p.caption || ""; if (lazy) i.loading = "lazy"; f.appendChild(i);
    if (p.caption) { var c = document.createElement("figcaption"); c.textContent = p.caption; f.appendChild(c); }
    return f;
  }
  var big = box.querySelector(".real"), first = photo(list[0]), calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  big.appendChild(first); box.hidden = false;
  if (!calm) {
    var img = first.querySelector("img"), tiles = document.createElement("div"), X = 10, Y = 6; tiles.className = "tiles"; tiles.setAttribute("aria-hidden", "true");
    for (var y = 0; y < Y; y++) for (var x = 0; x < X; x++) {
      var t = document.createElement("i"), late = (Y - 1 - y) / Y * 0.6 + ((x * 7 + y * 3) % 10) / 10 * 0.3; // from the ground up
      t.style.cssText = "background-image:url('" + encodeURI("photos/" + list[0].file) + "');background-position:" + x / (X - 1) * 100 + "% " + y / (Y - 1) * 100 + "%;--late:" + late.toFixed(2);
      tiles.appendChild(t);
    }
    img.classList.add("under"); first.insertBefore(tiles, img.nextSibling);
    var move = function () {
      var r = big.getBoundingClientRect(), p = (innerHeight * 0.75 - r.top) / (innerHeight * 0.75);
      tiles.style.setProperty("--p", Math.max(0, Math.min(1, p)).toFixed(3));
      first.classList.toggle("whole", p >= 1); // all tiles in place: show the photo itself
    };
    addEventListener("scroll", move, { passive: true }); addEventListener("resize", move); move();
  }
  var rest = box.querySelector(".shots");
  if (list.length > 1) { list.slice(1).forEach(function (p) { rest.appendChild(photo(p, true)); }); rest.hidden = false; }
})();
