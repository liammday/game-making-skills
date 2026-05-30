---
name: game-physics-matter
description: "Add 2D rigid-body physics to a zero-build browser game with matter.js — gravity, collisions, stacks, drag-aim. Covers the pinned CDN script + Matter global, Engine/Composite/Bodies, stepping the engine on the fixed timestep, drawing bodies onto your own canvas, MouseConstraint drag, collisionStart events, and static/sleeping bodies. Use when the user says 'physics', 'matter.js', 'gravity', 'collisions', 'rigid body', 'slingshot', 'stacking', or 'pinball'."
---

# game-physics-matter — 2D rigid-body physics with matter.js

## When to use

Reach for this whenever a game needs things to fall, collide, stack, topple, bounce, or be flung — a slingshot/Angry-Birds launcher, a tower of blocks, a pinball table, a ragdoll, anything where bodies obey gravity and momentum. matter.js is the wave-1 physics default: MIT-licensed, the most-documented JS physics library, and a tiny `Engine` / `World` / `Bodies` model that wires straight onto a hand-drawn canvas. If your game has no continuous physics (a turn-based puzzle, a pure tile-mover), you don't need it — skip the dependency.

This skill assumes the loop discipline from `game-loop` and the canvas setup from `canvas-2d` are already in place. matter.js is the simulation; you keep your own loop and you do the drawing.

## The rule / quickstart

Load matter.js as a **pinned** `<script>` global *before* your module, create one engine, build bodies, step the engine **on your fixed timestep**, and **draw the bodies yourself**:

```html
<!-- matter.js 0.20.0 — pinned (global `Matter`). Never use @latest or a bare name. -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/matter-js/0.20.0/matter.min.js"></script>
<script type="module" src="src/main.js"></script>
```

```js
// src/main.js — assumes the fixed-step loop from `game-loop`/the template.
import { CONFIG } from './config.js';
const { Engine, Composite, Bodies, Body, Events, Mouse, MouseConstraint } = Matter;

const engine = Engine.create();                 // engine.gravity.y defaults to 1
const world = engine.world;

// Static = immovable (ground, walls). isStatic bodies never move and never sleep.
const ground = Bodies.rectangle(CONFIG.width / 2, CONFIG.height - 20, CONFIG.width, 40,
  { isStatic: true });
const box = Bodies.rectangle(CONFIG.width / 2, 80, 40, 40, { restitution: 0.3 });
Composite.add(world, [ground, box]);

function update(/* dtSeconds */) {
  // Step the sim by the SAME fixed step the loop runs at — in MILLISECONDS.
  Engine.update(engine, CONFIG.fixedDtMs);      // CONFIG.fixedDtMs === 1000/60
}

function render(ctx) {
  ctx.fillStyle = CONFIG.bg;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  // Draw the bodies yourself — do NOT use Matter.Render.
  for (const body of Composite.allBodies(world)) {
    const v = body.vertices;
    ctx.beginPath();
    ctx.moveTo(v[0].x, v[0].y);
    for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
    ctx.closePath();
    ctx.fillStyle = body.isStatic ? '#3a4a63' : '#e0c46c';
    ctx.fill();
    ctx.strokeStyle = '#0e1726';
    ctx.stroke();
  }
}
```

`update(dt)` only steps the engine (mutates), `render` only reads `body.vertices` and draws — the same update/render separation `game-loop` enforces. Pass your `ctx` in or close over it as `canvas-2d` sets it up.

## Step the engine on the fixed timestep

This is the rule that makes physics feel identical on every machine.

- **Call `Engine.update(engine, CONFIG.fixedDtMs)` once per fixed step, inside `update()`** — never inside `render`, never with a variable per-frame delta. The accumulator loop in `game-loop` already calls `update` a fixed number of times per frame after clamping; matter.js inherits that determinism for free.
- **Feed `Engine.update` the step in milliseconds.** matter.js measures time in ms, so pass `CONFIG.fixedDtMs` (`1000/60`) directly — *not* the seconds value your own `update(dt)` uses for non-physics movement. Picking one unit and using it consistently is `references/best-practices.md` §1; matter.js's unit happens to be ms, so be deliberate about the conversion at the boundary.
- **Don't pass a delta-correction third argument** unless you've read the matter.js docs on it — a clamped fixed step (from `game-loop`'s ≤250 ms clamp) already prevents the tunnelling and "explosion" that variable steps cause.

> Why not `Matter.Runner`? The built-in `Runner` owns its own `requestAnimationFrame` loop with a *variable* timestep — running it alongside your fixed-step loop gives you two competing loops and frame-rate-dependent physics. Drive `Engine.update` from your own loop instead.

## Draw the bodies yourself — not Matter.Render

matter.js ships a debug renderer (`Matter.Render`) that opens its own canvas. **Don't use it in a real game.** It fights your `canvas-2d` setup (its own DPR handling, its own canvas element) and gives you wireframes, not your art.

- **Iterate `Composite.allBodies(world)` each frame and draw each body from `body.vertices`** (world-space points, already rotated and translated by the sim), as in the quickstart. This keeps one canvas, your DPR/letterbox transform from `canvas-2d`, and full control of the look.
- For a circle body, draw an arc from `body.position` + `body.circleRadius` rather than its many vertices; tag bodies (`body.label` or a custom property) so you know which sprite/colour to use.
- Read state only here — never call `Body.set*` from `render`.

## Drag with MouseConstraint (and the slingshot pattern)

`MouseConstraint` is the built-in way to grab and drag a body with the pointer:

```js
const mouse = Mouse.create(canvas);
const mouseConstraint = MouseConstraint.create(engine, {
  mouse,
  constraint: { stiffness: 0.2, render: { visible: false } },
});
Composite.add(world, mouseConstraint);
```

- **`MouseConstraint` uses `canvas` coordinates**, so make sure the canvas is sized/positioned the way `canvas-2d` describes; if you've applied a letterbox scale, account for it (or do your own pointer maths via `getBoundingClientRect` per `game-input` and call `Body.setPosition`).
- **For a slingshot launch**, the cleaner pattern is often *not* `MouseConstraint`: use `game-input` Pointer Events to track an aim vector on `pointermove`, then on `pointerup` apply the impulse yourself — `Body.setVelocity(projectile, { x: -aim.x * power, y: -aim.y * power })` (or `Body.applyForce`). That gives you a clamp on power/angle and a clean "release to fire". Use `MouseConstraint` for free-form dragging (stacking, puzzles); use a tracked aim vector + `setVelocity` for a deliberate launch.

## Collision events

React to impacts with `Events.on` — don't poll positions:

```js
Events.on(engine, 'collisionStart', (event) => {
  for (const { bodyA, bodyB } of event.pairs) {
    // e.g. play a thwack via game-audio, flag a block as toppled, add score
  }
});
```

- Use `collisionStart` for "they just touched" (impact SFX, scoring), `collisionEnd` for separation, `collisionActive` only if you genuinely need every-step contact.
- Identify bodies by a property you set at creation (`body.label`, or `box.points = 10`) rather than by reference juggling.
- Mutating physics state (removing a body, changing velocity) from inside a collision handler is fine, but defer heavy work to the next `update` to keep the step cheap.

## Static & sleeping bodies (performance)

- **Static bodies** (`{ isStatic: true }`) — ground, walls, pegs — never integrate and cost almost nothing. Make every immovable thing static rather than a very heavy dynamic body.
- **Sleeping** — enable it for stacks that settle: `const engine = Engine.create({ enableSleeping: true });`. A body that stops moving goes to sleep and is skipped until something wakes it, which is what keeps a tall tower cheap once it's stopped wobbling. Watch one gotcha: a sleeping body won't fire `collisionStart` against another sleeper, so don't rely on collision events to wake things you need awake.
- Keep body counts sane and prefer simple shapes; matter.js is arcadey, not a AAA solver.

## Pitfalls this prevents

- **Physics that runs at different speeds on different machines** → stepping `Engine.update` on the fixed timestep (in ms) instead of a per-frame variable delta, and not running `Matter.Runner` alongside your loop.
- **A second, blurry, mispositioned canvas** → drawing bodies yourself from `body.vertices` instead of using `Matter.Render`, keeping the single DPR-correct canvas from `canvas-2d`.
- **Tunnelling / "exploding" stacks** → the fixed step plus `game-loop`'s ≤250 ms delta clamp keep integration stable.
- **Silently broken physics after a CDN bump** → pinning `matter-js/0.20.0` and the `Matter` global, never `@latest` or a bare name (`references/framework-landscape.md`).
- **A tower that tanks the frame rate** → static bodies for immovables and `enableSleeping` for settled stacks.
- **Clicks landing on the wrong body** → using `MouseConstraint`'s `Mouse.create(canvas)` or `game-input` coordinate conversion, not raw client coordinates.
- **Mixed time units running everything 1000× too fast/slow** → being explicit that matter.js wants milliseconds while your own movement code uses seconds (`references/best-practices.md` §1).

## See also

- `references/best-practices.md` — §1 Game loop & timing (fixed step, delta clamp, update mutates / render draws, one time unit)
- `references/framework-landscape.md` — matter.js entry (pinned CDN URL, MIT, "draw bodies yourself") + the "pin major versions" warning
- `game-loop` — the fixed-timestep accumulator that drives `Engine.update`
- `canvas-2d` — the DPR-correct single canvas you draw the bodies onto
- `game-input` — Pointer Events + coordinate conversion for the slingshot drag-aim launch
- `game-audio` — play impact SFX from `collisionStart`
