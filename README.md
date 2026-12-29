# Classic Games

A collection of browser-based classic games. Each game lives in its own folder.

## Play on itch.io

Welcome to my little corner of classic gaming!

I create simple, nostalgic browser games inspired by the games we grew up playing. No downloads or installations, just pick a game and play.

- [Snake Classic](https://jayaann.itch.io/snake-classic): Eat, grow, and chase your best score. Just do not hit the walls or yourself.
- [Paddle Ball](https://jayaann.itch.io/padd): Keep the ball bouncing. Catch every return, because one miss ends the game.
- [Tetris](https://jayaann.itch.io/tetris): Rotate, stack, and clear lines. Keep the blocks from reaching the top.
- [Minesweeper](https://jayaann.itch.io/minesweeper): Uncover safe squares, flag hidden mines, and trust the numbers. One wrong click ends the game.
- [Battleship](https://jayaann.itch.io/battleship): Hide your fleet. Read the waters. Sink theirs first.
- [Star Squadron](https://jayaann.itch.io/star-squadron): Dodge the dive. Break the formation. Defend the stars.

Built for quick breaks and "just one more round."

Visit the complete collection at [jayaann.itch.io](https://jayaann.itch.io).

## Snake

Open `snake\index.html` in your browser to play. See [the Snake README](snake/README.md) for controls and a coding walkthrough.

The itch.io upload package is `snake\SnakeClassic.zip`.

Run the Snake tests from the repository root with Node.js:

```powershell
node --test snake\snake.test.js
```

## Paddle Ball

Open `paddle-ball\index.html` in your browser. Keep the ball bouncing with the bottom paddle. Move with Left/Right arrows, A/D, the mouse, touch, or the on-screen hold buttons. Each return earns a point; missing the ball ends the round. Space pauses or resumes, and Restart begins a fresh round.

Choose Easy does it, Classic (default), or Fast fingers from Your pace. The ball moves at 180, 260, or 360 pixels per second respectively. Changing pace applies immediately without restarting; the selected pace is retained when you restart. Catching near a paddle edge changes its bounce angle without changing the selected speed. Best scores are saved in the current browser when storage is available.

The itch.io upload package is `paddle-ball\PaddleBall.zip`. It contains the four runtime files with `index.html` at the ZIP root.

Run the Paddle Ball tests from the repository root:

```powershell
node --test paddle-ball\game.test.js
```

## Falling Blocks (Tetris-style)

Open `tetris\index.html` in your browser. Rotate and drop seven different shapes to fill rows, clear lines, and level up. Includes three paces, a landing outline, next-piece previews, saved best score, and keyboard/touch controls. See [the game README](tetris/README.md) for controls and scoring.

The itch.io upload package is `tetris\FallingBlocks.zip`.

Run the game tests from the repository root:

```powershell
node --test tetris\game.test.js
```

## Minesweeper

Open `minesweeper\index.html` in your browser. The classic grey desktop puzzle includes Beginner, Intermediate, and Expert boards, first-click-safe openings, flags, a timer, and numbered-square chording. Right-click to flag, or use Flag mode on touch screens. See [the game README](minesweeper/README.md) for rules and keyboard controls.

The itch.io upload package is `minesweeper\Minesweeper.zip`.

Run its tests from the repository root:

```powershell
node --test minesweeper\game.test.js
```

## Battleship

Open `battleship\index.html` in your browser. Deploy five ships manually or randomly, then take turns firing at a computer opponent's hidden fleet. Includes placement previews, hit/miss and sunk-ship tracking, a battle log, keyboard/touch controls, and responsive two-ocean grids. See [the game README](battleship/README.md) for rules.

The itch.io upload package is `battleship\Battleship.zip`.

Run its tests from the repository root:

```powershell
node --test battleship\game.test.js
```

## Star Squadron (Galaxian-inspired)

Open `galaxian\index.html` in your browser. Move, fire, and dodge diving raiders in a classic formation shooter with original pixel art. Includes escalating waves, three ships, pause/resume, saved best scores, and keyboard/touch controls. See [the game README](galaxian/README.md) for controls and scoring.

The itch.io upload package is `galaxian\StarSquadron.zip`.

```powershell
node --test galaxian\game.test.js
```

## Solitaire

Open `solitaire\index.html` for Klondike on green felt. Beginner mode starts with all column cards visible and one-card draws; Classic retains hidden cards and draw-one/draw-three options. Includes drag-and-drop or click/tap controls, keyboard play, undo, hints, timer, move counter, and auto finish. See [the game README](solitaire/README.md) for rules.

The itch.io upload package is `solitaire\Solitaire.zip`.

```powershell
node --test solitaire\game.test.js
```

## Sudoku

Open `sudoku\index.html` for a classic number puzzle with uniquely solvable generated boards, Easy/Medium/Hard levels, pencil notes, undo, hints, mistake checking, and a pauseable timer. Includes keyboard navigation and a touch number pad. See [the game README](sudoku/README.md) for rules.

The itch.io upload package is `sudoku\Sudoku.zip`.

```powershell
node --test sudoku\game.test.js
```
