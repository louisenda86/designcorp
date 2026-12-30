# designcorp

Twelve MEJALISM CORP posters rebuilt as twelve full-window 3D anime worlds in three.js. Letters and objects are real mesh: grab them, throw them, press them, walk the camera around them. Each world loops in 30 seconds and comes with notes on its design, its history, and prompts for rebuilding it with an AI agent.

**Live site: https://louisenda86.github.io/designcorp/**

![The twelve worlds](img/worlds.jpg)

## Run it

There is no build step and nothing to install. The page uses JavaScript modules, so it needs a web server; opening `index.html` straight from disk will not work.

```sh
python3 -m http.server 8000
```

Then open http://localhost:8000. It needs a browser with WebGL 2. All paths are relative, so it can also be served from a subfolder, such as a GitHub Pages project site.

## Controls

| Input | What it does |
|---|---|
| Drag empty space | Look around |
| Wheel or pinch | Zoom |
| Drag or press an object | Carry it or hit it |
| ← → | Change world |
| ↑ ↓ | Change something in that world: sun, gravity, swell, glass |
| X | Show the wireframe mesh |
| P | Show the original moving poster |
| R | Reset the camera |
| I | Notes |
| H | Hide the controls |
| M | Sound |
| Space | Pause |

## Where things are

| Path | Contents |
|---|---|
| `js/main.js` | Page shell: loading, sizing, pointer and keys, the frame loop |
| `js/worlds/` | One file per world |
| `js/world.js` | Shared world engine: camera, bodies, picking, letters |
| `js/toon.js`, `js/film.js` | Cel shading, then ink lines, bloom, focus, grain and dither |
| `js/figure.js` | The character |
| `js/scene-move.js`, `js/scene-approach.js` | The robot arm and night flight scenes that two of the worlds are built on |
| `js/sheets/`, `js/press.js` | The original moving posters, drawn in shaders |
| `js/stage.js`, `js/sigil.js`, `js/ui.js` | Glass panels, thorn icons, notes |
| `js/words.js` | Every text, history link and prompt |
| `js/audio.js`, `audio/` | Sound |

## Credits

- Music: [Lofi Study](https://pixabay.com/music/beats-lofi-study-112191/) and [Good Night](https://pixabay.com/music/beats-good-night-lofi-cozy-chill-music-160166/) by FASSounds, from Pixabay, under the Pixabay Content License.
- [three.js](https://threejs.org) r180, MIT. See `vendor/LICENSE`.
- Fonts: Inter Tight, Geist Mono, Kode Mono and Zen Kaku Gothic, cut down to the characters used here, SIL Open Font License 1.1. See `fonts/licenses/`.
- Controls and mood follow [Night Pool](https://scenes.eddietree.xyz/night-pool/).
