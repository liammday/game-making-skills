# Contributing

Thanks for wanting to add to game-making-skills. The bar is simple: keep it
**zero-build**, keep skills **small and single-purpose**, and **cite a reference
doc** rather than duplicating its content.

## Adding a skill

1. **Create the directory.** Add `skills/<your-skill-name>/SKILL.md`. The
   directory name and the frontmatter `name:` must match exactly, and the prefix
   convention is `game-*` (low collision with existing `~/.claude/skills`).

2. **Follow the SKILL.md template:**

   ```markdown
   ---
   name: <dir-name>
   description: <one line of purpose + explicit trigger phrases>
   ---

   # <dir-name> — <short title>

   ## When to use
   <when this applies; one short paragraph or bullets>

   ## The rule / quickstart
   <the core copy-pasteable pattern or decision>

   ## <skill-specific sections>
   <...>

   ## Pitfalls this prevents
   <bullets mapping each rule to the failure it avoids>

   ## See also
   - `references/<doc>.md` (relevant section)
   - related skills by name
   ```

3. **Make the description trigger-rich.** The `description` is how Claude picks
   the skill — pack it with the exact phrases a user would type ("my game runs
   at different speeds", "blurry canvas", "no sound on mobile"). It must be at
   least 60 characters.

4. **Cite, don't duplicate.** Technical content belongs in `references/`. A
   skill should link to the relevant `references/<doc>.md` section and the
   related skills by name in its `## See also`.

5. **Keep it zero-build.** No npm, no bundler, no transpile. Libraries load from
   **pinned** CDN `<script>` tags as globals; our own logic stays in `.mjs` ES
   modules. Always serve over `http://localhost`, never `file://`. See
   [`CLAUDE.md`](CLAUDE.md) for the full hard-rules list.

6. **Lint it:**

   ```bash
   bash scripts/lint-skills.sh
   ```

   A skill **passes** iff: `SKILL.md` exists; the frontmatter `name:` equals the
   directory name; `description:` is present and ≥ 60 characters; and the body
   contains an `# ` H1, a `## When to use` heading, and a `## See also` heading.
   The linter exits non-zero on any failure.

7. **Install and try it:** `bash scripts/link-skills.sh` symlinks your skill
   into `~/.claude/skills` so you can exercise it live.

## Adding or changing a reference doc

Reference docs are first-party prose. Every external claim must be linked, and
any MIT source you learned from must be credited in [`CREDITS.md`](CREDITS.md).
**Copy no GPL/AGPL code.**

## Wave-2 roadmap

Wave 1 is deliberately scoped to bare Canvas 2D + matter.js + Howler.js +
tween.js to stay LLM-reliable and zero-build. The roadmap (contributions
welcome once wave 1 is proven):

- `game-phaser` — Phaser 3 via a pinned CDN build.
- `game-three` — Three.js via an import-map, with a Babylon UMD fallback note.
- `game-pixi` — PixiJS for high-throughput 2D rendering.
- `game-kaplay` — Kaplay for fast arcade prototyping.
- Cross-cutting topics: tilemaps, multiplayer/networking, and a richer
  juice/particles layer.

Each new engine skill must keep the zero-build promise (CDN or import-map, no
bundler) and ship with the same pinned-version discipline.

## PR expectations

- One focused change per PR (a skill, a doc, an example, or a fix) — not a grab
  bag.
- Run `bash scripts/lint-skills.sh` before opening the PR; it must pass.
- If your change touches a game's runtime, verify it loads with zero console
  errors over a local server (the `game-verify` skill describes the smoke test).
- Keep prose clear and beginner-friendly — a newcomer should be able to follow
  it. British spelling is preferred but not enforced.
