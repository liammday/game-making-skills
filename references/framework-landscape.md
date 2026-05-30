# Framework landscape

A first-party survey of the browser-game libraries this repo cares about: what each one is for, how it's licensed, the **pinned** CDN URL to load it from, whether it needs a build step, how mature it is, and how reliably an LLM can write correct code against it.

Two scopes:

- **Wave 1 (what we build today)** — vanilla HTML5 Canvas 2D, plus four single-purpose libraries (`matter.js`, `Howler.js`, `tween.js`, `nipplejs`) loaded as CDN `<script>` globals. Zero build step, maximum LLM-reliability.
- **Wave 2 (the engine roadmap)** — Phaser 3, Three.js, Babylon.js, PixiJS, Kaplay. Documented here so the choice is grounded, but deliberately out of scope for the first wave (see the design spec §13).

The selection bias throughout is **LLM-reliability over novelty**: prefer the most stable, most-documented option, prefer a single script-tag global over an import-map or async-WASM init, and **pin every major version** (see the warning section at the end). "LLM-friendliness" below scores API stability, the volume and quality of docs/examples likely to be in training data, single-file/script-tag ergonomics, and footgun density — on a rough 1–5 scale (5 = an LLM almost always gets it right).

> Star counts and version numbers are point-in-time (early 2026) and will drift. Treat them as relative signals of maturity, not live figures.

---

## Wave 1 — the zero-build stack

This is the entire first-wave toolkit. Everything loads from a CDN as a `<script>` global, runs by serving the folder over a local static server, and deploys to any static host. No npm, no bundler, no transpile.

### Rendering & core loop

| Library | Purpose | Licence | Pinned CDN | Build step? | Maturity | LLM-friendliness |
|---|---|---|---|---|---|---|
| **Bare HTML5 Canvas** | The 2D drawing context, with a hand-rolled game loop, collision, and asset code | Web standard | n/a (built into every browser) | No | Universal, never deprecated | **5** — zero version drift, fully represented in training data, no framework footguns. The trade-off: you write the loop, collision and asset-loading code yourself (the `game-loop`, `canvas-2d` and `game-input` skills give you the canonical versions) |

Bare Canvas is the wave-1 default for a reason: there is no API to get out of date, so the model can't hallucinate a renamed method or a changed constructor signature. The cost is that the cross-cutting discipline (fixed-timestep loop, DPR-correct sizing, audio unlock) lands on us — which is exactly what the skills in this repo encode.

### Physics — `matter.js`

| Library | Purpose | Licence | Pinned CDN | Build step? | Maturity | LLM-friendliness |
|---|---|---|---|---|---|---|
| **matter.js** | 2D rigid-body physics — arcadey, approachable, easy to wire to a canvas | MIT | `https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.20.0/matter.min.js` (global `Matter`) | No | v0.20.0 (~2024); infrequently but still maintained | **5** — the most-documented JS physics library; a simple `Engine` / `World` / `Bodies` model that integrates trivially with a hand-drawn canvas. The default casual-physics pick |

Load it as a `<script>` before your module; it exposes a single global `Matter`. Step the engine **on the fixed timestep** (`Matter.Engine.update(engine, CONFIG.fixedDtMs)` inside `update()`), and **draw the bodies yourself** onto the canvas (iterate `Composite.allBodies` and stroke `body.vertices`) rather than using Matter's debug renderer — see the `game-physics-matter` skill.

### Audio — `Howler.js`

| Library | Purpose | Licence | Pinned CDN | Build step? | Maturity | LLM-friendliness |
|---|---|---|---|---|---|---|
| **Howler.js** | Game audio: sprites, loops, pooling, and crucially the mobile autoplay-unlock | MIT | `https://cdnjs.cloudflare.com/ajax/libs/howler/2.2.4/howler.min.js` (globals `Howl` / `Howler`) | No | v2.2.4; mature and stable | **5** — the obvious SFX/music default; handles the mobile autoplay-unlock dance that trips up raw Web Audio |

Exposes `Howl` and `Howler` globals. The one rule you cannot skip: **unlock audio on the first user gesture** (`Howler.ctx.resume()` or a play call on `pointerup`) — mobile browsers block audio until then. See `game-audio`.

### Tweening / juice — `tween.js`

| Library | Purpose | Licence | Pinned CDN | Build step? | Maturity | LLM-friendliness |
|---|---|---|---|---|---|---|
| **tween.js** | Tweening and easing for UI and game-feel animation | MIT | `https://unpkg.com/@tweenjs/tween.js@23/dist/tween.umd.js` (global `TWEEN`) | No | v23; small, stable, long-lived | **4** — small and stable; the classic `new TWEEN.Tween().to().start()` pattern. One footgun: you must call `TWEEN.update()` once per frame or nothing animates |

Exposes the `TWEEN` global. The required-every-frame `TWEEN.update(now)` call in your render step is the single thing the model forgets — the `game-juice` skill makes it explicit. Note the package is `@tweenjs/tween.js` (the bare `tween.js` name is a different, unrelated package).

### Mobile controls — `nipplejs`

| Library | Purpose | Licence | Pinned CDN | Build step? | Maturity | LLM-friendliness |
|---|---|---|---|---|---|---|
| **nipplejs** | An on-screen virtual joystick for touch movement | MIT | `https://cdnjs.cloudflare.com/ajax/libs/nipplejs/0.8.1/nipplejs.js` (global `nipplejs`) | No | v0.8.1; small and stable | **4** — single-purpose and well-scoped; the standard answer for analogue movement on a touchscreen |

Single-purpose: drop it in when a game needs analogue directional movement on mobile. For tap/aim/drag interactions, Pointer Events (see `game-input`) are enough and you don't need it.

### Wave-1 default stacks

- **Trivial single-mechanic game (Snake, Flappy, Tetris):** bare Canvas alone.
- **Physics game (the slingshot, stacking, pinball):** bare Canvas + `matter.js` + `Howler.js` + `tween.js`, plus `nipplejs` only if it needs a touch joystick.
- **Cross-cutting always:** pin major versions, serve over `http://localhost` (never `file://`), CC0/Kenney assets, ship to Netlify drop or GitHub Pages.

---

## Wave 2 — the engine roadmap (out of scope now)

These are fuller frameworks documented for the wave-2 roadmap (design spec §13). They are deliberately **excluded from wave 1** to keep the first wave LLM-reliable and zero-build — each one trades some script-tag simplicity or API stability for power. When we add them, each gets its own skill (`game-phaser`, `game-three`, etc.).

### 2D engines

| Library | Purpose | Licence | Pinned CDN | Build step? | Maturity | LLM-friendliness |
|---|---|---|---|---|---|---|
| **Phaser 3** | Full 2D game framework — Canvas+WebGL, physics, input, audio, tilemaps | MIT | `https://cdn.jsdelivr.net/npm/phaser@3.90.0/dist/phaser.js` (global `Phaser`) | No (single global) | ~39.7k★; v3.90 (May 2025). **v4.x now exists (v4.1, Apr 2026)** | **5 — *if pinned to v3*.** Huge corpus, very stable v3 API. **Pin v3 explicitly**, or the model will mix in hallucinated v4 APIs |
| **PixiJS** | Fast 2D *renderer* (not a full game engine — no physics/input/audio) | MIT | `https://cdn.jsdelivr.net/npm/pixi.js@8/dist/pixi.min.mjs` (UMD/ESM) | No | ~45.8k★; v8.x (WebGPU + WebGL) | **4** — fast and mature, but v8 rewrote init/API (`await app.init()`) while most training data emits v6/v7 patterns. You supply physics/input/audio yourself |
| **Kaplay** (ex-Kaboom) | Tiny all-in-one 2D engine with a component/tag API | MIT | `https://unpkg.com/kaplay@3001.0.0/dist/kaplay.js` (pin a concrete version, not `@latest`) | No | ~1.6k★; alpha churn (`4000.0.0-alpha`, May 2026) | **3** — concise single-file API, but training data is mostly old *Kaboom* (`kaboom()` vs `kaplay()`) and the project is in alpha flux. Pin a known-good version |

The wave-2 2D default is **Phaser 3, pinned**, when a game outgrows bare Canvas (it wants tilemaps, a built-in scene manager, arcade/Matter physics integration, and an asset pipeline out of the box).

#### A note on engines we considered and set aside for wave 1

For completeness — these came up in the survey but aren't on the near roadmap:

- **p5.js** (LGPL-2.1) — a superb teaching/creative-coding canvas library with a huge corpus, but it's **LGPL not MIT**, has no scenes/physics, and v2.0 introduced breaking changes (pin v1). The licence and the lack of game structure keep it off our list; bare Canvas covers the same simple-game niche MIT-cleanly.
- **LittleJS** (MIT) — architecturally the best *true* single-file full engine, but a smaller corpus makes it riskier for an LLM than Phaser.
- **Excalibur.js** (BSD-2-Clause) and **melonJS** (MIT) — clean engines, but pre-1.0 / ESM-first ergonomics and thinner recent example corpora lower LLM-reliability.

### 3D engines

| Library | Purpose | Licence | Pinned CDN | Build step? | Maturity | LLM-friendliness |
|---|---|---|---|---|---|---|
| **Three.js** | The de-facto WebGL 3D library | MIT | Import-map → `https://cdn.jsdelivr.net/npm/three@0.184.0/build/three.module.js` | No, but **needs an import-map** for ESM + addons | ~113k★; r184 (Apr 2026) | **4** — the biggest 3D corpus and a stable core. Footguns: `rNNN` micro-version changes, and the ESM-only switch that **removed the global `THREE`** — you must use an import-map (see below) |
| **Babylon.js** | Full 3D engine — PBR, physics, GUI, in-browser editor | Apache-2.0 | `https://cdn.babylonjs.com/babylon.js` (global `BABYLON`) | No (single UMD global) | ~24k★; v8.0 (Mar 2025) | **4** — the single UMD global is friendlier than Three's import-map, and the docs are excellent. Apache-2.0 (permissive) |

For wave-2 3D, **Three.js (pinned `rNNN`) via an import-map** is the default; **Babylon.js** is the zero-import-map-friction alternative when you'd rather load one UMD global.

Three.js no longer ships a global `THREE` build, so a plain `<script>` won't work — load it through an import-map:

```html
<script type="importmap">
{
  "imports": {
    "three": "https://cdn.jsdelivr.net/npm/three@0.184.0/build/three.module.js",
    "three/addons/": "https://cdn.jsdelivr.net/npm/three@0.184.0/examples/jsm/"
  }
}
</script>
<script type="module">
  import * as THREE from 'three';
  import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
  // ...
</script>
```

**WebGL vs WebGPU:** Three.js WebGPU has been production-ready since r171 (`three/webgpu`, with an automatic WebGL2 fallback) and Babylon 8.0 ships native WebGPU/WGSL, while PixiJS v8 still defaults to WebGL. The recommendation for AI-authored games is to **default to WebGL** (universally supported, the bulk of the example corpus) and treat WebGPU as opt-in.

### Other libraries the survey ranked low for zero-build

Documented so the "why not these?" is on the record:

| Library | Class | Licence | Why not (for zero-build / LLM use) |
|---|---|---|---|
| **planck.js** | Physics (Box2D port, accurate/deterministic) | MIT | Verbose Box2D model; API shifted (`planck-js` → `planck`). Use only when matter.js isn't accurate enough |
| **Rapier** | Physics (Rust→WASM, fast/deterministic) | Apache-2.0 | The best engine, but **WASM needs async init / a bundler** — blocks the no-build constraint. Skip for vibe-coding |
| **p2.js** | Physics (2D rigid body) | MIT | Superseded by matter.js |
| **Tone.js** | Audio (Web Audio synthesis/sequencing) | MIT | Great for *musical* games, but heavier and needs a `Tone.start()` unlock. Howler is the simpler SFX/music default |
| **XState** | State machines / statecharts | MIT | Powerful, but v5 rewrote the API; a plain `switch(state)` scene machine is simpler for most games (see `game-state-save`) |
| **bitECS** | Data-oriented ECS | MIT-ish | Fast and tiny, but an unusual API that's sparse in training data; most arcade games don't need an ECS |

---

## CRITICAL: pin major versions

**Version drift is the single biggest cause of incorrect AI-generated game code.** A model trained on a mix of v6, v7 and v8 of a library will confidently blend their APIs — calling a constructor that changed signature, awaiting an `init()` that didn't used to exist, or using a global that a later release removed. The fix is cheap and total: **always load a specific, pinned version**, and tell the model which major it is.

The rules:

1. **Always pin a concrete version in the CDN URL.** Use `phaser@3.90.0`, not `phaser`; `three@0.184.0`, not `three`. Avoid `@latest` and bare-name URLs entirely — they silently jump majors and break overnight.
2. **State the major version in code comments and in the prompt context.** A `<!-- Phaser 3.90 (v3 API) -->` comment near the script tag keeps later edits on the right API surface.
3. **Watch the known major-version traps:**
   - **Phaser** — v4 exists; **pin v3** or you'll get v4 hallucinations mixed in.
   - **PixiJS** — v8 changed init to `await app.init()`; older corpus uses the synchronous `new PIXI.Application()`.
   - **Three.js** — the ESM-only switch **removed the global `THREE`**; you must use an import-map. Micro `rNNN` changes also shift addon paths.
   - **Kaplay** — was *Kaboom* (`kaboom()` → `kaplay()`); training data is mostly the old name, and it's in alpha. Pin a concrete version.
   - **p5.js** — v2.0 is breaking; **pin v1** for the familiar API.
   - **XState** — v5 is a full rewrite vs v4.
4. **Prefer a single script-tag global over an import-map or async-WASM init.** Fewer moving parts means fewer ways for a generated edit to go wrong — this is a large part of why wave 1 is bare Canvas + four single-global libraries, and why Babylon (one UMD global) scores as LLM-friendly as Three (import-map) despite a smaller corpus.

If a generated game suddenly stops working "for no reason", an un-pinned CDN dependency that rolled to a new major is the first thing to check.

---

## Static hosting & distribution (no backend)

All wave-1 and wave-2 output is static files, so any static host works. The trade-offs:

| Platform | How | Pros | Cons |
|---|---|---|---|
| **GitHub Pages** | Push static files to a repo | Free, git-native, custom domain + HTTPS, durable | Needs a git repo + push; not drag-and-drop; SPA-routing quirks |
| **Netlify drop** | Drag a folder onto `app.netlify.com/drop` | Zero-config, no git, no build — the fastest path to a live URL | Free-tier limits; an account to keep the URL |
| **itch.io (HTML5)** | Zip with `index.html`, mark "playable in browser" | Built-in game audience + discovery, embeds the canvas, supports donations | Sandboxed-iframe config; games only |
| **Vercel** | Git import or CLI | Fast global CDN, trivial for framework output | Optimised for frameworks; overkill for a single static folder |

Quick guidance for AI-authored games: **Netlify drop** is the lowest-friction "share it now"; **GitHub Pages** is best when the code already lives in git; **itch.io** is the choice when you want players to *find* the game. See the `game-ship` skill and `references/assets-and-licensing.md` for the full deploy recipes.

---

## Sources

First-party prose above; the external claims rest on:

- **Library docs & repos:** [Phaser](https://phaser.io/), [PixiJS](https://pixijs.com/), [Kaplay](https://kaplayjs.com/), [Three.js](https://threejs.org/), [Babylon.js](https://www.babylonjs.com/), [matter.js](https://brm.io/matter-js/), [Howler.js](https://howlerjs.com/), [tween.js](https://github.com/tweenjs/tween.js), [nipplejs](https://github.com/yoannmoinet/nipplejs), [planck.js](https://piqnt.com/planck.js/), [Rapier](https://rapier.rs/), [Tone.js](https://tonejs.github.io/), [XState](https://stately.ai/docs).
- **CDNs:** [jsDelivr](https://www.jsdelivr.com/), [cdnjs](https://cdnjs.com/), [unpkg](https://unpkg.com/) — for the pinned URLs above.
- **Background:** [MDN — Canvas API](https://developer.mozilla.org/en-US/docs/Web/API/Canvas_API) and [MDN — WebGL/WebGPU](https://developer.mozilla.org/en-US/docs/Web/API/WebGPU_API); the MIT engine-selection guidance distilled from [davila7/claude-code-templates](https://github.com/davila7/claude-code-templates) (credited in `CREDITS.md`).

See also: `references/best-practices.md` (the rulebook that turns these choices into discipline) and `references/assets-and-licensing.md` (CC0 assets + hosting in depth).
