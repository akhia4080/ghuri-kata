# Ghuri Kata: Rooftop Kite Fight

A kite-cutting duel on the rooftops of Old Dhaka. Play: https://ghuri-kata.pplx.app

![Gameplay](screenshots/gameplay.png)

## How to play
- Drag the sky (or use arrow keys) to fly your string across a rival's string.
- Rival is PULLING: hold **Dheel** (A). Rival is LETTING GO: hold **Taan** (D).
- Cut all five rivals before you lose three kites.

## Run it
No build step. Open `index.html`, or run `python3 -m http.server` and visit http://localhost:8000.

## How AI was used
The game was built with Perplexity Computer, an AI agent: game idea options, code (HTML, CSS, canvas JavaScript), procedural art, synthesized Web Audio sound effects, automated play testing, and this submission material. No third-party game assets are used. Fonts: Baloo Da 2 and Hind Siliguri (Google Fonts).

## Code
- `index.html`: screens and controls
- `style.css`: layout for phone and desktop
- `game.js`: flight, string crossing, rivals, scenery and sound
