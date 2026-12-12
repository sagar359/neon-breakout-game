// Levels are drawn as text. Each character is one brick:
//   1-3  brick that takes that many hits     #  unbreakable     .  empty
export const LEVELS = [
  [
    '..........',
    '1111111111',
    '1111111111',
    '2222222222',
    '1111111111',
  ],
  [
    '2.2.2.2.2.',
    '.1.1.1.1.1',
    '2.2.2.2.2.',
    '.1.1.1.1.1',
    '3333333333',
  ],
  [
    '....33....',
    '...2112...',
    '..211112..',
    '.21111112.',
    '..#....#..',
  ],
  [
    '3#3#3#3#3#',
    '2222222222',
    '1111111111',
    '1.1.11.1.1',
    '2222222222',
  ],
  [
    '#33333333#',
    '#2222222.#',
    '#1111111.#',
    '#.......2#',
    '##########',
  ],
];

export const COLS = 10;
export const PALETTE = { 1: '#38f9d7', 2: '#a37bff', 3: '#ff5ec8', '#': '#5b5878' };

/**
 * Turn a level map into brick objects positioned inside the play area.
 * Levels repeat with tougher bricks once the list runs out.
 */
export function buildLevel(index, width, { top = 70, gap = 6, side = 30, height = 24 } = {}) {
  const map = LEVELS[index % LEVELS.length];
  const loop = Math.floor(index / LEVELS.length);
  const w = (width - side * 2 - gap * (COLS - 1)) / COLS;
  const bricks = [];

  map.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      if (ch === '.') return;
      const solid = ch === '#';
      const hp = solid ? Infinity : Math.min(3, Number(ch) + loop);
      bricks.push({
        x: side + c * (w + gap),
        y: top + r * (height + gap),
        w,
        h: height,
        hp,
        maxHp: hp,
        solid,
        color: PALETTE[solid ? '#' : Math.min(3, hp)],
      });
    });
  });
  return bricks;
}

/** A level is cleared when only unbreakable bricks are left. */
export const isCleared = (bricks) => bricks.every((b) => b.solid || b.hp <= 0);
