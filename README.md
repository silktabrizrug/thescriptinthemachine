# The Script in the Machine

A Critical Index of Perso-Arabic Writing Technology: fifty-three cards on the Arabic script and the machines built elsewhere to reproduce it.

This is the interactive index, a static site (HTML, CSS and plain JavaScript, no build step).

- **Neutral:** each card is a square, numbered as Unicode numbers a character (U+0001 to U+0035).
- **Flash:** every 5 seconds, while the page is idle, one sequence shows its images.
- **Hover a square:** it shows its image and the left panel becomes the card. Click to keep it open; Esc closes it.
- **Hover the card image:** it fills the panel.
- **Sequences:** hover a keyword in the footer to preview its path, click to keep it; sequence names on a card do the same.
- **Previous / next:** the arrows on the card, or the arrow keys.

## Files

- `data/cards.json`: the card text (title, body, caption, sources, sequences, see-also links), exported from the Figma catalogue and the project sheet.
- `images/XXXX.jpg`: one image per card, named by its hex number (0001.jpg … 0035.jpg). A card with no image shows its code instead.
- `index.html`, `style.css`, `app.js`: the page.

To preview locally: `python3 -m http.server` in this folder, then open http://localhost:8000.
