# game-making-skills (Wave 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking. The user has opted into a **Workflow** for execution; the phases below map 1:1 to the Workflow stages in the spec (§12).

**Goal:** Build the first wave of a public, zero-build, no-backend browser-game skills repo — 11 Claude Code skills + 5 reference docs + a reusable template + a verified, shippable slingshot physics game — and symlink the skills into `~/.claude/skills`.

**Architecture:** Layered. `game-design` turns an idea (at a Child/Teen/Maker guidance level) into a `BRIEF.md`; `browser-game` orchestrates a build from that brief, composing focused capability skills (`game-loop`, `canvas-2d`, `game-input`, `game-physics-matter`, `game-audio`, `game-state-save`, `game-juice`) and finishing with `game-verify` then `game-ship`. Skills cite reference docs rather than duplicating them. The slingshot example proves the skills compose.

**Tech Stack:** Vanilla HTML5 Canvas 2D; `matter.js`, `howler.js`, `@tweenjs/tween.js` via pinned CDN `<script>` globals; our own logic as ESM `.mjs` modules (testable in Node and the browser); `node --test` for unit tests; `python3 -m http.server` + Claude Preview / Chrome MCP for the headless smoke test; bash for tooling. No npm, no bundler, no transpile.

**Spec:** [docs/specs/2026-05-30-game-making-skills-design.md](../specs/2026-05-30-game-making-skills-design.md)

---

## Conventions used in this plan

- **Full code is given** for load-bearing, reused artifacts: scripts, the template, the game's pure-logic modules + their tests, and the smoke-test probe.
- **Skills are specified** by: exact path, verbatim frontmatter, required `##` sections, concrete must-include rules, dependencies, and a verification step (the lint + a behavioural read). The prose body is authored during execution from the spec + the reference docs — the must-include rules are concrete and checkable, not placeholders.
- **Reference docs are specified** by required sections + source material (the three research syntheses already captured during brainstorming). 
- **Commit after every task.** Subjects are plain (the release-notes hook is disabled in this repo).
- **SKILL.md template** every skill follows:

```markdown
---
name: <dir-name>
description: <one line of purpose + explicit trigger phrases>
---

# <dir-name> — <short title>

## When to use
<when this applies; one short paragraph or bullets>

## The rule / quickstart
<the core copy-pasteable pattern or decision>

## <skill-specific sections>
<...>

## Pitfalls this prevents
<bullets mapping each rule to the failure it avoids>

## See also
- `references/<doc>.md` (relevant section)
- related skills by name
```

- **Lint contract** (`scripts/lint-skills.sh`, built in Task 0.4) — a skill PASSES iff: `SKILL.md` exists; frontmatter has `name:` equal to the directory name; `description:` is present and ≥ 60 chars; body contains an `# ` H1, a `## When to use` heading, and a `## See also` heading.

---

## Phase 0 — Foundation & toolchain

### Task 0.1: Verify the toolchain

**Files:** none (inspection only).

- [ ] **Step 1: Check tools**

Run: `node --version; python3 --version; git --version; echo "shell: $SHELL"`
Expected: Node ≥ 18 (for `node --test`), Python 3.x (for the static server), git present.

- [ ] **Step 2: Record fallbacks if a tool is missing**

If `node` is absent: pure-logic tests can't run via `node --test`; fall back to opening `test/index.html` (an in-browser test page) — note this in the example README and skip the `node --test` commands. If `python3` is absent: use `npx serve` or any static server in `serve.sh`. Do not block on this; proceed.

### Task 0.2: Repo scaffolding files

**Files:**
- Create: `LICENSE`, `.gitignore`, `README.md`, `CONTRIBUTING.md`, `CREDITS.md`, `CLAUDE.md`

- [ ] **Step 1: Write `LICENSE`** — the standard MIT licence text, copyright `2026 Liam Day`.

- [ ] **Step 2: Write `.gitignore`**

```gitignore
.DS_Store
*.log
node_modules/
.vscode/
.idea/
# game save scratch / local previews
*.local.json
```

- [ ] **Step 3: Write `CLAUDE.md`** (repo conventions for any agent working here). Must state: this is a **zero-build, no-backend** browser-games repo; the hard rules (serve over `http://localhost`, never `file://`; pin CDN major versions; fixed-timestep loop; `update` mutates / `render` draws; accessibility is default); the skill index (table of the 11 skills); how to run the lint and the example; and **explicitly: this is NOT a Swift app — the Xcode Cloud / release-notes / pbxproj hooks in `~/GitHub/CLAUDE.md` do not apply** (the `prepare-commit-msg` hook is disabled here).

- [ ] **Step 4: Write `README.md`** — sections: what it is (one-liner + the "a kid can describe a game" pitch); quickstart (`bash scripts/link-skills.sh` then "say: make a browser game like Angry Birds"); the 11-skill index table; the 5 reference docs; how to run the slingshot example (`cd examples/01-slingshot && bash serve.sh`); zero-build philosophy; licence + credits pointer. Use placeholders for the example screenshot to be added in Phase 6.

- [ ] **Step 5: Write `CONTRIBUTING.md`** — how to add a skill (use the SKILL.md template; run `scripts/lint-skills.sh`; keep it zero-build; cite a reference doc); the wave-2 roadmap (Phaser, Three.js, etc.); PR expectations.

- [ ] **Step 6: Write `CREDITS.md`** — attribute the MIT projects we learned from (`PlayableIntelligence/game-creator`, `davila7/claude-code-templates`, `HermeticOrmus/claude-code-game-development`) and doc sources (MDN, Gaffer On Games, Chrome Developers). State no GPL/AGPL code is copied.

- [ ] **Step 7: Commit**

```bash
git add LICENSE .gitignore README.md CONTRIBUTING.md CREDITS.md CLAUDE.md
git commit -m "Scaffold repo: licence, readme, contributing, credits, conventions"
```

### Task 0.3: Skill install script

**Files:** Create: `scripts/link-skills.sh`

- [ ] **Step 1: Write `scripts/link-skills.sh`**

```bash
#!/usr/bin/env bash
# Symlink each repo skill into ~/.claude/skills so edits are live.
# Usage: bash scripts/link-skills.sh [--unlink] [--force]
set -euo pipefail
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$REPO_DIR/skills"
DEST="${CLAUDE_SKILLS_DIR:-$HOME/.claude/skills}"
MODE="link"; FORCE=0
for arg in "$@"; do
  case "$arg" in
    --unlink) MODE="unlink" ;;
    --force)  FORCE=1 ;;
    *) echo "unknown arg: $arg" >&2; exit 2 ;;
  esac
done
mkdir -p "$DEST"
shopt -s nullglob
for dir in "$SRC"/*/; do
  name="$(basename "$dir")"
  target="$DEST/$name"
  if [ "$MODE" = "unlink" ]; then
    if [ -L "$target" ] && [ "$(readlink "$target")" = "${dir%/}" ]; then
      rm "$target"; echo "unlinked $name"
    fi
    continue
  fi
  if [ -e "$target" ] && [ ! -L "$target" ]; then
    echo "SKIP $name: a real directory exists at $target (use --force to replace)"; 
    [ "$FORCE" -eq 1 ] && { rm -rf "$target"; ln -s "${dir%/}" "$target"; echo "forced-linked $name"; }
    continue
  fi
  ln -sfn "${dir%/}" "$target"
  echo "linked $name -> ${dir%/}"
done
```

- [ ] **Step 2: Make executable and dry-check (no skills yet, should be a clean no-op)**

Run: `chmod +x scripts/link-skills.sh && bash scripts/link-skills.sh`
Expected: no output / no errors (the `skills/` glob is empty until Phase 3). 

- [ ] **Step 3: Commit**

```bash
git add scripts/link-skills.sh
git commit -m "Add link-skills.sh to symlink repo skills into ~/.claude/skills"
```

### Task 0.4: Skill structural linter

**Files:** Create: `scripts/lint-skills.sh`

- [ ] **Step 1: Write `scripts/lint-skills.sh`** implementing the Lint contract above.

```bash
#!/usr/bin/env bash
# Validate every skills/*/SKILL.md against the structural contract.
set -uo pipefail
REPO_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SRC="$REPO_DIR/skills"
fail=0
shopt -s nullglob
dirs=("$SRC"/*/)
if [ ${#dirs[@]} -eq 0 ]; then echo "no skills found in $SRC"; exit 0; fi
for dir in "${dirs[@]}"; do
  name="$(basename "$dir")"
  f="$dir/SKILL.md"
  err() { echo "FAIL $name: $1"; fail=1; }
  [ -f "$f" ] || { err "missing SKILL.md"; continue; }
  # frontmatter must be the first line
  [ "$(head -n1 "$f")" = "---" ] || { err "no frontmatter"; continue; }
  fm="$(awk 'NR==1{next} /^---[[:space:]]*$/{exit} {print}' "$f")"
  fmname="$(printf '%s\n' "$fm" | sed -n 's/^name:[[:space:]]*//p' | head -n1)"
  desc="$(printf '%s\n' "$fm" | sed -n 's/^description:[[:space:]]*//p' | head -n1)"
  [ "$fmname" = "$name" ] || err "frontmatter name '$fmname' != dir '$name'"
  [ "${#desc}" -ge 60 ] || err "description too short (${#desc} chars, need >=60)"
  grep -q '^# ' "$f"              || err "no H1 heading"
  grep -q '^## When to use' "$f"  || err "no '## When to use' section"
  grep -q '^## See also' "$f"     || err "no '## See also' section"
  [ "$fail" -eq 0 ] && echo "PASS $name" || true
done
exit $fail
```

- [ ] **Step 2: Run it (no skills yet → clean exit)**

Run: `chmod +x scripts/lint-skills.sh && bash scripts/lint-skills.sh`
Expected: `no skills found in .../skills` and exit 0.

- [ ] **Step 3: Commit**

```bash
git add scripts/lint-skills.sh
git commit -m "Add lint-skills.sh structural validator for SKILL.md files"
```

---

## Phase 1 — Reference docs

Source material: the three research syntheses captured during brainstorming (existing-skills survey, framework landscape, best-practices rulebook) and the spec. Each doc is first-party prose with external claims linked. After writing each, verify required headings exist and commit.

### Task 1.1: `references/best-practices.md`
- [ ] **Step 1:** Write it with one `##` section per area: `## 1. Game loop & timing`, `## 2. Rendering & responsive canvas`, `## 3. Input`, `## 4. State & architecture`, `## 5. Assets`, `## 6. Persistence`, `## 7. Performance`, `## 8. Accessibility & UX`, `## 9. Testing & verification`, `## 10. Iteration workflow`. Each rule phrased as **rule → pitfall it prevents**. Must include the canonical fixed-timestep accumulator code block with the ≤250 ms clamp; the DPR canvas-sizing block; the audio-unlock-on-gesture rule; the `file://` vs local-server rule; versioned-localStorage with migration; seedable PRNG. End with a `## Sources` list (MDN, Gaffer On Games, Chrome Developers, etc.).
- [ ] **Step 2:** Verify: `grep -c '^## ' references/best-practices.md` ≥ 10. Commit `docs: add best-practices reference`.

### Task 1.2: `references/framework-landscape.md`
- [ ] **Step 1:** Write the library survey as a table (purpose, licence, CDN URL, build-step, maturity, LLM-friendliness) covering the wave-1 stack (bare Canvas, matter.js, Howler.js, tween.js, nipplejs) and the wave-2 engines (Phaser 3 pinned, Three.js via import-map, Babylon, PixiJS, Kaplay). Include **pinned** CDN URLs and an explicit "pin major versions" warning section. 
- [ ] **Step 2:** Verify table present (`grep -q '| ' references/framework-landscape.md`). Commit `docs: add framework landscape reference`.

### Task 1.3: `references/assets-and-licensing.md`
- [ ] **Step 1:** Write: Kenney.nl (CC0, preferred default), OpenGameArt (mixed licences — read each), itch.io packs, Google Fonts (OFL); the rule "prefer CC0; auto-generate CREDITS.txt for CC-BY"; hosting options (GitHub Pages, Netlify drop, itch.io) with pros/cons; persistence guidance (localStorage vs idb-keyval).
- [ ] **Step 2:** Commit `docs: add assets and licensing reference`.

### Task 1.4: `references/prior-art.md`
- [ ] **Step 1:** Write the existing-skills survey + the fork-vs-bespoke rationale (game-creator is Vite/Node/Chromium → conflicts with zero-build → bespoke justified), with links and credits, and an "upstream contribution" note (offer a no-build track to game-creator later).
- [ ] **Step 2:** Commit `docs: add prior-art and fork-vs-bespoke rationale`.

### Task 1.5: `references/games-like.md`
- [ ] **Step 1:** Write the 17-title library. For EACH title (Super Mario, Minecraft, Pokémon, Tetris, Angry Birds, Flappy Bird, Pac-Man, Snake, Space Invaders, Doodle Jump, Sonic, Stardew Valley, Roblox, Fortnite, Among Us, Mario Kart, Subway Surfers): a `### <Title>` subsection with **Essence**, **Zero-build v1 we build**, **Kept / Cut** (and why), and **Skills exercised**. Open with the on-the-fly method (identify → decompose → scope-down honestly → record kept/cut) and the rule: never reply "we can't", reply "here's the version we *can* build".
- [ ] **Step 2:** Verify all 17 present: `grep -c '^### ' references/games-like.md` = 17. Commit `docs: add 'a game like X' library (17 titles)`.

---

## Phase 2 — Zero-build template

**Files (create):** `templates/zero-build-starter/{index.html,style.css,serve.sh,README.md,src/main.js,src/config.js}`

### Task 2.1: `templates/zero-build-starter/src/config.js`
- [ ] **Step 1:** Write tunables module.

```js
// All game tunables in one place (best-practices §4).
export const CONFIG = {
  width: 480,            // logical game width (CSS px)
  height: 720,           // logical game height (CSS px)
  bg: '#0e1726',
  fixedDtMs: 1000 / 60,  // fixed simulation step
  maxFrameMs: 250,       // delta clamp — prevents spiral of death (§1)
  seed: 12345,           // default PRNG seed (override per run)
};
```

### Task 2.2: `templates/zero-build-starter/src/main.js`
- [ ] **Step 1:** Write the reusable engine skeleton: DPR-correct canvas, fixed-step accumulator loop, update/render split, visibility pause, seeded PRNG, and the `window.__gameReady` verification hook.

```js
import { CONFIG } from './config.js';

// --- seedable PRNG (mulberry32) — deterministic, testable (§9) ---
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(CONFIG.width * dpr);
  canvas.height = Math.round(CONFIG.height * dpr);
  canvas.style.width = CONFIG.width + 'px';
  canvas.style.height = CONFIG.height + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const state = { t: 0, rng: mulberry32(CONFIG.seed) };
function update(dt) { state.t += dt; /* mutate state only */ }
function render() {
  ctx.fillStyle = CONFIG.bg;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.fillStyle = '#fff';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('zero-build starter — replace me', 16, 28);
}

let last = performance.now(), acc = 0, paused = false;
document.addEventListener('visibilitychange', () => {
  paused = document.hidden;
  if (!paused) { last = performance.now(); acc = 0; } // reset baseline (§1)
});
function frame(now) {
  if (!paused) {
    let frameMs = now - last; last = now;
    if (frameMs > CONFIG.maxFrameMs) frameMs = CONFIG.maxFrameMs;
    acc += frameMs;
    while (acc >= CONFIG.fixedDtMs) { update(CONFIG.fixedDtMs / 1000); acc -= CONFIG.fixedDtMs; }
    render();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__gameReady = true; // headless smoke-test probe (§9)
```

### Task 2.3: `templates/zero-build-starter/index.html`
- [ ] **Step 1:** Write minimal host page (loads `src/main.js` as a module; `touch-action:none` on canvas).

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no" />
  <title>Zero-Build Starter</title>
  <link rel="stylesheet" href="style.css" />
</head>
<body>
  <canvas id="game" tabindex="0" aria-label="Game canvas"></canvas>
  <script type="module" src="src/main.js"></script>
</body>
</html>
```

### Task 2.4: `templates/zero-build-starter/style.css`
- [ ] **Step 1:** Write: center the canvas, dark page bg, `#game { touch-action:none; image-rendering:pixelated; }`, and a `@media (prefers-reduced-motion: reduce)` no-op anchor comment.

### Task 2.5: `serve.sh` + `README.md`
- [ ] **Step 1:** `serve.sh`:

```bash
#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")"
PORT="${1:-8000}"
echo "Serving on http://localhost:$PORT  (Ctrl-C to stop)"
python3 -m http.server "$PORT"
```

- [ ] **Step 2:** `README.md`: "Open via `bash serve.sh` then visit the printed URL. Never open `index.html` via file:// — ES modules won't load (best-practices §10)."

### Task 2.6: Smoke-test the template
- [ ] **Step 1:** `chmod +x templates/zero-build-starter/serve.sh`
- [ ] **Step 2:** Start the server (background): `bash templates/zero-build-starter/serve.sh 8011 &` then load `http://localhost:8011` in a headless/preview browser (Claude Preview MCP `preview_start`/`preview_eval`, or Chrome MCP). Assert: no uncaught console errors; `window.__gameReady === true`; canvas pixels non-blank. Stop the server.
- [ ] **Step 3: Commit** `git add templates && git commit -m "Add zero-build starter template (DPR canvas, fixed-step loop, __gameReady)"`

---

## Phase 3 — Capability skills

For each: create `skills/<name>/SKILL.md` from the template, with the verbatim frontmatter given, the required sections, and the must-include rules. Then run the lint on it and commit. All must-include technical content is sourced from `references/best-practices.md` (cite the relevant `§`).

### Task 3.1: `skills/game-loop/SKILL.md`
- [ ] **Step 1:** Frontmatter:
```yaml
name: game-loop
description: "Build or fix a browser game's main loop and timing. Covers the fixed-timestep accumulator, delta clamping, update/render separation, pausing on tab-hide, and a seedable PRNG. Use when the user says 'game loop', 'requestAnimationFrame', 'my game runs at different speeds on different machines', 'fixed timestep', 'game stutters', or is starting any game's core loop."
```
- [ ] **Step 2:** Body must include: the accumulator loop code (from the template) with the ≤250 ms clamp; why `setInterval` is wrong; `update(dt)` mutates / `render(alpha)` draws; `visibilitychange` pause + baseline reset; the `mulberry32` PRNG and why not `Math.random()`; `window.__gameReady`. `## See also`: `references/best-practices.md` §1/§9, `game-verify`, `canvas-2d`.
- [ ] **Step 3:** `bash scripts/lint-skills.sh` → `PASS game-loop`. Commit `feat(skill): game-loop`.

### Task 3.2: `skills/canvas-2d/SKILL.md`
- [ ] **Step 1:** Frontmatter `name: canvas-2d`, description with triggers: 'canvas setup', 'blurry canvas', 'pixel art', 'responsive canvas', 'retina/HiDPI canvas', 'scale to fit'.
- [ ] **Step 2:** Must include: DPR backing-store sizing + `setTransform` (template code); re-run on resize/DPR change; `image-rendering: pixelated` + `imageSmoothingEnabled=false` + integer scale for pixel art; letterbox `scale = min(vw/gw, vh/gh)`; single canvas default + when to layer; offscreen-cache text/static. See also: best-practices §2, `game-loop`.
- [ ] **Step 3:** Lint PASS; commit `feat(skill): canvas-2d`.

### Task 3.3: `skills/game-input/SKILL.md`
- [ ] **Step 1:** `name: game-input`, triggers: 'game input', 'touch controls', 'keyboard movement', 'gamepad', 'click coordinates are wrong', 'mobile scroll while playing'.
- [ ] **Step 2:** Must include: Pointer Events unify mouse/touch/pen; `touch-action:none` + `{passive:false}`; key-state map read in `update()` not handlers; coordinate conversion via `getBoundingClientRect` + scale; Gamepad polled each frame; input buffering (~100–150 ms); trigger audio-unlock from first gesture (link `game-audio`). See also: best-practices §3.
- [ ] **Step 3:** Lint PASS; commit `feat(skill): game-input`.

### Task 3.4: `skills/game-physics-matter/SKILL.md`
- [ ] **Step 1:** `name: game-physics-matter`, triggers: 'physics', 'matter.js', 'gravity', 'collisions', 'rigid body', 'slingshot', 'stacking', 'pinball'.
- [ ] **Step 2:** Must include: pinned CDN `<script>` (`matter.js@0.20.0`, global `Matter`); `Engine.create()`, `Composite`, `Bodies`; **step the engine on the fixed timestep** via `Engine.update(engine, CONFIG.fixedDtMs)` inside `update()`; **draw bodies yourself** onto the canvas (iterate `Composite.allBodies`, use `body.vertices`) rather than Matter's debug renderer; `MouseConstraint`/drag; `Events.on(engine,'collisionStart',…)`; sleeping & static bodies. A short worked snippet for a draggable, fallable body. See also: best-practices §1, `game-loop`, `canvas-2d`.
- [ ] **Step 3:** Lint PASS; commit `feat(skill): game-physics-matter`.

### Task 3.5: `skills/game-audio/SKILL.md`
- [ ] **Step 1:** `name: game-audio`, triggers: 'game audio', 'sound effects', 'no sound on mobile', 'howler', 'background music', 'mute'.
- [ ] **Step 2:** Must include: pinned Howler CDN (global `Howl`/`Howler`); the **first-gesture unlock** (`Howler.ctx.resume()` / play on `pointerup`); audio sprites for many short SFX; music vs SFX volume; a mute toggle persisted via `game-state-save`; respect a quiet/reduced setting. See also: best-practices §5, `game-input`.
- [ ] **Step 3:** Lint PASS; commit `feat(skill): game-audio`.

### Task 3.6: `skills/game-state-save/SKILL.md`
- [ ] **Step 1:** `name: game-state-save`, triggers: 'game states', 'save game', 'high score', 'localStorage', 'pause menu', 'save migration', 'scene machine'.
- [ ] **Step 2:** Must include: a `switch`-based scene machine (`boot→menu→playing→paused→gameover`) with `enter/update/render/exit`; pure-data state separate from rendering; single namespaced key holding `{version, …}`; `try/catch` (QuotaExceededError, private mode); a migration ladder; debounced writes; export/import JSON; "store nothing secret". Reference the `save.mjs` module shape built in Phase 5. See also: best-practices §4/§6.
- [ ] **Step 3:** Lint PASS; commit `feat(skill): game-state-save`.

### Task 3.7: `skills/game-juice/SKILL.md`
- [ ] **Step 1:** `name: game-juice`, triggers: 'game juice', 'make it feel good', 'screen shake', 'particles', 'accessibility', 'prefers-reduced-motion', 'colourblind', 'contrast'.
- [ ] **Step 2:** Must include: pinned tween.js CDN (global `TWEEN`) + the required `TWEEN.update()` each frame; screen-shake/particles **gated behind `prefers-reduced-motion`**; no >3 Hz flashing; colourblind-safe palette + ≥4.5:1 contrast + never colour-alone; keyboard playability + `tabindex` focus; `aria-live` score region; real pause. See also: best-practices §8.
- [ ] **Step 3:** Lint PASS; commit `feat(skill): game-juice`.

### Task 3.8: `skills/game-verify/SKILL.md`
- [ ] **Step 1:** `name: game-verify`, triggers: 'verify the game', 'does it run', 'smoke test', 'check for console errors', 'test the game', 'is it broken'.
- [ ] **Step 2:** Must include: start a static server (never `file://`); load in a headless/preview browser (Claude Preview MCP `preview_start`/`preview_eval`/`preview_console_logs`/`preview_screenshot`, or Chrome MCP equivalents); assert **0 uncaught console errors**, **non-blank canvas**, **`window.__gameReady === true`**, plus an optional `window.__state` probe; reproduce bugs via seed + input-log replay; the rule "keep pure logic in `.mjs` and unit-test with `node --test`". See also: best-practices §9/§10, `game-loop`.
- [ ] **Step 3:** Lint PASS; commit `feat(skill): game-verify`.

### Task 3.9: `skills/game-ship/SKILL.md`
- [ ] **Step 1:** `name: game-ship`, triggers: 'ship the game', 'deploy the game', 'share my game', 'put it online', 'itch.io', 'github pages', 'netlify'.
- [ ] **Step 2:** Must include: ensure the shipped artifact runs the way users open it (server vs `file://`; inline option for double-click); deploy recipes for **GitHub Pages**, **Netlify drop**, **itch.io** (zip with `index.html`, mark playable-in-browser); pull **Kenney CC0** assets by default; auto-generate `CREDITS.txt` for CC-BY. See also: `references/assets-and-licensing.md`, best-practices §10.
- [ ] **Step 3:** Lint PASS; commit `feat(skill): game-ship`.

---

## Phase 4 — Concept & orchestrator skills

### Task 4.1: `skills/game-design/SKILL.md`
- [ ] **Step 1:** Frontmatter:
```yaml
name: game-design
description: "Turn a game idea into a small buildable brief — for anyone from a 6-year-old to a developer. Detects and adapts to a guidance level (Child/Teen/Maker), and decomposes 'a game like <popular title>' into achievable zero-build mechanics. Use when the user says 'I want to make a game', 'help me design a game', 'make up a game', 'a game like Minecraft/Mario/Pokémon/Fortnite', 'design a game for my kid', or /game-design."
```
- [ ] **Step 2:** Body must include: the **guidance-level table** (Child/Teen/Maker — vocabulary, question style, scope; auto-detect from how they write + explicit override; store `guidance_level` in the brief); the **`BRIEF.md` schema** (title, guidance_level, inspiration, kept/cut, hero, goal, challenge, core_mechanic, controls, feel, scope, content_notes); the **"a game like X" method** (identify → decompose → honest scope-down → record kept/cut; never say "we can't"); **age-appropriate steering** at Child level (reframe, don't refuse); and how it hands the brief to `browser-game`. Must instruct: at Child level, ask **one simple question at a time**, no jargon, celebrate progress. `## See also`: `references/games-like.md`, `browser-game`.
- [ ] **Step 3:** Lint PASS; commit `feat(skill): game-design (guidance levels + 'a game like X')`.

### Task 4.2: `skills/browser-game/SKILL.md`
- [ ] **Step 1:** Frontmatter:
```yaml
name: browser-game
description: "Build a browser game end-to-end from an idea or a brief — no backend, no build step. Brainstorms via game-design if there's no brief, scaffolds from the zero-build template, composes the capability skills, then verifies and offers to ship. Use when the user says 'make a browser game', 'build me a game', 'let's build the game', 'turn this brief into a game', or /browser-game."
```
- [ ] **Step 2:** Body must include: the orchestration flow (no brief? → `game-design`; else copy `templates/zero-build-starter` to `examples|games/<slug>`; select capability skills from the brief's mechanics; build in order loop→canvas→input→[physics]→state-save→[audio]→juice; then `game-verify`; then offer `game-ship`); the rule to **honour `guidance_level`** in every progress message (give a Child vs Maker example); a mechanic→skill mapping table. `## See also`: every capability skill + `references/best-practices.md`.
- [ ] **Step 3:** Lint PASS; commit `feat(skill): browser-game orchestrator`.

---

## Phase 5 — Slingshot test game (TDD logic, then integrate, then verify)

**Dir:** `examples/01-slingshot/`. Mixed ESM logic + CDN-global libs. Pure logic in `src/*.mjs` is unit-tested with `node --test`.

### Task 5.1: Scaffold + brief
- [ ] **Step 1:** Copy `templates/zero-build-starter` → `examples/01-slingshot` (`cp -R`). 
- [ ] **Step 2:** Write `examples/01-slingshot/BRIEF.md` using the schema: title "Bramble's Slingshot"; `guidance_level: maker`; inspiration "a game like Angry Birds"; kept = drag-aim, launch, topple stacks, score; cut = bird roster/story/levels-meta (single scene v1); hero = a projectile; goal = knock down all blocks; challenge = limited shots; controls = drag to aim & release; feel = chunky, satisfying thwacks; scope v1 = one stack + score + saved best; content_notes = none (all-ages). 
- [ ] **Step 3:** Commit `feat(example): scaffold slingshot from template + brief`.

### Task 5.2: PRNG module (TDD)
**Files:** Create `examples/01-slingshot/src/prng.mjs`, `examples/01-slingshot/test/prng.test.mjs`
- [ ] **Step 1: Failing test**
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/prng.mjs';
test('mulberry32 is deterministic for a seed', () => {
  const a = mulberry32(42), b = mulberry32(42);
  const seqA = [a(), a(), a()], seqB = [b(), b(), b()];
  assert.deepEqual(seqA, seqB);
  assert.ok(seqA.every(n => n >= 0 && n < 1));
});
test('different seeds differ', () => {
  assert.notEqual(mulberry32(1)(), mulberry32(2)());
});
```
- [ ] **Step 2: Run, expect fail** — `node --test examples/01-slingshot/test/prng.test.mjs` → FAIL (module not found).
- [ ] **Step 3: Implement** `src/prng.mjs` — export the `mulberry32` from the template.
- [ ] **Step 4: Run, expect pass.**
- [ ] **Step 5: Commit** `test(example): deterministic PRNG`.

### Task 5.3: Save module (TDD)
**Files:** Create `src/save.mjs`, `test/save.test.mjs`
- [ ] **Step 1: Failing test** — covers: `load()` returns defaults when storage empty/throwing; `save()` round-trips; a v1→v2 migration renames `hi` → `highScore`; malformed JSON falls back to defaults. Use an injected fake storage object (`{getItem,setItem}`) so it runs in Node.
```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { load, save, CURRENT_VERSION } from '../src/save.mjs';
const mem = () => { const m = new Map(); return { getItem:k=>m.get(k)??null, setItem:(k,v)=>m.set(k,v) }; };
test('defaults when empty', () => assert.equal(load(mem()).highScore, 0));
test('round-trips', () => { const s = mem(); save(s,{highScore:10}); assert.equal(load(s).highScore,10); });
test('migrates v1 hi -> v2 highScore', () => {
  const s = mem(); s.setItem('slingshot:save', JSON.stringify({version:1, hi:7}));
  const d = load(s); assert.equal(d.highScore,7); assert.equal(d.version, CURRENT_VERSION);
});
test('bad json -> defaults', () => { const s = mem(); s.setItem('slingshot:save','{nope'); assert.equal(load(s).highScore,0); });
```
- [ ] **Step 2: Run, expect fail.**
- [ ] **Step 3: Implement** `src/save.mjs`: `CURRENT_VERSION=2`, `KEY='slingshot:save'`, `DEFAULTS={version:2,highScore:0}`; `load(storage=localStorage)` with try/catch + migration ladder; `save(storage, patch)` merges, stamps version, try/catch around `setItem`.
- [ ] **Step 4: Run, expect pass.**
- [ ] **Step 5: Commit** `test(example): versioned save with migration`.

### Task 5.4: Score module (TDD)
**Files:** Create `src/score.mjs`, `test/score.test.mjs`
- [ ] **Step 1: Failing test** — `scoreForToppled(blocks)` = sum of `block.points` for blocks with `toppled===true`; bonus +50 if all toppled.
- [ ] **Step 2–4:** Implement minimal, run to pass.
- [ ] **Step 5: Commit** `test(example): scoring`.

### Task 5.5: Fixed-step accumulator helper (TDD)
**Files:** Create `src/step.mjs`, `test/step.test.mjs`
- [ ] **Step 1: Failing test** — `stepsFor(elapsedMs, dtMs, maxMs)` returns how many fixed steps to run after clamping: `stepsFor(100,1000/60,250)===6`, `stepsFor(5000,1000/60,250)===15` (clamped to 250 ms), `stepsFor(5,16.67,250)===0`.
- [ ] **Step 2–4:** Implement (`Math.floor(Math.min(elapsed,max)/dt)`), run to pass.
- [ ] **Step 5: Commit** `test(example): clamped fixed-step count`.

### Task 5.6: Game implementation (integration)
**Files:** Modify `examples/01-slingshot/index.html`, `src/main.js`, `src/config.js`, `style.css`; add `src/game.mjs`.
- [ ] **Step 1:** `index.html` — add pinned CDN `<script>` tags before the module: `matter.js@0.20.0`, `howler@2.2.4`, `@tweenjs/tween.js@23`. Add an `aria-live` score element and a start/restart button.
- [ ] **Step 2:** Physics + render — in `src/game.mjs`: create `Matter.Engine`, ground + a stack of `Bodies.rectangle` blocks (each tagged with `points`), a projectile body; step the engine inside `update(dt)` with `Engine.update(engine, CONFIG.fixedDtMs)`; render by iterating `Composite.allBodies(engine.world)` and stroking `body.vertices` on the canvas.
- [ ] **Step 3:** Input (drag-launch) — use `game-input` patterns: on `pointerdown` near the slingshot, begin aim; on `pointermove` track the aim vector (clamped); on `pointerup` apply `Body.setVelocity`/`applyForce` to the projectile and decrement shots. Convert coords via `getBoundingClientRect`.
- [ ] **Step 4:** State machine + save + score — integrate `save.mjs`/`score.mjs`; states `menu→aiming→flying→settling→gameover`; on settle, mark toppled blocks (angle/displacement threshold), compute score, persist `highScore` via `save.mjs`; update the `aria-live` region.
- [ ] **Step 5:** Audio + juice — `Howl` launch/impact SFX with first-gesture unlock; `TWEEN` for UI; screen-shake on big impacts **gated by `prefers-reduced-motion`**; ensure keyboard restart and visible focus. Set `window.__state` to expose `{state, highScore, shots}` and keep `window.__gameReady=true`.
- [ ] **Step 6: Commit** `feat(example): slingshot gameplay (physics, input, state, save, audio, juice)`.

### Task 5.7: Assets + credits
- [ ] **Step 1:** Use simple drawn shapes for v1 (no external art needed); if any Kenney CC0 sound is used, place under `assets/` and add `CREDITS.txt`. Keep the game self-contained.
- [ ] **Step 2: Commit** `chore(example): assets + credits if any`.

### Task 5.8: Verify the game (game-verify)
- [ ] **Step 1:** Run all unit tests: `node --test examples/01-slingshot/test/` → all PASS.
- [ ] **Step 2:** Serve: `bash examples/01-slingshot/serve.sh 8012 &`. Load `http://localhost:8012` headlessly (Claude Preview MCP / Chrome MCP).
- [ ] **Step 3:** Assert via `preview_eval`: `window.__gameReady === true`; `window.__state.state` is a known value; no uncaught errors in `preview_console_logs`; `preview_screenshot` shows a non-blank canvas with visible blocks. Optionally script a synthetic drag to confirm a launch changes `__state`.
- [ ] **Step 4:** Reload and confirm `highScore` persists across loads (write a value, reload, read it back).
- [ ] **Step 5:** Stop the server. **Commit** `test(example): headless smoke-test passes`.

---

## Phase 6 — Install, integrate, polish

### Task 6.1: Full skill lint
- [ ] **Step 1:** `bash scripts/lint-skills.sh` → 11 × `PASS`, exit 0. Fix any FAIL inline.
- [ ] **Step 2: Commit** any fixes `fix(skills): lint cleanups`.

### Task 6.2: Install via symlink
- [ ] **Step 1:** `bash scripts/link-skills.sh` → 11 `linked …` lines into `~/.claude/skills`. (This writes into `~/.claude/skills`; the user may be prompted to approve — that's expected.)
- [ ] **Step 2:** Confirm: `ls -l ~/.claude/skills | grep -E 'game-|browser-game'` shows 11 symlinks pointing into the repo.
- [ ] **Step 3:** Note: no commit (this changes the home dir, not the repo).

### Task 6.3: README polish + final commit
- [ ] **Step 1:** Fill the README skill-index table with the 11 final descriptions; add the example screenshot captured in Task 5.8; verify all intra-repo links resolve.
- [ ] **Step 2: Commit** `docs: finalise README skill index + example screenshot`.

### Task 6.4: Cold-flow sanity check (optional, recommended)
- [ ] **Step 1:** In a fresh check, confirm the installed skills resolve and the orchestration reads correctly: a "make a browser game like Angry Birds" request should route `game-design` → brief → `browser-game`. Confirm `game-design` would ask Child-level questions one-at-a-time if a child level is set. (Read-through verification; no code change.)

---

## Self-Review

**1. Spec coverage:**
- §4 architecture / repo tree → Phases 0–5 create every listed path. ✓
- §5 guidance-level dimension → Task 4.1 (table + storage + Child one-at-a-time). ✓
- §6 brief schema → Task 4.1 (schema) + Task 5.1 (a real BRIEF.md). ✓
- §7 "a game like X" + 17 titles → Task 1.5. ✓
- §8 all 11 skills → Tasks 3.1–3.9, 4.1, 4.2. ✓
- §9 5 reference docs → Tasks 1.1–1.5. ✓
- §10 template + slingshot + acceptance criteria → Phase 2, Phase 5 (5.8 asserts the criteria). ✓
- §11 symlink install → Task 0.3 + 6.2. ✓
- §12 build/verify workflow → phases map to stages; lint (0.4) + smoke (5.8). ✓
- §3 principles → encoded in best-practices (1.1), template (Phase 2), and cited by each skill. ✓
- §15 success criteria → 6.1 (lint), 1.x (docs), 5.8 (verified game), 6.2 (installed), 4.1 (child flow). ✓

**2. Placeholder scan:** Code steps contain real code; skill/doc tasks give concrete must-include rules + verbatim frontmatter + a lint/heading check. No "TBD"/"handle edge cases". ✓

**3. Type/name consistency:** `mulberry32` (template + prng.mjs + game-loop), `window.__gameReady` / `window.__state` (template, game-verify, 5.6, 5.8), save key `slingshot:save` + `CURRENT_VERSION=2` + `highScore` (5.3, 5.6, game-state-save), `CONFIG.fixedDtMs`/`maxFrameMs` (config, main.js, step.mjs, physics) all consistent. ✓

---

## Execution

Per the spec (§12) and the user's opt-in, execution runs as a **Workflow** whose stages are these phases (foundation → reference docs → template → capability skills → concept+orchestrator → game → install/polish), with a verify gate (lint + headless smoke-test). The superpowers `subagent-driven-development` / `executing-plans` skills are the fallback if run inline instead.
