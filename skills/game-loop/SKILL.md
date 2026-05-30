---
name: game-loop
description: "Build or fix a browser game's main loop and timing. Covers the fixed-timestep accumulator, delta clamping, update/render separation, pausing on tab-hide, and a seedable PRNG. Use when the user says 'game loop', 'requestAnimationFrame', 'my game runs at different speeds on different machines', 'fixed timestep', 'game stutters', or is starting any game's core loop."
---

# game-loop — a correct, frame-rate-independent main loop

## When to use

Reach for this skill when you are starting a game's core loop, or when timing
is misbehaving: the game runs faster on one machine than another, physics
"explodes" or tunnels through walls, motion stutters, or the game lurches
forward after the tab was in the background. It is the first capability
`browser-game` composes, and everything else (`canvas-2d`, physics, input)
hangs off the `update`/`render` split it establishes.

## The rule / quickstart

Drive the loop with `requestAnimationFrame` and step the simulation on a
**fixed timestep** fed by an accumulator, clamping each frame's delta to
≤ 250 ms before accumulating it. This is the canonical loop (from the
zero-build starter template — `templates/zero-build-starter/src/main.js`):

```js
import { CONFIG } from './config.js'; // fixedDtMs: 1000/60, maxFrameMs: 250, seed

let last = performance.now(), acc = 0, paused = false;

document.addEventListener('visibilitychange', () => {
  paused = document.hidden;
  if (!paused) { last = performance.now(); acc = 0; } // reset baseline on return
});

function frame(now) {
  if (!paused) {
    let frameMs = now - last; last = now;
    if (frameMs > CONFIG.maxFrameMs) frameMs = CONFIG.maxFrameMs; // clamp BEFORE accumulating
    acc += frameMs;
    while (acc >= CONFIG.fixedDtMs) {
      update(CONFIG.fixedDtMs / 1000); // step the sim by a constant dt (seconds)
      acc -= CONFIG.fixedDtMs;
    }
    const alpha = acc / CONFIG.fixedDtMs; // leftover fraction for interpolation
    render(alpha);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
```

Take the delta from the timestamp `rAF` hands the callback (`now`), not a
fresh `performance.now()`/`Date.now()` read inside it — mixing clock sources
adds jitter. Pick one time unit (this loop keeps `CONFIG` in **ms** and steps
`update` in **seconds**) and stay consistent everywhere.

## Why `setInterval` / `setTimeout` is wrong

Never drive a game loop with `setInterval` or `setTimeout`. `requestAnimationFrame`
syncs to the display's vsync, throttles automatically in background tabs, and
avoids the drift and tearing that a fixed-interval timer accumulates. A timer
fires on its own schedule regardless of when the browser can actually paint, so
frames queue up, drift out of step with the refresh, and tear.

## The accumulator, the clamp, and the spiral of death

A **variable** timestep makes physics frame-rate-dependent: fast machines
tunnel through walls, slow machines clip or explode, and tuning done on one
device feels wrong on another. Stepping a constant `dt` from an accumulator
fixes that — the sim always advances in identical slices.

The `if (frameMs > CONFIG.maxFrameMs)` clamp is not optional. Without it,
returning to a backgrounded tab (or a long GC pause) dumps several seconds into
the accumulator at once; the `while` loop then tries to catch up with hundreds
of steps, blocking the main thread and falling further behind — the classic
**spiral of death**. Clamp *before* accumulating, so a single slow frame can
never enqueue more than `maxFrameMs / fixedDtMs` steps.

`alpha = acc / fixedDtMs` is the leftover fraction for render interpolation
(`pos = prev * (1 - alpha) + curr * alpha`); without it, rendering at a refresh
rate that isn't a clean multiple of the fixed step (60 Hz sim on a 144 Hz
display) stutters visibly. For simple puzzle or turn-based games with no
continuous motion, a clamped *variable* timestep is acceptable and you can skip
the alpha — but keep the clamp.

## `update(dt)` mutates, `render(alpha)` draws

Keep `update(dt)` free of any drawing, and `render(alpha)` free of any state
mutation. This separation is what makes the simulation deterministic and
headless-testable, lets rendering be decoupled from (and interpolate between)
simulation steps, and is the foundation `game-state-save` and `game-verify`
rely on. If `render` mutates state, replays and unit tests diverge from the
live game.

## Pause and resume on tab-hide

Handle `visibilitychange`: pause the sim while `document.hidden`, and on return
reset the time baseline (`last = performance.now()`) **and** zero the
accumulator (`acc = 0`). Otherwise the first frame back computes a huge delta
and the game lurches forward in one giant jump. (Even with the 250 ms clamp,
resetting the baseline avoids a wasted catch-up burst.)

## Seedable PRNG — never `Math.random()`

Use a seedable PRNG (mulberry32) for *all* gameplay randomness, and store the
seed in the save. A fixed seed makes runs reproducible and replayable from
`(seed + input log)`, which is exactly what `game-verify` needs to reproduce a
reported bug. `Math.random()` is non-deterministic, so bugs can't be reliably
reproduced and replays drift. This is the same generator exported by the
template:

```js
// mulberry32 — deterministic, fast, good enough for games. → [0, 1)
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(CONFIG.seed); // call rng() for each random draw
```

## Expose `window.__gameReady`

Once the loop is running and assets are loaded, set `window.__gameReady = true`
at the end of bootstrap, and optionally expose `window.__state = state`. A
headless/preview browser has no other deterministic signal that the page booted
without throwing — `game-verify` reads this probe to assert the game actually
started rather than guessing from pixels.

```js
window.__gameReady = true; // headless smoke-test probe
window.__state = state;    // optional: expose live state for assertions
```

## Pitfalls this prevents

- **Game runs at different speeds on different machines** → fixed timestep with
  a constant `dt`, never a variable delta straight into movement/physics.
- **Spiral of death after the tab was backgrounded** → clamp `frameMs` to
  ≤ 250 ms *before* adding it to the accumulator.
- **Tearing / drift / throttling bugs** → `requestAnimationFrame`, never
  `setInterval`/`setTimeout`.
- **Replays and unit tests diverge from the live game** → `update` mutates only,
  `render` draws only.
- **Game lurches forward one giant jump on tab return** → reset `last` and zero
  `acc` on `visibilitychange`.
- **"Everything runs 1000× too fast/slow"** → one consistent time unit across
  config, update, and physics.
- **Bugs can't be reproduced; replays drift** → seeded mulberry32, never
  `Math.random()`.
- **Headless verification can only guess from pixels** → set `window.__gameReady`
  (and optionally `window.__state`) after bootstrap.

## See also

- `references/best-practices.md` §1 (Game loop & timing) — the canonical loop,
  the clamp, and the spiral of death, with the *Fix Your Timestep!* source.
- `references/best-practices.md` §9 (Testing & verification) — the mulberry32
  PRNG and the `window.__gameReady`/`window.__state` dev hooks.
- `game-verify` — loads the game headlessly and reads `window.__gameReady`;
  reproduces bugs via seed + input-log replay.
- `canvas-2d` — DPR-correct sizing and the `render(alpha)` side of the loop.
