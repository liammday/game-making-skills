// Bramble's Slingshot — gameplay built by composing the capability skills.
//
// Pure logic lives in the sibling .mjs modules (prng / save / score / step) and
// is unit-tested with `node --test`. This module is the browser integration
// layer: it drives matter.js (game-physics-matter), Pointer-Event drag input
// (game-input), a switch-based scene machine + versioned save (game-state-save),
// Howler SFX with first-gesture unlock (game-audio), and tween.js + a
// reduced-motion-gated screen-shake (game-juice). It draws every body onto the
// plain canvas itself rather than using Matter's debug renderer.
//
// matter.js (Matter), howler (Howl/Howler) and @tweenjs/tween.js (TWEEN) are
// loaded as pinned CDN globals by index.html.

import { CONFIG } from './config.js';
import { mulberry32 } from './prng.mjs';
import { load, save } from './save.mjs';
import { scoreForToppled } from './score.mjs';

const { Engine, Composite, Bodies, Body, Events } = Matter;

// --- prefers-reduced-motion: gate all non-essential motion (game-juice §8) ---
const reducedMotion =
  typeof matchMedia === 'function' &&
  matchMedia('(prefers-reduced-motion: reduce)').matches;

export function start({ canvas, ctx, scoreEl, buttonEl }) {
  // ---- Audio: Howler SFX, unlocked on the first user gesture (game-audio) ----
  // Tiny inline WAV data-URIs keep the example self-contained (no asset files).
  const launchSfx = makeBeep(660, 0.08);
  const impactSfx = makeBeep(180, 0.12);
  let audioUnlocked = false;
  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try { if (Howler.ctx && Howler.ctx.state !== 'running') Howler.ctx.resume(); } catch {}
  }

  // ---- Physics world ----
  const engine = Engine.create();
  engine.gravity.y = CONFIG.gravityY;

  // Walls + ground (static). Generous side/top walls keep bodies on-screen.
  const ground = Bodies.rectangle(
    CONFIG.width / 2, CONFIG.groundY + CONFIG.groundHeight / 2,
    CONFIG.width + 200, CONFIG.groundHeight, { isStatic: true, label: 'ground' });
  const leftWall = Bodies.rectangle(-30, CONFIG.height / 2, 60, CONFIG.height * 2, { isStatic: true, label: 'wall' });
  const rightWall = Bodies.rectangle(CONFIG.width + 30, CONFIG.height / 2, 60, CONFIG.height * 2, { isStatic: true, label: 'wall' });
  Composite.add(engine.world, [ground, leftWall, rightWall]);

  // Block stack — each body tagged with { points, toppled, startX, startAngle }.
  let blocks = [];
  function buildStack() {
    for (const b of blocks) Composite.remove(engine.world, b);
    blocks = [];
    const { x, blockW, blockH, rows, points } = CONFIG.stack;
    for (let r = 0; r < rows; r++) {
      const by = CONFIG.groundY - blockH / 2 - r * blockH;
      const block = Bodies.rectangle(x, by, blockW, blockH, {
        label: 'block', friction: 0.6, restitution: 0.05,
      });
      block.plugin = { points, toppled: false, startX: x, startAngle: 0 };
      blocks.push(block);
      Composite.add(engine.world, block);
    }
  }

  // Projectile — created fresh at the anchor for each shot.
  let projectile = null;
  function spawnProjectile() {
    if (projectile) { Composite.remove(engine.world, projectile); projectile = null; }
    projectile = Bodies.circle(CONFIG.anchor.x, CONFIG.anchor.y, CONFIG.projectileRadius, {
      label: 'projectile', restitution: 0.4, friction: 0.4, density: 0.004,
      isStatic: true, // held still while aiming
    });
    Composite.add(engine.world, projectile);
  }

  // ---- Pure-data game state (separate from rendering — best-practices §4) ----
  const persisted = load(); // { version, highScore }
  const game = {
    state: 'menu',          // menu | aiming | flying | settling | gameover
    shots: CONFIG.shots,
    score: 0,
    highScore: persisted.highScore,
    rng: mulberry32(CONFIG.seed),
    aim: null,              // { dx, dy } while dragging
    settleTimer: 0,
    shake: 0,               // current screen-shake magnitude (px)
  };

  // Expose dev hooks for game-verify (§9).
  window.__state = { state: game.state, highScore: game.highScore, shots: game.shots };
  function syncStateHook() {
    window.__state.state = game.state;
    window.__state.highScore = game.highScore;
    window.__state.shots = game.shots;
  }

  function announce(msg) {
    if (scoreEl) scoreEl.textContent = msg;
  }
  function statusLine() {
    return `Score ${game.score} · Best ${game.highScore} · Shots left ${game.shots}`;
  }

  // ---- Scene transitions (switch-based machine — game-state-save) ----
  function enter(next) {
    game.state = next;
    switch (next) {
      case 'menu':
        announce('Bramble’s Slingshot — press Start (or Space) to play.');
        break;
      case 'aiming':
        spawnProjectile();
        announce(statusLine() + ' — drag the ball back and release to launch.');
        break;
      case 'flying':
        announce(statusLine());
        break;
      case 'settling':
        announce(statusLine());
        break;
      case 'gameover': {
        const cleared = blocks.every(b => b.plugin.toppled);
        announce(`Game over. Score ${game.score} · Best ${game.highScore}.` +
          (cleared ? ' All blocks down!' : '') + ' Press Restart (or Space).');
        break;
      }
    }
    if (buttonEl) buttonEl.textContent = next === 'menu' ? 'Start' : 'Restart';
    syncStateHook();
  }

  function newGame() {
    game.shots = CONFIG.shots;
    game.score = 0;
    game.settleTimer = 0;
    buildStack();
    enter('aiming');
  }

  function launch() {
    if (!projectile || !game.aim) return;
    Body.setStatic(projectile, false);
    // Pull direction is opposite the drag (slingshot): release flings forward.
    const vx = -game.aim.dx * CONFIG.launchPower;
    const vy = -game.aim.dy * CONFIG.launchPower;
    Body.setVelocity(projectile, { x: vx, y: vy });
    game.aim = null;
    game.shots = Math.max(0, game.shots - 1);
    game.settleTimer = 0;
    safePlay(launchSfx);
    enter('flying');
  }

  function markToppled() {
    for (const b of blocks) {
      if (b.plugin.toppled) continue;
      const angled = Math.abs(b.angle) > CONFIG.toppleAngleRad;
      const moved = Math.abs(b.position.x - b.plugin.startX) > CONFIG.toppleDisplace;
      if (angled || moved) b.plugin.toppled = true;
    }
  }

  function blockData() {
    return blocks.map(b => ({ points: b.plugin.points, toppled: b.plugin.toppled }));
  }

  function everythingAtRest() {
    const bodies = [projectile, ...blocks].filter(Boolean);
    return bodies.every(b => b.speed < CONFIG.settleSpeed);
  }

  function onSettled() {
    markToppled();
    game.score = scoreForToppled(blockData());
    if (game.score > game.highScore) {
      game.highScore = game.score;
      save(undefined, { highScore: game.highScore }); // persist best (game-state-save)
    }
    const cleared = blocks.every(b => b.plugin.toppled);
    if (cleared || game.shots <= 0) {
      enter('gameover');
    } else {
      enter('aiming');
    }
  }

  // ---- Collision events: trigger impact SFX + screen-shake (game-juice) ----
  Events.on(engine, 'collisionStart', (evt) => {
    for (const pair of evt.pairs) {
      const speed = Math.max(
        pair.bodyA.speed || 0, pair.bodyB.speed || 0);
      const involvesBlock = pair.bodyA.label === 'block' || pair.bodyB.label === 'block';
      const involvesProjectile = pair.bodyA.label === 'projectile' || pair.bodyB.label === 'projectile';
      if ((involvesBlock || involvesProjectile) && speed > 1) {
        safePlay(impactSfx);
        if (!reducedMotion && speed > CONFIG.shakeBigImpact) {
          game.shake = Math.min(CONFIG.shakeMagnitude, speed);
        }
      }
    }
  });

  // ---- Input: Pointer Events, coords via getBoundingClientRect (game-input) ----
  function toLogical(ev) {
    const rect = canvas.getBoundingClientRect();
    const sx = CONFIG.width / rect.width;
    const sy = CONFIG.height / rect.height;
    return { x: (ev.clientX - rect.left) * sx, y: (ev.clientY - rect.top) * sy };
  }
  let pointerActive = false;
  function onPointerDown(ev) {
    unlockAudio(); // first-gesture audio unlock (game-audio)
    if (game.state !== 'aiming' || !projectile) return;
    const p = toLogical(ev);
    const d = Math.hypot(p.x - CONFIG.anchor.x, p.y - CONFIG.anchor.y);
    if (d <= CONFIG.grabRadius) {
      pointerActive = true;
      game.aim = { dx: 0, dy: 0 };
      try { canvas.setPointerCapture(ev.pointerId); } catch {}
      ev.preventDefault();
    }
  }
  function onPointerMove(ev) {
    if (!pointerActive || !projectile) return;
    const p = toLogical(ev);
    let dx = p.x - CONFIG.anchor.x;
    let dy = p.y - CONFIG.anchor.y;
    const dist = Math.hypot(dx, dy);
    if (dist > CONFIG.maxPull) { // clamp the pull length
      const k = CONFIG.maxPull / dist; dx *= k; dy *= k;
    }
    game.aim = { dx, dy };
    Body.setPosition(projectile, { x: CONFIG.anchor.x + dx, y: CONFIG.anchor.y + dy });
    ev.preventDefault();
  }
  function onPointerUp(ev) {
    if (!pointerActive) return;
    pointerActive = false;
    try { canvas.releasePointerCapture(ev.pointerId); } catch {}
    if (game.state === 'aiming' && game.aim) launch();
    ev.preventDefault();
  }
  // {passive:false} so preventDefault works on touch (game-input §3).
  canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
  canvas.addEventListener('pointermove', onPointerMove, { passive: false });
  canvas.addEventListener('pointerup', onPointerUp, { passive: false });
  canvas.addEventListener('pointercancel', onPointerUp, { passive: false });

  // Keyboard: Space / Enter starts or restarts; keeps the game playable without
  // a pointer and gives screen-reader users a path in (game-juice a11y).
  function onKey(ev) {
    if (ev.key === ' ' || ev.key === 'Enter') {
      unlockAudio();
      if (game.state === 'menu' || game.state === 'gameover') { newGame(); ev.preventDefault(); }
    }
  }
  canvas.addEventListener('keydown', onKey);
  if (buttonEl) {
    buttonEl.addEventListener('click', () => {
      unlockAudio();
      if (game.state === 'menu' || game.state === 'gameover') newGame();
    });
  }

  // ---- update(dt): mutate state only; step physics on the fixed timestep ----
  function update(dt) {
    // Drive matter.js with the fixed step (game-physics-matter / game-loop §1).
    if (game.state === 'flying' || game.state === 'settling' || game.state === 'aiming') {
      Engine.update(engine, CONFIG.fixedDtMs);
    }
    TWEEN.update(); // required each frame for tween.js (game-juice)

    // Decay screen-shake.
    if (game.shake > 0) {
      game.shake *= 0.85;
      if (game.shake < 0.4) game.shake = 0;
    }

    if (game.state === 'flying') {
      // Once things slow down, move to settling and start the rest timer.
      if (everythingAtRest()) { game.settleTimer = 0; enter('settling'); }
    } else if (game.state === 'settling') {
      if (everythingAtRest()) {
        game.settleTimer += 1;
        if (game.settleTimer >= CONFIG.settleFrames) onSettled();
      } else {
        game.settleTimer = 0;
        enter('flying'); // got knocked loose again
      }
    }
    syncStateHook();
  }

  // ---- render(): draw only; never mutate state ----
  function drawBody(body, fill, stroke) {
    const v = body.vertices;
    ctx.beginPath();
    ctx.moveTo(v[0].x, v[0].y);
    for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  }

  function render() {
    // Screen-shake offset (already gated to 0 under reduced-motion).
    let ox = 0, oy = 0;
    if (game.shake > 0) {
      ox = (game.rng() * 2 - 1) * game.shake;
      oy = (game.rng() * 2 - 1) * game.shake;
    }
    ctx.save();
    ctx.translate(ox, oy);

    // Sky.
    ctx.fillStyle = CONFIG.bg;
    ctx.fillRect(-20, -20, CONFIG.width + 40, CONFIG.height + 40);

    // Ground band (drawn as a solid colour rather than its big collision box).
    ctx.fillStyle = '#243';
    ctx.fillRect(-20, CONFIG.groundY, CONFIG.width + 40, CONFIG.groundHeight + 20);

    // Slingshot frame at the anchor (decorative).
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(CONFIG.anchor.x - 12, CONFIG.groundY);
    ctx.lineTo(CONFIG.anchor.x - 12, CONFIG.anchor.y + 6);
    ctx.moveTo(CONFIG.anchor.x + 12, CONFIG.groundY);
    ctx.lineTo(CONFIG.anchor.x + 12, CONFIG.anchor.y + 6);
    ctx.stroke();

    // Aim band while dragging.
    if (game.state === 'aiming' && game.aim && projectile) {
      ctx.strokeStyle = '#e8c07d';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(CONFIG.anchor.x - 12, CONFIG.anchor.y);
      ctx.lineTo(projectile.position.x, projectile.position.y);
      ctx.lineTo(CONFIG.anchor.x + 12, CONFIG.anchor.y);
      ctx.stroke();
    }

    // Blocks (toppled ones dim; not colour-alone — they also fall/rotate §8).
    for (const b of blocks) {
      drawBody(b, b.plugin.toppled ? '#5c4a2e' : '#b9854b', '#3a2c17');
    }

    // Projectile.
    if (projectile) drawBody(projectile, '#e85b5b', '#7a2222');

    // HUD text (also mirrored into the aria-live region for screen readers).
    ctx.fillStyle = '#fff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(statusLine(), 12, 24);
    if (game.state === 'menu') {
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText('Press Start to play', 12, 52);
    } else if (game.state === 'gameover') {
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillText('Game over — press Restart', 12, 52);
    }

    ctx.restore();
  }

  // ---- audio helpers (defined after use is fine; hoisted by closure) ----
  function safePlay(howl) {
    if (!audioUnlocked) return;
    try { howl.play(); } catch {}
  }

  enter('menu');
  return { update, render };
}

// Build a tiny mono WAV tone as a data URI, wrapped in a Howl. Self-contained:
// no external audio files needed for the worked example.
function makeBeep(freq, seconds) {
  const rate = 8000;
  const n = Math.floor(rate * seconds);
  const bytesPerSample = 1; // 8-bit
  const dataLen = n * bytesPerSample;
  const buf = new Uint8Array(44 + dataLen);
  const dv = new DataView(buf.buffer);
  const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(off + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF'); dv.setUint32(4, 36 + dataLen, true); writeStr(8, 'WAVE');
  writeStr(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true);
  dv.setUint16(22, 1, true); dv.setUint32(24, rate, true); dv.setUint32(28, rate, true);
  dv.setUint16(32, 1, true); dv.setUint16(34, 8, true);
  writeStr(36, 'data'); dv.setUint32(40, dataLen, true);
  for (let i = 0; i < n; i++) {
    const env = 1 - i / n; // quick decay so it reads as a thwack
    const s = Math.sin((2 * Math.PI * freq * i) / rate) * env;
    dv.setUint8(44 + i, Math.round(128 + s * 100));
  }
  let bin = '';
  for (let i = 0; i < buf.length; i++) bin += String.fromCharCode(buf[i]);
  const uri = 'data:audio/wav;base64,' + btoa(bin);
  return new Howl({ src: [uri], format: ['wav'], volume: 0.4 });
}
