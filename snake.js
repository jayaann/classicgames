(function (root) {
  "use strict";
  const directions = {
    up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
  };

  class SnakeGame {
    constructor(size = 20, random = Math.random) {
      if (!Number.isInteger(size) || size < 6) throw new RangeError("Board size must be an integer of at least 6.");
      this.size = size;
      this.random = random;
      this.reset();
    }

    reset() {
      const mid = Math.floor(this.size / 2);
      this.snake = [{ x: mid, y: mid }, { x: mid - 1, y: mid }, { x: mid - 2, y: mid }];
      this.direction = "right";
      this.turns = [];
      this.score = 0;
      this.status = "ready";
      this.placeFood();
    }

    placeFood() {
      const occupied = new Set(this.snake.map(({ x, y }) => `${x},${y}`));
      const free = [];
      for (let y = 0; y < this.size; y++) {
        for (let x = 0; x < this.size; x++) {
          if (!occupied.has(`${x},${y}`)) free.push({ x, y });
        }
      }
      this.food = free.length ? free[Math.floor(this.random() * free.length)] : null;
    }

    turn(direction) {
      if (!directions[direction] || this.turns.length >= 2 || ["over", "won", "paused"].includes(this.status)) return;
      const previous = directions[this.turns.at(-1) || this.direction];
      const next = directions[direction];
      if (previous.x + next.x === 0 && previous.y + next.y === 0) return;
      if (previous.x === next.x && previous.y === next.y) return;
      this.turns.push(direction);
    }

    tick() {
      if (this.status !== "running") return;
      this.direction = this.turns.shift() || this.direction;
      const delta = directions[this.direction];
      const head = { x: this.snake[0].x + delta.x, y: this.snake[0].y + delta.y };
      const eating = this.food && head.x === this.food.x && head.y === this.food.y;
      const body = eating ? this.snake : this.snake.slice(0, -1);
      if (head.x < 0 || head.y < 0 || head.x >= this.size || head.y >= this.size ||
          body.some(part => part.x === head.x && part.y === head.y)) {
        this.status = "over";
        return;
      }
      this.snake.unshift(head);
      if (eating) {
        this.score += 10;
        this.placeFood();
        if (!this.food) this.status = "won";
      } else {
        this.snake.pop();
      }
    }
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { SnakeGame };
  else root.SnakeGame = SnakeGame;
})(globalThis);
