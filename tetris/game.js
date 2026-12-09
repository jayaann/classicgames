(function (root) {
  "use strict";

  const SHAPES = {
    I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
    O: [[1, 1], [1, 1]],
    T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
    S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
    Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
    J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
    L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]]
  };
  const PACES = { easy: 1000, classic: 700, fast: 420 };

  class BlocksGame {
    constructor(random = Math.random) {
      this.random = random;
      this.width = 10;
      this.height = 20;
      this.pace = "classic";
      this.reset();
    }

    reset() {
      this.board = Array.from({ length: this.height }, () => Array(this.width).fill(null));
      this.bag = [];
      this.queue = [];
      this.score = 0;
      this.lines = 0;
      this.status = "ready";
      this.lastClear = 0;
      this.spawn();
    }

    get level() { return 1 + Math.floor(this.lines / 10); }
    get interval() { return Math.max(90, PACES[this.pace] * 0.85 ** (this.level - 1)); }

    setPace(pace) {
      if (!Object.hasOwn(PACES, pace)) throw new RangeError("Unknown pace.");
      this.pace = pace;
      this.fallElapsed = 0;
    }

    takeType() {
      if (!this.bag.length) {
        this.bag = Object.keys(SHAPES);
        for (let i = this.bag.length - 1; i > 0; i--) {
          const j = Math.floor(this.random() * (i + 1));
          [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
        }
      }
      return this.bag.pop();
    }

    spawn() {
      while (this.queue.length < 4) this.queue.push(this.takeType());
      const type = this.queue.shift();
      const matrix = SHAPES[type].map(row => [...row]);
      this.piece = { type, matrix, x: Math.floor((this.width - matrix.length) / 2), y: type === "I" ? -1 : 0 };
      this.fallElapsed = 0;
      this.lockElapsed = 0;
      this.lockResets = 0;
      if (!this.fits()) this.status = "over";
    }

    fits(matrix = this.piece.matrix, x = this.piece.x, y = this.piece.y) {
      return matrix.every((row, dy) => row.every((cell, dx) => {
        if (!cell) return true;
        const col = x + dx;
        const line = y + dy;
        return col >= 0 && col < this.width && line < this.height && (line < 0 || !this.board[line][col]);
      }));
    }

    grounded() { return !this.fits(this.piece.matrix, this.piece.x, this.piece.y + 1); }

    resetLock(wasGrounded) {
      if (wasGrounded && this.lockResets < 15) {
        this.lockElapsed = 0;
        this.lockResets++;
      }
    }

    move(dx) {
      if (this.status !== "running" || !this.fits(this.piece.matrix, this.piece.x + dx, this.piece.y)) return false;
      const wasGrounded = this.grounded();
      this.piece.x += dx;
      this.resetLock(wasGrounded);
      return true;
    }

    rotate(clockwise = true) {
      if (this.status !== "running" || this.piece.type === "O") return false;
      const old = this.piece.matrix;
      const matrix = old.map((row, y) => row.map((_, x) => clockwise ? old[old.length - 1 - x][y] : old[x][old.length - 1 - y]));
      const wasGrounded = this.grounded();
      for (const shift of [0, -1, 1, -2, 2]) {
        if (!this.fits(matrix, this.piece.x + shift, this.piece.y)) continue;
        this.piece.matrix = matrix;
        this.piece.x += shift;
        this.resetLock(wasGrounded);
        return true;
      }
      return false;
    }

    softDrop() {
      if (this.status !== "running" || this.grounded()) return false;
      this.piece.y++;
      this.score++;
      this.fallElapsed = 0;
      return true;
    }

    ghostY() {
      let y = this.piece.y;
      while (this.fits(this.piece.matrix, this.piece.x, y + 1)) y++;
      return y;
    }

    hardDrop() {
      if (this.status !== "running") return;
      const y = this.ghostY();
      this.score += (y - this.piece.y) * 2;
      this.piece.y = y;
      this.lock();
    }

    lock() {
      if (this.status !== "running") return;
      const { matrix, x, y, type } = this.piece;
      if (matrix.some((row, dy) => row.some(cell => cell && y + dy < 0))) {
        this.status = "over";
        return;
      }
      matrix.forEach((row, dy) => row.forEach((cell, dx) => {
        if (cell) this.board[y + dy][x + dx] = type;
      }));
      const remaining = this.board.filter(row => row.some(cell => !cell));
      this.lastClear = this.height - remaining.length;
      this.score += [0, 100, 300, 500, 800][this.lastClear] * this.level;
      this.lines += this.lastClear;
      while (remaining.length < this.height) remaining.unshift(Array(this.width).fill(null));
      this.board = remaining;
      this.spawn();
    }

    update(milliseconds) {
      if (this.status !== "running") return;
      let remaining = Math.min(Math.max(milliseconds, 0), 100);
      while (remaining > 0) {
        const dt = Math.min(remaining, 10);
        remaining -= dt;
        this.fallElapsed += dt;
        if (this.fallElapsed >= this.interval) {
          this.fallElapsed -= this.interval;
          if (!this.grounded()) this.piece.y++;
        }
        if (this.grounded()) {
          this.lockElapsed += dt;
          if (this.lockElapsed >= 450) {
            this.lock();
            return;
          }
        } else this.lockElapsed = 0;
      }
    }
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { BlocksGame, SHAPES };
  else Object.assign(root, { BlocksGame, SHAPES });
})(globalThis);
