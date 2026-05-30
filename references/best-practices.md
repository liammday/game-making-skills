# Best practices & pitfalls — zero-build browser games

The rulebook the skills encode. Ten areas, each rule phrased as **rule → the pitfall it
prevents**, so you can see not just *what* to do but *what breaks* if you don't. This is
first-party guidance; external claims link out in [Sources](#sources).

Most failures in AI-generated browser games trace back to a handful of easy-to-forget
pieces: a variable-timestep loop, a blurry canvas, audio that never unlocks on mobile, a
game served from `file://`, and save data that can't survive a schema change. Each gets a
copy-pasteable answer below.

---

## 1. Game loop & timing

- **Drive the loop with `requestAnimationFrame`, never `setInterval`/`setTimeout`.** →
  `rAF` syncs to the display's vsync, throttles in background tabs, and avoids the drift
  and tearing that a fixed-interval timer accumulates.
- **Compute delta time from the timestamp `rAF` hands you**, not from a fresh
  `Date.now()`/`performance.now()` read inside the callback. → Mixing clock sources adds
  jitter and double-counts the time between scheduling and execution.
- **Use a fixed-timestep accumulator for any game with physics, collisions, or movement
  that must feel identical across machines.** → A variable timestep makes physics
  frame-rate-dependent: fast machines tunnel through walls, slow machines clip or
  "explode", and tuning done on one device feels wrong on another. This is the single most
  important loop rule. The canonical loop:

  ```js
  let acc = 0;
  let last = performance.now();
  const DT = 1000 / 60;        // fixed simulation step (ms)
  const MAX_FRAME = 250;       // delta clamp (ms) — see below

  function frame(now) {
    let frameTime = now - last;
    last = now;
    if (frameTime > MAX_FRAME) frameTime = MAX_FRAME; // clamp BEFORE accumulating
    acc += frameTime;
    while (acc >= DT) {
      update(DT / 1000);       // step the sim by a constant dt (seconds)
      acc -= DT;
    }
    const alpha = acc / DT;    // leftover fraction for interpolation
    render(alpha);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
  ```

- **Clamp `frameTime` to ≤ 250 ms before adding it to the accumulator** (the
  `if (frameTime > MAX_FRAME)` line above). → Without the clamp, returning to a
  backgrounded tab dumps several seconds into the accumulator at once; the `while` loop
  then tries to catch up with hundreds of steps, blocking the main thread and falling
  further behind — the classic **"spiral of death"**.
- **Interpolate render state with `alpha = accumulator / dt`** —
  `pos = prev * (1 - alpha) + curr * alpha`. → Without interpolation, rendering at a refresh
  rate that isn't a clean multiple of the fixed step (e.g. 60 Hz sim on a 144 Hz display)
  stutters visibly. (For simple puzzle or turn-based games with no continuous motion, a
  clamped *variable* timestep is acceptable and you can skip the alpha.)
- **Keep `update(dt)` free of any drawing, and `render(alpha)` free of any state
  mutation.** → This separation is what makes the sim deterministic and headless-testable,
  and lets rendering be decoupled from (and interpolate between) simulation steps. If
  `render` mutates, replays and unit tests diverge.
- **Handle `visibilitychange`: pause the sim, and on return reset the time baseline
  (`last = performance.now()`) and zero the accumulator.** → Otherwise the first frame back
  computes a huge delta and the game lurches forward one giant jump.

  ```js
  let paused = false;
  document.addEventListener('visibilitychange', () => {
    paused = document.hidden;
    if (!paused) { last = performance.now(); acc = 0; } // reset baseline on return
  });
  ```

- **Pick one time unit (ms *or* s) and use it consistently** across config, update, and
  physics. → Mixing units is the top cause of "everything runs 1000× too fast / too slow".

## 2. Rendering & responsive canvas

- **Always size the canvas backing store by `devicePixelRatio`, then scale the context
  once.** → Setting only the CSS size leaves the backing store at logical resolution, so
  the canvas renders blurry on Retina / HiDPI screens. The fix:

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

- **Re-run the DPR sizing on `resize` and on DPR change**, not just once at startup. →
  `devicePixelRatio` changes when a window moves between monitors or the user zooms; a
  one-shot read goes blurry the moment that happens.
- **For pixel art, combine `image-rendering: pixelated` (CSS) + `ctx.imageSmoothingEnabled
  = false` + integer scale factors**, ideally rendering to a fixed low-res backing buffer
  and integer-scaling it up. → Bilinear smoothing and half-pixel scaling blur sprites into
  mush; only integer scaling keeps pixels crisp.
- **Scale-to-fit with letterboxing: `scale = min(viewportW / gameW, viewportH / gameH)`,
  then centre.** → Scaling X and Y independently to fill the viewport distorts the aspect
  ratio (stretched/squashed sprites). A single uniform scale plus letterbox bars preserves
  proportions on every screen.
- **Default to a single 2D canvas; add a second layered canvas only for a near-static
  layer** (a background or HUD that rarely changes). → Premature layering adds compositing
  cost and complexity for no gain on simple games.
- **Reach for WebGL only when the 2D canvas *profiles* as the bottleneck** (thousands of
  sprites, custom shaders). → Rewriting in WebGL speculatively trades a large complexity
  cost for a speed-up the game may never need.
- **Cache text and complex vector shapes by pre-rendering them to an offscreen canvas
  once, then `drawImage`.** → Re-rasterising the same static text or path every frame is
  pure wasted work in the hot path.

## 3. Input

- **Prefer Pointer Events (`pointerdown`/`pointermove`/`pointerup`) as the single unified
  path for mouse, touch, and pen.** → Listening for mouse *and* touch events separately
  causes double-firing and mouse/touch state de-sync; Pointer Events collapse all three
  into one stream.
- **Suppress mobile scroll/zoom/pull-to-refresh with `touch-action: none` on the canvas,
  and call `preventDefault()` only inside non-passive listeners (`{ passive: false }`).** →
  Touch listeners are passive by default at the document level, so a bare `preventDefault()`
  silently does nothing and the page scrolls out from under the player.
- **Convert pointer coordinates with `getBoundingClientRect` and the scale factor on every
  event**, e.g. `x = (e.clientX - rect.left) * (canvas.width / rect.width)`. → `offsetX` and
  raw client coordinates ignore CSS scaling and letterboxing, so clicks land in the wrong
  place once the canvas is scaled.
- **Track key/button state in a `Set` or boolean map updated on `keydown`/`keyup`, and read
  that state inside `update()`** — not by acting directly in the event handler. → Acting in
  the handler ties movement to the OS key-repeat rate, producing an initial-press-then-pause
  stutter; reading state each frame gives smooth, frame-rate-correct movement.
- **Poll the Gamepad API every frame with `navigator.getGamepads()`; use
  `gamepadconnected`/`gamepaddisconnected` only to track the index.** → Gamepad buttons and
  axes are *state*, not events — there is no "button pressed" event to listen for, so you
  must re-read each frame.
- **Buffer action inputs: timestamp them and consume within ~100–150 ms.** → Without a
  buffer, a jump or attack pressed a few milliseconds before it becomes legal is dropped,
  and the controls feel unresponsive and "laggy".
- **Unlock audio on the first user gesture from within the input layer** (see §5 for the
  mechanics). → The first tap/click/keypress is the only moment the browser will let you
  resume a suspended `AudioContext`; if the input layer doesn't trigger it, sound never
  starts on mobile.

## 4. State & architecture

- **Model top-level flow as an explicit scene/state machine
  (`boot → menu → playing → paused → gameover`), each scene owning its own
  `enter`/`update`/`render`/`exit`.** → A pile of ad-hoc booleans (`isPaused`, `isMenu`,
  `isOver`…) produces impossible combinations and bugs that only appear in rare
  permutations. A `switch` on a single `state` value makes the legal states explicit. (You
  rarely need XState or a heavy FSM library for this — a `switch` is enough.)
- **Keep game state in plain, serialisable data, separate from rendering objects.** → Pure
  data is what makes saving (§6), interpolation (§1), and headless unit tests (§9) possible;
  tangling state into DOM/canvas objects makes all three hard or impossible.
- **For most small/medium games, lightly-structured OOP or a flat array-of-entities is
  enough; adopt an ECS only when entity variety and count make it pay.** → Reaching for an
  Entity-Component-System framework on a small game adds indirection and boilerplate far
  out of proportion to the benefit.
- **Default to a single HTML file (or a few `<script>` tags) for the smallest games;
  introduce ES modules only behind a local server.** → `<script type="module">` and
  `import` are fetched with CORS and are **blocked under `file://` (origin `null`)**, so a
  module-based game silently fails the moment someone double-clicks `index.html`. (This is
  the same origin trap as §10 — see it stated there from the serving angle.)
- **When you do split into modules, keep the dependency graph shallow.** → Without a
  bundler, every `import` is a separate HTTP request; deep import chains turn into a waterfall
  of round-trips on load.
- **Centralise tunables (speeds, spawn rates, colours, the fixed dt, the delta clamp) in
  one config object.** → Magic numbers scattered through the code make balancing a
  scavenger hunt; one config object is the single place to tune feel and the single thing a
  test can pin.

## 5. Assets

- **Preload all sprites and audio before gameplay, show a loading state, and start the loop
  on `Promise.all` resolution.** → Drawing an image that hasn't finished decoding renders
  nothing (or a flash of blank), so the game looks broken on first load.
- **Use sprite sheets / texture atlases rather than many individual image files.** → Each
  separate file is an HTTP request and a separate texture bind; one atlas means fewer
  requests and batched draws.
- **Define a sane initial canvas size in HTML/CSS and reserve its layout space.** → A
  late-sized canvas shoves surrounding content around on load (cumulative layout shift).
- **Load images via `new Image()` + `img.decode()`/`onload` Promises; load audio via
  `fetch` → `arrayBuffer` → `decodeAudioData`.** → Promise-based loading lets you gate the
  start of the loop on assets actually being ready, rather than racing the first frame.
- **Use a single audio sprite (one file + a timing map) for many short SFX.** → Dozens of
  separate `<audio>` elements are unreliable and memory-heavy on mobile; one decoded buffer
  with offset/duration play is robust.
- **Unlock the `AudioContext` inside the first user-gesture handler: if
  `audioContext.state === 'suspended'`, call `audioContext.resume()` — and on iOS also play
  a one-sample silent buffer.** → Browsers create the audio context **suspended** until a
  user gesture (autoplay policy); without an explicit unlock on the first tap/click,
  `decodeAudioData` may succeed but nothing is ever audible.

  ```js
  // Call from the first pointerup/keydown (the input layer, §3).
  function unlockAudio(audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume();
    // iOS belt-and-braces: kick the context with a silent 1-sample buffer.
    const buf = audioContext.createBuffer(1, 1, 22050);
    const src = audioContext.createBufferSource();
    src.buffer = buf;
    src.connect(audioContext.destination);
    src.start(0);
  }
  ```

  (If you use Howler.js, it wraps this for you — but the rule is the same: the unlock must
  be driven by a real user gesture.)

## 6. Persistence (localStorage)

- **Wrap every `getItem`/`setItem` in `try/catch`.** → `setItem` throws
  `QuotaExceededError` when storage is full, and private/incognito mode can hand back
  storage that is zero-capacity or throws outright; an unguarded write crashes the game.
- **Store a single JSON blob under one namespaced key with an explicit `version` field**,
  e.g. `{"version": 2, …}` under `"mygame:save"`. → The version field is what enables safe
  migration later, and namespacing the key avoids collisions with other things on
  `localhost` during development.
- **On load, run a migration ladder — never assume the stored shape is the latest** — and
  fall back to defaults if parsing fails:

  ```js
  const KEY = 'mygame:save';
  const CURRENT_VERSION = 2;
  const DEFAULTS = { version: CURRENT_VERSION, highScore: 0 };

  function load(storage = localStorage) {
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

  function save(storage, patch) {
    try {
      const next = { ...load(storage), ...patch, version: CURRENT_VERSION };
      storage.setItem(KEY, JSON.stringify(next));
    } catch { /* quota / private mode — fail soft, never crash gameplay */ }
  }
  ```

  → Without the ladder, an old save from a previous version is read with missing or
  renamed fields and the game reads `undefined` where it expects data. Passing `storage` as
  an argument (defaulting to `localStorage`) also lets you inject a fake `{getItem, setItem}`
  in Node unit tests.
- **Keep `localStorage` for small data (well under the ~5 MiB/origin budget); use IndexedDB
  for anything larger.** → `localStorage` is synchronous and blocks the main thread, so
  large reads/writes stutter the game.
- **Never store secrets, trust-sensitive values, or PII.** → It's plain-text and fully
  user-editable, so anything there is both readable and tamperable. Offer export/import
  (copy the JSON) so players can back up or move saves.
- **Debounce writes — save on level change or pause, not every frame.** → Serialising and
  writing JSON on every frame is wasted work and can hit quota churn.

## 7. Performance

- **Pool frequently spawned/destroyed objects (bullets, particles): keep a free list,
  `reset()` and reuse instead of allocating.** → Per-frame allocation and discard churns the
  garbage collector, producing periodic GC pauses felt as hitches.
- **Avoid per-frame allocations in the hot path; reuse scratch objects and prefer a `for`
  loop over `.map`/`.forEach`/`.filter` inside `update`/`render`.** → The functional
  iterators allocate closures and intermediate arrays each frame; in the inner loop that
  adds up to measurable GC pressure.
- **Batch draws: group by texture/state and minimise context state changes (`fillStyle`,
  transforms, `save`/`restore`).** → Each state change and `save`/`restore` has cost;
  interleaving them per-object multiplies it.
- **Cull off-screen entities before drawing them.** → Issuing draw calls for things outside
  the viewport is pure waste that scales with world size.
- **Consider `OffscreenCanvas` + a Web Worker for heavy rendering or simulation** —
  profile-and-decide, and check `caniuse`. → Moving work off the main thread keeps input
  and the loop responsive under heavy load, but only when the work is genuinely heavy enough
  to justify the complexity.
- **Profile before optimising: use DevTools Performance plus an on-screen FPS/frame-time
  counter, and budget ~16.7 ms per frame (60 fps).** → Optimising by guesswork wastes effort
  on code that wasn't the bottleneck; the frame-time number tells you what actually costs.

## 8. Accessibility & UX

Accessibility is a **default, not an optional extra** — design for it from the first frame.

- **Make the game fully keyboard-playable; give the canvas `tabindex="0"` and a visible
  focus order.** → A canvas is a black box to keyboard and assistive-tech users; without
  keyboard controls and focus, the game is unplayable for anyone who can't use a pointer
  (WCAG 2.1.1).
- **Respect `prefers-reduced-motion`:
  `window.matchMedia('(prefers-reduced-motion: reduce)').matches` — reduce or disable
  parallax, screen shake, and flashing when it's set.** → Vestibular-sensitive players are
  made unwell by large motion effects; honouring the OS setting (and providing a pause for
  anything that auto-animates beyond ~5 s) addresses WCAG 2.3.3.

  ```js
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function screenShake(amount) {
    if (reduceMotion) return;   // gate ALL shake/particles/flash behind this
    // …apply shake…
  }
  ```

- **Never flash content more than three times per second.** → Flashing above 3 Hz is a
  photosensitive-seizure risk (WCAG 2.3.1).
- **Don't encode game-critical information in colour alone; pair colour with shape, icon,
  or text, and keep contrast ≥ 4.5:1 (≥ 3:1 for large text).** → Around 8% of men have some
  colour-vision deficiency, so a red-vs-green-only signal is invisible to them (WCAG 1.4.3).
- **Provide a real pause, and auto-pause on `visibilitychange`/`blur`.** → A game that keeps
  running while the player is away (or can't be paused at all) is both unfair and
  inaccessible.
- **Use scalable units, and allow text resizing/zoom — or render UI as DOM rather than
  baked into the canvas.** → Canvas-baked text can't be zoomed or read by a screen reader;
  DOM UI inherits the browser's accessibility for free.
- **Add `aria-label`/`role` to DOM controls and an `aria-live` region for score/state.** →
  The canvas is opaque to assistive technology, so an `aria-live` status line is the only
  way a screen-reader user learns the score changed or the game ended.

## 9. Testing & verification

- **Use a seedable PRNG (mulberry32, xorshift) for *all* gameplay randomness — never
  `Math.random()` — and store the seed in the save.** → A fixed seed makes runs reproducible
  and replayable from `(seed + input log)`; `Math.random()` is non-deterministic, so bugs
  can't be reliably reproduced and replays drift. The canonical generator:

  ```js
  // mulberry32 — deterministic, fast, good enough for games.
  export function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296; // → [0, 1)
    };
  }
  ```

- **Keep gameplay logic in pure functions / pure modules with no DOM, canvas, or `window`
  references**, so it's unit-testable in Node (`node --test`). → Logic entangled with the
  canvas can only be exercised in a browser; pure modules can be tested fast and headlessly.
- **Make the sim deterministic given `(seed + inputs + fixed dt)`, and test by replaying an
  input log and asserting the end state.** → This turns "does the game still behave?" into a
  concrete, automatable assertion. (Note how this depends on §1's fixed step and §4's pure
  state — they exist partly to make this possible.)
- **Self-verify that the build runs by loading it headlessly and asserting (a) zero
  uncaught console errors, (b) a non-blank canvas, and (c) a known state/element appears.** →
  "It probably runs" is how broken games ship; an automatable load check catches a blank
  page, a thrown module error, or a crashed loop before a human ever sees it.
- **Expose `window.__gameReady` (and optionally `window.__state`) in dev so a
  preview/headless browser has something deterministic to read.** → A preview tool can start
  the page on a local server, screenshot it, read console logs, and `eval` a probe like
  `!!document.querySelector('canvas') && window.__gameReady === true`. Without the hook,
  verification can only guess from pixels.

  ```js
  // …at the end of bootstrap, once the loop is running and assets are loaded:
  window.__gameReady = true;             // headless smoke-test probe
  window.__state = state;                // optional: expose live state for assertions
  ```

- **Add a frame-time / assertion overlay in dev that flags `NaN` positions, runaway entity
  counts, and dropped frames.** → A single `NaN` propagates silently through physics and
  freezes movement with no error; an overlay surfaces it the instant it appears.

## 10. Iteration workflow

- **Always preview over a local static HTTP server — never `file://`.** Use
  `python3 -m http.server`, `npx serve`, or any static server. → Under `file://` the origin
  is `null`, which breaks **ES-module `import`s, `fetch` of assets, `decodeAudioData`, and
  many CORS-gated APIs** all at once. This is the **single most common "why won't my game
  load" trap** — and it's the same origin issue as the modules rule in §4, just seen from
  the serving side. A double-clicked `index.html` will appear broken for no obvious reason.

  ```bash
  python3 -m http.server 8000   # then open http://localhost:8000
  # or:  npx serve .
  ```

- **Use a live-reload server during development** (`live-server`, a file watcher, etc.). →
  Manual refresh-after-every-edit is slow and easy to forget, leading to testing a stale
  build.
- **Capture a screenshot + console errors after every meaningful change and diff against
  expectation.** → The screenshot and log are the agent's eyes; without them you're editing
  blind and "looks done" replaces "is verified".
- **Reproduce reported bugs via seed + input replay, and keep the preview server running
  across edits.** → A reproducible `(seed, input log)` turns a vague bug report into a fixed
  starting state you can iterate against (this is the payoff of §9's determinism).
- **For the final deliverable, make sure it *also* works the way users will open it:** keep
  a server in the run instructions, *or* inline assets and use classic `<script>` tags so a
  double-clicked `index.html` still works. → A game that only runs under your dev server is
  not actually shippable to someone who just wants to open the file (see §9 and the §4/§10
  origin trap).

---

## Cross-cutting threads

A few rules pull double duty, and the easy-to-forget pieces tend to be the ones that cause
outsized failures:

- **The fixed timestep (§1)** is what enables deterministic tests and replays (§9) and clean
  save/restore (§6) — it's not just about smoothness.
- **Pure data state (§4)** is the foundation for persistence (§6), render interpolation (§1),
  and unit tests (§9).
- **The seeded PRNG (§9), input buffering (§3), and the audio-unlock gesture (§5)** are each
  small and easy to forget, yet each causes a failure out of all proportion to its size
  (irreproducible bugs, unresponsive controls, silent games).
- **`file://` vs a local server (§10) and ES-modules-without-a-bundler (§4)** are the *same*
  CORS/origin issue wearing two hats — and together they are the most common reason a
  finished-looking game won't load.

---

## Sources

- Gaffer On Games — *Fix Your Timestep!* — https://gafferongames.com/post/fix_your_timestep/
- MDN — *Window.devicePixelRatio* — https://developer.mozilla.org/en-US/docs/Web/API/Window/devicePixelRatio
- MDN Games — *Crisp pixel art look* — https://developer.mozilla.org/en-US/docs/Games/Techniques/Crisp_pixel_art_look
- web.dev — *devicePixelContentBox* — https://web.dev/articles/device-pixel-content-box
- Chrome for Developers — *Web Audio, Autoplay Policy and Games* — https://developer.chrome.com/blog/web-audio-autoplay
- MDN — *Web Audio API best practices* — https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Best_practices
- MDN — *Using the Gamepad API* — https://developer.mozilla.org/en-US/docs/Web/API/Gamepad_API/Using_the_Gamepad_API
- MDN — *Pointer events* — https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events
- MDN — *Reason: CORS request not HTTP* — https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS/Errors/CORSRequestNotHttp
- whatwg/html issue #8121 — *Module scripts under `file://`* — https://github.com/whatwg/html/issues/8121
- mmazzarolo.com — *Handling localStorage errors* — https://mmazzarolo.com/blog/2022-06-25-local-storage-status/
- MDN — *Storage quotas and eviction criteria* — https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria
- WebKit bug 157010 — *private-mode quota* — https://bugs.webkit.org/show_bug.cgi?id=157010
- bugnet.io — *Game Save Best Practices* — https://bugnet.io/game-save-best-practices/
- MDN — *prefers-reduced-motion* — https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion
- CSS-Tricks — *prefers-reduced-motion* — https://css-tricks.com/introduction-reduced-motion-media-query/
- W3C WCAG — *2.3.1 Three Flashes or Below Threshold* — https://www.w3.org/WAI/WCAG21/Understanding/three-flashes-or-below-threshold.html
- W3C WCAG — *2.3.3 Animation from Interactions* — https://www.w3.org/WAI/WCAG21/Understanding/animation-from-interactions.html
- W3C WCAG — *1.4.3 Contrast (Minimum)* — https://www.w3.org/WAI/WCAG21/Understanding/contrast-minimum.html
- W3C WCAG — *2.1.1 Keyboard* — https://www.w3.org/WAI/WCAG21/Understanding/keyboard.html
