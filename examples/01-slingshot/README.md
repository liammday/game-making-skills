# Bramble's Slingshot

A zero-build physics example, built by composing the `game-making-skills`
capability skills (a game like Angry Birds, scoped down to one scene). Drag the
ball back, release to launch, topple the stack of blocks, and beat your best
score. The brief is in [`BRIEF.md`](./BRIEF.md).

## Run it

```bash
bash serve.sh        # serves on http://localhost:8000
bash serve.sh 8012   # or pick a port
```

Then visit the printed URL.

**Never open `index.html` via `file://`** — ES modules won't load under the
`null` origin (best-practices §3/§10). Always serve over `http://localhost`.

## How to play

- **Drag** the red ball back from the slingshot and **release** to launch it.
- Mouse, touch, and pen all work (Pointer Events).
- **Space** or **Enter** (or the on-screen button) starts and restarts a game.
- You have a limited number of shots; clear every block for a bonus.
- Respects `prefers-reduced-motion` (the screen-shake is gated off when set).

## What's inside

| File              | Purpose                                                                 |
|-------------------|-------------------------------------------------------------------------|
| `index.html`      | Host page; pinned CDN globals (matter.js, howler, tween.js) + the module.|
| `src/config.js`   | All tunables (size, timestep, gravity, stack layout, shots, juice).      |
| `src/main.js`     | Host wiring: DPR canvas, fixed-step loop, visibility pause, `__gameReady`.|
| `src/game.mjs`    | Gameplay: physics, drag input, scene machine, save, audio, juice.        |
| `src/prng.mjs`    | Seedable `mulberry32` PRNG (deterministic, testable).                    |
| `src/save.mjs`    | Versioned single-key localStorage with a migration ladder.               |
| `src/score.mjs`   | Pure scoring (`scoreForToppled`).                                        |
| `src/step.mjs`    | Clamped fixed-step count helper (`stepsFor`).                            |
| `style.css`       | Layout, visible keyboard focus, reduced-motion anchor.                   |
| `serve.sh`        | Starts `python3 -m http.server` on the chosen port.                      |
| `test/*.test.mjs` | `node --test` unit tests for the pure-logic modules.                     |

## Run the unit tests

The pure logic lives in `src/*.mjs` and is tested with Node's built-in runner —
no install, no build:

```bash
node --test test/
```

## Dev hooks

For headless verification (`game-verify`): `window.__gameReady === true` once the
loop is running, and `window.__state` exposes `{ state, highScore, shots }`.
