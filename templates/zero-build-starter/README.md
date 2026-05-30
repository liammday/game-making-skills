# Zero-Build Starter

A runnable skeleton for a zero-build browser game: DPR-correct canvas, a
fixed-timestep accumulator loop, an `update`/`render` split, visibility pause,
a seeded PRNG (`mulberry32`), and a `window.__gameReady` verification hook.

## Run it

```bash
bash serve.sh        # serves on http://localhost:8000
bash serve.sh 8011   # or pick a port
```

Then visit the printed URL.

**Never open `index.html` via `file://`** — ES modules won't load under the
`null` origin (best-practices §10). Always serve over `http://localhost`.

## What's inside

| File             | Purpose                                                        |
|------------------|----------------------------------------------------------------|
| `index.html`     | Minimal host page; loads `src/main.js` as a module.            |
| `src/config.js`  | All tunables in one place (size, colours, timestep, seed).     |
| `src/main.js`    | The engine skeleton: loop, resize, PRNG, `__gameReady` probe.  |
| `style.css`      | Centres the canvas; `touch-action:none`; reduced-motion anchor.|
| `serve.sh`       | Starts `python3 -m http.server` on the chosen port.            |

## Make it yours

Replace the bodies of `update(dt)` (mutate state only) and `render()` (draw
only). Keep the loop, the resize handler, and `window.__gameReady = true`
untouched so the verification step keeps working.
