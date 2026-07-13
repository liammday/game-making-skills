# game-making-skills — repo conventions

This is a **zero-build, no-backend** browser-games skills repo. It is a public,
MIT-licensed collection of Claude Code skills, reference docs, a reusable
template, and a verified example game. Read this before doing any work here.

## What this repo is NOT

> **This is NOT a Swift app.** The Xcode Cloud, release-notes, CloudKit-schema,
> and `project.pbxproj` hooks in `~/GitHub/CLAUDE.md` **do not apply here.**
> The `prepare-commit-msg` release-notes hook is disabled in this repo — commit
> subjects are plain. There is no `*.xcodeproj`, no `Package.swift`, no
> TestFlight, no App Store, no CloudKit. Do not offer to refresh release notes,
> push a build tag, or deploy a schema for changes made in this repo.

## Hard rules (the rules every skill encodes)

1. **Serve over `http://localhost`, never `file://`.** ES modules, `fetch`, and
   `decodeAudioData` all break under the `null` origin — the single most common
   "why won't my game load" trap. Use `serve.sh` (`python3 -m http.server`).
2. **Pin CDN major versions** of every library (`matter.js@0.20.0`,
   `howler@2.2.4`, `@tweenjs/tween.js@23`). Version drift is the number one
   cause of wrong AI-generated game code.
3. **Fixed-timestep loop** with an accumulator and a delta clamp (≤ 250 ms) to
   avoid the spiral of death. `update(dt)` **mutates** state and never draws;
   `render(alpha)` **draws** and never mutates.
4. **Pure, serialisable game state** separate from rendering — enables saving,
   interpolation, and headless unit tests. Keep pure logic in `.mjs` modules so
   it is testable with `node --test`.
5. **Seedable PRNG** (mulberry32), never `Math.random()`, so runs are
   reproducible and testable.
6. **Unlock audio on the first user gesture**; **DPR-correct canvas**; **Pointer
   Events** for unified input; **versioned localStorage** with try/catch and a
   migration ladder.
7. **Accessibility is the default, not optional:** keyboard-playable,
   `prefers-reduced-motion` respected, colourblind-safe palettes, no > 3 Hz
   flashing, a real pause, an `aria-live` score region.
8. **Prove it runs** before claiming done: a headless/preview load with zero
   uncaught console errors, a non-blank canvas, and a `window.__gameReady`
   probe.

## Skill index

| Skill | Purpose |
|---|---|
| `game-design` | Turn an idea into a small buildable `BRIEF.md`; detect a Child/Teen/Maker guidance level; decompose "a game like X". |
| `browser-game` | Orchestrator — build a browser game end-to-end from an idea or a brief, composing the capability skills. |
| `game-loop` | Fixed-timestep accumulator loop, delta clamp, update/render split, visibility pause, seedable PRNG. |
| `canvas-2d` | DPR-correct canvas sizing, letterbox scale-to-fit, crisp pixel art, layered/offscreen caching. |
| `game-input` | Pointer Events for mouse/touch/pen, key-state read in `update()`, `touch-action`, gamepad, input buffering. |
| `game-physics-matter` | matter.js via pinned CDN, step on the fixed timestep, draw bodies on the canvas yourself, drag, collisions. |
| `game-audio` | Howler.js via pinned CDN, first-gesture unlock, audio sprites, music/SFX channels, a persisted mute toggle. |
| `game-state-save` | `switch`-based scene machine, pure-data state, versioned single-key localStorage with a migration ladder. |
| `game-juice` | tween.js easing, shake/particles gated behind `prefers-reduced-motion`, colourblind-safe palettes, a11y. |
| `game-verify` | Local server + headless browser: zero console errors, non-blank canvas, `window.__gameReady === true`. |
| `game-ship` | Ship correctly (server vs `file://`); deploy to GitHub Pages / Netlify drop / itch.io; pull Kenney CC0 assets. |

## The toolkit is global; games are their own repos

These skills install once (symlinked into `~/.claude/skills`) and are used from
**any** repo. Each game you build lives in **its own repo** (the working
directory), *not* inside this toolkit.

- A skill running in a game repo resolves this toolkit's location from the
  pointer `link-skills.sh` writes, with a `readlink` fallback:

  ```bash
  TOOLKIT="$(cat "${XDG_CONFIG_HOME:-$HOME/.config}/game-making-skills/home" 2>/dev/null)"
  [ -z "$TOOLKIT" ] && TOOLKIT="$(cd "$(dirname "$(readlink ~/.claude/skills/browser-game)")/.." && pwd)"
  ```

- `browser-game` reads `$TOOLKIT/templates/zero-build-starter` and
  `$TOOLKIT/references/…`, but **scaffolds the game into the current repo**.
- Built games are fully standalone (zero-build, CDN-loaded) — they need nothing
  from the toolkit to run, play, or share.
- The `examples/` in this toolkit are bundled demos built *inside* it; your own
  games live in their own repos.

## How to run things

- **Lint the skills:** `bash scripts/lint-skills.sh` — validates every
  `skills/*/SKILL.md` against the structural contract (frontmatter `name`
  matches the directory, a `description` ≥ 60 chars, an H1, a `## When to use`
  section, and a `## See also` section). Exits non-zero on any failure.
- **Install the skills:** `bash scripts/link-skills.sh` symlinks each
  `skills/<name>` into `~/.claude/skills/<name>` so edits are live. `--unlink`
  removes them; `--force` replaces a real directory collision.
- **Run the example game:** `cd examples/01-slingshot && bash serve.sh`, then
  open the printed `http://localhost:<port>` URL. Never open `index.html` via
  `file://`.

## Adding a file to a skill

Skills are plain directories of Markdown and static web files — there is no
build, no manifest, and no project file to edit. To add a file, just create it
on disk inside the skill's directory. See `CONTRIBUTING.md` for the SKILL.md
template and the lint contract.

<!-- wiki-migrate:documentation-pointer -->
## Documentation

Narrative and process docs live in the [wiki](https://github.com/liammday/game-making-skills/wiki), not in this repo tree. New runbooks, design notes, and retrospectives belong there, not in docs/, comms/, or notes/ here.
<!-- /wiki-migrate:documentation-pointer -->
