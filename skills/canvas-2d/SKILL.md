---
name: canvas-2d
description: "Set up and render a crisp, responsive HTML5 Canvas 2D for a browser game. Covers DPR/Retina backing-store sizing, scale-to-fit letterboxing, crisp pixel art, and when to layer or offscreen-cache. Use when the user says 'canvas setup', 'blurry canvas', 'pixel art', 'responsive canvas', 'retina/HiDPI canvas', 'scale to fit', 'my game looks fuzzy', or is wiring up a game's Canvas rendering."
---

# canvas-2d — crisp, responsive Canvas 2D rendering

## When to use

Reach for this skill whenever a browser game draws to a `<canvas>` and you need it to
look sharp and sit correctly on every screen. It is the rendering half of the core build
chain: `game-loop` owns *when* you draw (the fixed-step `render(alpha)` call), and this
skill owns *how the surface is set up* so that draw lands crisply. Pull it in for first
canvas setup, a blurry/fuzzy canvas on Retina or HiDPI displays, crisp pixel art,
scaling the playfield to fit a phone or a desktop without distortion, or deciding whether
a second layer or an offscreen cache is worth it.

## The rule / quickstart

**Size the canvas backing store by `devicePixelRatio`, scale the context once, draw in
logical pixels.** Setting only the CSS size leaves the backing store at logical
resolution and the canvas renders blurry on Retina / HiDPI screens. This is the
canonical fix (`references/best-practices.md` §2):

```js
function resize(canvas, ctx, cssW, cssH) {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(cssW * dpr);   // backing store in device pixels
  canvas.height = Math.round(cssH * dpr);
  canvas.style.width = cssW + 'px';        // CSS box stays in logical pixels
  canvas.style.height = cssH + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);  // draw in logical px, render at device px
}
```

After this, all your drawing code works in logical (CSS) pixels — `CONFIG.width` ×
`CONFIG.height` — and the `setTransform` upscales it to device pixels for you. This is
exactly the `resize()` the zero-build template wires up in `src/main.js`.

## Re-run sizing on resize and on DPR change

**Do not size once at startup.** `devicePixelRatio` changes when the window moves between
monitors with different densities or the user zooms, so a one-shot read goes blurry the
moment that happens (`references/best-practices.md` §2). Re-run `resize()` from a
`resize` listener:

```js
window.addEventListener('resize', () => resize(canvas, ctx, CONFIG.width, CONFIG.height));
resize(canvas, ctx, CONFIG.width, CONFIG.height); // and once at boot
```

(For DPR-change detection you can also re-arm a `matchMedia(\`(resolution: ${dpr}dppx)\`)`
listener after each change, but a plain `resize` handler catches the common monitor-move
and zoom cases.)

## Crisp pixel art

For pixel art, smoothing and half-pixel scaling blur sprites into mush — only **integer
scaling** keeps pixels crisp. Combine all three controls
(`references/best-practices.md` §2):

1. **CSS:** `image-rendering: pixelated;` on the canvas element.
2. **Context:** `ctx.imageSmoothingEnabled = false;` (re-set it after any `setTransform`
   that resets context state).
3. **Integer scale factors only** — ideally render the game to a fixed low-res backing
   buffer (an offscreen canvas at native art resolution), then `drawImage` it up by a
   whole-number factor (×2, ×3, …), never ×2.5.

```css
#game { image-rendering: pixelated; } /* the template's style.css already sets this */
```

```js
ctx.imageSmoothingEnabled = false;
```

If the game is *not* pixel art (smooth vector or photographic sprites), leave smoothing on
— `imageSmoothingEnabled = false` would make those look jagged.

## Scale-to-fit with letterboxing

To fill different screens without squashing sprites, scale by a **single uniform factor**
and centre with letterbox bars — never scale X and Y independently
(`references/best-practices.md` §2):

```js
const scale = Math.min(viewportW / gameW, viewportH / gameH); // one uniform factor
// centre: offsetX = (viewportW - gameW * scale) / 2, offsetY likewise
```

Scaling X and Y separately to *fill* the viewport distorts the aspect ratio (stretched or
squashed sprites). A uniform `min(...)` scale plus bars preserves proportions on every
screen. Apply the scale either via CSS on the canvas element (simplest, keeps the
DPR-correct backing store intact) or by folding it into the context transform.

## One canvas by default; layer only when it pays

**Default to a single 2D canvas.** Add a *second* layered canvas only for a near-static
layer — a background or HUD that rarely changes — so you can skip redrawing it every
frame. Premature layering adds compositing cost and complexity for no gain on simple
games (`references/best-practices.md` §2). Reach for WebGL only when the 2D canvas
*profiles* as the bottleneck (thousands of sprites, custom shaders), not speculatively.

## Offscreen-cache static text and complex shapes

**Pre-render static text and complex vector paths to an offscreen canvas once, then
`drawImage` it each frame** (`references/best-practices.md` §2). Re-rasterising the same
unchanging text or path every frame is pure wasted work in the hot path.

```js
const label = document.createElement('canvas');
const lctx = label.getContext('2d');
// …draw the static text/shape into `label` once…
// then per frame, cheaply: ctx.drawImage(label, x, y);
```

## Pitfalls this prevents

- **Blurry canvas on Retina/HiDPI** → fixed by sizing the backing store by `devicePixelRatio`
  and scaling the context once with `setTransform`.
- **Goes blurry after moving monitors or zooming** → fixed by re-running `resize()` on the
  `resize` event and on DPR change, not just at startup.
- **Pixel art looks like mush** → fixed by `image-rendering: pixelated` + `imageSmoothingEnabled = false`
  + integer-only scale factors.
- **Stretched/squashed sprites on odd screen sizes** → fixed by a single uniform
  `min(vw/gw, vh/gh)` scale-to-fit with letterbox bars, never independent X/Y scaling.
- **Needless compositing cost / complexity** → fixed by defaulting to one canvas and
  layering only a genuinely near-static layer.
- **Wasted hot-path work re-drawing static text** → fixed by offscreen-caching it once and
  `drawImage`-ing the cache.

## See also

- `references/best-practices.md` §2 (Rendering & responsive canvas) — the source for every
  rule above, with linked MDN / web.dev sources.
- `game-loop` — owns the loop and the `render(alpha)` call that drives drawing; this skill
  sets up the surface that call draws into.
- `templates/zero-build-starter` — `src/main.js` ships the DPR-correct `resize()` and
  `style.css` ships `image-rendering: pixelated`.
