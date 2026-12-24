# IELTS Tower of Cohesion

A classroom game for IELTS Academic linking words (cohesive devices): Solo Ladder, Ladder Race, Team Battle and
Tower Run (3D), with a natural British voice (Emma). It installs as an app and works offline.

**Play or install:** https://tower.burckandereli.com/

## Install it as an app
- **iPhone / iPad:** open the link in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open the link in Chrome and tap **Install** (or menu ⋮ → **Install app**).
- **Windows / Mac / Chromebook (Chrome or Edge):** click the install icon at the right of the address bar, or the game's **📲 Install app** button.
- **Mac Safari:** File → **Add to Dock**.

The first visit saves the whole game (about 36 MB, including every voice recording) on the device.
After that it opens from its icon with no internet. When a new version is published, the game changes to it by
itself as it opens. If the player has already touched the page, it shows "A new version of the game is ready" with an
**Update now** button instead, so a game is never interrupted.

## Editing
`index.html` is the source; there is no separate build. After any change to `index.html`, `run/` or `voice/`:

1. Run `node build/release.mjs`. It gives `index.html` and `sw.js` the same new build id and lists every file and recording in `sw.js` with its SHA-256 sum.
2. Run `node build/release.mjs --check` and `node --test build/*.test.mjs`.
3. Push to `main`. GitHub Pages publishes it, and players get it the next time they open the game.

An installed copy refuses a file that does not match its sum. So an update made while GitHub is still publishing changes nothing:
the player keeps the whole old version and gets the new one at a later opening. A recording replaced under the same name is
fetched again by itself; the others stay on the device.

Question ids are positions in `QUESTIONS` and are stored on players' devices, so edit questions in place: never delete or reorder them, and add new ones to `BEYOND`.

## The address
tower.burckandereli.com is the Cloudflare Worker in `edge/`, which passes the GitHub Pages copy on. Deploy it only when `edge/`
changes, and before pushing a new `sw.js` that needs it: `npx wrangler deploy --config edge/wrangler.jsonc`

## Tower Run
The 3D run up the outside of the tower lives in `run/` and is loaded only when a player opens it.

- `rules.js`: which linkers stand at a gate, hearts, second chances, chapters and points. No screen code, so it can be tested: `node --test build/*.test.mjs`
- `world.js`: the tower, the climber, the gates and the sky. Everything is built in code, there are no model files.
- `run.js` and `run.css`: the screens, the controls and the loop. It reaches the game through `window.towerHost` in `index.html`.
- `music.js`: the music, played live by the browser.
- `three.js`: a small build of three.js 0.188.0. To make it again: `npm i three@0.188.0 esbuild` in an empty folder, copy `build/three-entry.mjs` there, then `npx esbuild three-entry.mjs --bundle --minify --format=esm --target=safari15 --legal-comments=inline --outfile=three.js`
- `cover.jpg`: the picture on the lobby card, taken from the game.

To try scenes by hand, open Tower Run, then run `await import('./build/play-test.js')` in the browser console.
