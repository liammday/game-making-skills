---
name: game-state-save
description: "Manage a browser game's flow and persistence — a switch-based scene machine (boot→menu→playing→paused→gameover), pure serialisable state, and versioned single-key localStorage with a migration ladder. Use when the user says 'game states', 'save game', 'high score', 'localStorage', 'pause menu', 'scene machine', 'save migration', 'my save broke after an update', or 'persist progress'."
---

# game-state-save — scene machine + versioned persistence

## When to use

Reach for this skill whenever a game needs to move between distinct phases
(a menu, active play, a pause overlay, a game-over screen) or needs to remember
anything across reloads (a high score, settings, unlocked levels, a mute flag).
It is the layer that turns a single running loop into a game with structure and
memory. Pair it with `game-loop` (which drives the `update`/`render` calls the
scene machine dispatches) and `game-audio`/`game-juice` (which persist a mute or
reduced-motion preference through this skill's save module). If you are tempted
to reach for XState, Redux, or an ECS for a small or medium game, stop here
first — a plain `switch` and one JSON blob are almost always enough.

## The rule / quickstart

Two pieces, kept deliberately small:

**1. A `switch`-based scene machine.** One `state` value names the current scene;
each scene owns `enter` / `update` / `render` / `exit`. Never track flow with a
pile of booleans.

```js
const Scenes = {
  boot:     { enter() {/* load assets */}, update(dt) {/* → menu when ready */}, render() {}, exit() {} },
  menu:     { enter() {}, update(dt) {/* on start → playing */}, render() {}, exit() {} },
  playing:  { enter() {}, update(dt) {/* on pause → paused; on death → gameover */}, render() {}, exit() {} },
  paused:   { enter() {}, update(dt) {/* on resume → playing */}, render() {}, exit() {} },
  gameover: { enter() {/* persist highScore */}, update(dt) {/* on retry → playing */}, render() {}, exit() {} },
};

const game = { state: 'boot' };
function setScene(next) {
  Scenes[game.state]?.exit?.();
  game.state = next;
  Scenes[game.state]?.enter?.();
}
// called from the fixed-step loop (game-loop):
function update(dt) { Scenes[game.state].update(dt); }
function render(alpha) { Scenes[game.state].render(alpha); }
```

**2. One namespaced, versioned localStorage key.** Store a single JSON blob with
an explicit `version` field, guard every access in `try/catch`, and run a
migration ladder on load. This is the exact `save.mjs` shape the slingshot
example builds (`src/save.mjs`) — pure, Node-testable, browser-ready:

```js
// save.mjs — pure logic, storage injected so it unit-tests in Node (best-practices §9).
const KEY = 'mygame:save';
const CURRENT_VERSION = 2;
const DEFAULTS = { version: CURRENT_VERSION, highScore: 0 };

export function load(storage = localStorage) {
  try {
    const raw = storage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const data = JSON.parse(raw);
    // migration ladder — apply each step in order, oldest first
    if (data.version < 1) { /* pre-v1 → v1 fixups */ data.version = 1; }
    if (data.version < 2) { data.highScore = data.hi ?? 0; delete data.hi; data.version = 2; }
    data.version = CURRENT_VERSION;
    return { ...DEFAULTS, ...data };
  } catch {
    return { ...DEFAULTS }; // malformed JSON / unavailable storage → defaults
  }
}

export function save(storage, patch) {
  try {
    const next = { ...load(storage), ...patch, version: CURRENT_VERSION };
    storage.setItem(KEY, JSON.stringify(next));
  } catch { /* quota / private mode — fail soft, never crash gameplay */ }
}
export { CURRENT_VERSION, KEY, DEFAULTS };
```

## Scene machine details

- **One `state` string, never a bag of booleans.** `isPaused`, `isMenu`,
  `isOver` produce impossible combinations (paused *and* on the menu) and bugs
  that only surface in rare permutations. A `switch` (or scene-object lookup) on
  a single value makes the legal states explicit and total. (best-practices §4.)
- **`enter`/`exit` are where transitions belong.** Start music in `playing.enter`,
  stop it in `playing.exit`; snapshot the score and call `save()` in
  `gameover.enter`. Keeping side effects on the boundary stops them firing every
  frame inside `update`.
- **`paused` is a real scene, not a flag.** When paused, the loop still runs but
  `paused.update` advances nothing — it only listens for resume. This gives you a
  genuine pause (the simulation freezes) rather than a cosmetic one.
- **Reach for XState/ECS only when warranted.** For most small/medium games a
  `switch` is enough; a heavy FSM or Entity-Component-System adds indirection out
  of proportion to the benefit. Add one only when entity variety and count make
  it pay. (best-practices §4.)

## State & persistence rules

- **Keep game state in plain, serialisable data, separate from rendering
  objects.** Pure data is what makes saving, interpolation, and headless unit
  tests possible; tangling state into canvas/DOM objects makes all three hard or
  impossible. Centralise tunables in one config object so a test can pin them.
  (best-practices §4.)
- **One namespaced key, one JSON blob, an explicit `version` field** — e.g.
  `{ "version": 2, … }` under `"mygame:save"`. The version field is what enables
  safe migration; namespacing avoids collisions with other things on `localhost`
  during development. (best-practices §6.)
- **Wrap every `getItem`/`setItem` in `try/catch`.** `setItem` throws
  `QuotaExceededError` when storage is full, and private/incognito mode can hand
  back zero-capacity storage or throw outright — an unguarded write crashes the
  game. Fail soft; never let a save error end gameplay. (best-practices §6.)
- **Run a migration ladder on load, oldest step first; never assume the stored
  shape is the latest.** Each `if (data.version < N)` step upgrades the blob in
  place (the v1→v2 step above renames `hi` → `highScore`). Without the ladder, an
  old save is read with missing or renamed fields and the game gets `undefined`
  where it expects data. (best-practices §6.)
- **Inject `storage` as an argument (defaulting to `localStorage`).** Passing a
  fake `{ getItem, setItem }` backed by a `Map` lets the same module run under
  `node --test` with no browser — the pattern `game-verify` relies on for
  pure-logic coverage. (best-practices §6/§9.)
- **Debounce writes — save on level change, pause, or game-over, not every
  frame.** Serialising and writing JSON every frame is wasted work and can churn
  the quota. (best-practices §6.)
- **Offer export/import (copy the JSON) and store nothing secret.** localStorage
  is plain-text and fully user-editable, so it is both readable and tamperable;
  never put secrets, trust-sensitive values, or PII there. Export/import lets
  players back up or move a save. Keep it small (well under ~5 MiB/origin); reach
  for IndexedDB only for larger data. (best-practices §6.)

## Pitfalls this prevents

- **Boolean soup** (`isPaused && isMenu` impossible states) → one `state` string
  with a `switch`.
- **Side effects firing every frame** (music restarting, score saving each tick)
  → transitions live in `enter`/`exit`, not `update`.
- **"My save broke after an update"** (renamed/missing fields read as
  `undefined`) → an explicit `version` plus a migration ladder applied oldest-first.
- **Crash in private/incognito mode or when storage is full**
  (`QuotaExceededError`) → every access wrapped in `try/catch`, failing soft to
  defaults.
- **Untestable persistence** (logic welded to `window.localStorage`) → injected
  `storage` argument, unit-tested in Node with a `Map`-backed fake.
- **Quota churn / jank** (writing JSON every frame) → debounced writes on
  meaningful events only.
- **Tampered or leaked save data** → store nothing secret; offer plain
  export/import.

## See also

- `references/best-practices.md` §4 (State & architecture) and §6 (Persistence)
- `references/best-practices.md` §9 (Testing & verification — injected-storage unit tests)
- `examples/01-slingshot/src/save.mjs` — the worked, Node-tested save module
- `game-loop` — drives the `update`/`render` calls the scene machine dispatches
- `game-audio`, `game-juice` — persist mute / reduced-motion preferences via this save module
- `game-verify` — proves the persisted state survives a reload
