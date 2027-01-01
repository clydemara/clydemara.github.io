# Mama's Maukab Garden

A small, cozy pixel garden for one player. Plain files: no server, no build step. Open `index.html` from any static host.

- `js/data.js` prices, things, animals, weather, pieces of land. `js/plants.js` the 70 kinds of plants and how long each one grows.
- `js/fish.js` the 50 river catches: where and when each one bites, its price, its small game. The hints in the collection are written from these numbers, so they are always true.
- `js/river.js` the river and casting. `js/bites.js` the nine small fishing games.
- `js/game.js` growing, hearts, weather, visits. A grown plant can never die.
- `js/draw.js` and `js/scene.js` the picture. `js/catch.js` the nine animal catches. `js/ui.js` buttons, shop, windows, touch.
- `js/state.js` the save: new garden, checks on old saves, backup text. Stored on the device under `little-garden`, with the last good copy in `little-garden-before` and up to three gardens put aside by "Reset the game" in `little-garden-old`.
- `js/claude-save.js` only works on a private page inside Claude. It does nothing anywhere else.
- `sw.js` lets the game open without internet.
- `img/` and `js/sprites.js` are made by the art kit. Every drawing has its real size.

## When you change the game

- Never rename the save keys or an existing plant, thing, animal or fish id. A saved garden would lose it.
- Raise the number in every `?v=2` (`index.html`, `css/style.css`, `js/draw.js`) and in `sw.js`, so a new version never mixes with old files.
- Keep the address of the game. The garden is saved on the device for that address only.
- Open an older saved garden in the new version before it goes out.

Font: Jersey 10, SIL Open Font License (`fonts/OFL-jersey-10.txt`).
