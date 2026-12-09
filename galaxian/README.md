# Star Squadron

A Galaxian-inspired fixed-screen arcade shooter with original pixel art. Move your ship beneath a drifting enemy formation, dodge swooping raiders and aimed shots, and clear increasingly aggressive waves. No dependencies, downloads, backend, or build step are needed. Open `index.html` to play.

## Controls

- Left/Right arrows or A/D: move.
- Hold Space: fire, with up to three player shots on screen.
- P or Escape: pause/resume. The game also pauses when the window loses focus or the tab is hidden.
- On phones: hold the left/right button and Fire together.
- New game: restart immediately with three ships and zero points.

Three ships per mission. After a hit, the replacement flashes and has 2.4 seconds of protection. Gold leaders earn 80 points, pink raiders 50, and blue scouts 30. Diving enemies are worth double. Surviving divers return to formation instead of disappearing. Clear all 32 enemies for the next wave. Movement speeds and simultaneous attackers are capped as waves increase. Best score is saved locally when browser storage is available; a visible note appears when it is not.

This is an original homage, not a reproduction of Namco's artwork, sound, or code. It has no audio, multiplayer, accounts, or online leaderboard.

## Files and tests

`game.js` is the renderer-independent model. `app.js` handles canvas rendering, controls, and local score storage. `style.css` provides the responsive arcade layout. Run tests with:

```powershell
node --test game.test.js
```

## itch.io

Upload `StarSquadron.zip` as an HTML game and select "This file will be played in the browser." Its four runtime files are directly at the ZIP root. Enable mobile-friendly support, portrait orientation, fullscreen launch, and scrollbars. Both keyboard and touch controls work offline too.
