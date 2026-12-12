import { buildLevel, isCleared } from './levels.js';
import { circleRect, paddleBounce, minVertical, clamp } from './physics.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;

const $ = (id) => document.getElementById(id);
const ui = { score: $('score'), level: $('level'), lives: $('lives'), best: $('best'), overlay: $('overlay'), message: $('message'), play: $('play'), mute: $('mute') };

const BALL_SPEED = 390; // pixels per second
const POWERS = {
  wide: { label: 'W', color: '#38f9d7' },
  multi: { label: 'M', color: '#ff5ec8' },
  slow: { label: 'S', color: '#ffd23f' },
  life: { label: '+', color: '#7cff6b' },
};

const store = {
  get best() {
    try { return Number(localStorage.getItem('neon-breakout.best')) || 0; } catch { return 0; }
  },
  set best(v) {
    try { localStorage.setItem('neon-breakout.best', String(v)); } catch { /* storage blocked */ }
  },
};

let state;

function newGame() {
  state = {
    mode: 'ready', // ready | playing | paused | over | won-level
    score: 0,
    lives: 3,
    level: 0,
    bricks: [],
    balls: [],
    drops: [],
    particles: [],
    paddle: { x: W / 2 - 60, y: H - 40, w: 120, h: 14, baseW: 120, wideUntil: 0 },
    slowUntil: 0,
    shake: 0,
    time: 0,
  };
  loadLevel(0);
}

function loadLevel(i) {
  state.level = i;
  state.bricks = buildLevel(i, W);
  state.drops = [];
  resetBall();
  updateHud();
}

function resetBall() {
  const p = state.paddle;
  state.balls = [{ x: p.x + p.w / 2, y: p.y - 9, r: 8, vx: 0, vy: 0, stuck: true }];
}

function launch() {
  for (const b of state.balls) {
    if (!b.stuck) continue;
    b.stuck = false;
    const angle = (Math.random() * 0.6 - 0.3);
    const speed = BALL_SPEED * (1 + state.level * 0.06);
    b.vx = speed * Math.sin(angle);
    b.vy = -speed * Math.cos(angle);
  }
}

function updateHud() {
  ui.score.textContent = state.score;
  ui.level.textContent = state.level + 1;
  ui.lives.textContent = state.lives;
  ui.best.textContent = Math.max(store.best, state.score);
}

function showOverlay(message, button) {
  ui.message.textContent = message;
  ui.play.textContent = button;
  ui.overlay.hidden = false;
  ui.play.focus();
}

// ---------- Input ----------
const keys = new Set();
let pointerX = null;

addEventListener('keydown', (e) => {
  if (['ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  keys.add(e.key);
  if (e.key === ' ' && state.mode === 'playing') launch();
  if (e.key.toLowerCase() === 'p') togglePause();
});
addEventListener('keyup', (e) => keys.delete(e.key));

function toCanvasX(clientX) {
  const r = canvas.getBoundingClientRect();
  return ((clientX - r.left) / r.width) * W;
}
canvas.addEventListener('pointermove', (e) => (pointerX = toCanvasX(e.clientX)));
canvas.addEventListener('pointerdown', (e) => {
  pointerX = toCanvasX(e.clientX);
  if (state.mode === 'playing') launch();
});

ui.play.addEventListener('click', () => {
  if (state.mode === 'over') newGame();
  if (state.mode === 'won-level') loadLevel(state.level + 1);
  state.mode = 'playing';
  ui.overlay.hidden = true;
  canvas.focus?.();
});
ui.mute.addEventListener('click', () => {
  setMuted(!isMuted());
  ui.mute.textContent = isMuted() ? '🔇' : '🔊';
});
document.addEventListener('visibilitychange', () => document.hidden && state.mode === 'playing' && togglePause());

function togglePause() {
  if (state.mode === 'playing') {
    state.mode = 'paused';
    showOverlay('Paused', 'Resume');
  } else if (state.mode === 'paused') {
    state.mode = 'playing';
    ui.overlay.hidden = true;
  }
}

// ---------- Game logic ----------
function burst(x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const s = 60 + Math.random() * 220;
    state.particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.6 + Math.random() * 0.4, color });
  }
}

function maybeDrop(brick) {
  if (Math.random() > 0.16) return;
  const kinds = Object.keys(POWERS);
  const kind = kinds[Math.floor(Math.random() * kinds.length)];
  state.drops.push({ x: brick.x + brick.w / 2, y: brick.y + brick.h / 2, vy: 150, kind });
}

function applyPower(kind) {
  sfx.power();
  const p = state.paddle;
  if (kind === 'wide') {
    p.wideUntil = state.time + 12;
  } else if (kind === 'slow') {
    state.slowUntil = state.time + 8;
  } else if (kind === 'life') {
    state.lives = Math.min(5, state.lives + 1);
  } else if (kind === 'multi') {
    const extra = [];
    for (const b of state.balls.filter((x) => !x.stuck).slice(0, 3)) {
      for (const turn of [-0.35, 0.35]) {
        const cos = Math.cos(turn), sin = Math.sin(turn);
        extra.push({ ...b, vx: b.vx * cos - b.vy * sin, vy: b.vx * sin + b.vy * cos });
      }
    }
    state.balls.push(...extra);
  }
  updateHud();
}

function update(dt) {
  state.time += dt;
  const p = state.paddle;

  // Paddle size and movement
  const targetW = state.time < p.wideUntil ? p.baseW * 1.6 : p.baseW;
  const centre = p.x + p.w / 2;
  p.w += (targetW - p.w) * Math.min(1, dt * 10);
  p.x = centre - p.w / 2;

  const speed = 620;
  if (keys.has('ArrowLeft') || keys.has('a')) { p.x -= speed * dt; pointerX = null; }
  if (keys.has('ArrowRight') || keys.has('d')) { p.x += speed * dt; pointerX = null; }
  if (pointerX !== null) p.x += (pointerX - p.w / 2 - p.x) * Math.min(1, dt * 18);
  p.x = clamp(p.x, 0, W - p.w);

  const slow = state.time < state.slowUntil ? 0.65 : 1;

  for (const b of state.balls) {
    if (b.stuck) {
      b.x = p.x + p.w / 2;
      b.y = p.y - b.r - 1;
      continue;
    }
    // Move in small steps so fast balls can't skip through bricks.
    const steps = Math.ceil((Math.hypot(b.vx, b.vy) * dt * slow) / 4);
    for (let s = 0; s < steps; s++) {
      b.x += (b.vx * dt * slow) / steps;
      b.y += (b.vy * dt * slow) / steps;
      step(b);
      if (b.dead) break;
    }
  }

  const before = state.balls.length;
  state.balls = state.balls.filter((b) => !b.dead);
  if (before && state.balls.length === 0) loseLife();

  // Power-up drops
  for (const d of state.drops) {
    d.y += d.vy * dt;
    if (d.y > p.y - 8 && d.y < p.y + p.h + 8 && d.x > p.x - 10 && d.x < p.x + p.w + 10) {
      d.taken = true;
      applyPower(d.kind);
    }
  }
  state.drops = state.drops.filter((d) => !d.taken && d.y < H + 20);

  // Particles
  for (const q of state.particles) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy += 300 * dt;
    q.life -= dt;
  }
  state.particles = state.particles.filter((q) => q.life > 0);
  state.shake = Math.max(0, state.shake - dt * 30);

  if (isCleared(state.bricks)) {
    sfx.level();
    state.score += 250 + state.lives * 50;
    state.mode = 'won-level';
    updateHud();
    showOverlay(`Level ${state.level + 1} cleared! +${250 + state.lives * 50} bonus`, 'Next level');
  }
}

function step(b) {
  const p = state.paddle;
  // Walls
  if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); sfx.wall(); }
  if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); sfx.wall(); }
  if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy); sfx.wall(); }
  if (b.y > H + b.r) { b.dead = true; return; }

  // Paddle
  if (b.vy > 0 && circleRect(b, p)) {
    Object.assign(b, paddleBounce(b, p));
    b.y = p.y - b.r - 0.5;
    sfx.paddle();
  }

  // Bricks
  for (const br of state.bricks) {
    if (br.hp <= 0) continue;
    const hit = circleRect(b, br);
    if (!hit) continue;
    if (hit.axis === 'x') {
      b.vx = b.x < br.x + br.w / 2 ? -Math.abs(b.vx) : Math.abs(b.vx);
    } else {
      b.vy = b.y < br.y + br.h / 2 ? -Math.abs(b.vy) : Math.abs(b.vy);
    }
    Object.assign(b, minVertical(b.vx, b.vy));

    if (br.solid) {
      sfx.steel();
    } else {
      br.hp -= 1;
      sfx.brick(br.hp);
      state.score += 10;
      if (br.hp <= 0) {
        state.score += 20 * br.maxHp;
        burst(br.x + br.w / 2, br.y + br.h / 2, br.color);
        state.shake = 4;
        maybeDrop(br);
      }
      updateHud();
    }
    break; // one brick per sub-step
  }
}

function loseLife() {
  sfx.lose();
  state.lives -= 1;
  state.shake = 10;
  state.drops = [];
  state.paddle.wideUntil = 0;
  state.slowUntil = 0;
  if (state.lives <= 0) {
    state.mode = 'over';
    const isBest = state.score > store.best;
    if (isBest) store.best = state.score;
    updateHud();
    showOverlay(isBest ? `New high score: ${state.score}!` : `Game over. Score: ${state.score}`, 'Play again');
  } else {
    resetBall();
    updateHud();
  }
}

// ---------- Drawing ----------
function glow(color, blur) {
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
}

function roundRect(x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function draw() {
  ctx.save();
  if (state.shake) ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  ctx.clearRect(-20, -20, W + 40, H + 40);

  // Background grid
  ctx.strokeStyle = 'rgba(120, 100, 255, 0.07)';
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y <= H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

  // Bricks
  for (const br of state.bricks) {
    if (br.hp <= 0) continue;
    const color = br.solid ? br.color : ({ 1: '#38f9d7', 2: '#a37bff', 3: '#ff5ec8' })[Math.min(3, br.hp)];
    glow(color, br.solid ? 0 : 14);
    ctx.fillStyle = color;
    ctx.globalAlpha = br.solid ? 0.9 : 0.85;
    roundRect(br.x, br.y, br.w, br.h, 5);
    ctx.fill();
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    roundRect(br.x + 3, br.y + 3, br.w - 6, 4, 2);
    ctx.fill();
  }

  // Drops
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const d of state.drops) {
    const pw = POWERS[d.kind];
    glow(pw.color, 16);
    ctx.fillStyle = pw.color;
    roundRect(d.x - 14, d.y - 10, 28, 20, 6);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#05040c';
    ctx.fillText(pw.label, d.x, d.y + 1);
  }

  // Paddle
  const p = state.paddle;
  const grad = ctx.createLinearGradient(p.x, 0, p.x + p.w, 0);
  grad.addColorStop(0, '#38f9d7');
  grad.addColorStop(1, '#ff5ec8');
  glow('#ff5ec8', 22);
  ctx.fillStyle = grad;
  roundRect(p.x, p.y, p.w, p.h, 7);
  ctx.fill();

  // Balls
  glow('#ffffff', 18);
  ctx.fillStyle = state.time < state.slowUntil ? '#ffd23f' : '#ffffff';
  for (const b of state.balls) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.shadowBlur = 0;

  // Particles
  for (const q of state.particles) {
    ctx.globalAlpha = Math.max(0, q.life);
    ctx.fillStyle = q.color;
    ctx.fillRect(q.x - 2, q.y - 2, 4, 4);
  }
  ctx.globalAlpha = 1;

  if (state.mode === 'playing' && state.balls.some((b) => b.stuck)) {
    ctx.fillStyle = 'rgba(238, 238, 255, 0.7)';
    ctx.font = '600 16px system-ui, sans-serif';
    ctx.fillText('Press Space or tap to launch', W / 2, H / 2 + 60);
  }
  ctx.restore();
}

// ---------- Main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000); // cap so a lag spike can't teleport the ball
  last = now;
  if (state.mode === 'playing') update(dt);
  draw();
  requestAnimationFrame(frame);
}

newGame();
ui.best.textContent = store.best;
requestAnimationFrame(frame);
