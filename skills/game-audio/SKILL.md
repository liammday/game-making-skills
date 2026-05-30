---
name: game-audio
description: "Add sound effects and music to a browser game with Howler.js — and make them work on mobile. Covers the pinned Howler CDN script, the first-gesture audio unlock, audio sprites for many short SFX, separate music vs SFX volume, a persisted mute toggle, and honouring a quiet/reduced preference. Use when the user says 'game audio', 'sound effects', 'no sound on mobile', 'audio doesn't play on my phone', 'howler', 'background music', 'mute', 'sound won't play until I tap', or is adding any sound to a game."
---

# game-audio — sound that actually plays on mobile

## When to use

Reach for this skill whenever a game needs sound: launch/impact SFX, background
music, a mute button, or a fix for the classic "it's silent on my phone" bug.
Browsers create the audio context **suspended** until a real user gesture
(autoplay policy), so the failure mode here is almost never "no code" — it's
"the audio loaded but nothing is ever audible on mobile". This skill encodes the
unlock dance, the right way to pack many short sounds, and a mute that survives a
reload. It pairs with `game-input` (the unlock fires from the first tap) and
`game-state-save` (the mute flag is persisted there).

## The rule / quickstart

Load Howler from a **pinned** CDN as a `<script>` global, then **unlock the
context on the first user gesture** before doing anything else.

```html
<!-- Pin the major version — version drift is the #1 cause of wrong AI audio code. -->
<script src="https://cdnjs.cloudflare.com/ajax/libs/howler/2.2.4/howler.min.js"></script>
<!-- exposes the globals `Howl` and `Howler` -->
```

```js
// Unlock on the FIRST user gesture (a tap/click/keypress). This is the only
// moment the browser will resume a suspended AudioContext (best-practices §5, §3).
// Wire this from the input layer (game-input) so it fires on the first pointerup.
function unlockAudioOnce() {
  if (Howler.ctx && Howler.ctx.state === 'suspended') Howler.ctx.resume();
}
window.addEventListener('pointerup', unlockAudioOnce, { once: true });
window.addEventListener('keydown',   unlockAudioOnce, { once: true });
```

Howler wraps the iOS silent-buffer trick for you, but **the unlock must still be
driven by a real user gesture** — if nothing in the input layer triggers it,
sound never starts on mobile (best-practices §5).

## Audio sprites for many short SFX

Use **one audio file plus a timing map** (a sprite) for all your short effects,
not dozens of separate sounds. One decoded buffer with offset/duration playback
is robust; many separate files are extra HTTP requests and are unreliable and
memory-heavy on mobile (best-practices §5).

```js
const sfx = new Howl({
  src: ['audio/sfx.webm', 'audio/sfx.mp3'],   // multiple formats for coverage
  sprite: {
    launch: [0,    350],   // [startMs, durationMs]
    thwack: [400,  600],
    win:    [1100, 900],
  },
});
sfx.play('launch');
```

## Music vs SFX volume (separate channels)

Keep music and effects on **separate `Howl` instances** so the player (and your
mute logic) can control them independently. Loop the music; layer the SFX.

```js
const music = new Howl({ src: ['audio/music.webm', 'audio/music.mp3'], loop: true, volume: 0.4 });
function setMusicVolume(v) { music.volume(v); }   // 0..1
function setSfxVolume(v)   { sfx.volume(v);   }   // 0..1
```

## A mute toggle, persisted

`Howler.mute(true)` mutes everything at once. **Persist the flag via
`game-state-save`** (a single namespaced, versioned key) so the choice survives a
reload — don't keep it only in memory. Reapply it on boot once audio is set up.

```js
import { load, save } from './save.mjs';   // see game-state-save

function applyMute(storage) {
  const muted = !!load(storage).muted;
  Howler.mute(muted);                       // global mute
  return muted;
}
function toggleMute(storage) {
  const muted = !load(storage).muted;
  Howler.mute(muted);
  save(storage, { muted });                 // debounced/namespaced write (§6)
  return muted;
}
```

Give the mute control a real DOM button with an `aria-label` and a visible
focused state so it's keyboard-reachable (it's part of the game's UI, not baked
into the canvas — see `game-juice` for the accessibility rules).

## Respect a quiet / reduced preference

Default audio to a sensible low volume, and **start muted (or quiet) when the
user signals they want calm** — treat a reduced/quiet preference the way
`prefers-reduced-motion` is treated for visuals (best-practices §8). Never
autoplay loud music on first load; the first gesture unlocks audio, it shouldn't
blast it. Always offer an obvious, persisted way to turn sound off.

## Pitfalls this prevents

- **Silent on mobile** → the AudioContext is suspended until a gesture; the
  first-gesture `Howler.ctx.resume()` (driven from `game-input`) is what makes it
  audible. Without it, sound loads fine and never plays (best-practices §5, §3).
- **Wrong/old Howler API** → pinning `howler/2.2.4` avoids the version-drift that
  produces code calling methods that don't exist in the loaded build.
- **Flaky, memory-heavy SFX** → one audio sprite instead of dozens of files
  keeps playback reliable on mobile and cuts requests (best-practices §5).
- **Can't balance or mute cleanly** → separate music/SFX `Howl`s plus a global
  `Howler.mute()` give independent control.
- **Mute resets every reload** → persisting the flag through `game-state-save`
  (versioned, try/caught) makes the choice stick (best-practices §6).
- **Audio blasts the player** → a quiet default and a persisted off switch
  respect a calm/reduced preference (best-practices §8).

## See also

- `references/best-practices.md` §5 (Assets — audio sprites + the first-gesture
  AudioContext unlock), §3 (Input — unlock from the first gesture), §6
  (Persistence — versioned localStorage for the mute flag), §8 (Accessibility —
  honour a quiet/reduced preference, keyboard-reachable mute)
- `references/framework-landscape.md` (Audio — the pinned Howler.js entry)
- `game-input` — fire the audio unlock from the first pointer/key gesture
- `game-state-save` — where the persisted mute flag lives
- `game-juice` — accessible, keyboard-reachable UI controls for the mute button
