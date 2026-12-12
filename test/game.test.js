// Run with: npm test   (uses Node's built-in test runner, no dependencies)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { circleRect, paddleBounce, minVertical } from '../src/physics.js';
import { buildLevel, isCleared, LEVELS, COLS } from '../src/levels.js';

test('circleRect detects overlap and misses', () => {
  const rect = { x: 100, y: 100, w: 50, h: 20 };
  assert.equal(circleRect({ x: 10, y: 10, r: 5 }, rect), null);
  const hitTop = circleRect({ x: 125, y: 96, r: 5 }, rect);
  assert.equal(hitTop.axis, 'y');
  const hitSide = circleRect({ x: 96, y: 110, r: 5 }, rect);
  assert.equal(hitSide.axis, 'x');
});

test('paddleBounce always goes up and keeps speed', () => {
  const paddle = { x: 100, w: 100 };
  for (const x of [100, 130, 150, 170, 200]) {
    const out = paddleBounce({ x, vx: 120, vy: 300 }, paddle);
    assert.ok(out.vy < 0, 'ball should travel upwards');
    assert.ok(Math.abs(Math.hypot(out.vx, out.vy) - Math.hypot(120, 300)) < 1e-9);
  }
  // Hitting the left edge sends it left, the right edge sends it right.
  assert.ok(paddleBounce({ x: 101, vx: 0, vy: 300 }, paddle).vx < 0);
  assert.ok(paddleBounce({ x: 199, vx: 0, vy: 300 }, paddle).vx > 0);
});

test('minVertical stops near-horizontal balls', () => {
  const { vx, vy } = minVertical(400, 5);
  assert.ok(Math.abs(vy) >= Math.hypot(400, 5) * 0.3 - 1e-9);
  assert.ok(Math.abs(Math.hypot(vx, vy) - Math.hypot(400, 5)) < 1e-9);
});

test('every level map is the right width', () => {
  for (const level of LEVELS) for (const row of level) assert.equal(row.length, COLS);
});

test('buildLevel creates bricks and isCleared ignores unbreakable ones', () => {
  const bricks = buildLevel(2, 800);
  assert.ok(bricks.length > 0);
  assert.ok(bricks.every((b) => b.x >= 0 && b.x + b.w <= 800));
  assert.equal(isCleared(bricks), false);
  for (const b of bricks) if (!b.solid) b.hp = 0;
  assert.equal(isCleared(bricks), true);
});

test('levels loop with tougher bricks', () => {
  const first = buildLevel(0, 800).filter((b) => !b.solid);
  const looped = buildLevel(LEVELS.length, 800).filter((b) => !b.solid);
  assert.ok(looped.reduce((s, b) => s + b.hp, 0) > first.reduce((s, b) => s + b.hp, 0));
});
