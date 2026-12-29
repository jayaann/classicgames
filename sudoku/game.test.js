"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { SudokuGame, LEVELS, generatePuzzle, countSolutions, peers } = require("./game.js");

function seeded(seed) {
  return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
}

function empty() {
  const game = new SudokuGame(seeded(5));
  game.puzzle = Array(81).fill(0);
  game.restart();
  return game;
}

test("generated solutions fill every row, column, and box with 1 through 9", () => {
  for (const random of [() => 0, () => .999999, seeded(14)]) {
    const { solution } = generatePuzzle("easy", random);
    const expected = [1, 2, 3, 4, 5, 6, 7, 8, 9];
    const sorted = items => items.slice().sort((a, b) => a - b);
    for (let n = 0; n < 9; n++) {
      assert.deepEqual(sorted(solution.slice(n * 9, n * 9 + 9)), expected);
      assert.deepEqual(sorted(solution.filter((_, index) => index % 9 === n)), expected);
      assert.deepEqual(sorted(solution.filter((_, index) => Math.floor(index / 27) * 3 + Math.floor(index % 9 / 3) === n)), expected);
    }
  }
});

test("each difficulty generates unique puzzles with consistent clues and no solver mutation", () => {
  for (const level of Object.keys(LEVELS)) {
    for (const seed of [1, 7, 33]) {
      const { puzzle, solution, clues, difficulty } = generatePuzzle(level, seeded(seed));
      const before = puzzle.slice();
      assert.equal(countSolutions(puzzle), 1);
      assert.deepEqual(puzzle, before);
      assert.equal(difficulty, level);
      assert.equal(puzzle.filter(Boolean).length, clues);
      assert.ok(clues >= LEVELS[level].clues && clues <= 50);
      assert.ok(puzzle.every((value, index) => !value || value === solution[index]));
    }
  }
  assert.throws(() => generatePuzzle("unknown"), RangeError);
});

test("solver distinguishes no solution, a completed solution, and multiple solutions", () => {
  assert.equal(countSolutions(Array(81).fill(0)), 2);
  const { solution } = generatePuzzle("easy", seeded(6));
  assert.equal(countSolutions(solution), 1);
  const invalid = Array(81).fill(0);
  invalid[0] = invalid[8] = 4;
  assert.equal(countSolutions(invalid), 0);
  assert.throws(() => countSolutions([1, 2]), RangeError);
  assert.throws(() => countSolutions(Array(81).fill(10)), RangeError);
  assert.throws(() => countSolutions(Array(81).fill(0), 0), RangeError);
});

test("row, column, and box peer relationships do not wrap at grid edges", () => {
  assert.equal(peers(0, 8), true);
  assert.equal(peers(0, 72), true);
  assert.equal(peers(0, 20), true);
  assert.equal(peers(8, 9), false);
  assert.equal(peers(0, 40), false);
});

test("starts ready on Easy and refuses to edit clues or invalid input", () => {
  const game = new SudokuGame(seeded(2));
  assert.equal(game.difficulty, "easy");
  assert.equal(game.status, "ready");
  assert.equal(game.seconds, 0);
  assert.deepEqual(game.values, game.puzzle);
  const clue = game.puzzle.findIndex(Boolean);
  const blank = game.puzzle.findIndex(value => !value);
  const before = game.values.slice();
  for (const [index, value] of [[clue, 1], [-1, 1], [81, 1], [blank, 10], [blank, -1], [blank, 1.5]]) assert.equal(game.setValue(index, value).ok, false);
  assert.deepEqual(game.values, before);
  assert.equal(game.history.length, 0);
  assert.equal(game.status, "ready");
});

test("entry, replacement, erase, and undo restore previous values", () => {
  const game = empty();
  assert.equal(game.setValue(0, 4).ok, true);
  assert.equal(game.status, "running");
  game.setValue(0, 7);
  game.setValue(0, 0);
  assert.equal(game.values[0], 0);
  game.undo(); assert.equal(game.values[0], 7);
  game.undo(); assert.equal(game.values[0], 4);
  game.undo(); assert.equal(game.values[0], 0);
  assert.equal(game.undo().ok, false);
  assert.equal(game.setValue(0, 0).ok, false);
});

test("notes toggle independently, refuse filled cells, and erase with undo", () => {
  const game = empty();
  game.setValue(0, 3, true);
  game.setValue(0, 8, true);
  assert.equal(game.notes[0], 4 | 128);
  assert.equal(game.values[0], 0);
  game.setValue(0, 3, true);
  assert.equal(game.notes[0], 128);
  game.setValue(0, 0);
  assert.equal(game.notes[0], 0);
  game.undo(); assert.equal(game.notes[0], 128);
  game.setValue(0, 4);
  assert.equal(game.notes[0], 0);
  assert.equal(game.setValue(0, 1, true).ok, false);
});

test("entering a number clears only matching notes in peers and undo restores them", () => {
  const game = empty();
  for (const index of [1, 9, 20, 40]) {
    game.setValue(index, 3, true);
    game.setValue(index, 4, true);
  }
  const before = game.notes.slice();
  game.setValue(0, 3);
  for (const index of [1, 9, 20]) assert.equal(game.notes[index], 8);
  assert.equal(game.notes[40], 12);
  game.undo(); assert.deepEqual(game.notes, before);
});

test("conflicts flag duplicates in rows, columns, and boxes without changing entries", () => {
  for (const other of [8, 72, 20]) {
    const game = empty();
    game.setValue(0, 5); game.setValue(other, 5);
    assert.deepEqual([...game.conflicts()].sort((a, b) => a - b), [0, other]);
    assert.equal(game.values[other], 5);
  }
  const game = empty();
  game.setValue(8, 5); game.setValue(9, 5);
  assert.equal(game.conflicts().size, 0);
});

test("mistake checking compares entered answers, not blank squares or pencil marks", () => {
  const game = empty();
  game.setValue(0, game.solution[0]);
  game.setValue(1, game.solution[1] % 9 + 1);
  game.setValue(2, 8, true);
  assert.deepEqual(game.mistakes(), [1]);
  assert.equal(game.values[2], 0);
});

test("hints correct the selected square, count usage, and can be undone", () => {
  const game = empty();
  game.setValue(8, game.solution[8] % 9 + 1);
  const before = game.values.slice();
  const result = game.hint(8);
  assert.equal(result.ok, true);
  assert.equal(result.index, 8);
  assert.equal(game.values[8], game.solution[8]);
  assert.equal(game.hintsUsed, 1);
  game.undo();
  assert.equal(game.hintsUsed, 0);
  assert.deepEqual(game.values, before);
  const clueGame = new SudokuGame(seeded(3));
  const clue = clueGame.puzzle.findIndex(Boolean);
  const hint = clueGame.hint(clue);
  assert.equal(hint.ok, true);
  assert.equal(clueGame.puzzle[hint.index], 0);
});

test("the clock starts on an edit, excludes pauses, and paused games reject actions", () => {
  let time = 0;
  const game = new SudokuGame(seeded(4), () => time);
  const blank = game.puzzle.findIndex(value => !value);
  time = 5000;
  assert.equal(game.seconds, 0);
  game.setValue(blank, 2, true);
  time = 7200;
  assert.equal(game.seconds, 2);
  game.pause();
  time = 20000;
  assert.equal(game.seconds, 2);
  const before = game.values.slice();
  assert.equal(game.setValue(blank, 5).ok, false);
  assert.equal(game.hint(blank).ok, false);
  assert.equal(game.undo().ok, false);
  assert.deepEqual(game.values, before);
  game.resume();
  time = 21800;
  assert.equal(game.seconds, 4);
  assert.equal(game.status, "running");
});

test("only a correct full board wins, freezes time, and permits undo from victory", () => {
  let time = 0;
  const game = new SudokuGame(seeded(8), () => time);
  const blanks = game.puzzle.flatMap((value, index) => !value ? [index] : []);
  for (const index of blanks.slice(0, -1)) game.setValue(index, game.solution[index]);
  const last = blanks.at(-1);
  game.setValue(last, game.solution[last] % 9 + 1);
  assert.equal(game.status, "running");
  time = 65000;
  game.setValue(last, game.solution[last]);
  assert.equal(game.status, "won");
  assert.equal(game.seconds, 65);
  time = 100000;
  assert.equal(game.seconds, 65);
  assert.equal(game.setValue(last, 0).ok, false);
  assert.equal(game.hint(last).ok, false);
  game.undo();
  assert.equal(game.status, "running");
  assert.notEqual(game.values[last], game.solution[last]);
  time = 101000;
  assert.equal(game.seconds, 66);
});

test("a winning hint is counted and undo restores both the previous answer and hint count", () => {
  const game = new SudokuGame(seeded(9));
  const blank = game.puzzle.findIndex(value => !value);
  game.values = game.solution.slice();
  game.values[blank] = 0;
  assert.equal(game.hint(blank).ok, true);
  assert.equal(game.status, "won");
  assert.equal(game.hintsUsed, 1);
  game.undo();
  assert.equal(game.status, "running");
  assert.equal(game.hintsUsed, 0);
  assert.equal(game.values[blank], 0);
});

test("restart retains the puzzle while new levels replace it and reset state", () => {
  const game = new SudokuGame(seeded(10));
  const original = game.puzzle.slice();
  game.hint(); game.pause(); game.restart();
  assert.deepEqual(game.puzzle, original);
  assert.deepEqual(game.values, original);
  assert.equal(game.hintsUsed, 0);
  assert.equal(game.history.length, 0);
  assert.ok(game.notes.every(value => !value));
  assert.equal(game.seconds, 0);
  assert.equal(game.status, "ready");
  game.newGame("hard");
  assert.equal(game.difficulty, "hard");
  assert.notDeepEqual(game.puzzle, original);
  assert.equal(countSolutions(game.puzzle), 1);
  assert.throws(() => game.newGame("invalid"), RangeError);
  assert.equal(game.difficulty, "hard");
});
