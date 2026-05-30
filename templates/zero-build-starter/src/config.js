// All game tunables in one place (best-practices §4).
export const CONFIG = {
  width: 480,            // logical game width (CSS px)
  height: 720,           // logical game height (CSS px)
  bg: '#0e1726',
  fixedDtMs: 1000 / 60,  // fixed simulation step
  maxFrameMs: 250,       // delta clamp — prevents spiral of death (§1)
  seed: 12345,           // default PRNG seed (override per run)
};
