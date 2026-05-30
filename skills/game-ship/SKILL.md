---
name: game-ship
description: "Get a finished zero-build browser game to a shareable URL — and make sure it still runs the way users open it. Covers the file:// vs server correctness rule, deploy recipes for GitHub Pages, Netlify drop, and itch.io, pulling Kenney CC0 assets by default, and auto-generating CREDITS.txt for any CC-BY asset. Use when the user says 'ship the game', 'deploy the game', 'share my game', 'put it online', 'itch.io', 'github pages', 'netlify', or wants a link to send someone."
---

# game-ship — get the game to a shareable URL

## When to use

Use this once a browser game is built and **has passed `game-verify`**, and the
goal is to get it online — a link to share, or a page strangers can find and
play. Triggers: "ship the game", "deploy the game", "share my game", "put it
online", "itch.io", "github pages", "netlify". This is the last step
`browser-game` offers after the verify gate. It applies to zero-build games
only: plain HTML/CSS/JS, no bundler, no backend, served as static files — which
is exactly what every host below serves.

Two jobs, in order: (1) make sure the **shipped artifact runs the way the
recipient opens it**, then (2) deploy it to a host. Skipping job 1 is how a
game that worked on your dev server lands as a blank page for whoever you sent
it to.

## The rule / quickstart

> **Before deploying, decide how the recipient opens the game, and make that
> path work. Then pick the host by friction vs. durability vs. audience.**

```
1. Run game-verify first — never ship an unverified build.
2. Correctness: does the shipped artifact use ES modules or fetch?
     • Served over https:// by a host  → fine, modules/fetch work.
     • Double-clicked index.html (file://) → modules/fetch SILENTLY FAIL.
   So either keep a serve.sh + run instructions in the package,
   OR inline the JS/assets + use classic <script> so file:// still runs.
3. Assets: prefer Kenney CC0 (no credit needed). For any CC-BY asset,
   auto-generate CREDITS.txt in the game folder.
4. Deploy: Netlify drop (fastest link) | GitHub Pages (git-native, durable)
            | itch.io (built-in audience).
```

The host-correctness rule and the three deploy recipes both live in
`references/assets-and-licensing.md` §3; the inline-vs-server reasoning is
`references/best-practices.md` §10.

## Make it run the way users open it (the one correctness rule)

A hosted game is served over `https://`, so ES modules, `import`, `fetch`, and
`decodeAudioData` all work — the `file://` trap **does not** bite once the game
is on any of the hosts below. But it **does** bite anyone who downloads a zip
and double-clicks `index.html`: under `file://` the origin is `null`, which
simultaneously breaks module `import`s, `fetch` of assets, and audio decoding,
so a module-based game appears broken for no obvious reason
(`references/best-practices.md` §10, `references/assets-and-licensing.md` §3).

So before shipping, ask **how will the recipient open this?** and pick one:

- **They'll open the hosted URL** (any host below) → no change needed; `https://`
  makes modules and `fetch` work.
- **They might download and double-click `index.html`** → make `file://` work too,
  by one of:
  - **Keep a `serve.sh` + a one-line run instruction in the package** — "open via
    `bash serve.sh`, never double-click `index.html`" (the zero-build template
    already ships this), or
  - **Inline the game** — paste the JS into `index.html` inside classic
    `<script>` tags (no `type="module"`), and inline/data-URI small assets — so a
    double-clicked file runs offline with no server.

This is the same CORS/origin issue as the ES-modules-without-a-bundler rule
(`references/best-practices.md` §4), seen from the shipping side. `game-verify`
flags a build that only runs under a dev server; `game-ship` resolves it before
the game leaves your machine.

## Assets: prefer Kenney CC0, auto-generate CREDITS.txt for CC-BY

Default to **Kenney.nl** assets (CC0 / public domain): free for any use,
modification allowed, and **attribution optional** — a game built entirely from
Kenney assets needs no `CREDITS.txt` for art at all
(`references/assets-and-licensing.md` §1). Starting there removes the single most
common licensing footgun in AI-authored games.

When a non-CC0 asset *is* used, `game-ship` owns the attribution step
(`references/assets-and-licensing.md` §2):

> **Prefer CC0 (Kenney first). If a CC-BY (or other attribution-required) asset
> is used, automatically generate a `CREDITS.txt` in the game folder listing
> it.**

Making the credits file a default output — written the moment an
attribution-required asset is added — turns "remember to attribute" into "it
happened automatically", which is the only way the licence is actually
satisfied. A workable entry (CC-BY asks for title, author, source, licence, and
any change made):

```
# CREDITS
# Assets requiring attribution. CC0 assets (e.g. Kenney) are not listed
# because their licence makes attribution optional.

"Explosion SFX" by Jane Doe — https://opengameart.org/content/explosion-pack
  Licence: CC-BY 4.0 (https://creativecommons.org/licenses/by/4.0/)
  Changes: trimmed and normalised volume.
```

Quick rules for the file (full detail in `references/assets-and-licensing.md` §2):

- **CC0 / public domain** (Kenney) → not required; listing is optional courtesy.
- **CC-BY** → required: title, author, source URL, exact licence + link, and any
  modification made.
- **CC-BY-SA** → required *and* the share-alike clause is viral — your derivative
  art inherits CC-BY-SA, so flag that consequence in the PR/README too.
- **Custom / itch.io pack terms** → paste the author's exact wording; "credit
  appreciated but not required" is optional, "credit required" is mandatory.
- **Google Fonts (OFL)** → no per-page credit obligation for embedding; not
  required in `CREDITS.txt`.

A game's `CREDITS.txt` (for the *assets that game bundles*) is separate from the
repo-root `CREDITS.md` (which credits the upstream projects and docs the repo
learned from).

## Deploy recipes (no backend — all three serve static files)

Pick by intent. All three serve static files, which is exactly what a zero-build
game is — there is no server to run, no database, no API
(`references/assets-and-licensing.md` §3).

### GitHub Pages — git-native and durable

Best when the code already lives in git and you want a permanent, free, rollback-able URL with a custom domain + automatic HTTPS.

- Push the game's static files to a repo (with `index.html` at the served root).
- Enable Pages on the branch/folder (repo Settings → Pages).
- Cost: a git repo + a push (not drag-and-drop) and a one-time enable step.
- Deep-link / SPA-style routing needs care, but a single-page game rarely hits
  this.

### Netlify drop — the fastest link

Best for "I just want a link to share right now."

- Drag the **game folder** onto https://app.netlify.com/drop — zero-config, no
  git, no build; you get a live URL immediately.
- An anonymous drop is temporary; sign in to *keep* the site. Free-tier limits
  apply.

### itch.io — built-in audience and discovery

The only option with a built-in audience — the right home for a game meant to be
*found and played* by strangers, not just demoed.

- **Zip the folder with `index.html` at the zip's root** (not nested inside a
  subfolder).
- Upload, and **tick "This file will be played in the browser"** so itch embeds
  the canvas instead of offering a download.
- The game runs inside a sandboxed iframe — set its viewport size to match the
  game. Supports donations / pay-what-you-want.

Recommendation by intent: **link right now → Netlify drop**; **code in git,
permanent → GitHub Pages**; **want players to find it → itch.io**. (Vercel also
hosts static folders well, but it's optimised for framework builds — overkill
for one static game folder, so not a default here.)

## Pitfalls this prevents

- **A game that only ran on your dev server** → decide how the recipient opens it
  and make `file://` work (keep `serve.sh` + instructions, or inline the
  JS/assets) so a double-clicked `index.html` isn't a blank page.
- **Silent `file://` breakage** → modules, `fetch`, and `decodeAudioData` all
  fail under the `null` origin; hosting over `https://` (or inlining) keeps them
  working.
- **Breaching a CC-BY licence** → auto-generating `CREDITS.txt` whenever a
  non-CC0 asset is added makes attribution happen by default instead of being
  forgotten.
- **A surprise viral licence** → CC-BY-SA art forces your derivative to ship
  CC-BY-SA; flagging it up front avoids an accidental copyleft on the whole game.
- **A broken itch.io upload** → `index.html` at the zip root + the
  "played in the browser" checkbox is what makes it embed and run.
- **Shipping the wrong thing** → run `game-verify` first; never deploy an
  unverified build.

## See also

- `references/assets-and-licensing.md` — §1 asset sources (Kenney CC0 default),
  §2 the prefer-CC0 / auto-`CREDITS.txt`-for-CC-BY rule + entry format, §3 hosting
  options (GitHub Pages / Netlify drop / itch.io) and the one host-correctness
  rule (`file://` only bites local double-clicks).
- `references/best-practices.md` — §10 Iteration workflow (the
  ship-as-users-open-it rule: keep a server in the run instructions *or* inline
  assets + classic `<script>`), and §2/§4 for the same origin trap from the
  rendering / modules angle.
- `game-verify` — the gate that must pass before shipping; it flags a build that
  only runs under a dev server.
- `game-state-save` — owns client-side persistence (`localStorage`); a shipped
  game stores saves on the player's device, never on a backend.
- `browser-game` — the orchestrator that offers this skill once the build is
  verified.
