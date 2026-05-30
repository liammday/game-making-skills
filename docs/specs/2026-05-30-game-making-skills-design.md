# game-making-skills — Design Spec

- **Date:** 2026-05-30
- **Status:** Approved 2026-05-30 — ready for implementation planning
- **Owner:** Liam Day
- **Repo:** `~/GitHub/game-making-skills` (new, public, MIT)

---

## 1. Overview & goal

A public, GitHub-shareable repository of reusable **Claude Code skills** for AI-directed "vibe coding" of **browser-based games** — usable by anyone from a **6-year-old describing a dream game** to an experienced maker.

Core mission: a person describes a game ("a game like Mario where my dog collects bones"), and Claude — guided by these skills — brainstorms it into a buildable brief, builds it with no backend and no build step, proves it runs, and ships it to a shareable URL.

### Hard constraints (locked via brainstorming)

| Constraint | Decision |
|---|---|
| Backend | **None.** Pure client-side. |
| Build step | **Zero-build only.** Plain HTML/CSS/JS, CDN `<script>` or ES modules served over a local static server. No npm, no bundler, no transpile. |
| First-wave tech | **Vanilla HTML5 Canvas 2D** + **matter.js** (physics, single-purpose library, fits the no-framework spirit). |
| First test game | A **physics game** — a slingshot / Angry-Birds-style worked example. |
| Install | **Symlink** each repo skill into `~/.claude/skills/` (repo = source of truth). |
| Audience | **Everyone, including children** — via an explicit guidance-level dimension. |
| Licence | **MIT**, with `CREDITS.md` attribution. |

### Non-goals (wave 1)

Phaser, Three.js, PixiJS, Kaplay, multiplayer/networking, ECS frameworks, WASM physics (Rapier), Vite/TypeScript toolchains. These are the wave-2 roadmap (§13), deliberately excluded to keep wave 1 LLM-reliable and zero-build.

---

## 2. Prior art & the fork-vs-bespoke decision

**Verdict: build bespoke for the zero-build core; distil MIT references; credit and optionally contribute upstream.**

- No first-party Anthropic game skill exists — the niche is open.
- The closest overlapping project, [PlayableIntelligence/game-creator](https://github.com/PlayableIntelligence/game-creator) (MIT, ~178★), is built on **Vite + Node + headless Chromium** and hard-wires monetization + AGPL audio. It conflicts directly with our zero-build constraint — forking it means discarding its foundation. Not worth forking; worth crediting.
- The cross-cutting concerns where AI agents fail most — fixed-timestep loop discipline, the `file://`/ES-module CORS trap, mobile audio-unlock, save-data migration, "it probably runs" — have **no existing skill anywhere**. This is the genuine gap we fill.
- **Borrow, don't fork:** distil the MIT engine-selection guide in [davila7/claude-code-templates](https://github.com/davila7/claude-code-templates/tree/main/cli-tool/components/skills/creative-design/game-development/web-games) and the MIT prompt/template corpus in [HermeticOrmus/claude-code-game-development](https://github.com/HermeticOrmus/claude-code-game-development) into our own reference docs, with attribution in `CREDITS.md`. Copy no GPL/AGPL code.

---

## 3. Principles (the rules the skills encode)

Grounded in the best-practices research; full detail lives in `references/best-practices.md`.

1. **LLM-reliability over novelty.** Prefer the most stable, most-documented option (bare Canvas, matter.js, Howler.js). **Pin major versions** of every CDN library — version drift is the #1 cause of wrong AI-generated game code.
2. **Fixed-timestep loop** with an accumulator and a delta clamp (≤250ms) to avoid the "spiral of death"; `update(dt)` mutates state and never draws, `render(alpha)` draws and never mutates.
3. **Serve over `http://localhost`, never `file://`.** ES modules, `fetch`, and `decodeAudioData` all break under the `null` origin — the single most common "why won't my game load" trap.
4. **Pure, serialisable game state** separate from rendering — enables saving, interpolation, and headless unit tests.
5. **Seedable PRNG** (mulberry32), never `Math.random()`, so runs are reproducible and testable.
6. **Unlock audio on first user gesture**; **DPR-correct canvas**; **Pointer Events** for unified input; **versioned localStorage** with try/catch and a migration ladder.
7. **Accessibility is default, not optional:** keyboard-playable, `prefers-reduced-motion` respected, colourblind-safe palettes, no >3Hz flashing, real pause.
8. **Prove it runs** before claiming done: headless/preview load with zero console errors, non-blank canvas, and a `window.__gameReady` probe.
9. **Ship as the user will open it:** if the shipped artifact uses modules/`fetch`, keep a server in the run instructions or inline assets so a double-clicked `index.html` still works.

---

## 4. Architecture — layered system (Approach A)

```
game-making-skills/
├── README.md            # what it is, install, skill index, quickstart
├── LICENSE              # MIT
├── CONTRIBUTING.md
├── CREDITS.md           # attribution to MIT sources + doc references
├── CLAUDE.md            # repo conventions: zero-build rules, skill index (NOT a Swift app)
├── skills/
│   ├── game-design/          # NEW — idea → buildable brief; guidance levels; "a game like X"
│   ├── browser-game/         # orchestrator — the "vibe a game" front door
│   ├── game-loop/            # fixed-timestep loop, dt clamp, visibility pause, seeded PRNG
│   ├── canvas-2d/            # DPR-correct sizing, letterbox scale-to-fit, pixel-art crisp
│   ├── game-input/           # Pointer Events, key-state-in-update, touch-action, gamepad, buffering
│   ├── game-physics-matter/  # matter.js via CDN, fixed-step, draw bodies on canvas, drag, collisions
│   ├── game-audio/           # Howler.js, first-gesture unlock, audio sprites, mute
│   ├── game-state-save/      # switch-based scene machine, pure-data state, versioned localStorage
│   ├── game-juice/           # tween.js, gated shake/particles, colourblind-safe, a11y, reduced-motion
│   ├── game-verify/          # local server + headless browser: 0 console errors, non-blank canvas, __gameReady
│   └── game-ship/            # file:// vs server correctness, GitHub Pages / Netlify drop / itch.io, CC0 assets
├── references/
│   ├── framework-landscape.md      # engine/lib survey, CDN URLs, licenses, version-pin warnings
│   ├── best-practices.md           # the 10-area rulebook, with sources
│   ├── assets-and-licensing.md     # Kenney CC0, CC-BY credit rules, hosting
│   ├── prior-art.md                # existing-skills survey + fork-vs-bespoke rationale + credits
│   └── games-like.md               # NEW — curated title → mechanics → zero-build scope-down library
├── templates/
│   └── zero-build-starter/   # index.html, src/main.js (loop wired), config.js, style.css, serve.sh
├── examples/
│   └── 01-slingshot/         # the physics TEST GAME — built, verified, shippable
├── scripts/
│   └── link-skills.sh        # symlink skills/* → ~/.claude/skills/* (idempotent, --unlink)
└── docs/
    └── specs/                # this document and future specs
```

**Layering:** `game-design` → produces a brief → `browser-game` orchestrates the build, composing the capability skills (`game-loop`, `canvas-2d`, `game-input`, `game-physics-matter`, `game-audio`, `game-state-save`, `game-juice`) and finishing with `game-verify` then `game-ship`. Skills are small, single-purpose, and reference the docs in `references/` rather than duplicating them.

---

## 5. The guidance-level dimension

A first-class **dimension carried in the game brief** and respected by every skill — not just a brainstorming mode.

| Level | Audience | How Claude talks | Question style | Scope bias |
|---|---|---|---|---|
| **Child** (~5–9) | Young kids | Short sentences, concrete nouns ("your character", "the screen" — not "sprite"/"canvas"), encouraging, celebrates progress, no code shown | **One simple thing at a time**, multiple-choice picks where possible | Smallest fun version; one clear mechanic |
| **Teen** (~10–15) | Older kids / beginners | More detail, introduces concepts gently, still encouraging | A few questions, some open-ended | A complete small game |
| **Maker** | Adults / devs | Full technical detail, mechanics & architecture, code-level discussion | Efficient, batched, assumes fluency | As ambitious as feasible |

- **Detection:** inferred from how the person writes (vocabulary, length, explicit "I'm 7"); **overridable** explicitly ("talk to me like a developer" / "this is for my 6-year-old").
- **Storage:** recorded as `guidance_level` in the brief, so the orchestrator and capability skills tune their progress messages throughout the build (e.g. Child: *"Your hero can jump now — want to try it?"*; Maker: *"Wired the jump impulse to the fixed-step; coyote-time is 80ms."*).
- **Content-appropriateness:** at Child level, steer toward age-appropriate themes (no gore/graphic violence), reframe rather than refuse ("instead of shooting, your hero can splash them with water"). Default on; adjustable.

---

## 6. The game brief artifact

`game-design` produces a small, human- and kid-readable **`BRIEF.md`** in the game's project folder. It is the contract between brainstorming and building.

Fields:
- `title` / working name
- `guidance_level` (child | teen | maker)
- `inspiration` — the "a game like X" source(s), if any
- `kept` / `cut` — which mechanics of X we keep vs drop, and the honest scope-down rationale
- `hero` — the player avatar
- `goal` — win condition
- `challenge` — what makes it hard / lose condition
- `core_mechanic` — the one thing the game is about
- `controls` — how you play (keyboard/mouse/touch)
- `feel` — vibe, art style, mood
- `scope` — must-have (v1) vs later
- `content_notes` — age-appropriateness flags

The brief is intentionally tiny and concrete so a child's answers fully populate it. The orchestrator reads it to choose which capability skills to pull in and in what order.

---

## 7. "A game like X"

**Curated library (`references/games-like.md`) + on-the-fly fallback.**

Method (encoded in `game-design`):
1. **Identify the loved title** the person named.
2. **Decompose** it into core mechanics/systems (movement, objective, progression, combat/interaction, art).
3. **Scope down honestly** to what a zero-build vanilla-Canvas browser game can deliver in v1, **keeping the essence**. Never reply "we can't" — reply "here's the version we *can* build, and it's still about <the fun part>."
4. **Record kept/cut** in the brief so expectations are explicit.

Seed library (~17 titles; on-the-fly decomposition for anything else):

| "A game like…" | Core essence | Zero-build v1 we build |
|---|---|---|
| **Super Mario** | Run, jump, avoid/stomp enemies, reach the goal | 2D side-scrolling platformer, one level, coins + a flagpole |
| **Minecraft** | Mine, gather, craft, build | 2D grid mine-and-craft sandbox (dig blocks, collect, place) — not 3D voxel survival |
| **Pokémon** | Explore, collect creatures, turn-based battles | Top-down tile movement + a simple turn-based battle + a small "catch & collect" set |
| **Tetris** | Falling pieces, line clears | Faithful — fully achievable in vanilla Canvas |
| **Angry Birds** | Drag-aim, launch, topple structures | The slingshot test game — matter.js, faithful in spirit |
| **Flappy Bird** | One-button, avoid pipes, score | Faithful — trivial and great for kids |
| **Pac-Man** | Maze, collect dots, avoid chasers | Top-down maze, pellets, simple ghost AI |
| **Snake** | Grow, don't hit yourself | Faithful |
| **Space Invaders** | Shoot descending waves | Faithful (reframe "shoot" for young kids) |
| **Doodle Jump** | Endless vertical bouncing | Faithful — pairs with matter.js or simple physics |
| **Sonic** | Fast platforming, loops, rings | Speed-focused 2D platformer, rings, slopes (simplified loops) |
| **Stardew Valley** | Tend, grow, daily loop | Tiny farming loop: till, plant, water, harvest on a small grid |
| **Roblox** | Make & play, custom avatar, obstacle courses | One 2D "obby" obstacle-course platformer with a customisable character — not a 3D platform-of-games |
| **Fortnite** | Battle royale, shrinking zone, last standing | Single-screen "survive the shrinking safe zone" arena: dodge hazards, score by survival time (combat reframed as dodging for young kids) |
| **Among Us** | Tasks + social deduction, spot the impostor | Single-player "find the impostor" logic puzzle: do tasks on a map, deduce the odd-one-out from clues (multiplayer is wave-2+) |
| **Mario Kart** | Race, drift, item pickups | Top-down 2D time-trial racer: drift a kart around a track, beat your best lap; optional item pickups |
| **Subway Surfers** | Endless run, 3-lane dodge, collect, speed up | 2D endless runner: 3-lane dodging, collect coins, increasing speed — faithful in spirit |

Each library entry will spell out: essence, the v1 we build, what's cut and why, and which skills it exercises.

---

## 8. Skill catalogue (first wave — 11 skills)

Each follows the house frontmatter convention (`name` + a `description` rich in trigger phrases). All stay small and single-purpose.

### 8.1 `game-design` *(new)*
- **Purpose:** Turn an idea — at any guidance level — into a `BRIEF.md`. Handles "a game like X".
- **Triggers:** "I want to make a game", "help me design a game", "a game like …", "make up a game", `/game-design`.
- **Teaches/does:** guidance-level detection & adaptation (§5); brief schema (§6); the "game like X" method (§7); age-appropriate steering. Runs standalone or as step 1 of `browser-game`.
- **Deps:** `references/games-like.md`.

### 8.2 `browser-game` *(orchestrator)*
- **Purpose:** Drive the whole zero-build build from a brief to a shipped game.
- **Triggers:** "make a browser game", "build me a game", "let's build the game", `/browser-game`.
- **Does:** if no brief, invoke `game-design`; scaffold from `templates/zero-build-starter`; choose & sequence capability skills based on the brief; finish with `game-verify` then offer `game-ship`. Honours `guidance_level` in all progress messages.
- **Deps:** all capability skills + the template.

### 8.3 `game-loop`
- **Purpose:** A correct game loop.
- **Teaches:** fixed-timestep accumulator, dt clamp (≤250ms), `update`/`render` separation, `visibilitychange` pause + baseline reset, seedable mulberry32 PRNG, unit consistency.

### 8.4 `canvas-2d`
- **Purpose:** Crisp, responsive Canvas rendering.
- **Teaches:** DPR-correct backing-store sizing + `setTransform`, re-size on resize/DPR change, `image-rendering: pixelated` + `imageSmoothingEnabled=false` + integer scale for pixel art, letterbox scale-to-fit, layered/offscreen caching for static layers and text.

### 8.5 `game-input`
- **Purpose:** Unified, reliable input.
- **Teaches:** Pointer Events for mouse+touch+pen, `touch-action: none` / `{passive:false}` for mobile, key-state map read in `update()` (not in handlers), per-event coordinate conversion via `getBoundingClientRect` + scale, Gamepad polling each frame, input buffering (~100–150ms), and triggering the audio unlock from the first gesture.

### 8.6 `game-physics-matter`
- **Purpose:** 2D physics for the test game and beyond.
- **Teaches:** matter.js via pinned CDN (`Matter` global), Engine/World/Bodies, stepping the engine on the fixed timestep, **drawing bodies onto the plain Canvas yourself**, drag/mouse constraints, collision events, sleeping/static bodies. The slingshot game's core.

### 8.7 `game-audio`
- **Purpose:** Sound that works on mobile.
- **Teaches:** Howler.js via pinned CDN, the first-gesture `resume()`/silent-buffer unlock, audio sprites for many short SFX, music vs SFX channels, a mute toggle, and respecting reduced-motion/quiet preferences.

### 8.8 `game-state-save`
- **Purpose:** Game flow + persistence.
- **Teaches:** a plain `switch`-based scene machine (boot→menu→playing→paused→gameover), pure-data state separation, versioned single-key localStorage (`{version, …}`), try/catch around quota/private-mode, a migration ladder, debounced writes, and export/import of save JSON. Steers away from XState/ECS unless warranted.

### 8.9 `game-juice`
- **Purpose:** Make it feel good — and be accessible.
- **Teaches:** tween.js easing (with required `TWEEN.update()`), screen-shake/particles **gated behind `prefers-reduced-motion`**, no >3Hz flashing, colourblind-safe palettes + ≥4.5:1 contrast, info never by colour alone, keyboard playability + focus order (`tabindex`), `aria-live` score for screen readers, real pause.

### 8.10 `game-verify`
- **Purpose:** Prove the game actually runs.
- **Teaches/does:** start a local static server, load in a headless/preview browser (Claude Preview MCP or Chrome MCP), assert **zero uncaught console errors**, a **non-blank canvas**, and a `window.__gameReady === true` probe; capture a screenshot; reproduce bugs via seed + input-log replay. Recommends exposing `window.__gameReady`/`window.__state` dev hooks.

### 8.11 `game-ship`
- **Purpose:** Get it to a shareable URL.
- **Teaches/does:** ensure the shipped artifact runs the way users open it (server vs `file://`); package and deploy to **GitHub Pages**, **Netlify drop**, or **itch.io**; pull **Kenney CC0** assets by default; auto-generate `CREDITS.txt` for any CC-BY assets used.

---

## 9. Reference docs (the "documentation" deliverable)

The three research reports become first-party docs (rewritten as our own; every external claim linked; MIT sources credited):

1. **`framework-landscape.md`** — vanilla/matter.js/Howler/tween.js/nipplejs survey + the wave-2 engines (Phaser, Three.js), with pinned CDN URLs, licences, LLM-friendliness, and version-pin warnings.
2. **`best-practices.md`** — the 10-area rulebook (loop, rendering, input, state, assets, persistence, performance, accessibility, testing, iteration), each rule paired with the pitfall it prevents, with sources (MDN, Gaffer On Games, etc.).
3. **`assets-and-licensing.md`** — Kenney CC0 first, CC-BY credit obligations, hosting options, persistence guidance.
4. **`prior-art.md`** — the existing-skills survey, the fork-vs-bespoke rationale, credits to game-creator/davila7/HermeticOrmus, and an "upstream contribution" note.
5. **`games-like.md`** *(new)* — the curated title→mechanics→scope-down library (§7).

---

## 10. Template & first test game

- **`templates/zero-build-starter/`** — a runnable skeleton: `index.html`, `src/main.js` (fixed-step loop pre-wired), `src/config.js` (tunables), `style.css`, `serve.sh` (`python3 -m http.server`), and a short README. Opening via `serve.sh` runs immediately.
- **`examples/01-slingshot/`** — the **physics test game**: drag to aim a slingshot, launch a projectile (matter.js), topple a stack of blocks, score by blocks knocked down, persist a high score. Built by composing the skills; **fully verified** (headless smoke test) and **shippable**. Alternatives if preferred: stacking or pinball.
  - *Acceptance:* loads with zero console errors over a local server; drag-launch works on mouse + touch; high score persists across reloads; passes `game-verify`; keyboard-restartable; respects reduced-motion.

---

## 11. Install mechanism

`scripts/link-skills.sh`:
- Symlinks each `skills/<name>` → `~/.claude/skills/<name>` (repo stays source of truth; edits instantly live).
- Idempotent (re-runnable); `--unlink` removes the symlinks; warns on name collisions with existing skills before linking.

---

## 12. Build & verification workflow (implementation mechanism)

After this spec is approved and `writing-plans` produces the implementation plan, implementation runs as a **Workflow** (user opted in):
- **Stage 1 — scaffold:** repo files (README, LICENSE, CONTRIBUTING, CREDITS, CLAUDE.md, `.gitignore`), `git init`, the template, the install script.
- **Stage 2 — author (parallel):** the 11 skills and 5 reference docs, fanned out across agents, each grounded in the research and the principles (§3).
- **Stage 3 — verify skills:** lint every `SKILL.md` for valid frontmatter/structure and required trigger phrases.
- **Stage 4 — build & smoke-test the test game:** compose the slingshot game from the skills, then headless-load it (Claude Preview / Chrome MCP) and assert the §10 acceptance criteria.
- **Stage 5 — install & confirm:** run `link-skills.sh`, confirm the skills resolve, confirm the game runs.

---

## 13. Roadmap (wave 2+, out of scope now)

`game-phaser` (pinned Phaser 3), `game-three` (Three.js via import-map, with a Babylon UMD fallback note), `game-pixi`, `game-kaplay`, plus topics like tilemaps, multiplayer, and a richer juice/particles layer. Each is added only once wave 1 is proven.

---

## 14. Defaults chosen (open to change)

- Orchestrator named **`browser-game`** (alt: `vibe-game`).
- Concept skill named **`game-design`**.
- Test game = **slingshot** (alt: stacking / pinball).
- Skill name prefix **`game-*`** (low collision with existing `~/.claude/skills`).
- **Audio + juice included** (the +2 beyond the core build chain).
- Three guidance levels: **Child / Teen / Maker**.
- Spec path: `docs/specs/` (no internal `superpowers/` segment, for a clean public repo).
- Licence: **MIT**.

> Note: this repo lives under `~/GitHub` but is **not** a Swift app, so the Xcode Cloud / release-notes / pbxproj hooks in `~/GitHub/CLAUDE.md` do not apply here.

---

## 15. Success criteria (wave 1 done when…)

1. The 11 skills exist, lint clean, and are symlinked into `~/.claude/skills/`.
2. The 5 reference docs are complete and link-checked.
3. From a cold "I want to make a game like Angry Birds" (at any guidance level), `game-design` → `browser-game` produces a working, verified, shippable slingshot game.
4. The slingshot example passes its acceptance criteria (§10) under a real headless browser load.
5. A child-level run demonstrably uses simple language and one-question-at-a-time flow.
6. The repo is MIT-licensed, attributed, with a README a newcomer can follow.

---

## 16. Credits & licensing

MIT. `CREDITS.md` acknowledges: `PlayableIntelligence/game-creator`, `davila7/claude-code-templates`, `HermeticOrmus/claude-code-game-development` (all MIT), and documentation sources (MDN, Gaffer On Games, Chrome Developers, etc.). No GPL/AGPL code is copied; LGPL (p5.js) and build-requiring libs (Rapier, ECS frameworks) are excluded from the zero-build first wave.
