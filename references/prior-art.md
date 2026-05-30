# Prior art & the fork-vs-bespoke decision

Why this repo exists as bespoke skills rather than a fork of an existing project, what we learned from the work that came before, and how we credit it.

> **Bottom line:** one mature project does almost exactly this, plus a Phaser-only plugin and a couple of reference-only skills. None of them is zero-build. The closest, [`PlayableIntelligence/game-creator`](https://github.com/PlayableIntelligence/game-creator), is built on Vite + Node + headless Chromium and hard-wires monetisation plus AGPL audio — it conflicts directly with our zero-build constraint, so forking it means discarding its foundation. We build bespoke for the zero-build core, distil the MIT reference material into our own docs, credit upstream in [`CREDITS.md`](../CREDITS.md), and leave the door open to contribute a no-build track back. Confidence: high.

---

## 1. Official Anthropic ecosystem — no game skill

The first-party surface has nothing game-shaped, so there is no canonical pattern to extend.

- **`anthropics/skills`** — 17 skills (algorithmic-art, canvas-design, frontend-design, web-artifacts-builder, webapp-testing, and so on). No game or game-engine skill. The nearest neighbours are algorithmic-art (p5.js), web-artifacts-builder, and canvas-design — adjacent rendering work, not games. Most are Apache-2.0. <https://github.com/anthropics/skills/tree/main/skills>
- **Official Claude Code plugins** — 13 first-party plugins (code-review, feature-dev, plugin-dev, frontend-design, and others). None are game-related. <https://github.com/anthropics/claude-code>
- **Phaser (the company)** — published a February 2026 tutorial on using Claude Code with Phaser, but ships no official Phaser skill, plugin, MCP server, or `llms.txt`. <https://phaser.io/news/2026/02/phaser-claude-code-tutorial>

The niche is wide open first-party.

---

## 2. Community projects that build browser games

Two projects target browser-game creation as a Claude Code plugin. Both are MIT-licensed and useful to learn from; neither is zero-build.

### PlayableIntelligence/game-creator — the closest overlap (~80%)

An opinionated, end-to-end Claude plugin for browser games (renamed from `OpusGameLabs/game-creator` in May 2026). It is the most directly comparable prior art.

- **Shape:** slash commands (`/viral-game`, `/make-game`, `/add-feature`, `/add-audio`, `/monetize-game`, `/qa-game`, `/design-game`), four agents (orchestrator, reviewer, QA-runner, deploy), an event-driven architecture (EventBus / GameState / Constants) with a `render_game_to_text()` helper that gives the model an AI-readable view of game state, and eight worked examples.
- **Engines & tooling:** Phaser 3 (2D) and Three.js (3D); Strudel for audio; **Vite** as the build step; **Playwright** (headless Chromium) for QA.
- **Licence:** MIT — but the audio path requires an AGPL-3.0-compatible licence via `@strudel/web`.
- **Health:** ~178 stars, actively maintained (commits through 25 May 2026).
- **Why we don't fork it:** see §4. In short, the **Vite + Node + headless Chromium** foundation conflicts with our zero-build constraint, and it bakes in Play.fun monetisation we don't want by default.
- Repo: <https://github.com/PlayableIntelligence/game-creator> (originally <https://github.com/OpusGameLabs/game-creator>)

### Yakoub-ai/phaser4-gamedev — Phaser 4 only (~50%)

A Phaser-4-specific Claude Code plugin plus portable skills. Narrower than ours, but a strong reference for hook and agent patterns.

- **Shape:** four agents (architect / coder / debugger / asset-advisor), six commands (`/phaser-new` with nine archetypes, `/phaser-gdd`, and more), two hooks (one blocks deprecated Phaser-3 APIs, one detects Phaser projects), and ~20 portable skills (scenes, physics, tilemaps, save/load, mobile).
- **Stack:** TypeScript-first; covers the v3→v4 migration and the Beam renderer.
- **Licence:** MIT. **Health:** ~9 stars, current (tracks v4.0.0-rc.7).
- **What we borrow:** its hook and agent patterns are instructive even though we don't ship Phaser in wave 1.

---

## 3. Reference-only skills & broad docs

These are documentation or corpora rather than runnable plugins. They are the richest sources to distil — with attribution — into our own [`references/`](.) docs.

- **davila7/claude-code-templates → `.../game-development/web-games`** — a single `SKILL.md` reference guide: a framework-selection decision tree; Phaser 4 / PixiJS / Three.js / Babylon.js comparison tables; WebGPU support; asset compression (KTX2 / Draco / WebP); PWA and Web Audio notes; an anti-patterns list. Engine-agnostic, no runnable code. MIT (parent repo ~27.7k stars, very active). The best ready-made "browser-game-framework rules" doc; we adapt its engine-selection thinking into [`framework-landscape.md`](framework-landscape.md). Overlap ~30%. <https://github.com/davila7/claude-code-templates/tree/main/cli-tool/components/skills/creative-design/game-development/web-games>
- **HermeticOrmus/claude-code-game-development** — a docs-and-examples repo (not a skill or plugin): ~50k words of documentation, 10+ example games, five templates (basic / Phaser / Babylon / Three / multiplayer), and 100+ tested Claude Code prompts. Covers Phaser 3, Babylon.js, Three.js, PixiJS, Canvas/WebGL; minimal-build-first. MIT, ~21 stars. A rich corpus to distil into our docs and our ["a game like X" library](games-like.md). Overlap ~35% as source material. <https://github.com/HermeticOrmus/claude-code-game-development>
- **freshtechbro/claudedesignskills** — a Claude Code plugin marketplace: 22 skills + 5 bundles for 3D / animation / interactive web (threejs-webgl, babylonjs-engine, pixijs-2d, playcanvas-engine, raw WebGL, GSAP, Framer Motion). Framed as 3D and animation for the web, **not** games. MIT, ~177 stars. Overlap ~25%.

---

## 4. The fork-vs-bespoke decision

**Verdict: build bespoke for the zero-build core; distil MIT references; credit and optionally contribute upstream.**

The temptation is to fork `game-creator` — it has the most overlap and a healthy star count. We chose not to, for reasons that are specific and load-bearing rather than aesthetic:

1. **Zero-build is the whole point, and it's incompatible with the foundation.** `game-creator` is built on **Vite + Node + headless Chromium** end to end: Vite for the build, Node to run it, Playwright/Chromium for QA. Our single hardest constraint is *no build step* — plain HTML/CSS/JS served over a local static server, CDN `<script>` globals plus ES modules, no npm, no bundler, no transpile (see the spec's hard constraints and [`best-practices.md`](best-practices.md) §1–2). Forking `game-creator` would mean tearing out its foundation and rebuilding on a different one — at which point there is nothing left of the fork to keep. The zero-build requirement is the clearest, most concrete justification for bespoke.
2. **It hard-wires choices we want optional.** Play.fun monetisation is baked in; the audio path pulls in `@strudel/web` under an AGPL-3.0-compatible licence. We want monetisation to be a non-default and our licence story to stay clean MIT with no copyleft entanglement (see [`CREDITS.md`](../CREDITS.md)).
3. **The failures we target have no skill anywhere.** The cross-cutting traps where AI-generated game code most reliably breaks — fixed-timestep loop discipline, the `file://` / ES-module CORS trap, mobile audio-unlock, save-data migration, and the "it probably runs" assumption that ships broken games — are not covered by `game-creator` or anyone else. That gap, not engine breadth, is what we fill.
4. **Genuine open gaps confirm the space.** Beyond zero-build, there is no Claude skill for lightweight engines (Kaplay, Excalibur) or for minimal game-loop / sprite primitives. The web-game skill space is sparse — the awesome-lists (ComposioHQ, travisvn, jmanhype) carry zero game-engine entries, and `claudemarketplaces.com`'s game-dev category is dominated by native engines (Unity, Godot, Unreal, Bevy, Pygame), not web frameworks.

**Borrow, don't fork.** We distil the MIT engine-selection guide (davila7) and the MIT prompt/template corpus (HermeticOrmus) into our own first-party reference docs, rewritten as our own prose with every external claim linked. **We copy no GPL or AGPL code**, and we exclude LGPL (p5.js) and build-requiring libraries (Rapier, ECS frameworks) from the zero-build first wave. Attribution lives in [`CREDITS.md`](../CREDITS.md).

---

## 5. Adjacent reusable assets

Worth knowing about when extending the docs, even though we don't depend on them:

- **davila7 web-games `SKILL.md`** — the best ready-made "browser-game-framework rules" document; MIT; adaptable into our framework landscape.
- **HermeticOrmus `/prompts`** — 100+ tested Claude Code game prompts; MIT.
- **Shirajuki/js-game-rendering-benchmark** — an empirical performance comparison across Three.js, PixiJS, Phaser, Babylon, Kaboom/Kaplay, Excalibur, LittleJS, Litecanvas, and Kontra. Useful evidence for wave-2 engine choices. <https://github.com/Shirajuki/js-game-rendering-benchmark>

---

## 6. Upstream contribution note

Choosing bespoke is not a rejection of the prior art — `game-creator` is the project we learned the most from, and it deserves a contribution back rather than just a citation.

Once this repo's zero-build track is proven (wave 1 shipped and the slingshot example verified), there is a natural offer to make upstream: **a no-build track for `game-creator`** — a path that drops Vite/Node/Chromium in favour of CDN `<script>` globals, ES modules served over a static server, and a headless-preview smoke test (the [`game-verify`](../skills/game-verify) approach) in place of Playwright. That would let `game-creator` serve the audience that can't or won't run a Node toolchain — children, classrooms, locked-down machines — without abandoning its richer Vite path for makers who want it.

If and when we open that conversation, the framing is collaborative: here is a zero-build profile that complements your build-based default, distilled from the same best practices, offered under MIT. Until then, the credit in [`CREDITS.md`](../CREDITS.md) stands on its own.

---

## Sources

- Anthropic skills — <https://github.com/anthropics/skills/tree/main/skills>
- Claude Code (official plugins) — <https://github.com/anthropics/claude-code>
- Phaser × Claude Code tutorial (Feb 2026) — <https://phaser.io/news/2026/02/phaser-claude-code-tutorial>
- PlayableIntelligence/game-creator — <https://github.com/PlayableIntelligence/game-creator> (orig <https://github.com/OpusGameLabs/game-creator>)
- Yakoub-ai/phaser4-gamedev — Phaser 4 plugin + portable skills (MIT)
- davila7/claude-code-templates (web-games guide) — <https://github.com/davila7/claude-code-templates/tree/main/cli-tool/components/skills/creative-design/game-development/web-games>
- HermeticOrmus/claude-code-game-development — <https://github.com/HermeticOrmus/claude-code-game-development>
- freshtechbro/claudedesignskills — Claude Code plugin marketplace (MIT)
- Shirajuki/js-game-rendering-benchmark — <https://github.com/Shirajuki/js-game-rendering-benchmark>
