// Host wiring for Bramble's Slingshot. The template's placeholder loop is kept
// (DPR-correct canvas, fixed-step accumulator, visibility pause, __gameReady)
// but update/render are delegated to src/game.mjs, which composes the physics,
// input, state, save, audio and juice logic. Pure logic stays in the sibling
// .mjs modules so it is unit-testable with `node --test`.

import { CONFIG } from './config.js';
import { start } from './game.mjs';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const buttonEl = document.getElementById('action');

function resize() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(CONFIG.width * dpr);
  canvas.height = Math.round(CONFIG.height * dpr);
  canvas.style.width = CONFIG.width + 'px';
  canvas.style.height = CONFIG.height + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); // re-apply DPR transform after a resize (§2)
}
window.addEventListener('resize', resize);
resize();

// Build the game (constructs the world, wires input, returns the loop hooks).
const { update, render } = start({ canvas, ctx, scoreEl, buttonEl });

let last = performance.now(), acc = 0, paused = false;
document.addEventListener('visibilitychange', () => {
  paused = document.hidden;
  if (!paused) { last = performance.now(); acc = 0; } // reset baseline (§1)
});
function frame(now) {
  if (!paused) {
    let frameMs = now - last; last = now;
    if (frameMs > CONFIG.maxFrameMs) frameMs = CONFIG.maxFrameMs; // delta clamp (§1)
    acc += frameMs;
    while (acc >= CONFIG.fixedDtMs) { update(CONFIG.fixedDtMs / 1000); acc -= CONFIG.fixedDtMs; }
    render();
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

window.__gameReady = true; // headless smoke-test probe (§9)
