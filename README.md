# game-making-skills

A public collection of [Claude Code](https://docs.claude.com/en/docs/claude-code/overview)
skills for AI-directed "vibe coding" of **browser games** — with **no backend**
and **no build step**.

The pitch: **a kid can describe a game.** Someone says *"a game like Mario
where my dog collects bones"*, and Claude — guided by these skills — brainstorms
it into a small buildable brief, builds it with plain HTML, CSS, and JavaScript,
proves it actually runs, and ships it to a shareable URL. The same skills serve
an experienced maker who wants a slingshot physics game wired up in minutes.

## Quickstart

1. **Install the skills** (symlinks them into `~/.claude/skills` so edits stay
   live; the repo is the source of truth):

   ```bash
   bash scripts/link-skills.sh
   ```

   This is a **one-time, global install** — the skills become available in
   **every** Claude Code session, in any repo, and `link-skills.sh` records the
   toolkit's location so the skills can find their template and references from
   anywhere.

2. **Open a repo for your game and ask Claude to make it.** A fresh, empty folder
   is ideal — *the game becomes its own project*, separate from this toolkit.
   From that folder, in Claude Code, just say:

   > make a browser game like Angry Birds

   Claude routes through `game-design` (which asks a few questions at the right
   level for you and writes a `BRIEF.md`), then `browser-game` scaffolds the
   zero-build template **into your game's repo**, composes the capability skills,
   verifies the game in a headless browser, and offers to ship it.

   You can set the tone explicitly — *"talk to me like a developer"* or *"this
   is for my 6-year-old"* — and every skill adapts.

## Skill index

The first wave is 11 small, single-purpose skills. `game-design` and
`browser-game` are the front doors; the rest are capability skills the
orchestrator composes.

| Skill | Purpose |
|---|---|
| `game-design` | Turn an idea into a small buildable `BRIEF.md`; detect a Child/Teen/Maker guidance level; decompose "a game like X" into achievable mechanics. |
| `browser-game` | Orchestrator — build a browser game end-to-end from an idea or a brief, composing the capability skills, then verify and offer to ship. |
| `game-loop` | Fixed-timestep accumulator loop, delta clamp (≤ 250 ms), update/render split, pause on tab-hide, seedable PRNG. |
| `canvas-2d` | DPR-correct canvas sizing, letterbox scale-to-fit, crisp pixel art, single-canvas-by-default with offscreen caching. |
| `game-input` | Pointer Events for mouse/touch/pen, key-state read in `update()`, `touch-action`, gamepad polling, input buffering. |
| `game-physics-matter` | matter.js via pinned CDN, step on the fixed timestep, draw bodies on the canvas yourself, drag constraints, collisions. |
| `game-audio` | Howler.js via pinned CDN, first-gesture unlock, audio sprites, music/SFX channels, a persisted mute toggle. |
| `game-state-save` | `switch`-based scene machine, pure-data state separated from rendering, versioned single-key localStorage with a migration ladder. |
| `game-juice` | tween.js easing, screen-shake and particles gated behind `prefers-reduced-motion`, colourblind-safe palettes, accessibility. |
| `game-verify` | Start a local server, load in a headless/preview browser, assert zero console errors, a non-blank canvas, and `window.__gameReady`. |
| `game-ship` | Ship the way users open it (server vs `file://`); deploy to GitHub Pages, Netlify drop, or itch.io; pull Kenney CC0 assets. |

## Reference docs

The skills cite these rather than duplicating them. They live in
[`references/`](references/):

| Doc | What it covers |
|---|---|
| [`best-practices.md`](references/best-practices.md) | The 10-area rulebook (loop, rendering, input, state, assets, persistence, performance, accessibility, testing, iteration), each rule paired with the pitfall it prevents. |
| [`framework-landscape.md`](references/framework-landscape.md) | Library/engine survey with pinned CDN URLs, licences, build-step needs, and LLM-friendliness; the wave-1 stack and the wave-2 engines. |
| [`assets-and-licensing.md`](references/assets-and-licensing.md) | Kenney CC0 first, CC-BY credit obligations, hosting options, and persistence guidance. |
| [`prior-art.md`](references/prior-art.md) | The existing-skills survey, the fork-vs-bespoke rationale, and an upstream-contribution note. |
| [`games-like.md`](references/games-like.md) | The curated "a game like X" library — 17 titles decomposed into mechanics and an honest zero-build v1. |

## The slingshot example

[`examples/01-slingshot/`](examples/01-slingshot/) is the worked physics game:
drag to aim a slingshot, launch a projectile (matter.js), topple a stack of
blocks, score by what you knock down, and keep a high score across reloads. It
is built by composing the skills above and is verified by a headless smoke test.

```bash
cd examples/01-slingshot && bash serve.sh
```

Then open the printed `http://localhost:<port>` URL.

![Bramble's Slingshot — the worked example built by composing these skills](hero.svg)

<sub>Illustration of `examples/01-slingshot`, verified running via the headless smoke-test (zero console errors, DPR-correct canvas, persistent high score). Run it locally with the command above to play the real thing.</sub>

## Zero-build philosophy

There is **no npm, no bundler, and no transpile step.** Everything is plain
HTML, CSS, and JavaScript:

- **Our own logic** lives in ES modules (`.mjs`) so it is testable in Node with
  `node --test` and in the browser unchanged.
- **Libraries** (matter.js, Howler.js, tween.js) load from **pinned** CDN
  `<script>` tags as globals — major versions are always pinned because version
  drift is the number one cause of wrong AI-generated game code.
- **Always serve over `http://localhost`** (a `serve.sh` is provided), never
  `file://` — ES modules, `fetch`, and audio decoding all break under the
  `null` origin.

This keeps the whole stack legible to an LLM and lets a newcomer (or a child's
parent) run a game with one command and no setup.

## Licence & credits

MIT — see [`LICENSE`](LICENSE). Attribution to the MIT projects and
documentation sources we learned from is in [`CREDITS.md`](CREDITS.md). No
GPL/AGPL code is copied.

<!-- wiki-migrate:documentation-pointer -->
## Documentation

Narrative and process docs live in the [wiki](https://github.com/liammday/game-making-skills/wiki), not in this repo tree. New runbooks, design notes, and retrospectives belong there, not in docs/, comms/, or notes/ here.
<!-- /wiki-migrate:documentation-pointer -->
