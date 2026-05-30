// All game tunables in one place (best-practices §4).
export const CONFIG = {
  width: 480,            // logical game width (CSS px)
  height: 720,           // logical game height (CSS px)
  bg: '#0e1726',
  fixedDtMs: 1000 / 60,  // fixed simulation step
  maxFrameMs: 250,       // delta clamp — prevents spiral of death (§1)
  seed: 12345,           // default PRNG seed (override per run)

  // --- Slingshot gameplay ---
  shots: 5,              // shots per game
  gravityY: 1.4,         // matter.js world gravity (scaled units)

  // Slingshot anchor (where the projectile sits before launch), in logical px.
  anchor: { x: 90, y: 540 },
  projectileRadius: 16,
  grabRadius: 70,        // how close a pointer must start to begin an aim
  maxPull: 130,          // clamp on the drag distance (px)
  launchPower: 0.22,     // pull-px -> launch velocity multiplier

  // Ground.
  groundY: 660,          // top of the ground band (logical px)
  groundHeight: 60,

  // Block stack — a little tower on the right the projectile must topple.
  stack: {
    x: 360,              // centre x of the stack
    blockW: 44,
    blockH: 24,
    rows: 4,             // number of blocks high
    points: 10,          // points per block toppled
  },

  // Settling / topple detection.
  toppleAngleRad: 0.5,   // a block rotated past this (rad) counts as toppled
  toppleDisplace: 18,    // ...or shoved this many px from its start counts too
  settleSpeed: 0.25,     // bodies slower than this are "at rest"
  settleFrames: 45,      // frames of stillness before we score the shot

  // Juice.
  shakeBigImpact: 6,     // collision speed that triggers screen-shake
  shakeMagnitude: 8,     // max shake offset (px) — gated by reduced-motion
};
