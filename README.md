# Neon Breakout

A neon brick-breaker game built with **vanilla JavaScript** and the **HTML canvas**. No libraries, no build step: open `index.html` and play.

**Play it live:** enable GitHub Pages for this repo (Settings → Pages → Deploy from branch → `main` / root).

## Features

- 5 hand-made levels that loop with tougher bricks
- Bricks that take 1, 2 or 3 hits, plus unbreakable steel blocks
- Power-ups: **W**ide paddle, **M**ulti-ball, **S**low ball and an extra life (**+**)
- Paddle angle control: hit the ball with the edge to send it wider
- Particles, screen shake and neon glow
- Sound effects generated with the Web Audio API (no audio files) and a mute button
- High score saved in the browser
- Keyboard, mouse and touch controls; pauses automatically when you switch tabs
- Unit-tested collision and level logic

## Controls

| Action | Keys |
|--------|------|
| Move   | ← → (or A / D), mouse, or drag on touch screens |
| Launch | Space, click or tap |
| Pause  | P |

## Run locally

```bash
# any static server works, for example:
npx serve .
```

Then open the URL it prints. (Opening `index.html` directly also works in most browsers, but ES modules are happiest behind a server.)

## Tests

```bash
npm test
```

Uses Node's built-in test runner, so there's nothing to install.

## How it works

```
src/
├── main.js     game loop, input, state, drawing
├── physics.js  circle-vs-rectangle collisions, paddle bounce angle (pure functions)
├── levels.js   levels drawn as text maps, turned into brick objects
└── audio.js    tiny Web Audio synth for sound effects
test/
└── game.test.js
```

- **Fixed time step with a cap**: the loop uses the real frame time but caps it, so a lag spike can't make the ball tunnel through bricks.
- **Sub-stepping**: each frame the ball moves in small steps of about 4 px and checks collisions at every step.
- **Levels as text**: each level is an array of strings (`1`-`3` for brick strength, `#` for steel, `.` for empty), which makes new levels quick to design:

```js
[
  '....33....',
  '...2112...',
  '..211112..',
  '.21111112.',
  '..#....#..',
]
```

## License

MIT
