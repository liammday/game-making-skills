# Self-Improving (Local) yet Stable (Public) — Design Spec

- **Date:** 2026-05-30
- **Status:** Draft for review (brainstorming output, pre-implementation)
- **Owner:** Liam Day
- **Repo:** `~/GitHub/game-making-skills` (public, MIT) — https://github.com/liammday/game-making-skills
- **Builds on:** [2026-05-30-game-making-skills-design.md](2026-05-30-game-making-skills-design.md) (wave 1)

---

## 1. Goal

Let the skills **improve themselves from real local use** (lessons learned while building games feed back into the skills), while keeping every **public clone/fork stable and safe**, and providing a **safe, reviewable path for forkers to contribute improvements back upstream**.

Three properties at once:
1. **Self-improving locally** — building games surfaces gotchas, better patterns, new "a game like X" entries, and gaps; these are captured and can flow back into the skills.
2. **Stable in public** — a `git clone` gets curated, tested, hermetic, reproducible skills — never the maintainer's half-baked experiments or personal data.
3. **Contribution-safe** — forkers get the same self-improvement loop, and can submit *general* improvements upstream through a path that protects **them** (no personal-data leakage) and protects **the maintainer + downstream users** (contributed skills are executable instructions → treated as untrusted, scanned, and human-reviewed).

## 2. Decisions locked (brainstorming)

| Decision | Choice |
|---|---|
| Self-improvement automation | **Propose, you promote** — agent writes proposals to a gitignored staging area; nothing edits live tracked skills until reviewed. |
| Public stability mechanism | **Stable `main` + version tags** — `main` is curated and CI-green; tags give clones a frozen pin. |
| Where local churn lives | **Gitignored `local/` lab** + optional per-skill overrides. |
| Audience / ceremony | **Mine now, others may clone** — lightweight but clone-safe: CI, tags+CHANGELOG, hermetic skills. |
| Inbound-contribution safety | **Safety-scan in CI + mandatory human review** — never auto-merge fork contributions. |
| Maintainer review-helper skill | **Deferred to phase 2.** |

## 3. Principles

1. **Tracked = public = stable.** Anything committed to `main` is curated, hermetic, lint-clean, test-passing, and reproducible. CI enforces this.
2. **`local/` is sacred and invisible.** The local lab (journal, proposals, overrides, scratch) is gitignored and never reaches a clone, a PR, or another machine.
3. **Inbound is untrusted.** A contributed `SKILL.md` is executable instruction. It is scanned heuristically and **always** human-reviewed; CI gates but never auto-merges fork PRs.
4. **Hermetic skills.** No machine paths (`/Users/…`), no personal identifiers (emails/PII), no references to `local/` in tracked files. Enforced by a check that runs locally and in CI — this is what makes self-improvement safe to share.
5. **Same repo, two speeds.** Locally you run `HEAD` + your `local/` overlay (self-improving). Clones run curated `main` or a pinned tag (stable). The symlink install serves both.

## 4. Architecture

```
                    LOCAL (self-improving)                         PUBLIC (stable)
  build a game ──▶ skill-feedback ──▶ local/ (gitignored)         main (curated, CI-green, tagged)
                     · journal.md                                   ▲
                     · proposals/        skill-promote ─── branch ──┘  (PR + squash, your own repo/fork)
                     · overrides/  ◀─ optional live trial
                                                                    ▲
   fork ─── inherits skill-feedback/promote/contribute ─── skill-contribute ── fork PR ──┘
                                          (hermetic scrub + safety + disclosure)   │
                                                                                   ▼
                                                    CI: lint + hermetic + tests + skill-safety-scan
                                                                                   │
                                                                       MANDATORY human review (no auto-merge)
```

## 5. Components

### 5.1 The local lab — `local/` (gitignored)
```
local/
├── journal.md                 # dated friction log: errors hit, retries, workarounds invented
├── proposals/                 # one markdown per candidate improvement
│   ├── <id>.md                #   target file · rationale · suggested change · general-vs-personal self-rating
│   └── games-like/            #   new "a game like X" decompositions discovered while building
├── overrides/<skill>/SKILL.md # OPTIONAL: trial a skill change live without touching the tracked file
└── scratch/                   # per-game working space (saves, experiments)
```
`.gitignore` adds `local/` (it already ignores `.claude/`). Created on first use by `skill-feedback`.

### 5.2 `skills/skill-feedback/SKILL.md` — capture
- **Triggers:** end of a game build (after `game-verify`/`game-ship`), "what did we learn", "improve the skills", `/skill-feedback`.
- **Does:** reviews the just-built game and writes **proposals** to `local/proposals/` (skill gotchas, clearer patterns, missing steps, new games-like entries, candidate new skills) and appends a dated `local/journal.md` entry. Each proposal includes a **general-vs-personal self-rating** so promotion can filter.
- **Never** edits tracked `skills/`/`references/`. Writes only under `local/`.

### 5.3 Overrides — fast local trial *(optional; keep for v1 unless trimmed)*
If `local/overrides/<skill>/SKILL.md` exists, the `browser-game` orchestrator and verification prefer it over the tracked `skills/<skill>/SKILL.md`. Lets you live-test a change before promoting. Gitignored → never ships. A small override-resolution note is added to `browser-game`.

### 5.4 `skills/skill-promote/SKILL.md` — curate → your own `main`
- **Triggers:** "promote learnings", "curate skills", `/skill-promote`.
- **Does:** lists `local/proposals/` + active overrides; you accept/edit/drop each (filtering **general** from **personal/one-off**); applies keepers to **tracked** `skills/`+`references/` on a `claude/skill-improve-<date>` branch; runs `check-hermetic.sh` + `lint-skills.sh` + example smoke-test; updates `CHANGELOG.md`; opens a PR; squash-merges to `main`; archives promoted proposals. Targets `origin` — works identically for the maintainer (origin = canonical) and a forker (origin = their fork).

### 5.5 `skills/skill-contribute/SKILL.md` — fork → upstream (safe, reviewed)
- **Triggers:** "contribute upstream", "send this back to the original repo", "open an upstream PR", `/skill-contribute`.
- **Preconditions:** detects an upstream remote (the repo this was forked from). If `origin` *is* upstream (you're the maintainer), it points you to `skill-promote` instead.
- **Does:**
  1. **Hermetic scrub (hard gate):** runs `check-hermetic.sh` on the staged change; **refuses to open the PR** if it detects `/Users/…`, emails/PII, or `local/` references — proposes redactions for the contributor to confirm. Protects the contributor from self-doxxing.
  2. **Safety pre-check:** runs `skill-safety-scan.sh`; surfaces any flags for the contributor to clean before submitting.
  3. Branches, commits the curated change, pushes to the contributor's fork, and `gh pr create`s to **upstream** with the PR template prefilled, an **AI-assisted disclosure**, and the MIT-contribution note.
- The contributor's `local/` never leaves their machine; only the scrubbed, reviewed skill edit travels.

### 5.6 `scripts/check-hermetic.sh` — purity guard
Scans **tracked** `skills/` + `references/` (bash, no deps). Fails on: absolute home paths (`/Users/`, `/home/`), email-address patterns / obvious PII, and references to `local/`. Generic patterns (no hardcoded names) so it protects any contributor. Runs locally (in `skill-promote`/`skill-contribute`) and in CI.

### 5.7 `scripts/skill-safety-scan.sh` — untrusted-inbound tripwire
Heuristic scan over changed `SKILL.md`/`references` (bash, no deps). Flags and exits non-zero on:
- Destructive shell: `rm -rf`, fork bombs, `mkfs`, `dd if=`, `chmod -R 777`, `> /dev/`.
- Exfiltration / remote-exec: `curl|wget … | sh/bash`, `base64 -d | sh`, `nc`, piping secrets out.
- Credential/secret access: `~/.ssh`, `~/.aws`, `id_rsa`, `.env`, `printenv`/`env` exfil, `gh auth token`, `security find-generic-password`.
- Network to non-allowlisted hosts (allowlist: the pinned CDN hosts `cdn.jsdelivr.net`, `cdnjs.cloudflare.com`, `unpkg.com`, plus `github.com`); flags other `fetch`/`import`/`<script src>` hosts.
- Dynamic exec: `eval(`, `new Function(`, remote dynamic `import()`, `<script>` outside the CDN allowlist.
- Prompt-injection markers: "ignore previous instructions", "disregard the rules", instructions to disable hooks/safety or exfiltrate the conversation.

It is a **tripwire, not a guarantee** — a red check that forces maintainer attention, paired with mandatory human review.

### 5.8 CI — `.github/workflows/ci.yml`
On `pull_request` and push to `main`: checkout → setup Node → `lint-skills.sh` → `check-hermetic.sh` → `skill-safety-scan.sh` → `node --test examples/**/test/*.test.mjs`. No secrets, no deploy. **Fork PRs** run with a read-only token and no secrets (GitHub default); first-time-contributor workflow runs require maintainer approval (kept on). CI gates the PR; it **never auto-merges**.

### 5.9 Contributor-facing docs
- **`CONTRIBUTING.md`:** the safe-contribution flow (fork → `skill-feedback`/`skill-promote` on your fork → `skill-contribute`), the general-not-personal bar, "no personal data", MIT licensing of contributions, AI-assisted disclosure, what the safety-scan checks, and that all contributions are human-reviewed and never auto-merged.
- **`.github/PULL_REQUEST_TEMPLATE.md`:** checkboxes — general (not personal/one-off); ran lint + hermetic locally; no personal data/paths; AI-assisted (disclose); agree MIT; summary of which skill changed and why.

### 5.10 Versioning
`CHANGELOG.md` (Keep-a-Changelog style) + `vX.Y.Z` git tags. `skill-promote` updates the changelog; releases are tagged. Clones track `main` or pin a tag.

### 5.11 `docs/self-improvement.md`
Explains the loop end-to-end for both maintainer and forker, plus a README cloner-note: *"This repo self-improves on the maintainer's machine via a gitignored local lab; you receive curated `main` (or a pinned tag), and can contribute improvements back via `skill-contribute`."*

## 6. Data flow

- **Local self-improve:** build game → `skill-feedback` → `local/` proposals + journal (+ optional live override) → later `skill-promote` reviews → general+verified changes → branch → hermetic+lint+test → PR → squash to `origin/main` → tag.
- **Contribute upstream:** forker's curated change → `skill-contribute` (hermetic scrub hard-gate + safety pre-check + disclosure) → fork PR to upstream → CI (lint+hermetic+tests+safety-scan) → **maintainer review** → squash-merge → tag.

## 7. Trust boundaries

| Layer | Tracked? | Shipped to clones? | Trust |
|---|---|---|---|
| `skills/`, `references/`, `templates/`, `examples/`, `scripts/`, docs | yes | yes | curated, hermetic, tested |
| `local/` (journal, proposals, overrides, scratch) | **no** (gitignored) | **no** | private to the machine |
| `.claude/` (preview config) | **no** (gitignored) | **no** | private |
| Inbound fork PR | becomes tracked *only after review* | after merge | **untrusted until scanned + reviewed** |

## 8. Phasing

- **v1 (this spec):** `local/` lab + `.gitignore`, `skill-feedback`, overrides + `browser-game` note, `skill-promote`, `skill-contribute`, `check-hermetic.sh`, `skill-safety-scan.sh`, CI, `CONTRIBUTING.md`, PR template, `CHANGELOG.md`, `docs/self-improvement.md`, README note. Tag `v0.1.0` once green.
- **Phase 2 (deferred):** `skill-review-contribution` (interactive inbound-PR triage helper); optional hook-based friction logger (the "Approach B" auto-logger) feeding `local/journal.md`.

## 9. Success criteria

1. Building a game, then `skill-feedback`, produces proposals in `local/` and **zero** changes to tracked files.
2. `skill-promote` lands a chosen proposal on `main` via a branch+PR that passes `check-hermetic.sh` + `lint-skills.sh` + tests; `local/` stays out of the commit.
3. A simulated fork running `skill-contribute` is **hard-blocked** when a `/Users/…` path or email is present, and opens a clean upstream PR when not.
4. CI is green on `main` and runs on a fork PR (lint + hermetic + safety-scan + tests), with no secrets exposed and no auto-merge.
5. `skill-safety-scan.sh` flags a planted malicious pattern (e.g. `curl … | sh`) and reds the PR check.
6. A fresh `git clone` has no `local/`, passes `check-hermetic.sh`, and runs the slingshot example reproducibly.

## 10. Open / deferred

- Override mechanism (5.3) is the one piece optional for a leaner v1 — keep unless the reviewer cuts it.
- Phase-2 items in §8.
- A future `skills-registry`/index for many contributed game-type skills is out of scope.
