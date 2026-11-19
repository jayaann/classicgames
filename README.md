# Snake: Pocket Arcade

A Nokia-style Snake game built with HTML, CSS, and JavaScript. No game engine, backend, dependencies, or build step is required.

## Play

Open `index.html` in your browser.

- Use the arrow keys, WASD, or number keys 2/4/6/8 to move.
- On mobile, use the directional buttons or swipe on the playing field.
- Press Space to start, pause, or resume. Escape pauses a running game.
- Use Restart to begin a new round.
- Choose Easy does it, Classic, or Fast fingers to set your pace.

Eat food to grow and earn 10 points. Avoid the walls and your own body. Filling the entire board wins the game.

## Files

| File | Purpose |
|---|---|
| `index.html` | Creates the screen, buttons, score display, and drawing canvas |
| `style.css` | Gives the game its retro Nokia-style appearance and responsive layout |
| `snake.js` | Handles movement, food, growth, scoring, and collisions |
| `app.js` | Connects the game logic to controls, drawing, and timers |
| `snake.test.js` | Tests the game rules using Node.js |

## How the code works

### 1. The snake is a list of positions

The board is a 20 by 20 grid. Each snake segment has an `x` and `y` coordinate:

```js
this.snake = [
  { x: 10, y: 10 }, // Head
  { x: 9, y: 10 },
  { x: 8, y: 10 }   // Tail
];
```

The first item is always the head. Moving right increases `x`; moving down increases `y`. Coordinates range from 0 to 19.

`reset()` restores the initial three-segment snake, rightward direction, empty turn queue, zero score, and ready state. It also places food.

### 2. Movement adds a head and removes the tail

Each call to `tick()` advances a running game one step. The game takes the next queued turn, if one exists, and calculates the next head position:

```js
const head = {
  x: this.snake[0].x + delta.x,
  y: this.snake[0].y + delta.y
};
```

After checking for collisions, it adds that head to the front:

```js
this.snake.unshift(head);
```

If no food was eaten, it removes the last segment:

```js
this.snake.pop();
```

Adding at the front and removing at the back makes the snake appear to move while keeping its length unchanged.

### 3. Eating food makes the snake grow

The code checks whether the new head reaches the food:

```js
const eating = this.food &&
  head.x === this.food.x &&
  head.y === this.food.y;
```

When it eats:

```js
this.score += 10;
this.placeFood();
```

The tail is not removed, so the snake becomes one segment longer.

`placeFood()` builds a set of occupied positions, collects the remaining free cells, and randomly selects one. This prevents food from appearing inside the snake. If there are no free cells after eating, the game sets its status to `"won"`.

### 4. Collisions end the game

Before moving, the code checks whether the new head would leave the board or hit the snake's body. If either happens:

```js
this.status = "over";
```

Moving into the tail's current cell is allowed when the tail will move away during that same step. For that reason, a non-eating move excludes the last segment from the body collision check.

### 5. Controls change direction

Keyboard presses, directional buttons, and swipes all eventually call:

```js
game.turn(direction);
```

The game rejects immediate reversals, such as going directly from right to left. It queues up to two turns so quick inputs happen in order. New inputs are checked against the last queued direction, or the current direction if the queue is empty.

Turning is disabled while paused, after game over, or after winning.

### 6. A timer drives the game

In `app.js`, `schedule()` uses `setTimeout()` to repeat this sequence:

```text
Wait -> move snake -> update best score -> draw -> repeat
```

The initial delays are:

| Pace | Delay per move |
|---|---|
| Easy does it | 280 milliseconds |
| Classic | 220 milliseconds |
| Fast fingers | 160 milliseconds |

Every 50 points reduces the delay by 4 milliseconds, with a minimum delay of 120 milliseconds. The displayed level also increases every 50 points.

Pausing clears the timer without resetting the snake. Resuming starts the timer again. Switching away from the tab or window automatically pauses a running game.

### 7. The canvas displays the result

The HTML contains a 400 by 400 pixel canvas. With a 20 by 20 board, each grid cell occupies 20 by 20 canvas pixels before display scaling.

`draw()` clears the canvas, then draws the grid, snake, and food using rectangles:

```js
context.fillRect(x, y, width, height);
```

It also updates the score, best score, and level text. CSS scales the canvas and arranges the surrounding phone-style interface for different screen sizes.

The game logic is separate from drawing: `snake.js` determines what happens, while `app.js` determines how it appears and responds to browser input.

### 8. Best scores are saved locally

The best score is stored with:

```js
localStorage.setItem("pocket-snake-best", String(best));
```

It belongs to the current browser and site, not a shared online leaderboard. If storage is unavailable, the game shows a notice and continues tracking the best score for the current page session.

## Tests

With Node.js installed, run this command from the game folder:

```powershell
node --test snake.test.js
```

The tests cover initialization, movement, reversal prevention, queued turns, food and growth, wall and body collisions, moving into a vacating tail, pause/reset behavior, and filling the board.

## Sharing the game

Distribute `index.html`, `style.css`, `snake.js`, and `app.js` together. Players can extract those files from a ZIP and open `index.html` in their browser. This is a browser game, not a Windows installer or Android app.
