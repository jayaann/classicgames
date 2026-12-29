# Sudoku

A quiet, classic 9 by 9 number puzzle for Pocket Arcade. Every generated puzzle is checked to have exactly one solution. Open `index.html` directly in a browser. No backend, installation, dependencies, fonts, or build step are needed.

## Play

Fill each row, column, and 3 by 3 box with 1 through 9 without repeats. Printed clue numbers are fixed. Easy is the default, targeting 45 clues; Medium targets 36; Hard targets 29. Removal stops early if further removal would lose uniqueness, so some puzzles can have more clues. These are clue-count levels, not a human-solving-technique rating. A unique solution does not guarantee that only beginner techniques are needed.

- Click/tap a square and a keypad number, or type 1 through 9.
- Arrow keys move within the board; Home/End move to the first/last column in a row.
- N toggles pencil notes. Entering a number clears its own notes and removes the matching note from peers. Only a blank editable square can contain notes.
- Backspace, Delete, 0, or Erase clears the selected editable square.
- Repeated numbers are highlighted immediately. Check compares entries with the unique solution and highlights mistakes without filling answers.
- Hint fills the selected square if it needs correction; otherwise it fills the next unfinished square. Hint use is counted. No scoring penalty or mistake limit.
- Undo restores the previous values, notes, and hint count, not elapsed time. It can undo the final winning entry.
- P, Escape, or Pause hides the board and freezes the clock. Leaving the window or tab pauses an active puzzle. Resume continues from the same state.
- Restart clears entries and timer but retains the puzzle. New puzzle and difficulty changes ask before replacing a game with recorded edits.

The timer starts with the first edit or hint and stops on completion. Pauses are excluded. Progress is not saved across reloads. No sound, accounts, or online leaderboard.

## Implementation and tests

`game.js` creates randomized valid solution grids and removes clues only when a bounded-count backtracking solver finds exactly one solution. It also implements notes, input checks, conflicts, hints, history, and a clock with pause/resume. `app.js` provides a keyboard-accessible DOM grid and a touch number pad. `style.css` provides the responsive paper-and-pencil presentation.

```powershell
node --test game.test.js
```

## itch.io

Upload `Sudoku.zip` as an HTML game and select "This file will be played in the browser." Its four runtime files are directly at the archive root. Enable mobile-friendly support, portrait orientation, fullscreen launch, and scrollbars. Covers and tests are not included in the runtime package.
