# Solitaire

Classic Klondike for the browser, with green felt, original CSS card faces and patterned blue backs, a beveled desktop frame, and a winning card animation. Open `index.html` directly. No dependencies, backend, installation, or build step are required.

## Rules and controls

Build the four foundations from Ace through King by suit. Build the seven tableau columns downward in alternating colors. Move a single face-up card or a valid face-up sequence. Only a King or a sequence beginning with a King can fill an empty column. Exposing a face-down card turns it over automatically. Foundation cards can move back to the tableau when legal.

**Beginner (default):** all 28 column cards start face up and the stock draws one card at a time. This removes hidden-card guesswork; it does not let you move arbitrary stacks. Only a bottom card or a valid downward, alternating-color sequence can move.

**Classic:** the original face-down Klondike deal, with a choice of Draw one or Draw three. Only the top waste card is playable in either difficulty. Recycle the waste by clicking the empty stock; passes are unlimited. Changing difficulty or draw mode starts a fresh deal, with confirmation if a game is underway. Random deals in either difficulty are not guaranteed solvable.

- Click/tap a card, then its destination, or drag and drop cards and sequences.
- Double-click a card to move it to its foundation when legal.
- Keyboard: Tab to navigate; Enter/Space to select a card or activate a pile; Escape to cancel selection or dismiss the new-game dialog.
- Undo reverses moves, automatic flips, stock draws, and waste recycling. There is no undo limit. It restores the move count but not elapsed time.
- Hint highlights a legal move, preferring moves that reveal hidden cards. It is not a solver and does not guarantee progress or a win. If no direct move is found, it may suggest drawing or recycling.
- Auto finish is enabled only with empty stock and waste, all remaining cards face up, and a complete sequence of legal foundation moves available. This avoids starting an auto finish that would get blocked in an unordered Beginner column. It sends one legal card at a time to the foundations. Each step is undoable.
- Restart deal restores the same shuffled cards; New game shuffles a new deck.

The timer starts with the first successful move or stock action and stops at victory. It includes time away from the tab. Games are not persisted across reloads. No sound, accounts, or online leaderboard. Reduced-motion preferences disable the winning animation.

## Implementation and tests

`game.js` holds the rules, deck, history, and hints. `app.js` renders cards and handles pointer/keyboard controls and the timer. `style.css` provides the responsive desktop look and original card artwork. `game.test.js` tests game behavior.

```powershell
node --test game.test.js
```

## itch.io

Upload `Solitaire.zip` as an HTML game and select "This file will be played in the browser." Its four runtime files are directly at the archive root. Enable fullscreen launch, mobile-friendly support, landscape orientation for more readable cards, and scrollbars. Portrait also works, with smaller cards and vertically scrolling long columns.
