import { CONFIG } from './config.js';

// --- seedable PRNG (mulberry32) — deterministic, testable (§9) ---
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(CONFIG.width * dpr);
  canvas.height = Math.round(CONFIG.height * dpr);
  canvas.style.width = CONFIG.width + 'px';
  canvas.style.height = CONFIG.height + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
window.addEventListener('resize', resize);
resize();

const state = { t: 0, rng: mulberry32(CONFIG.seed) };
function update(dt) { state.t += dt; /* mutate state only */ }
function render() {
  ctx.fillStyle = CONFIG.bg;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);
  ctx.fillStyle = '#fff';
  ctx.font = '16px system-ui, sans-serif';
  ctx.fillText('zero-build starter — replace me', 16, 28);
}

let last = performance.now(), acc = 0, paused = false;
document.addEventListener('visibilitychange', () => {
  paused = document.hidden;
  if (!paused) { last = performance.now(); acc = 0; } // reset baseline (§1)
});
function frame(now) {
  if (!paused) {
    let frameMs = now - last; last = now;
    if (frameMs > CONFIG.maxFrameMs) frameMs = CONFIG.maxFrameMs;
    acc += frameMs;
    while (acc >= CONFIG.fixedDtMs) { update(CONFIG.fixedDtMs / 1000); acc -= CONFIG.fixedDtMs; }
    render();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__gameReady = true; // headless smoke-test probe (§9)
