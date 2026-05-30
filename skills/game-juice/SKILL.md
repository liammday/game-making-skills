---
name: game-juice
description: "Make a browser game feel good and be accessible — tweens/easing, screen shake, particles, and the accessibility baseline. Covers tween.js (with the required per-frame TWEEN.update()), gating shake/particles behind prefers-reduced-motion, the no->3Hz-flashing rule, colourblind-safe palettes and >=4.5:1 contrast, never-colour-alone, keyboard playability with visible focus, an aria-live score region, and a real pause. Use when the user says 'game juice', 'make it feel good', 'add screen shake', 'add particles', 'easing/tween', 'accessibility', 'prefers-reduced-motion', 'colourblind', or 'contrast'."
---

# game-juice — feel good, accessibly

## When to use

Reach for this skill once the game *works* and you want it to *feel* good — adding
easing, screen shake, particles, hit-stop, and polish — **and** whenever you need to meet
the accessibility baseline (which is a default here, not an optional pass). It also applies
when the user reports something janky ("the score just snaps", "it feels flat") or raises
an accessibility concern ("is this colourblind-safe?", "respect reduced motion", "make it
keyboard-playable"). Juice and accessibility live in one skill on purpose: every effect you
add must come with its gate, so polish never makes the game unplayable or unsafe.

## The rule / quickstart

**Every motion effect ships behind an accessibility gate.** Add the tween, then add the
guard. The two non-negotiables:

1. Pin tween.js and call `TWEEN.update()` **once per frame** — or nothing animates.
2. Gate **all** shake/particles/flash behind `prefers-reduced-motion`.

```html
<!-- pinned CDN global — see references/framework-landscape.md, "Tweening / juice" -->
<script src="https://unpkg.com/@tweenjs/tween.js@23/dist/tween.umd.js"></script>
```

```js
// Read the OS setting once at boot and keep it live (best-practices §8).
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// In your RENDER step (not update — TWEEN drives presentation), every frame:
function render(alpha) {
  TWEEN.update();        // ← the one line the model always forgets; no animation without it
  // …draw…
}

// Screen shake — gated. Same shape for particle bursts and flashes.
function screenShake(amount) {
  if (reduceMotion) return;          // gate ALL shake / particles / flash behind this
  // …apply a short, decaying offset to the camera/ctx transform…
}
```

A juicy UI tween, gated and time-based:

```js
// Pop the score label on a point gain.
function popScore(label) {
  if (reduceMotion) { label.scale = 1; return; }   // still update the value, just don't animate
  label.scale = 1.4;
  new TWEEN.Tween(label).to({ scale: 1 }, 180).easing(TWEEN.Easing.Back.Out).start();
}
```

## Juice techniques (each with its gate)

- **Tweens / easing (tween.js).** Use the classic `new TWEEN.Tween(obj).to(props, ms).easing(...).start()`
  pattern for UI pops, fades, camera moves, and value lerps. The package is
  `@tweenjs/tween.js` (the bare `tween.js` name on npm is unrelated). The single footgun:
  **`TWEEN.update()` must run every frame** in your render step. → Forget it and tweens are
  created but never advanced, so "nothing animates" with no error.
- **Screen shake.** A short, decaying positional offset on the canvas transform for impacts.
  → Gate behind `reduceMotion`; uncapped or always-on shake makes vestibular-sensitive
  players unwell.
- **Particles.** Pooled, short-lived sprites for bursts, sparks, dust. → Same gate; also
  pool them (don't allocate per frame) so juice doesn't cause GC hitches.
- **Hit-stop / time-scale, flashes, squash-and-stretch.** Great for impact. → Any *flash*
  must obey the no->3Hz rule below; any large motion obeys `reduceMotion`.

## The accessibility baseline (default, not optional)

Design for this from the first frame — full detail in `references/best-practices.md` §8.

- **Respect `prefers-reduced-motion`.** `window.matchMedia('(prefers-reduced-motion: reduce)').matches`
  gates *all* shake, parallax, particles, and flashing. Provide a pause for anything that
  auto-animates beyond a few seconds. → WCAG 2.3.3; without it, motion effects can make
  players unwell.
- **Never flash more than three times per second.** → Flashing above 3 Hz is a
  photosensitive-seizure risk (WCAG 2.3.1). Cap or remove fast strobes regardless of the
  reduced-motion setting.
- **Don't encode game-critical info in colour alone.** Pair colour with shape, icon, or
  text, use a colourblind-safe palette, and keep contrast **≥ 4.5:1** (≥ 3:1 for large
  text). → ~8% of men have a colour-vision deficiency, so a red-vs-green-only signal is
  invisible to them (WCAG 1.4.3).
- **Make the game fully keyboard-playable.** Give the canvas `tabindex="0"`, a visible
  focus indicator, and a sensible focus order; prefer DOM controls (buttons, menus) which
  inherit accessibility for free. → A canvas is a black box to keyboard and assistive-tech
  users (WCAG 2.1.1).
- **Expose state to screen readers via an `aria-live` region** for score/state changes (and
  `aria-label`/`role` on DOM controls). → The canvas is opaque to assistive tech, so an
  `aria-live` status line is the only way a screen-reader user learns the score changed or
  the game ended.
- **Provide a real pause**, and auto-pause on `visibilitychange`/`blur`. → A game that can't
  be paused (or runs on while the player is away) is both unfair and inaccessible. (The
  pause itself is owned by the scene machine — see `game-state-save`.)

```html
<!-- DOM UI inherits browser accessibility; the canvas does not. -->
<div id="score" aria-live="polite" aria-label="Score">0</div>
<button id="pause" aria-label="Pause game">Pause</button>
<canvas id="game" tabindex="0" aria-label="Game area"></canvas>
```

## Pitfalls this prevents

- **Tweens created but never animate** → forgetting `TWEEN.update()` every frame in render.
- **"nothing happens" / wrong package** → not pinning the CDN major, or installing the
  unrelated bare `tween.js` instead of `@tweenjs/tween.js`.
- **Motion sickness from effects** → shake/particles/parallax not gated behind
  `prefers-reduced-motion`.
- **Seizure risk** → flashing faster than 3 Hz.
- **Invisible state for colourblind players** → information conveyed by colour alone, or
  contrast under 4.5:1.
- **Unplayable for keyboard / assistive-tech users** → no `tabindex`, no visible focus, no
  `aria-live` score, canvas-baked text only.
- **GC hitches that undo the polish** → allocating particles per frame instead of pooling.

## See also

- `references/best-practices.md` §8 (Accessibility & UX) — the canonical rules, with the
  `reduceMotion` gate, WCAG references, and the `aria-live` pattern.
- `references/framework-landscape.md` — "Tweening / juice" row for the pinned tween.js CDN
  URL, the `TWEEN` global, and the per-frame `TWEEN.update()` footgun.
- `game-state-save` — owns the real pause (the scene machine's `paused` state) this skill
  relies on.
- `game-input` — visible focus and keyboard controls pair with its key-state-in-`update()`
  pattern.
- `game-verify` — confirm keyboard play, focus, and the `aria-live` region in the headless
  load check.
