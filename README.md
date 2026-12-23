# IELTS Tower of Cohesion

A classroom game for IELTS Academic linking words (cohesive devices): Solo Ladder, Ladder Race and Team Battle,
with a natural British voice (Emma). It installs as an app and works offline.

**Play or install:** https://tower.burckandereli.com/

## Install it as an app
- **iPhone / iPad:** open the link in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open the link in Chrome and tap **Install** (or menu ⋮ → **Install app**).
- **Windows / Mac / Chromebook (Chrome or Edge):** click the install icon at the right of the address bar, or the game's **📲 Install app** button.
- **Mac Safari:** File → **Add to Dock**.

The first visit saves the whole game (about 36 MB, including every voice recording) on the device.
After that it opens from its icon with no internet. When a new version is published, the game shows
"A new version of the game is ready" with an **Update now** button.

## Editing
`index.html` is the source; there is no separate build. After any change to `index.html` or `voice/`:

1. Run `node build/release.mjs`. It lists every recording for offline use and gives `index.html` and `sw.js` the same new build id.
2. Run `node build/release.mjs --check`.
3. Push to `main`. GitHub Pages publishes it, and players see the update button.

Question ids are positions in `QUESTIONS` and are stored on players' devices, so edit questions in place: never delete or reorder them, and add new ones to `BEYOND`.
