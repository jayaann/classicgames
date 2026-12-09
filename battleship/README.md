# Battleship

A classic fleet strategy game for one player against the computer. Two 10 by 10 oceans, five hidden ships per side, and alternating shots. The interface and artwork are original HTML and CSS. No installation, dependencies, backend, or build step is required. Open `index.html` in your browser.

## Deploy your fleet

Place these five ships on your ocean in order:

| Ship | Squares |
|---|---|
| Carrier | 5 |
| Battleship | 4 |
| Cruiser | 3 |
| Submarine | 3 |
| Destroyer | 2 |

Click a starting square to place a ship. Horizontal ships extend right; vertical ships extend down. The orientation button or R key changes direction. A preview shows valid placement on hover or keyboard focus. Ships may touch, but cannot overlap or extend outside the ocean.

Random fleet places all five ships for you. Undo removes the most recently placed ship. Start battle becomes available when all five are deployed. The computer's fleet is generated when the battle starts.

## Battle

Click a square in the enemy ocean to fire. Hits are marked with a cross; misses with a dot. A ship sinks when all its squares are hit. You and the computer alternate one shot each, even after a hit. Repeated shots do not consume your turn. The computer fires after a short delay.

Sink all five enemy ships to win. If all five of yours are sunk first, you lose. Remaining enemy ships are revealed at the end. New game cancels any pending computer shot and returns to a fresh setup.

The computer uses a checkerboard search, then targets neighbors of its hits. It never consults hidden ship positions when choosing a shot: its targeter receives only the outcomes of its own previous shots.

## Controls

- Mouse or touch: click/tap a square to place or fire.
- Orientation button or R: switch horizontal/vertical during setup.
- Arrow keys: move focus within each ocean.
- Enter or Space: place/fire at the focused square.
- Tab: move between controls and the two oceans.

On smaller screens the oceans stack vertically. Enemy waters move above your fleet once the battle begins. Fleet indicators show deployed/remaining ships, and the battle log keeps the last eight shots. There is no multiplayer, online leaderboard, or account requirement.

## Appearance

The original design uses rounded teal panels, mint controls, simple ocean grids, and a soft dark teal gradient background. There are no scanlines or theme picker. Game rules and controls are unchanged.

## Files and tests

`game.js` contains placement, randomized fleets, shots, turn rules, and the computer targeter. `app.js` connects them to the grids and controls. `style.css` provides the responsive ocean interface. `game.test.js` tests game rules.

With Node.js installed, run from this folder:

```powershell
node --test game.test.js
```

## itch.io

Upload `Battleship.zip` as an HTML game and select "This file will be played in the browser." It includes `index.html`, `style.css`, `game.js`, and `app.js` directly at the ZIP root. Use fullscreen launch, mobile support, and scrollbars. Portrait works well on mobile.
