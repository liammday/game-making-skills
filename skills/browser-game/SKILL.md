---
name: browser-game
description: "Build a browser game end-to-end from an idea or a brief — no backend, no build step. Brainstorms via game-design if there's no brief, scaffolds from the zero-build template, composes the capability skills, then verifies and offers to ship. Use when the user says 'make a browser game', 'build me a game', 'let's build the game', 'turn this brief into a game', or /browser-game."
---

# browser-game — the zero-build "vibe a game" orchestrator

## When to use

Reach for this skill when someone wants a **playable browser game** out the
other end, not just advice about one. Triggers: "make a browser game", "build
me a game", "let's build the game", "turn this brief into a game",
`/browser-game`. It is the front door and the conductor: it does little
game-code itself, but it sequences the focused capability skills in the right
order, keeps the build zero-build throughout, and refuses to call the job done
until `game-verify` has actually loaded the game.

This is the orchestrator layer of the system. `game-design` turns an idea into
a `BRIEF.md`; **this skill turns that brief into a running, verified, shippable
game** by composing `game-loop`, `canvas-2d`, `game-input`,
`game-physics-matter`, `game-audio`, `game-state-save`, `game-juice`, then
`game-verify`, then offering `game-ship`. If you only need one piece (just the
loop, just the physics), call that capability skill directly — `browser-game`
is for the whole arc from idea to URL.

## The rule / quickstart

**Always work from a `BRIEF.md`, scaffold from the template, build the
capability skills in dependency order, and gate "done" on `game-verify`.** Never
skip the brief (it picks the skills and sets the guidance level), never start
from a blank folder (the template already encodes the loop, DPR canvas, and the
`window.__gameReady` probe), and never claim the game works without a headless
load.

**The toolkit is global; the game is its own repo.** You are almost always
running in the user's *game* repo (the current working directory), not in the
game-making-skills toolkit. Resolve the toolkit root once, up front, so you can
find the template and references from anywhere:

```bash
TOOLKIT="$(cat "${XDG_CONFIG_HOME:-$HOME/.config}/game-making-skills/home" 2>/dev/null)"
[ -z "$TOOLKIT" ] && TOOLKIT="$(cd "$(dirname "$(readlink ~/.claude/skills/browser-game)")/.." && pwd)"
```

`$TOOLKIT` is where `templates/` and `references/` live. The **game** is built
in the current working directory — never inside `$TOOLKIT`. The built game is
fully standalone (zero-build, CDN-loaded) and needs nothing from the toolkit to
run or be shared.

The orchestration flow, top to bottom:

1. **Get the brief.** If the user already has a `BRIEF.md`, read it. If they
   don't — even if they just said "build me a game like Pac-Man" — **invoke
   `game-design` first** to produce one. The brief carries the `guidance_level`
   and the `kept`/`cut` scope decisions that drive everything below. Do not
   guess these.
2. **Scaffold from the template into the current repo.** Copy the *contents* of
   `$TOOLKIT/templates/zero-build-starter` into the **working directory** (the
   game's own repo): `cp -R "$TOOLKIT/templates/zero-build-starter/." .`. If the
   cwd already holds an app, scaffold into a clearly-named subfolder instead. Use
   `cp -R`; do not hand-write the skeleton. The copy already runs: a DPR-correct
   canvas, the fixed-step accumulator loop, a seeded PRNG, visibility-pause, and
   `window.__gameReady = true`. (Only when you are developing a *bundled example
   inside the toolkit itself* do you scaffold into `$TOOLKIT/examples/<slug>/`.)
3. **Select capability skills from the brief's mechanics.** Read
   `core_mechanic`, `controls`, and `feel`, then pick from the mapping table
   below. The loop, canvas, input, state-save, and juice skills apply to almost
   every game; physics and audio are conditional on the mechanics.
4. **Build in dependency order.** Compose the selected skills in this fixed
   sequence so each layer has what it depends on:

   ```
   game-loop  →  canvas-2d  →  game-input  →  [game-physics-matter]
              →  game-state-save  →  [game-audio]  →  game-juice
   ```

   `game-loop` first (the `update`/`render` split everything hangs off);
   `canvas-2d` next (the surface `render` draws to); `game-input` (read in
   `update`, and the gesture that unlocks audio); physics *if the brief needs
   falling/colliding/flinging; `game-state-save` (scene machine + persistence);
   audio *if the brief has sound*; `game-juice` last (polish + the
   accessibility baseline, which is not optional). Bracketed steps are skipped
   when the brief doesn't call for them.
5. **Verify.** Run `game-verify`: serve over `http://localhost`, load headlessly,
   and assert **zero uncaught console errors**, a **non-blank canvas**, and
   **`window.__gameReady === true`**. This is the gate — "it probably runs" is
   how broken games ship. Do not proceed past a red verify.
6. **Offer to ship.** Once verify is green, offer `game-ship` (GitHub Pages /
   Netlify drop / itch.io). Offer it — don't deploy unprompted; shipping is the
   user's call.

## Choosing skills from the brief — mechanic → skill mapping

Read the brief, then pull in exactly the skills its mechanics need. The first
group is the core chain (almost always present); the rest are conditional.

| Brief signal (mechanic / control / feel) | Pull in | Always? |
|---|---|---|
| Any real-time game (anything that animates per frame) | `game-loop` | Core — always |
| Anything drawn to the screen | `canvas-2d` | Core — always |
| Keyboard / mouse / touch / gamepad control | `game-input` | Core — always |
| Distinct phases (menu, play, pause, game-over) **or** a saved high score / settings / progress | `game-state-save` | Core — always |
| Wanting it to *feel good* + the accessibility baseline (reduced-motion, contrast, keyboard, `aria-live`) | `game-juice` | Core — always |
| Things fall, collide, stack, topple, bounce, or get flung (slingshot, tower, pinball, ragdoll, Doodle-Jump bounce) | `game-physics-matter` | Only if physics |
| Any sound — SFX, music, a mute toggle | `game-audio` | Only if sound |
| Proving it runs before "done" | `game-verify` | Always — the gate |
| Getting it to a shareable URL | `game-ship` | Offer after verify |

Worked reads:

- **"A game like Angry Birds"** → core chain **+ `game-physics-matter`** (drag-aim,
  launch, topple) **+ `game-audio`** (thwack SFX). This is exactly the
  `examples/01-slingshot` build.
- **"A game like Tetris"** → core chain only; **no physics** (falling pieces are a
  grid step, not rigid bodies), audio optional. Reaching for matter.js here is a
  classic over-build — the mapping table says skip it.
- **"A game like Flappy Bird" for a 6-year-old** → core chain, simple custom
  gravity (no physics engine needed), `game-audio` optional — and every progress
  message at **Child** guidance level.

## Honour `guidance_level` in every message

The brief's `guidance_level` (`child` | `teen` | `maker`) is not just for
`game-design` — it governs **how this skill narrates the whole build**. Every
progress update, question, and "want to try it?" must match the level. Tune the
vocabulary, the amount of detail, and the question cadence; never show a child
raw code or jargon like "fixed timestep" or "rigid body".

The same build step, narrated at two levels:

- **Child** (~5–9): *"Your blocks can fall over now — want to give them a push?"*
  Short sentences, concrete nouns ("your blocks", "the screen"), one thing at a
  time, celebrate each step, no code.
- **Maker** (adult/dev): *"Wired the stack as `Bodies.rectangle` composites and
  stepped the engine on the fixed timestep; topple is detected from the settle
  angle. Want the collision SFX next?"* Full technical detail, batched, assumes
  fluency.

When in doubt, re-read the level from the brief — don't drift into developer
talk with a child halfway through because the build got technical.

## Staying zero-build throughout

The orchestrator is also the guardian of the constraint. As you compose the
skills, hold the line:

- **No npm, no bundler, no transpile, no backend.** Plain HTML/CSS/JS, our logic
  as ES modules, third-party libs as **pinned** CDN `<script>` globals
  (`matter.js`, `howler.js`, `@tweenjs/tween.js`). Never `@latest`, never a bare
  package name.
- **Serve over `http://localhost`, never `file://`.** The template's `serve.sh`
  is the run command; a double-clicked `index.html` breaks ES modules, `fetch`,
  and audio decoding all at once.
- **Keep pure logic in `.mjs` modules** so it's unit-testable with `node --test`
  and reusable in the browser — the slingshot's `save.mjs`, `score.mjs`, and
  `step.mjs` are the pattern.

## Pitfalls this prevents

- **Building from a blank folder** → re-deriving (and getting wrong) the loop,
  the DPR canvas, and the verify probe every time. Scaffolding from the template
  starts you correct.
- **Skipping the brief** → building the wrong game at the wrong scope, or pulling
  in skills the mechanics never needed. The brief picks the skills and sets the
  level.
- **Over-building** (matter.js for Tetris, a state library for a one-screen game)
  → the mapping table only pulls in what the mechanics actually require.
- **Building out of order** → input handlers that draw, physics with no loop to
  step it, juice before the game works. The fixed sequence gives each layer its
  dependencies first.
- **"It probably runs"** → broken games shipped. `game-verify` is a hard gate, not
  a formality.
- **Talking over a child's head** (or padding a developer with baby-steps) →
  honouring `guidance_level` in every message keeps the narration matched to the
  audience the brief recorded.
- **Quietly introducing a build step or backend** → breaking the whole premise of
  the repo. The zero-build rules are non-negotiable.

## See also

> Paths below resolve under `$TOOLKIT` (see "Resolve the toolkit" above) — e.g.
> `$TOOLKIT/references/best-practices.md`, `$TOOLKIT/templates/zero-build-starter`.

- `references/best-practices.md` §10 (Iteration workflow) — serve over a local
  server not `file://`, screenshot + console after every change, and make the
  final deliverable run the way users open it.
- `references/best-practices.md` (the full 10-area rulebook) — the principles every
  composed skill encodes; cite the relevant `§` rather than restating it.
- `game-design` — produces the `BRIEF.md` (guidance level + `kept`/`cut`) this
  skill orchestrates from; invoke it first when there's no brief.
- `game-loop` — the fixed-timestep accumulator and `update`/`render` split; built first.
- `canvas-2d` — the DPR-correct, scale-to-fit surface `render` draws to; built second.
- `game-input` — Pointer Events read in `update`, and the first gesture that unlocks audio.
- `game-physics-matter` — matter.js rigid-body physics, stepped on the fixed timestep; only if the brief needs it.
- `game-state-save` — the scene machine and versioned single-key save; the game's structure and memory.
- `game-audio` — Howler.js with the first-gesture unlock; only if the brief has sound.
- `game-juice` — tweens, gated shake/particles, and the accessibility baseline; built last.
- `game-verify` — the headless-load gate (zero console errors, non-blank canvas, `window.__gameReady`) before "done".
- `game-ship` — GitHub Pages / Netlify drop / itch.io, with CC0 assets and CC-BY credits; offered after verify.
- `templates/zero-build-starter` — the runnable skeleton every build is copied from.
