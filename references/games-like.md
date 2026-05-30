# "A game like X" — the scope-down library

When someone says *"I want to make a game like Minecraft"*, they are not asking
for Minecraft. They are pointing at the **feeling** a game gives them and saying
"more of that, but mine". Our job is to find that feeling, name the one or two
mechanics that carry it, and build a version of those mechanics that actually
runs in a browser with no backend and no build step — today, in one sitting.

This file is the curated half of that job. It holds ~17 well-loved titles, each
already decomposed and scoped down so the `game-design` skill can reach for a
ready answer. For anything not listed, apply the same method on the fly.

## The method

For any named title — listed here or not — run the same four steps:

1. **Identify** the loved title precisely. "A game like Mario" could mean the
   side-scrolling platformer, the kart racer, or the party game. Ask, or infer
   from what they say they love about it ("the jumping" vs "the racing").
2. **Decompose** it into its core mechanics and systems: movement, objective,
   progression, interaction/combat, and art style. Most games are two or three
   mechanics in a trench coat — find them.
3. **Scope down honestly** to what a zero-build vanilla-Canvas game can deliver
   in v1, **keeping the essence**. A 3D open world becomes a 2D grid; a
   multiplayer mode becomes single-player; a hundred levels become one good one.
   The fun part survives; the production scale does not.
4. **Record kept / cut** in the brief (the `kept` / `cut` fields, §6 of the
   spec) so expectations are explicit and shared. Nobody is surprised later.

## The one rule

**Never reply "we can't build that."** There is always a version we *can*
build, and it is almost always still about the thing the person loves. So the
answer is never a refusal — it is:

> "Here's the version we *can* build, and it's still about &lt;the fun part&gt;."

A six-year-old who asks for Fortnite does not want to be told no. They want to
dodge danger and be the last one standing — and that we can build. Lead with the
version that exists, frame the cuts as "the v1", and leave the door open to grow
it. Scope-down is a *yes*, phrased honestly.

A note on the cuts below: most of what gets cut is **scale, networking, and 3D**
— the expensive, LLM-unreliable parts — not the heart of the game. When you must
cut something that touches the heart (Fortnite's combat, Among Us's other
players), **reframe** it into a single-player or non-violent equivalent rather
than dropping it. The "Kept / Cut" lines say which is which.

---

### Super Mario

- **Essence:** Run and jump across a level, avoid or stomp enemies, and reach
  the goal at the end. The joy is in the *movement* — a jump that feels just
  right, with a little hang-time and a satisfying stomp.
- **Zero-build v1 we build:** A 2D side-scrolling platformer with one
  hand-authored level. The hero runs left/right and jumps, collects coins,
  stomps (or dodges) one enemy type, and touches a flagpole to win.
- **Kept / Cut (and why):**
  - *Kept:* tuned jump (gravity + impulse, optional coyote-time and jump-buffer),
    horizontal scrolling camera, coins, one enemy, a clear win flag.
  - *Cut:* power-ups, multiple worlds, pipes/secret areas, a boss — these are
    *more content*, not *different fun*. One great level proves the movement; the
    rest is a roadmap, not a v1 requirement.
- **Skills exercised:** `game-loop`, `canvas-2d`, `game-input`,
  `game-state-save` (level + coins + best), `game-juice` (jump squash, coin pop),
  optionally `game-physics-matter` if we want physical enemies rather than
  hand-rolled AABB collision.

### Minecraft

- **Essence:** Mine, gather, craft, and build. The loop is *dig something →
  collect it → turn it into something else → place it back into the world.*
  Open-ended, self-directed creativity.
- **Zero-build v1 we build:** A 2D grid mine-and-craft sandbox. Click a tile to
  dig it, the resource drops into an inventory, a tiny crafting panel turns
  resources into new placeable blocks, and you can place blocks back on the grid.
- **Kept / Cut (and why):**
  - *Kept:* the dig → collect → craft → place loop on a 2D tile grid; a small
    inventory; a handful of block/resource types; free building.
  - *Cut:* the third dimension (3D voxels), survival/mobs/hunger, world
    generation at scale, and multiplayer. 3D voxel rendering is heavy and
    LLM-unreliable in plain Canvas; the *creative loop* is fully intact in 2D,
    which is what people mean by "like Minecraft" 90% of the time.
- **Skills exercised:** `game-loop`, `canvas-2d` (tile grid, offscreen-cache the
  static world), `game-input` (click-to-dig, place), `game-state-save` (persist
  the whole world + inventory as serialisable data), `game-juice` (dig feedback).

### Pokémon

- **Essence:** Explore a world, collect creatures, and battle them in turn-based
  fights. Three feelings braided together: wandering, collecting, and tactical
  turns.
- **Zero-build v1 we build:** Top-down tile movement around a small map, a simple
  turn-based battle screen (choose a move, see damage, win/lose), and a small
  "catch & collect" set of a few creatures you can add to your party.
- **Kept / Cut (and why):**
  - *Kept:* grid-based overworld walking, a turn-based battle with a couple of
    moves and HP, catching, a tiny collection you can view.
  - *Cut:* the hundreds of species, type-effectiveness charts, levelling/evolution
    trees, story/NPC dialogue trees, trading. These are *breadth* on top of the
    three core feelings — we ship one of each creature and one battle that works,
    then grow the roster.
- **Skills exercised:** `game-loop`, `canvas-2d` (tilemap + battle scene),
  `game-input`, `game-state-save` (scene machine: overworld ⇄ battle, plus the
  caught-creature collection persisted), `game-juice` (damage flash, menu tweens).

### Tetris

- **Essence:** Pieces fall, you rotate and slot them, and complete rows vanish.
  Pure, timeless puzzle pressure.
- **Zero-build v1 we build:** A faithful Tetris — the seven tetromino shapes
  falling onto a grid, rotation, soft/hard drop, line clears, increasing speed,
  and a score. No scope-down needed.
- **Kept / Cut (and why):**
  - *Kept:* essentially everything that makes Tetris Tetris — grid, all seven
    pieces, rotation, line clears, gravity that speeds up, scoring.
  - *Cut:* nothing of consequence for v1. Nice-to-haves like hold-piece,
    next-piece preview, and wall-kicks are easy follow-ups, not cuts to the
    essence. Tetris is a *poster child* for what vanilla Canvas does perfectly.
- **Skills exercised:** `game-loop` (the fixed step *is* the fall tick),
  `canvas-2d` (grid render), `game-input` (rotate/move/drop, with input
  buffering for snappy controls), `game-state-save` (high score), `game-juice`
  (line-clear flash, gated to respect reduced-motion).

### Angry Birds

- **Essence:** Drag back a slingshot to aim, release to launch a projectile, and
  topple a structure with physics. The satisfaction is in the *aim-and-smash*.
- **Zero-build v1 we build:** **This is our worked example** (`examples/01-slingshot`).
  Drag to aim the slingshot, release to launch, knock down a stack of blocks via
  matter.js, score by blocks toppled, persist a best score. Faithful in spirit.
- **Kept / Cut (and why):**
  - *Kept:* drag-aim-release input, real rigid-body physics, topple-the-stack
    objective, scoring, a saved best — the whole core loop.
  - *Cut:* the bird roster with special abilities, the level-select map, the
    story/cutscenes, dozens of levels. The *physics aim-and-smash* is the fun;
    one good scene proves it and everything else is content.
- **Skills exercised:** `game-physics-matter` (the star — Engine, bodies, stepping
  on the fixed timestep, drawing bodies onto the canvas), `game-loop`, `canvas-2d`,
  `game-input` (drag launch via Pointer Events), `game-state-save` (best score),
  `game-audio` (launch/impact thwacks), `game-juice` (screen-shake on big hits).

### Flappy Bird

- **Essence:** One button, keep a falling bird aloft, thread the gaps between
  pipes, score one per pipe. Brutally simple, instantly understood.
- **Zero-build v1 we build:** Faithful. Tap/click/space to flap, gravity pulls
  the bird down, scrolling pipe gaps to avoid, +1 per pipe cleared, a saved best.
- **Kept / Cut (and why):**
  - *Kept:* everything — one-button flap, gravity, pipes, scoring, instant
    restart. There is almost nothing to cut.
  - *Cut:* nothing meaningful. It is trivial to build, hugely satisfying, and a
    *perfect first game for a child* — one input, one rule, immediate feedback.
- **Skills exercised:** `game-loop`, `canvas-2d`, `game-input` (single-action,
  unified across tap/click/key), `game-state-save` (best score), `game-juice`
  (a little flap tilt; flash on death, reduced-motion aware).

### Pac-Man

- **Essence:** Navigate a maze, eat all the dots, and avoid the ghosts chasing
  you. Tension between greed (grab the dots) and survival (dodge the chasers).
- **Zero-build v1 we build:** A top-down maze on a tile grid, pellets to collect,
  and a few ghosts with simple chase AI. Eat all pellets to win; touch a ghost to
  lose a life.
- **Kept / Cut (and why):**
  - *Kept:* the maze, grid-locked movement, pellets, ghosts that chase, win-by-
    clearing, lose-by-contact.
  - *Cut:* the four distinct ghost personalities (we start with one shared chase
    behaviour), power-pellet frightened mode, fruit bonuses, the exact arcade
    maze. These are *flavour* on the core cat-and-mouse loop; one ghost rule that
    works ships first, more personalities follow.
- **Skills exercised:** `game-loop`, `canvas-2d` (maze tilemap, offscreen-cached),
  `game-input` (grid-direction with buffered turns), `game-state-save` (score,
  lives), `game-juice` (pellet chomp, death wobble).

### Snake

- **Essence:** Steer a growing snake to eat food, and don't crash into the walls
  or your own tail. The screws tighten as you grow.
- **Zero-build v1 we build:** Faithful. A grid, a snake that moves one cell per
  tick, food that grows it, and game-over on self- or wall-collision, with a
  score.
- **Kept / Cut (and why):**
  - *Kept:* the lot — grid movement, growth on eating, self/wall collision,
    increasing length as the only difficulty curve, scoring.
  - *Cut:* nothing essential. Optional spice (wrap-around walls, speed-up, obstacles)
    is a follow-up. Snake is *naturally a grid game* and fits Canvas perfectly.
- **Skills exercised:** `game-loop` (the tick is the fixed step), `canvas-2d`
  (grid), `game-input` (four-direction, buffered so a quick double-turn doesn't
  reverse into yourself), `game-state-save` (high score), `game-juice` (eat pop).

### Space Invaders

- **Essence:** Rows of enemies descend, you move side to side and shoot up to
  clear them before they reach you. Rising pressure as the survivors speed up.
- **Zero-build v1 we build:** Faithful. Move a defender left/right along the
  bottom, fire upward at a descending grid of invaders, clear the wave, score.
  For young players, reframe "shoot" as "splash with water" / "pop bubbles".
- **Kept / Cut (and why):**
  - *Kept:* horizontal movement, a firing action, a descending enemy grid that
    speeds up as numbers thin, scoring, lose-if-they-land.
  - *Cut:* destructible shields, the diving UFO bonus, multiple enemy types — all
    additive. **Reframed (not cut) for Child level:** the shooting becomes a
    friendly "splash/pop" so the loop survives without violence (§5
    content-appropriateness).
- **Skills exercised:** `game-loop`, `canvas-2d`, `game-input` (move + fire),
  `game-state-save` (score, lives), `game-juice` (muzzle/impact pop, gated shake).

### Doodle Jump

- **Essence:** Endless vertical bouncing — the character auto-bounces ever
  upward, you steer left/right onto platforms, and falling off the bottom ends
  the run. "How high can you get?"
- **Zero-build v1 we build:** Faithful. Auto-bounce physics, tilt/left-right
  steering, procedurally placed platforms scrolling down as you climb, and a
  height score. Falling off the bottom is game-over.
- **Kept / Cut (and why):**
  - *Kept:* auto-bounce, horizontal steering, endlessly generated platforms, the
    climb-for-score loop, death-by-falling.
  - *Cut:* special platforms (breakable/moving), enemies, power-ups (jetpacks).
    These extend the core; the *bounce-and-climb* is fully there in v1.
- **Skills exercised:** `game-loop`, `canvas-2d`, `game-input` (steering; tilt
  optional), `game-state-save` (best height), `game-juice` (bounce squash), with
  **a seedable PRNG** for reproducible platform layouts — and optionally
  `game-physics-matter` for the bounce, though hand-rolled gravity is simpler.

### Sonic

- **Essence:** Fast platforming — speed, momentum, loops, slopes, and rings as
  your safety net. The thrill is *flow and velocity*, not precision jumps.
- **Zero-build v1 we build:** A speed-focused 2D platformer: momentum-based
  running, slopes that build and bleed speed, collectable rings (lose them on a
  hit instead of dying), and a goal at the end. Loops are simplified to fast
  curved ramps rather than full 360° geometry.
- **Kept / Cut (and why):**
  - *Kept:* momentum/acceleration physics, slopes, rings-as-a-buffer, the rush of
    going fast, a level to blast through.
  - *Cut:* true 360° loop-the-loops (the hard, finicky physics), multiple zones,
    bosses, the spin-dash roster. **Simplified, not cut:** loops become curved
    ramps that preserve the *feeling* of speed without the unreliable geometry.
- **Skills exercised:** `game-loop` (momentum integrated on the fixed step),
  `canvas-2d` (scrolling, slope rendering), `game-input`, `game-state-save`
  (rings, best time), `game-juice` (speed lines, gated to reduced-motion).

### Stardew Valley

- **Essence:** Tend a patch of land on a gentle daily loop — till, plant, water,
  wait, harvest — and watch things grow. Cosy, low-pressure progression.
- **Zero-build v1 we build:** A tiny farming loop on a small grid: till a tile,
  plant a seed, water it, advance the day, and harvest grown crops for coins to
  buy more seeds. One satisfying cycle.
- **Kept / Cut (and why):**
  - *Kept:* the till → plant → water → grow → harvest → sell loop, a day counter,
    a few crop types, simple economy.
  - *Cut:* the town, NPCs/relationships/marriage, mining/combat/fishing, seasons,
    and the sprawling map. Those are *the whole rest of the game* — wonderful, but
    a different project. The *cosy growing loop* is the thing people name, and it
    ships whole.
- **Skills exercised:** `game-loop`, `canvas-2d` (tile farm), `game-input`
  (click a tile to act), `game-state-save` (the entire farm + day + coins as
  serialisable state — a great showcase for versioned saves), `game-juice`
  (growth pops, day-change fade).

### Roblox

- **Essence:** Roblox is a *platform of games* with custom avatars — but to a
  player, "a game like Roblox" usually means a specific genre on it, most often
  an **obby**: a custom-character obstacle course you run and jump through.
- **Zero-build v1 we build:** One 2D "obby" obstacle-course platformer with a
  lightly customisable character (pick a colour/hat), checkpoints, hazards to
  avoid, and a finish line.
- **Kept / Cut (and why):**
  - *Kept:* the run-and-jump obstacle course, a customisable avatar, checkpoints,
    a clear finish — the obby experience.
  - *Cut:* the 3D world, the *platform itself* (making and publishing many games),
    user-generated content, and multiplayer. We can't rebuild a whole platform —
    so we build **the most-played thing on it**, which is what people actually
    mean, and make the avatar yours.
- **Skills exercised:** `game-loop`, `canvas-2d`, `game-input`, `game-state-save`
  (checkpoint + avatar choices persisted), `game-juice` (checkpoint flash),
  optionally `game-physics-matter` for moving/physical hazards.

### Fortnite

- **Essence:** Battle royale — many players dropped in, a safe zone that shrinks,
  and the tension of being the *last one standing*. The feeling is *survive the
  closing circle*.
- **Zero-build v1 we build:** A single-screen "survive the shrinking safe zone"
  arena. The safe zone contracts over time, hazards spawn outside and at the
  edges, and you score by how long you last. For young players, all combat is
  reframed as **dodging** hazards rather than fighting.
- **Kept / Cut (and why):**
  - *Kept:* the shrinking safe zone, mounting pressure, survive-for-as-long-as-
    you-can scoring, the last-one-standing tension (here, you vs the closing
    circle and hazards).
  - *Cut:* real-time multiplayer (wave-2+), the third-person 3D world, building
    mechanics, the loot economy. **Reframed (not cut):** combat becomes hazard-
    dodging so the survival thrill lands without violence and without a server
    (§5 content-appropriateness + the no-backend constraint).
- **Skills exercised:** `game-loop`, `canvas-2d` (the contracting zone overlay),
  `game-input` (move/dodge), `game-state-save` (best survival time), `game-juice`
  (zone-warning pulse, gated to reduced-motion), with a **seedable PRNG** for
  fair, repeatable hazard spawns.

### Among Us

- **Essence:** Do little tasks around a map while a hidden impostor sabotages —
  and use clues to *deduce who the odd one out is*. The fun is the social
  detective puzzle.
- **Zero-build v1 we build:** A single-player "find the impostor" logic puzzle.
  Walk a small map completing tasks, gather clues (who was where, what was
  sabotaged), and deduce the impostor from the evidence at a "meeting".
- **Kept / Cut (and why):**
  - *Kept:* doing tasks on a map, collecting clues, and the deduction payoff —
    the detective core.
  - *Cut:* the *social multiplayer* (real other players, voting, lying) — that is
    the part that needs networking and humans, which is wave-2+. **Reframed (not
    cut):** the other crewmates become scripted NPCs whose movements/alibis are
    the puzzle, so the *deduce-the-impostor* feeling survives single-player and
    offline.
- **Skills exercised:** `game-loop`, `canvas-2d` (top-down map), `game-input`,
  `game-state-save` (task progress, clue log), `game-juice` (task-complete tick),
  with a **seedable PRNG** so each "case" (who's the impostor, the clue layout) is
  reproducible for testing and replay.

### Mario Kart

- **Essence:** Race around a track, drift through corners to keep your speed, and
  grab item pickups to gain an edge. The joy is *drift-and-race*.
- **Zero-build v1 we build:** A top-down 2D time-trial racer. Drive a kart around
  a track, drift through corners (hold to slide, release for a little boost),
  beat your best lap time, with optional item pickups (a speed boost / a hazard
  to drop).
- **Kept / Cut (and why):**
  - *Kept:* driving with momentum, drifting around corners, lap timing, racing
    against your own best, optional item pickups.
  - *Cut:* AI rivals and multiplayer racing, the 3D Mode-7 perspective, the full
    item roster, the cup/championship structure. **Time-trial vs your ghost** is
    a complete, satisfying racing loop on its own; rivals are a follow-up.
- **Skills exercised:** `game-loop` (momentum + steering on the fixed step),
  `canvas-2d` (top-down track, offscreen-cached), `game-input` (accelerate, steer,
  drift), `game-state-save` (best lap), `game-juice` (drift sparks, gated shake),
  optionally `game-physics-matter` for collisions with track walls.

### Subway Surfers

- **Essence:** An endless runner — auto-running forward, dodge between three
  lanes to avoid obstacles, grab coins, and the speed keeps creeping up. *React
  faster as it gets faster.*
- **Zero-build v1 we build:** A 2D endless runner with three lanes. The world
  scrolls toward you at increasing speed, you swipe/press to switch lanes (and
  optionally jump/duck), dodge obstacles, collect coins, and score by distance.
  Faithful in spirit.
- **Kept / Cut (and why):**
  - *Kept:* auto-run, three-lane dodging, coin collection, escalating speed,
    distance scoring, instant restart — the whole runner loop.
  - *Cut:* the 3D over-the-shoulder camera, hoverboards/power-ups, characters to
    unlock, the chasing guard set-piece. These are *dressing*; the core
    react-and-dodge runner ships complete in 2D.
- **Skills exercised:** `game-loop` (scroll speed scales with the fixed step),
  `canvas-2d`, `game-input` (lane-switch swipes via Pointer Events; keys too),
  `game-state-save` (best distance, coins), `game-juice` (lane-shift tween, near-
  miss feedback), with a **seedable PRNG** for fair, repeatable obstacle patterns.

---

## When the title isn't listed here

Run the four-step method at the top: identify, decompose, scope down honestly,
record kept/cut. Look for the one or two mechanics that carry the feeling, find
the 2D / single-player / one-level version that keeps them, and frame the cuts as
"the v1, with room to grow". The same rule holds: never "we can't" — always
"here's the version we *can* build, and it's still about &lt;the fun part&gt;."

## See also

- `game-design` — the skill that runs this method and writes the `kept` / `cut`
  fields into `BRIEF.md`.
- `browser-game` — the orchestrator that turns a scoped brief into a built game,
  composing the capability skills each entry lists.
- `references/best-practices.md` — the rules behind every skill named above.
