# Credits

game-making-skills is MIT-licensed (see [`LICENSE`](LICENSE)). It was built
bespoke for the zero-build, no-backend constraint, but it learned from — and
credits — the projects and documentation below.

## Projects we learned from (all MIT)

- **[PlayableIntelligence/game-creator](https://github.com/PlayableIntelligence/game-creator)**
  — the closest overlapping Claude game project. It is built on Vite + Node +
  headless Chromium, which conflicts with our zero-build constraint, so we did
  not fork it — but it informed our thinking on the agentic build-and-verify
  loop. See [`references/prior-art.md`](references/prior-art.md) for the full
  fork-vs-bespoke rationale.
- **[davila7/claude-code-templates](https://github.com/davila7/claude-code-templates)**
  — its engine-selection guidance for web games informed
  [`references/framework-landscape.md`](references/framework-landscape.md).
- **[HermeticOrmus/claude-code-game-development](https://github.com/HermeticOrmus/claude-code-game-development)**
  — its prompt and template corpus informed our skill structure and best-practices
  rulebook.

## Documentation sources

The reference docs are first-party prose; the external claims in them are drawn
from and linked to:

- **[MDN Web Docs](https://developer.mozilla.org/)** — Canvas API, Pointer
  Events, Web Audio, `requestAnimationFrame`, the Web Storage API, and the
  `prefers-reduced-motion` media feature.
- **[Gaffer On Games](https://gafferongames.com/post/fix_your_timestep/)** —
  the fixed-timestep accumulator and delta-clamp loop discipline.
- **[Chrome Developers / web.dev](https://web.dev/)** — high-DPI canvas sizing,
  rendering performance, and input-latency guidance.

## Asset sources

Default art and audio guidance points at **[Kenney.nl](https://kenney.nl/)**
(CC0 — no attribution required, though appreciated) and **[Google
Fonts](https://fonts.google.com/)** (OFL). For any CC-BY assets a game uses, the
`game-ship` skill auto-generates a `CREDITS.txt`. See
[`references/assets-and-licensing.md`](references/assets-and-licensing.md).

## Licensing note

**No GPL or AGPL code is copied** into this repository. LGPL libraries (e.g.
p5.js) and build-requiring libraries (e.g. Rapier, ECS frameworks) are excluded
from the zero-build first wave. The runtime libraries we recommend —
[matter.js](https://github.com/liabru/matter-js) (MIT),
[Howler.js](https://github.com/goldfire/howler.js) (MIT), and
[tween.js](https://github.com/tweenjs/tween.js) (MIT) — are all permissively
licensed and loaded from pinned CDN builds.
