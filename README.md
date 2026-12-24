# Khayyam Enterprises website

Plain HTML, CSS and JavaScript. No build step and no libraries: open `index.html` or serve the folder.

- `index.html`: the group logo with its four companies around it, then one screen per company
- `construction.html`, `trader.html`, `bakery.html`, `consultancy.html`: one page per company
- `style.css`: layout and type. Every company colour is a variable at the top
- `js/blocks.js`: the 3D blocks. Each shape (city, flour, cake, pastry, model, fit, data) is a function under "shapes"; camera and background are in `STAGES`
- `js/site.js`: links scrolling, the home page logos and the business picker to the blocks
- `js/logo-grid.js`: the logos as blocks

**Changing a company colour:** change its variables in `style.css` and the colour inside its file in `images/logos/`.

**Changing a logo shape:** replace the picture in `tools/logo-shapes/`, run `python tools/make-logo-grid.py`, and replace the flat logo in `images/logos/` (or `images/logo-mark.svg`).

**Adding a team member:** add a record to `team/people.js` and a photo to `images/team/`. A company with no people shows no team section.

**Contact details:** `contact.html`, `khayyam-enterprises.vcf` (the Save contact file) and the scan codes in `images/qr/`.

**Adding photos:** each company page has a marked photo slot. Put pictures in `images/photos/`.

Font: Mona Sans, SIL Open Font License (`fonts/LICENSE.txt`).
