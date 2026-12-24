/* Builds the "Our team" section of a company page from team/people.js. */
(function () {
  "use strict";
  var box = document.querySelector("[data-team]");
  var people = box && (window.KHAYYAM_TEAM || {})[box.dataset.team];
  if (!people || !people.length) return;
  var list = box.querySelector("ul");
  function add(parent, tag, text, cls) {
    if (!text) return null;
    var e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls;
    return parent.appendChild(e);
  }
  function link(parent, text, href, name) {
    var a = add(parent, "a", text); a.href = href; a.setAttribute("aria-label", text + ": " + name);
    if (/^http/.test(href)) { a.target = "_blank"; a.rel = "noopener"; }
  }
  function digits(n) { return n.replace(/\D/g, ""); }
  function web(u) { return /^https:\/\//.test(u || ""); }
  people.forEach(function (p) {
    var li = add(list, "li", " "), pic = add(li, "div", " ", "photo"), img = document.createElement("img");
    li.firstChild.remove();
    img.src = p.photo || "images/logo-mark.svg"; img.alt = p.photo ? "Photo of " + p.name : ""; img.loading = "lazy";
    if (!p.photo) pic.classList.add("none");
    pic.appendChild(img);
    add(li, "h3", p.name);
    add(li, "p", [p.role, p.area].filter(Boolean).join(", "), "role");
    add(li, "p", p.degree); add(li, "p", p.expertise); add(li, "p", p.bio, "bio");
    var row = document.createElement("div"); row.className = "links";
    if (p.phone) link(row, "Call", "tel:+" + digits(p.phone), p.name);
    if (p.whatsapp) link(row, "WhatsApp", "https://wa.me/" + digits(p.whatsapp), p.name);
    if (web(p.linkedin)) link(row, "LinkedIn", p.linkedin, p.name);
    if (web(p.scholar)) link(row, "Google Scholar", p.scholar, p.name);
    if (row.children.length) li.appendChild(row);
  });
  box.hidden = false;
})();
