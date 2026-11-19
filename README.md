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
