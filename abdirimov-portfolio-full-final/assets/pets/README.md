# Original pet runtime

These local JavaScript modules are copied from the public pet runtime used by https://jahongir.kompakt.uz/ and are loaded locally by the portfolio:

- `core.js` — shared canvas animation and movement runtime
- `cat.js`, `fox.js`, `dog.js`, `hedgehog.js`, `owl.js` — original animal renderers and behavior; `dog.js` is shown as Corgi in the selector

The reference pets are drawn and animated in JavaScript on canvas. The site does not use separate PNG, WebP, GIF, or SVG character sprite files for these animals. The portfolio selector keeps its existing layout and loads the chosen original renderer.
