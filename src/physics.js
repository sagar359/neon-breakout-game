// Pure geometry helpers: no DOM, so they can be unit tested.

export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));

/**
 * Circle vs axis-aligned rectangle.
 * Returns null, or which side was hit ('x' | 'y') plus how far the circle overlaps.
 */
export function circleRect(ball, rect) {
  const nx = clamp(ball.x, rect.x, rect.x + rect.w);
  const ny = clamp(ball.y, rect.y, rect.y + rect.h);
  const dx = ball.x - nx;
  const dy = ball.y - ny;
  if (dx * dx + dy * dy > ball.r * ball.r) return null;

  // Decide the bounce axis from where the ball came in relative to the box centre.
  const ox = rect.w / 2 + ball.r - Math.abs(ball.x - (rect.x + rect.w / 2));
  const oy = rect.h / 2 + ball.r - Math.abs(ball.y - (rect.y + rect.h / 2));
  return ox < oy ? { axis: 'x', depth: ox } : { axis: 'y', depth: oy };
}

/**
 * Bounce angle off the paddle: hitting the edges sends the ball out wider,
 * the middle sends it nearly straight up. Keeps the speed the same.
 */
export function paddleBounce(ball, paddle, maxAngle = (Math.PI * 65) / 180) {
  const speed = Math.hypot(ball.vx, ball.vy);
  const offset = clamp((ball.x - (paddle.x + paddle.w / 2)) / (paddle.w / 2), -1, 1);
  const angle = offset * maxAngle;
  return { vx: speed * Math.sin(angle), vy: -Math.abs(speed * Math.cos(angle)) };
}

/** Keep the ball from going almost horizontal, which makes games drag on. */
export function minVertical(vx, vy, ratio = 0.3) {
  const speed = Math.hypot(vx, vy);
  if (Math.abs(vy) >= speed * ratio) return { vx, vy };
  const ny = Math.sign(vy || -1) * speed * ratio;
  const nx = Math.sign(vx || 1) * Math.sqrt(speed * speed - ny * ny);
  return { vx: nx, vy: ny };
}
