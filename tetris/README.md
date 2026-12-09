# Falling Blocks

An original browser-based falling-block puzzle in the classic Tetris style. No installation, dependencies, backend, or build step is needed. Open `index.html` to play.

## Play

Fit the seven different four-block shapes together. A completely filled horizontal row disappears. Clearing 10 lines raises the level and makes pieces fall faster. The game ends when a new piece cannot enter or a piece locks above the board.

- Left/Right arrows or A/D: move sideways. Hold to repeat.
- Up, W, or X: rotate clockwise. Z: rotate counterclockwise.
- Down or S: soft drop, one row at a time.
- Space: hard drop to the landing outline and lock immediately.
- P or Escape: pause/resume. Enter: start/resume when no button is focused.
- On mobile, use the buttons below the board. Hold Left, Right, or Down to repeat.

The next three pieces appear beside the board. Each bag contains all seven shapes in a shuffled order. Rotations try small horizontal nudges near walls; this is a simple rotation system, not a full competitive rotation ruleset. Landed pieces allow 450 milliseconds for adjustment, with at most 15 grounded movement/rotation resets per piece. Hard drop skips this delay.

## Your pace

| Pace | Initial time per row |
|---|---|
| Easy does it | 1,000 milliseconds |
| Classic (default) | 700 milliseconds |
| Fast fingers | 420 milliseconds |

Each level multiplies the initial interval by 0.85, down to a minimum of 90 milliseconds per row. Changing pace preserves the current board and score and applies to subsequent falls. Restart retains the selected pace.

## Scoring

| Lines cleared at once | Points, multiplied by current level |
|---|---|
| 1 | 100 |
| 2 | 300 |
| 3 | 500 |
| 4 | 800 |

Soft drop earns 1 point per row moved. Hard drop earns 2 points per row moved. Automatic falling earns no points. Best score is saved in this browser when local storage is available; it is not an online leaderboard.

## Files and tests

`game.js` contains board rules and scoring. `app.js` connects the rules to the canvas, input, and browser storage. `style.css` provides the responsive arcade layout. `game.test.js` tests the game rules.

From this folder, run with Node.js:

```powershell
node --test game.test.js
```

## itch.io

Upload `FallingBlocks.zip` as an HTML game and select "This file will be played in the browser." The ZIP contains `index.html`, `style.css`, `game.js`, and `app.js` directly at its root. Choose fullscreen launch, enable mobile support with portrait orientation, and enable scrollbars for smaller displays.
