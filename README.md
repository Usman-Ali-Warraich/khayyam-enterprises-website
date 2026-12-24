# Khayyam Enterprises website

Plain HTML, CSS and JavaScript. No build step and no libraries: open `index.html` or serve the folder.

- `style.css`: colours, type and layout
- `js/blocks.js`: the 3D blocks. Each shape (logo, city, flour, bread, data) is a function under "shapes"; backgrounds and camera are in `STAGES`
- `js/site.js`: links scrolling and the business picker to the blocks
- `js/logo-grid.js`: the logo as blocks

**Changing the logo:** run `python tools/make-logo-grid.py new-logo.png` and replace `images/logo-mark.svg`.

**Adding photos:** each business in `businesses.html` has a marked photo slot. Put pictures in `images/photos/`.

Font: Mona Sans, SIL Open Font License (`fonts/LICENSE.txt`).
