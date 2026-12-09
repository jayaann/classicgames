# Minesweeper

A browser-based recreation of the classic desktop mine-clearing puzzle, with an original HTML/CSS interface inspired by the grey, beveled Windows look. No external assets, downloads, dependencies, or build step are needed. Open `index.html` in your browser.

## Rules and controls

Reveal every non-mine square to win. A number tells you how many of the eight surrounding squares contain mines. Empty areas open automatically. Hitting a mine ends the game.

- Click a covered square to reveal it.
- Right-click a covered square to place or remove a flag.
- Click a revealed number to open its unflagged neighbors when the surrounding flag count matches the number. Incorrect flags can still cause an explosion.
- On touch screens, tap to reveal; turn on Flag mode to place/remove flags instead.
- Use arrow keys to navigate, Enter/Space to activate a square, and F to toggle its flag. Flag mode also applies to Enter/Space.
- Click the smiley to reset. Changing difficulty starts a new board.
- Click Help to view the in-game instructions.

The first revealed square and all its immediate neighbors are guaranteed mine-free. Mines are placed only on that first reveal. Flags placed beforehand do not start the timer. No guessing-free guarantee is made for the rest of the board.

## Difficulty

| Difficulty | Columns x rows | Mines |
|---|---|---|
| Beginner | 9 x 9 | 10 |
| Intermediate | 16 x 16 | 40 |
| Expert | 30 x 16 | 99 |

The mine counter displays mines minus flags, so it can be negative. Flagging every mine is not required: revealing all safe squares wins and automatically flags the remaining mines.

The timer starts on your first reveal, counts whole seconds, and stops on a win or loss. The display caps at 999 seconds. There is no pause feature; elapsed time includes time spent in another tab.

Larger minefields scroll horizontally on narrow screens. Scroll the board sideways, or navigate with arrow keys to bring the focused square into view.

## Files and tests

`game.js` contains board generation, flags, flood opening, chording, win/loss rules, and the clock. `app.js` connects those rules to the buttons, counters, and controls. `style.css` provides the retro desktop appearance. `game.test.js` tests the game rules.

Run the tests with Node.js from this folder:

```powershell
node --test game.test.js
```

## itch.io upload

Upload `Minesweeper.zip` as an HTML game and select "This file will be played in the browser." The ZIP contains `index.html`, `style.css`, `game.js`, and `app.js` directly at the root. Enable mobile support, fullscreen launch, and scrollbars. Beginner works well in portrait; larger boards can also be played in landscape.
