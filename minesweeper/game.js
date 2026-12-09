(function (root) {
  "use strict";

  const DIFFICULTIES = {
    beginner: { rows: 9, columns: 9, mines: 10 },
    intermediate: { rows: 16, columns: 16, mines: 40 },
    expert: { rows: 16, columns: 30, mines: 99 }
  };

  class MinesGame {
    constructor(difficulty = "beginner", random = Math.random, now = Date.now) {
      if (!Object.hasOwn(DIFFICULTIES, difficulty)) throw new RangeError("Unknown difficulty.");
      this.difficulty = difficulty;
      this.random = random;
      this.now = now;
      this.reset();
    }

    reset() {
      Object.assign(this, DIFFICULTIES[this.difficulty]);
      this.cells = Array.from({ length: this.rows * this.columns }, () => ({ mine: false, adjacent: 0, revealed: false, flagged: false }));
      this.status = "ready";
      this.flags = 0;
      this.revealed = 0;
      this.startedAt = null;
      this.endedAt = null;
      this.exploded = null;
    }

    get remaining() { return this.mines - this.flags; }
    get seconds() {
      if (this.startedAt === null) return 0;
      return Math.max(0, Math.floor(((this.endedAt === null ? this.now() : this.endedAt) - this.startedAt) / 1000));
    }

    neighbors(index) {
      const row = Math.floor(index / this.columns);
      const column = index % this.columns;
      const result = [];
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          const y = row + dy;
          const x = column + dx;
          if (y >= 0 && y < this.rows && x >= 0 && x < this.columns) result.push(y * this.columns + x);
        }
      }
      return result;
    }

    placeMines(first) {
      const safe = new Set([first, ...this.neighbors(first)]);
      const candidates = this.cells.map((_, index) => index).filter(index => !safe.has(index));
      for (let i = 0; i < this.mines; i++) {
        const j = i + Math.floor(this.random() * (candidates.length - i));
        [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
        this.cells[candidates[i]].mine = true;
      }
      this.cells.forEach((cell, index) => {
        cell.adjacent = this.neighbors(index).filter(neighbor => this.cells[neighbor].mine).length;
      });
      this.startedAt = this.now();
      this.status = "running";
    }

    toggleFlag(index) {
      const cell = this.cells[index];
      if (!cell || cell.revealed || this.status === "won" || this.status === "over") return;
      cell.flagged = !cell.flagged;
      this.flags += cell.flagged ? 1 : -1;
    }

    reveal(index) {
      const cell = this.cells[index];
      if (!cell || cell.flagged || this.status === "won" || this.status === "over") return;
      if (cell.revealed) return this.chord(index);
      if (this.status === "ready") this.placeMines(index);
      this.open([index]);
    }

    chord(index) {
      if (this.status !== "running" || !this.cells[index]?.revealed || !this.cells[index].adjacent) return;
      const neighbors = this.neighbors(index);
      if (neighbors.filter(neighbor => this.cells[neighbor].flagged).length !== this.cells[index].adjacent) return;
      this.open(neighbors);
    }

    open(indices) {
      const pending = [...indices];
      while (pending.length) {
        const index = pending.pop();
        const cell = this.cells[index];
        if (cell.flagged || cell.revealed) continue;
        cell.revealed = true;
        if (cell.mine) {
          this.exploded = index;
          this.finish("over");
          return;
        }
        this.revealed++;
        if (cell.adjacent === 0) pending.push(...this.neighbors(index));
      }
      if (this.revealed === this.cells.length - this.mines) {
        this.cells.forEach(cell => { if (cell.mine) cell.flagged = true; });
        this.flags = this.mines;
        this.finish("won");
      }
    }

    finish(status) {
      this.status = status;
      this.endedAt = this.now();
    }
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { MinesGame, DIFFICULTIES };
  else Object.assign(root, { MinesGame, DIFFICULTIES });
})(globalThis);
