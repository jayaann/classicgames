(function (root) {
  "use strict";

  const LEVELS = { easy: { label: "Easy", clues: 45 }, medium: { label: "Medium", clues: 36 }, hard: { label: "Hard", clues: 29 } };
  const boxOf = index => Math.floor(index / 27) * 3 + Math.floor(index % 9 / 3);
  const peers = (a, b) => Math.floor(a / 9) === Math.floor(b / 9) || a % 9 === b % 9 || boxOf(a) === boxOf(b);
  const validIndex = index => Number.isInteger(index) && index >= 0 && index < 81;

  function shuffled(items, random) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function countSolutions(input, limit = 2) {
    if (!Array.isArray(input) || input.length !== 81 || input.some(value => !Number.isInteger(value) || value < 0 || value > 9)) throw new RangeError("A Sudoku board must contain 81 integers from 0 to 9.");
    if (!Number.isInteger(limit) || limit < 1) throw new RangeError("The solution limit must be a positive integer.");
    const cells = input.slice();
    const rows = Array(9).fill(0), columns = Array(9).fill(0), boxes = Array(9).fill(0);
    for (let index = 0; index < 81; index++) {
      if (!cells[index]) continue;
      const bit = 1 << (cells[index] - 1), row = Math.floor(index / 9), column = index % 9, box = boxOf(index);
      if ((rows[row] | columns[column] | boxes[box]) & bit) return 0;
      rows[row] |= bit; columns[column] |= bit; boxes[box] |= bit;
    }
    let solutions = 0;
    function search() {
      if (solutions >= limit) return;
      let chosen = -1, mask = 0, smallest = 10;
      for (let index = 0; index < 81; index++) {
        if (cells[index]) continue;
        const available = 511 & ~(rows[Math.floor(index / 9)] | columns[index % 9] | boxes[boxOf(index)]);
        if (!available) return;
        let bits = available, count = 0;
        while (bits) { bits &= bits - 1; count++; }
        if (count < smallest) { chosen = index; mask = available; smallest = count; if (count === 1) break; }
      }
      if (chosen < 0) { solutions++; return; }
      const row = Math.floor(chosen / 9), column = chosen % 9, box = boxOf(chosen);
      while (mask && solutions < limit) {
        const bit = mask & -mask;
        mask ^= bit;
        cells[chosen] = Math.log2(bit) + 1;
        rows[row] |= bit; columns[column] |= bit; boxes[box] |= bit;
        search();
        cells[chosen] = 0;
        rows[row] ^= bit; columns[column] ^= bit; boxes[box] ^= bit;
      }
    }
    search();
    return solutions;
  }

  function generatePuzzle(difficulty = "easy", random = Math.random) {
    if (!Object.hasOwn(LEVELS, difficulty)) throw new RangeError("Choose easy, medium, or hard.");
    const groups = [0, 1, 2];
    const rows = shuffled(groups, random).flatMap(group => shuffled(groups, random).map(row => group * 3 + row));
    const columns = shuffled(groups, random).flatMap(group => shuffled(groups, random).map(column => group * 3 + column));
    const digits = shuffled([1, 2, 3, 4, 5, 6, 7, 8, 9], random);
    const solution = rows.flatMap(row => columns.map(column => digits[(row * 3 + Math.floor(row / 3) + column) % 9]));
    const puzzle = solution.slice();
    let clues = 81;
    for (const index of shuffled(Array.from({ length: 81 }, (_, index) => index), random)) {
      if (clues <= LEVELS[difficulty].clues) break;
      const previous = puzzle[index];
      puzzle[index] = 0;
      if (countSolutions(puzzle) === 1) clues--;
      else puzzle[index] = previous;
    }
    return { puzzle, solution, difficulty, clues };
  }

  class SudokuGame {
    constructor(random = Math.random, now = () => Date.now()) {
      this.random = random;
      this.now = now;
      this.newGame("easy");
    }

    newGame(difficulty = this.difficulty) {
      const generated = generatePuzzle(difficulty, this.random);
      Object.assign(this, generated);
      this.restart();
    }

    restart() {
      this.values = this.puzzle.slice();
      this.notes = Array(81).fill(0);
      this.history = [];
      this.hintsUsed = 0;
      this.status = "ready";
      this.elapsedMs = 0;
      this.activeSince = null;
    }

    get seconds() {
      return Math.floor((this.elapsedMs + (this.status === "running" ? Math.max(0, this.now() - this.activeSince) : 0)) / 1000);
    }

    pause() {
      if (this.status !== "running") return;
      this.elapsedMs += Math.max(0, this.now() - this.activeSince);
      this.status = "paused";
    }

    resume() {
      if (this.status !== "paused") return;
      this.status = "running";
      this.activeSince = this.now();
    }

    remember() {
      this.history.push({ values: this.values.slice(), notes: this.notes.slice(), hintsUsed: this.hintsUsed });
      if (this.status === "ready") { this.status = "running"; this.activeSince = this.now(); }
    }

    editable(index) {
      return validIndex(index) && !this.puzzle[index] && (this.status === "ready" || this.status === "running");
    }

    setValue(index, value, note = false) {
      if (!this.editable(index)) return { ok: false, message: "Choose an empty editable square. Given numbers cannot be changed, and paused or completed puzzles cannot be edited." };
      if (!Number.isInteger(value) || value < 0 || value > 9) return { ok: false, message: "Use a number from 1 to 9, or Erase." };
      if (note && value && this.values[index]) return { ok: false, message: "Erase the number before adding pencil notes." };
      if (!note || !value) {
        if (this.values[index] === value && !this.notes[index]) return { ok: false, message: "That square is already unchanged." };
      }
      this.remember();
      if (note && value) this.notes[index] ^= 1 << (value - 1);
      else {
        this.values[index] = value;
        this.notes[index] = 0;
        if (value) this.notes.forEach((bits, other) => { if (peers(index, other)) this.notes[other] = bits & ~(1 << (value - 1)); });
      }
      if (this.values.every((value, index) => value === this.solution[index])) {
        this.elapsedMs += Math.max(0, this.now() - this.activeSince);
        this.status = "won";
      }
      return { ok: true, message: this.status === "won" ? "Puzzle complete. Every number in its place!" : note && value ? "Pencil note updated." : value ? "Number entered." : "Square erased." };
    }

    hint(index) {
      if (this.status === "paused" || this.status === "won") return { ok: false, message: "Resume or start a new puzzle to use a hint." };
      let chosen = index;
      if (!validIndex(chosen) || this.puzzle[chosen] || this.values[chosen] === this.solution[chosen]) chosen = this.values.findIndex((value, index) => value !== this.solution[index]);
      if (chosen < 0) return { ok: false, message: "There are no squares left to fill." };
      const result = this.setValue(chosen, this.solution[chosen]);
      if (result.ok) this.hintsUsed++;
      return { ...result, index: chosen, message: this.status === "won" ? "Puzzle complete with a little help!" : `Hint: row ${Math.floor(chosen / 9) + 1}, column ${chosen % 9 + 1} is ${this.solution[chosen]}.` };
    }

    undo() {
      if (this.status === "paused") return { ok: false, message: "Resume the puzzle before undoing." };
      const previous = this.history.pop();
      if (!previous) return { ok: false, message: "There are no entries to undo." };
      if (this.status === "won") { this.status = "running"; this.activeSince = this.now(); }
      Object.assign(this, previous);
      return { ok: true, message: "Last entry undone." };
    }

    conflicts() {
      const conflicts = new Set();
      for (let a = 0; a < 81; a++) {
        if (!this.values[a]) continue;
        for (let b = a + 1; b < 81; b++) {
          if (this.values[a] === this.values[b] && peers(a, b)) { conflicts.add(a); conflicts.add(b); }
        }
      }
      return conflicts;
    }

    mistakes() {
      return this.values.flatMap((value, index) => value && value !== this.solution[index] ? [index] : []);
    }
  }

  const api = { SudokuGame, LEVELS, generatePuzzle, countSolutions, peers };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else Object.assign(root, api);
})(globalThis);
