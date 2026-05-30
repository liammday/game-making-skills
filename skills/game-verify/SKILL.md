---
name: game-verify
description: "Prove a browser game actually runs before claiming it's done. Starts a local static server, loads the game in a headless/preview browser, and asserts zero uncaught console errors, a non-blank canvas, and window.__gameReady === true. Use when the user says 'verify the game', 'does it run', 'smoke test', 'check for console errors', 'test the game', 'is it broken', or before shipping any zero-build browser game."
---

# game-verify — prove the game actually runs

## When to use

Use this whenever a browser game (or a change to one) needs to be confirmed
working before you claim it's done. Triggers: "verify the game", "does it
run", "smoke test", "check for console errors", "test the game", "is it
broken". This is the gate `browser-game` runs after a build and before
offering `game-ship` — **"it probably runs" is how broken games ship**, so a
load is never optional. It applies to zero-build games only: plain
HTML/CSS/JS served over a local static HTTP server, no bundler, no backend.

## The rule / quickstart

Two layers, both required: **pure logic** is unit-tested in Node; the **whole
game** is loaded headlessly and probed. Never trust pixels or a manual glance.

```bash
# 1. Unit-test the pure logic (fast, no browser) — see best-practices §9.
node --test examples/01-slingshot/test/

# 2. Serve over http://localhost — NEVER file:// (best-practices §10).
bash examples/01-slingshot/serve.sh 8012 &

# 3. Load headlessly and assert. With Claude Preview MCP:
#    preview_start   → open http://localhost:8012
#    preview_eval    → run the probe below
#    preview_console_logs → confirm zero uncaught errors
#    preview_screenshot   → confirm a non-blank canvas
```

The canonical browser probe (run via `preview_eval`, or the Chrome MCP
JavaScript tool):

```js
({
  ready:  window.__gameReady === true,                 // bootstrap completed
  canvas: !!document.querySelector('canvas'),          // canvas mounted
  state:  window.__state && window.__state.state,      // optional live state
})
```

The game **passes** iff all three hold and console logs show no uncaught
errors:

1. **Zero uncaught console errors** — a thrown module error, a `404` on an
   asset, or a crashed loop all surface here.
2. **A non-blank canvas** — screenshot the page and confirm pixels are drawn,
   not an empty page or a white frame.
3. **`window.__gameReady === true`** — the deterministic bootstrap hook the
   loop sets once the loop is running and assets are loaded (best-practices
   §9). Optionally read `window.__state` for a known state value (e.g.
   `"menu"`) to assert further.

## Serve, never file://

Always load the game over `http://localhost`, never by double-clicking
`index.html`. Under `file://` the origin is `null`, which simultaneously
breaks ES-module `import`s, `fetch` of assets, and `decodeAudioData` — the
single most common "why won't my game load" trap (best-practices §10). Use
`python3 -m http.server` (the template's `serve.sh`), `npx serve`, or any
static server. Keep the server running across edits so you can re-probe after
each change. **Stop the server when verification is finished.**

## Headless / preview tooling

Use whichever preview surface is available — the assertions are identical:

- **Claude Preview MCP** — `preview_start` to open the served URL,
  `preview_eval` to run the probe, `preview_console_logs` to read uncaught
  errors, `preview_screenshot` for the non-blank-canvas check. Optionally
  drive a synthetic input (e.g. a pointer drag) and re-`eval` to confirm
  `window.__state` changed.
- **Chrome MCP** — the equivalent navigate / read-console / execute-JavaScript
  / screenshot tools.

Recommend that the game expose `window.__gameReady` and (optionally)
`window.__state` in dev so the preview browser has something deterministic to
read — without the hook, verification can only guess from pixels
(best-practices §9). The zero-build template already sets `window.__gameReady`.

## Reproducing and replaying bugs

Make bugs reproducible rather than chasing one-off symptoms (best-practices
§9/§10):

- **Seed + input-log replay.** Because the sim is deterministic given
  `(seed + inputs + fixed dt)`, a reported bug becomes a fixed starting state:
  record the seed (stored in the save) and the input log, replay them, and
  assert the end state. This depends on the seedable `mulberry32` PRNG (never
  `Math.random()`) and the fixed-timestep loop — they exist partly to make
  this possible.
- **Screenshot + console after every meaningful change**, diffed against
  expectation — the screenshot and log are the agent's eyes.

## Keep pure logic in `.mjs` and unit-test it

Keep gameplay logic in pure ESM modules (`src/*.mjs`) with no DOM, `canvas`,
or `window` references, so it runs headlessly under `node --test`
(best-practices §9). Logic entangled with the canvas can only be exercised in
a browser; pure modules test fast and deterministically. Run the whole suite
with `node --test examples/<game>/test/` and require all tests pass **before**
the headless load — a green unit suite plus a clean headless load is the
two-part definition of "verified".

## Pitfalls this prevents

- **"Looks done" shipping broken** → an automatable load catches a blank page,
  a thrown module error, or a crashed loop before a human sees it.
- **`file://` mystery breakage** → serving over `http://localhost` keeps
  modules, `fetch`, and audio decoding working.
- **Irreproducible bugs** → seed + input-log replay turns a vague report into
  a fixed, re-runnable state.
- **Untestable logic** → pure `.mjs` modules let `node --test` verify
  behaviour without a browser.
- **Verification guessing from pixels** → `window.__gameReady` / `window.__state`
  give the preview browser a deterministic signal to read.
- **A "passing" game that only runs under your dev server** → confirm it also
  works the way users open it, and hand off to `game-ship`.

## See also

- `references/best-practices.md` — §9 Testing & verification (the
  `__gameReady`/`__state` probe, seed + input replay, pure modules) and §10
  Iteration workflow (serve over `http://localhost`, screenshot + console
  diffing, ship-as-users-open-it).
- `game-loop` — exposes `window.__gameReady`, the fixed-timestep loop, and the
  `mulberry32` PRNG that make deterministic verification possible.
- `game-ship` — the next step once verification passes.
- `browser-game` — the orchestrator that runs this skill as its verify gate.
