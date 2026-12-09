# Classic Games

A collection of browser-based classic games. Each game lives in its own folder.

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
