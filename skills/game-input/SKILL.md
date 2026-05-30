---
name: game-input
description: "Wire up reliable browser-game input across mouse, touch, pen, keyboard and gamepad. Covers Pointer Events, touch-action:none, reading key state in update() (not in handlers), correct click/touch coordinate conversion, gamepad polling, input buffering, and unlocking audio on the first gesture. Use when the user says 'game input', 'touch controls', 'keyboard movement', 'gamepad', 'click coordinates are wrong', 'taps land in the wrong place', or 'the page scrolls while I'm playing on mobile'."
---

# game-input — unified, frame-correct input

## When to use

Reach for this skill whenever a browser game needs to read the player. That includes adding mouse, touch or pen controls; wiring keyboard movement; supporting a gamepad; or fixing any of the classic input bugs — clicks landing in the wrong place, the page scrolling out from under a mobile player, movement that stutters on key-repeat, or sound that never starts. It pairs with `game-loop` (input is read inside `update()`, never acted on in the handler) and `game-audio` (the first gesture is where you unlock sound).

It applies at any guidance level. For a Child-level build, keep the surface to one input — usually a tap or a single key — and describe it as "tap the screen" rather than "fire a pointer event".

## The rule / quickstart

Three rules carry most of the weight:

1. **One stream:** use Pointer Events for mouse, touch and pen. Do not also bind mouse and touch events.
2. **Read state in `update()`:** handlers only *record* state into a map; the loop *reads* it each frame.
3. **Convert every coordinate** through `getBoundingClientRect()` and the canvas scale factor.

```js
// --- Pointer: one unified stream for mouse + touch + pen (§3) ---
const canvas = document.getElementById('game');
const pointer = { x: 0, y: 0, down: false };

function toCanvas(e) {
  const rect = canvas.getBoundingClientRect();
  // scale factor: backing-store px per CSS px — survives DPR + letterboxing (§3)
  return {
    x: (e.clientX - rect.left) * (canvas.width / rect.width),
    y: (e.clientY - rect.top)  * (canvas.height / rect.height),
  };
}

canvas.addEventListener('pointerdown', (e) => {
  const p = toCanvas(e); pointer.x = p.x; pointer.y = p.y; pointer.down = true;
  canvas.setPointerCapture(e.pointerId); // keep tracking if the finger leaves the canvas
  unlockAudioOnce();                     // first gesture only — see game-audio (§5)
}, { passive: false });
canvas.addEventListener('pointermove', (e) => { const p = toCanvas(e); pointer.x = p.x; pointer.y = p.y; });
canvas.addEventListener('pointerup',   (e) => { pointer.down = false; });

// --- Keyboard: record into a Set, never act in the handler (§3) ---
const keys = new Set();
addEventListener('keydown', (e) => keys.add(e.code));
addEventListener('keyup',   (e) => keys.delete(e.code));

// then, inside the fixed-step update() owned by game-loop:
function update(dt) {
  if (keys.has('ArrowLeft'))  player.x -= speed * dt;
  if (keys.has('ArrowRight')) player.x += speed * dt;
}
```

And on the canvas element / its CSS so mobile gestures don't fight the game:

```css
#game { touch-action: none; } /* suppress scroll / zoom / pull-to-refresh (§3) */
```

## Pointer Events — the single path

- Bind `pointerdown` / `pointermove` / `pointerup` and nothing else for pointing. One stream covers mouse, touch and pen, so you never juggle two event families. (best-practices.md §3.)
- Use `setPointerCapture(e.pointerId)` on `pointerdown` so a drag keeps reporting even when the pointer leaves the canvas — essential for drag-to-aim mechanics (e.g. the slingshot in `game-physics-matter`).
- Multi-touch: track each `e.pointerId` separately in a small map if you need more than one finger; for a single-pointer game one `pointer` object is enough.

## Mobile: stop the page fighting the game

- Set `touch-action: none` on the canvas so the browser does not claim touches for scroll, pinch-zoom or pull-to-refresh. (best-practices.md §3.)
- Register listeners with `{ passive: false }` and only then does `preventDefault()` actually do anything. Touch listeners are passive by default, so a bare `preventDefault()` in a default listener silently no-ops and the page scrolls out from under the player. (best-practices.md §3.)

## Coordinates: convert on every event

- Compute canvas coordinates with `getBoundingClientRect()` and the scale factor: `x = (e.clientX - rect.left) * (canvas.width / rect.width)`. (best-practices.md §3.)
- Never use `offsetX`/`offsetY` or raw client coordinates — they ignore CSS scaling and the letterbox margins added by `canvas-2d`, so taps land in the wrong place the moment the canvas is scaled to fit. This is the single most common "my clicks are off" bug.

## Keyboard: state map, read in `update()`

- On `keydown`/`keyup`, only mutate a `Set` (or boolean map) of held keys. Read that set inside `update()` and move accordingly. (best-practices.md §3.)
- Do not move the player directly in the `keydown` handler: that ties motion to the OS key-repeat rate, giving an initial press, a pause, then repeats — visible stutter. Reading state every fixed step gives smooth, frame-rate-independent movement. (See `game-loop` for the fixed-step `update(dt)` this hooks into.)

## Gamepad: poll every frame

- Gamepad buttons and axes are *state*, not events — there is no "button pressed" event. Call `navigator.getGamepads()` once per frame and read `.buttons[i].pressed` / `.axes[i]`. (best-practices.md §3.)
- Use the `gamepadconnected` / `gamepaddisconnected` events only to learn the controller's index, not to read inputs.

## Input buffering — forgiving controls

- Timestamp action inputs (jump, fire, launch) and consume them within roughly **100–150 ms**. (best-practices.md §3.)
- Without a buffer, an action pressed a few milliseconds before it becomes legal is dropped and the controls feel laggy and unresponsive. Buffering makes near-misses register as the player intended.

## Audio unlock — trigger it from here

- The first user gesture (tap / click / keypress) is the only moment the browser lets you resume a suspended `AudioContext`. Fire the unlock from the input layer — e.g. an `unlockAudioOnce()` call in the first `pointerdown`/`keydown`. (best-practices.md §3; the resume/silent-buffer mechanics live in §5.)
- If the input layer does not trigger it, sound never starts on mobile. Hand the actual unlock to `game-audio`; this skill owns only the "fire it on first gesture" wiring.

## Pitfalls this prevents

- **Double-firing / state de-sync** → caused by binding mouse *and* touch separately; fixed by a single Pointer Events stream.
- **Page scrolls or zooms mid-play on mobile** → caused by a missing `touch-action: none` or a `preventDefault()` in a passive listener; fixed by `touch-action: none` + `{ passive: false }`.
- **Taps/clicks land in the wrong place** → caused by `offsetX` or raw client coordinates ignoring scale/letterbox; fixed by `getBoundingClientRect()` + scale conversion on every event.
- **Movement stutters on held keys** → caused by acting in the `keydown` handler at the OS repeat rate; fixed by recording into a `Set` and reading it in `update()`.
- **Gamepad never responds** → caused by waiting for a non-existent "button pressed" event; fixed by polling `navigator.getGamepads()` each frame.
- **Jumps/attacks feel dropped and laggy** → caused by no buffer; fixed by timestamping and consuming within ~100–150 ms.
- **No sound on mobile** → caused by never resuming the `AudioContext`; fixed by unlocking audio from the first gesture in the input layer.

## See also

- `references/best-practices.md` §3 (Input) — the source for every rule above; §5 (Assets) for the audio-unlock mechanics this skill triggers.
- `game-loop` — owns the fixed-step `update(dt)` where held-key and pointer state are read each frame.
- `game-audio` — performs the actual `AudioContext` resume / silent-buffer unlock that this skill fires on first gesture.
- `canvas-2d` — defines the DPR sizing and letterbox scale that the coordinate conversion above accounts for.
