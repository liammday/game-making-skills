# Assets, licensing, hosting & persistence

A reference for sourcing art, audio and fonts a browser game can ship with, the
licence obligations that come attached, where to put the finished game online,
and how to persist a player's data on the client. It is the doc the `game-ship`
skill leans on (and `game-state-save` for the persistence section).

The guiding bias throughout: **prefer CC0 assets, default to the lowest-friction
hosting that fits, and keep saves in `localStorage` until they outgrow it.** Each
section below states the default, then the exceptions and the obligations.

---

## 1. Asset sources

### Kenney.nl — the default

[Kenney.nl](https://kenney.nl/assets) is the first place to look. 60k+ game
assets — 2D sprites, 3D models, audio, UI kits, fonts — released under **CC0 /
public domain**. CC0 means: free for commercial use, modification allowed, and
**attribution is optional** (you may use them with no credit line at all). That
removes the single most common licensing footgun in AI-authored games, so unless
a brief calls for a specific look Kenney can't supply, start here.

- Asset library: https://kenney.nl/assets
- Licence: CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/)

Because CC0 needs no credit, a game built entirely from Kenney assets needs no
`CREDITS.txt` for art at all. (Crediting Kenney anyway is a kind courtesy, just
not an obligation.)

### OpenGameArt.org — large, but read every licence

[OpenGameArt.org](https://opengameart.org) is a much larger and more varied
catalogue, but the licences are **mixed per asset**: you will find CC0, CC-BY
(attribution required), CC-BY-SA (attribution **and** share-alike — derivatives
must carry the same licence), and GPL (a copyleft licence written for code that
some authors apply to art). **Do not assume a licence — read the one printed on
each asset's page before downloading**, and record it.

- CC0 assets: treat like Kenney — no obligation.
- CC-BY assets: usable, but you **must** credit. Emit a `CREDITS.txt` entry (see
  §2).
- CC-BY-SA assets: usable, but the share-alike clause is viral — your derivative
  art must then ship under CC-BY-SA too. Avoid for a game you want to keep
  permissively licensed unless you accept that consequence.
- GPL assets: avoid for this repo's games. GPL on an asset can be read to impose
  copyleft obligations on the surrounding work; it conflicts with shipping under
  a permissive licence. When in doubt, pick a CC0 alternative instead.

Site: https://opengameart.org · CC licence summaries:
https://creativecommons.org/about/cclicenses/

### itch.io asset packs — per-pack licences

[itch.io](https://itch.io/game-assets) hosts a large marketplace of asset packs
(many free, many paid). Licences are set **per pack by the author** — some are
CC0, some are CC-BY, some are bespoke "free for any use, no resale of the pack
itself" terms, some restrict commercial use. There is no site-wide rule, so
**always open the pack's page and read its specific terms**, then record them
exactly as written (including any "credit appreciated but not required" vs
"credit required" distinction, which changes whether a `CREDITS.txt` entry is
mandatory).

Marketplace: https://itch.io/game-assets

### Google Fonts — OFL, embed via link

[Google Fonts](https://fonts.google.com) covers typography. The large majority
are released under the **SIL Open Font License (OFL)**, which permits free use
including commercial, embedding in a webpage, and bundling with the game. The OFL
forbids selling the font on its own and requires that any *modified* font keep an
OFL licence and not use a reserved font name — but for ordinary embedding you have
no per-page obligation. A handful of families use Apache-2.0 instead; both are
fine to ship.

Embed by linking the stylesheet (no build step):

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet"
      href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap">
```

For a fully offline / self-contained game, download the `.woff2` files instead
and `@font-face` them locally — that also removes a third-party network request
at load time.

- Catalogue: https://fonts.google.com
- OFL: https://openfontlicense.org

---

## 2. The licensing rule: prefer CC0; auto-generate `CREDITS.txt` for CC-BY

The operating rule for any game we build or ship:

> **Prefer CC0 (Kenney first). If a CC-BY (or other attribution-required) asset
> is used, automatically generate a `CREDITS.txt` in the game folder listing it.**

Why a single rule matters: attribution-required licences are only *satisfied* if
the credit actually ships with the game. The common failure is using a CC-BY
sprite, never writing the credit, and silently breaching the licence. Making the
credits file a default output — generated whenever a non-CC0 asset is added —
turns "remember to attribute" into "it happened automatically."

`game-ship` owns this step: when it pulls assets, every asset whose licence
requires attribution gets a `CREDITS.txt` line. A workable entry format (CC-BY
asks for title, author, source, licence, and any change made):

```
# CREDITS
# Assets requiring attribution. CC0 assets (e.g. Kenney) are not listed
# because their licence makes attribution optional.

"Explosion SFX" by Jane Doe — https://opengameart.org/content/explosion-pack
  Licence: CC-BY 4.0 (https://creativecommons.org/licenses/by/4.0/)
  Changes: trimmed and normalised volume.

"UI Click" by Studio Foo (itch.io: studiofoo) — https://studiofoo.itch.io/ui-sfx
  Licence: CC-BY 4.0 — credit required per pack page.
```

Rules of thumb for the file:

- **CC0 / public-domain assets**: not required in `CREDITS.txt`. Listing them is
  optional courtesy.
- **CC-BY**: required. Include title, author, source URL, the exact licence (with
  link), and note any modification you made.
- **CC-BY-SA**: required *and* your derivative inherits CC-BY-SA — flag that
  consequence in the PR/README, not just the credits file.
- **Custom / itch.io terms**: paste the author's wording. If the page says
  "credit appreciated but not required," it's optional; if it says "credit
  required," it's mandatory.
- **Google Fonts (OFL)**: no per-page credit obligation for embedding, so not
  required in `CREDITS.txt`.

This repo's own `CREDITS.md` (at the repo root) credits the upstream *projects*
and documentation sources we learned from; a game's `CREDITS.txt` is a separate,
per-game file for the *assets that game bundles*.

---

## 3. Hosting options (no backend)

All three options below serve static files only — which is exactly what a
zero-build browser game is. There is no server to run, no database, no API.
Pick by friction vs. durability vs. audience.

| Platform | How you publish | Pros | Cons |
|---|---|---|---|
| **GitHub Pages** | Push static files to a repo; enable Pages on a branch/folder | Free; git-native (history + rollback); custom domain + automatic HTTPS; durable, won't disappear | Needs a git repo + a push (not drag-and-drop); a build/enable step; SPA-style deep-link routing needs care |
| **Netlify drop** | Drag the game folder onto https://app.netlify.com/drop | Zero-config; no git, no build; **fastest path to a live URL** | Free-tier limits; you need an account to *keep* the site (an anonymous drop is temporary) |
| **itch.io (HTML5)** | Zip the folder with `index.html` at its root; upload; tick "This file will be played in the browser" | Built-in game **audience + discovery**; embeds the canvas; supports donations/pay-what-you-want | Runs inside a sandboxed iframe (configure its size); games only; an itch account |

Recommendations by intent:

- **"I just want a link to share right now"** → **Netlify drop**. Drag the folder,
  get a URL. Lowest friction of the three.
- **"The code lives in git and I want it permanent"** → **GitHub Pages**. Best when
  the project is already a repo; free, durable, custom-domain capable.
- **"I want players to *find* the game"** → **itch.io**. The only option with a
  built-in audience and discovery; the right home for a game meant to be played by
  strangers rather than just demoed.

(Vercel also hosts static folders and is excellent, but it's optimised for
framework builds — overkill for a single static game folder, so it's not a
default here.)

### The one correctness rule that applies to all hosts

A hosted game is served over `https://`, so ES modules and `fetch` work — the
`file://` problem (modules silently fail to load when you double-click
`index.html`) **does not** bite once a game is on any of these hosts. But it
*does* bite anyone who downloads the zip and opens it locally. So `game-ship`'s
rule stands: if the shipped artifact uses modules or `fetch`, either keep a
`serve.sh` + run instructions in the package, **or** inline the JS/assets so a
double-clicked `index.html` still runs offline. See `references/best-practices.md`
(§2 rendering / §10 iteration) and the `game-ship` skill.

---

## 4. Persistence (client-side, no backend)

Games here store their data **on the player's device** — there is no server. Two
mechanisms, and a tiny wrapper that bridges them.

### `localStorage` — the default for small saves

- **Synchronous** key-value store, **string-only** (so `JSON.stringify` /
  `JSON.parse` your objects).
- ~5–10 MB per origin.
- Reads/writes block the main thread — fine for tiny payloads, janky if you write
  large blobs every frame.
- **Use it for**: high scores, settings, a mute flag, a few unlocked levels — the
  overwhelming majority of casual-game saves.

The `game-state-save` skill's full pattern lives there (single namespaced key
holding `{ version, … }`, `try/catch` around `setItem` for `QuotaExceededError`
and private-mode failures, a migration ladder, debounced writes). The slingshot
example's `src/save.mjs` is the worked implementation.

- MDN: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage

### IndexedDB — when saves get large

- **Asynchronous, transactional**, stores **structured objects** (no manual
  stringify), ~50 MB+ and well beyond.
- The raw API is verbose (open requests, version transactions, object stores) —
  rarely worth hand-writing for a game.
- **Use it when**: save data exceeds a few hundred KB, you store binary/structured
  blobs, or `localStorage` writes start to feel janky.

- MDN: https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API

### `idb-keyval` — the recommended bridge for larger saves

[`idb-keyval`](https://github.com/jakearchibald/idb-keyval) (MIT, ~0.5 KB) gives
you a **`localStorage`-like, promise-based API over IndexedDB** — `get(key)` /
`set(key, value)` / `del(key)` — without the raw IndexedDB ceremony, and it stores
structured objects directly. It's the ideal default the moment a save outgrows
`localStorage`. `localForage` (~7 KB) does a similar job and adds legacy fallback
chains if you need to support very old browsers.

```html
<script type="module">
  import { get, set } from 'https://cdn.jsdelivr.net/npm/idb-keyval@6/+esm';
  await set('save', { version: 2, highScore: 1200, unlocked: [1, 2, 3] });
  const data = await get('save'); // structured object, no JSON.parse
</script>
```

- `idb-keyval`: https://github.com/jakearchibald/idb-keyval

### The persistence rule

> **Default to `localStorage` for tiny saves; reach for `idb-keyval` (over
> IndexedDB) only when saves grow large or writes feel janky.**

Either way the same `game-state-save` discipline applies: a versioned payload, a
migration ladder, `try/catch` around writes, and **store nothing secret** —
client storage is fully readable and editable by the player.

---

## See also

- `references/best-practices.md` — §5 (assets) and §6 (persistence) state the
  same rules as **rule → pitfall**; §2/§10 cover the `file://` correctness rule.
- `references/framework-landscape.md` — library survey + pinned CDN URLs.
- `game-ship` skill — pulls Kenney CC0 assets, auto-generates `CREDITS.txt` for
  CC-BY, and applies the host-correctness rule.
- `game-state-save` skill — the full versioned-`localStorage` save pattern.
