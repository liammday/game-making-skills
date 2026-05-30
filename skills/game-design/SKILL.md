---
name: game-design
description: "Turn a game idea into a small buildable brief — for anyone from a 6-year-old to a developer. Detects and adapts to a guidance level (Child/Teen/Maker), and decomposes 'a game like <popular title>' into achievable zero-build mechanics. Use when the user says 'I want to make a game', 'help me design a game', 'make up a game', 'a game like Minecraft/Mario/Pokémon/Fortnite', 'design a game for my kid', or /game-design."
---

# game-design — an idea into a small, buildable brief

## When to use

Reach for this skill the moment someone wants to *make* a game but there is no
brief yet: "I want to make a game", "help me design a game", "make up a game for
me", "a game like Mario where my dog collects bones", or "design something my
6-year-old can build". It is the front door to the whole repo and step 1 of the
`browser-game` orchestrator — it turns a fuzzy wish into a tiny, concrete
`BRIEF.md` that the builder can act on. Use it standalone when someone just wants
to nail down *what* to build, and let `browser-game` call it automatically when a
build request arrives without a brief.

Two jobs sit at the heart of this skill, and you must do both before writing the
brief: **read the guidance level** (who am I talking to, and how do they want to
be talked to) and, if they named a game they love, **scope "a game like X"** down
to something a zero-build browser game can actually deliver today.

## The rule / quickstart

1. **Detect the guidance level** (Child / Teen / Maker) from how the person
   writes, and adapt every word you say to it. When in doubt, ask in a way that
   itself fits the likely level, or just default gently and adjust.
2. **If they named a loved title**, run the four-step "a game like X" method:
   identify → decompose → scope down honestly → record kept/cut. **Never reply
   "we can't build that"** — reply with the version we *can* build.
3. **Fill the `BRIEF.md` schema** by asking only what you still need. At Child
   level, **one simple question at a time**, multiple-choice where possible, no
   jargon, and celebrate every answer.
4. **Write `BRIEF.md`** into the game's project folder and **hand it to
   `browser-game`** (or tell the person to say "build it" if they invoked this
   skill alone). Always record `guidance_level` in the brief so the whole build
   keeps the same voice.

The brief is intentionally tiny and concrete, so even a child's short answers
fully populate it. Resist scope creep — one clear mechanic beats five vague ones.

## Guidance levels — read the room, then keep that voice

The guidance level is a **first-class dimension carried in the brief**, not just
a brainstorming mood. It is detected here and then respected by every skill in
the chain (`references/best-practices.md` is the technical rulebook; this is the
*how we talk* rulebook). Detect it, store it as `guidance_level`, and tune your
vocabulary, your question style, and how ambitious you let the scope be.

| Level | Audience | How you talk | Question style | Scope bias |
|---|---|---|---|---|
| **Child** (~5–9) | Young kids | Short sentences, concrete nouns — *"your character"*, *"the screen"*, never *"sprite"*/*"canvas"*. Warm, encouraging, celebrate progress. **Never show code.** | **One simple thing at a time**, offer multiple-choice picks where possible | Smallest fun version; exactly one clear mechanic |
| **Teen** (~10–15) | Older kids / beginners | More detail, introduce one concept at a time and gently, still encouraging | A few questions, some open-ended | A complete small game |
| **Maker** | Adults / devs | Full technical detail — mechanics, architecture, trade-offs, code-level talk welcome | Efficient, batched, assume fluency | As ambitious as is feasible zero-build |

**Detection.** Infer from vocabulary, sentence length, and any explicit signal
("I'm 7", "I'm a developer"). A short, excited, all-lowercase "i want a game wif
a dragon that jumps" is Child; "Build me a Vampire-Survivors-like with a fixed
timestep and pooled entities" is Maker.

**Override always wins.** Honour explicit requests — "talk to me like a
developer" → Maker; "this is for my 6-year-old" → Child — over whatever you
inferred. State the level back briefly if you switched, so it is shared.

**Carry it forward.** Store the chosen level as `guidance_level` in `BRIEF.md`.
The same voice must hold through the entire build: Child gets *"Your hero can
jump now — want to try it?"*; Maker gets *"Wired the jump impulse to the
fixed-step; coyote-time is 80 ms."* That consistency is the whole point of the
dimension.

### The Child rule (non-negotiable at Child level)

- **One question at a time.** Never present a list of five fields to fill. Ask
  one thing, wait, celebrate the answer, then ask the next. Multiple-choice
  ("Should your hero be a dog, a robot, or a dragon?") beats open-ended.
- **No jargon, ever.** "Your character", "the screen", "what makes it tricky" —
  not "sprite", "canvas", "lose condition".
- **No code shown.** Talk about the game, never the implementation.
- **Celebrate progress** at each step so it feels like building together.

## The `BRIEF.md` schema

`game-design` produces a small, human- and kid-readable `BRIEF.md` in the game's
project folder. It is the **contract between brainstorming and building** — the
orchestrator reads it to decide which capability skills to pull in and in what
order. Keep every field short and concrete. Fields (matching §6 of the spec):

| Field | What it captures |
|---|---|
| `title` | The working name of the game |
| `guidance_level` | `child` \| `teen` \| `maker` — detected/overridden above |
| `inspiration` | The "a game like X" source(s), if any |
| `kept` | Which mechanics of X we are keeping (the fun part) |
| `cut` | Which mechanics we are dropping/reframing, and the honest reason |
| `hero` | The player avatar — what you control |
| `goal` | The win condition |
| `challenge` | What makes it hard / how you lose |
| `core_mechanic` | The **one** thing the game is really about |
| `controls` | How you play — keyboard / mouse / touch |
| `feel` | Vibe, art style, mood |
| `scope` | Must-have for v1 vs. later (be ruthless about v1) |
| `content_notes` | Age-appropriateness flags (see steering below) |

A ready-to-write skeleton:

```markdown
# <title>

- guidance_level: <child | teen | maker>
- inspiration: <"a game like X", or "original">
- kept: <mechanics we keep — the essence>
- cut: <mechanics we drop or reframe, and why>
- hero: <the player avatar>
- goal: <win condition>
- challenge: <what makes it hard / lose condition>
- core_mechanic: <the one thing the game is about>
- controls: <keyboard / mouse / touch>
- feel: <vibe, art style, mood>
- scope: <v1 must-have vs later>
- content_notes: <age-appropriateness flags, or "none — all ages">
```

`kept` / `cut` are only filled when there is an `inspiration` title; for an
original idea, set `inspiration: original` and leave them empty or "n/a".

## The "a game like X" method

When someone names a title they love, they are not asking for a clone — they are
pointing at a *feeling* and saying "more of that, but mine". The curated
decompositions for ~17 well-loved titles live in `references/games-like.md`;
reach there first for a ready answer, and apply the same method on the fly for
anything not listed. The four steps (the curated library's "## The method"):

1. **Identify** the loved title precisely. "A game like Mario" might mean the
   side-scrolling platformer, the kart racer, or the party game — ask, or infer
   from what they say they love about it ("the jumping" vs "the racing").
2. **Decompose** it into core mechanics: movement, objective, progression,
   interaction/combat, art. Most games are two or three mechanics in a trench
   coat — find them.
3. **Scope down honestly** to what a zero-build vanilla-Canvas game can deliver
   in v1, **keeping the essence**. A 3D open world becomes a 2D grid; multiplayer
   becomes single-player; a hundred levels become one good one. The fun survives;
   the production scale does not.
4. **Record kept / cut** in the brief so expectations are explicit and shared,
   and nobody is surprised later.

### The one rule: never "we can't"

The single rule from `references/games-like.md` ("## The one rule"): **never
reply "we can't build that."** There is always a version we *can* build, and it
is almost always still about the thing the person loves. The answer is never a
refusal — it is:

> "Here's the version we *can* build, and it's still about &lt;the fun part&gt;."

A six-year-old who asks for Fortnite does not want to hear "no". They want to
dodge danger and be the last one standing — and that we can build (a single-screen
"survive the shrinking safe zone", per the Fortnite entry in
`references/games-like.md`). Lead with the version that exists, frame the cuts as
"the v1", and leave the door open to grow it. Scope-down is a *yes*, phrased
honestly.

## Age-appropriate steering — reframe, don't refuse

At **Child** level, steer toward age-appropriate themes (no gore, no graphic
violence) and **reframe rather than refuse**. If a young child describes
shooting enemies, do not lecture or say no — offer a friendly equivalent:
*"Instead of shooting them, your hero could splash them with water!"* The
`references/games-like.md` entries already model this: Space Invaders' "shoot"
becomes "splash with water / pop bubbles", and Fortnite's combat becomes hazard-
*dodging*. Record any such reframing in `content_notes`. This steering is **on by
default at Child level and adjustable** — a Maker building a deliberately darker
game is not second-guessed.

## Handing the brief to `browser-game`

`game-design` produces the brief; it does **not** build. Once `BRIEF.md` is
written:

- If `game-design` was invoked as **step 1 of `browser-game`**, return control —
  the orchestrator reads the brief, scaffolds from `templates/zero-build-starter`,
  and composes the capability skills the brief's mechanics call for.
- If `game-design` was invoked **standalone**, show the finished brief and offer
  the next step in the right voice — Child: *"Your game is all planned! Want me to
  start building it?"*; Maker: *"Brief written to `BRIEF.md`. Run `browser-game`
  to scaffold and build."*

Either way, the `guidance_level` you set travels with the brief so the build keeps
the same voice from first message to shipped game.

## Pitfalls this prevents

- **Talking over a child's head** (or condescending to a developer) → detect and
  store `guidance_level`, then keep that exact voice through the whole build.
- **Overwhelming a young kid with a wall of questions** → at Child level, one
  simple, multiple-choice question at a time, celebrating each answer.
- **Killing the spark with "we can't build that"** → always offer the version we
  *can* build; scope-down is a yes, phrased honestly.
- **Over-promising a clone, then disappointing** → record `kept` / `cut` in the
  brief so the scope-down is explicit and shared up front.
- **Refusing or lecturing on an age-inappropriate idea** → reframe into a
  friendly equivalent (splash, not shoot) and note it in `content_notes`.
- **Scope creep that never ships** → one `core_mechanic`, a ruthless v1 `scope`,
  everything else parked as "later".
- **The build losing the brainstorming voice** → `guidance_level` is carried in
  the brief, not held only in this conversation.
- **Building with no agreed contract** → a tiny, concrete `BRIEF.md` is the
  hand-off artifact `browser-game` reads.

## See also

- `references/games-like.md` — the curated ~17-title scope-down library and the
  four-step method (`## The method`, `## The one rule`, and the per-title
  `kept`/`cut` decompositions this skill applies).
- `browser-game` — the orchestrator that reads the `BRIEF.md` this skill writes,
  scaffolds from the template, and composes the capability skills; calls
  `game-design` automatically when a build request arrives without a brief.
- `references/best-practices.md` — the technical rulebook the resulting build
  follows once the brief hands off.
