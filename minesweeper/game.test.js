"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { MinesGame, DIFFICULTIES } = require("./game.js");

function fixture(mines = [0]) {
  const game = new MinesGame();
  game.mines = mines.length;
  for (const index of mines) game.cells[index].mine = true;
  game.cells.forEach((cell, index) => {
    const row = Math.floor(index / 9);
    const col = index % 9;
    cell.adjacent = mines.filter(mine => Math.abs(Math.floor(mine / 9) - row) <= 1 && Math.abs(mine % 9 - col) <= 1 && mine !== index).length;
  });
  game.startedAt = 0;
  game.status = "running";
  return game;
}

test("classic difficulties have exact board dimensions and mine counts", () => {
  for (const [difficulty, [rows, columns, mines]] of Object.entries({ beginner: [9, 9, 10], intermediate: [16, 16, 40], expert: [16, 30, 99] })) {
    const game = new MinesGame(difficulty);
    assert.deepEqual([game.rows, game.columns, game.mines], [rows, columns, mines]);
    assert.equal(game.cells.length, rows * columns);
    assert.equal(game.status, "ready");
    assert.equal(game.seconds, 0);
    assert.ok(game.cells.every(cell => !cell.mine));
  }
  assert.throws(() => new MinesGame("unknown"), RangeError);
});

test("first reveal and all neighboring cells are safe on every difficulty, including corners", () => {
  for (const difficulty of Object.keys(DIFFICULTIES)) {
    for (const random of [() => 0, () => 0.5, () => 0.999999]) {
      for (const first of [0, DIFFICULTIES[difficulty].columns + 1, DIFFICULTIES[difficulty].rows * DIFFICULTIES[difficulty].columns - 1]) {
        const game = new MinesGame(difficulty, random);
        game.reveal(first);
        assert.ok(!game.cells[first].mine);
        assert.equal(game.cells[first].adjacent, 0);
        assert.ok(game.neighbors(first).every(index => !game.cells[index].mine));
        assert.equal(game.cells.filter(cell => cell.mine).length, game.mines);
        assert.ok(game.cells[first].revealed);
        assert.notEqual(game.status, "over");
      }
    }
  }
});

test("adjacency does not wrap across edges and counts all surrounding mines", () => {
  const game = fixture([0, 2, 8, 9, 11, 18, 19, 20]);
  assert.equal(game.cells[10].adjacent, 7);
  assert.equal(game.cells[7].adjacent, 1);
  assert.equal(game.cells[17].adjacent, 1);
  assert.deepEqual(game.neighbors(0).sort((a, b) => a - b), [1, 9, 10]);
  assert.equal(game.neighbors(40).length, 8);
  assert.equal(game.neighbors(80).length, 3);
});

test("generated adjacency counts match mine positions", () => {
  const game = new MinesGame("expert", () => 0.37);
  game.reveal(243);
  game.cells.forEach((cell, index) => {
    const row = Math.floor(index / game.columns);
    const column = index % game.columns;
    const adjacent = game.cells.filter((other, neighbor) => other.mine && neighbor !== index && Math.abs(Math.floor(neighbor / game.columns) - row) <= 1 && Math.abs(neighbor % game.columns - column) <= 1).length;
    assert.equal(cell.adjacent, adjacent);
  });
});

test("flags can be placed before starting, prevent reveals, and update the remaining counter", () => {
  let time = 0;
  const game = new MinesGame("beginner", () => 0.5, () => time);
  game.toggleFlag(40);
  assert.equal(game.remaining, 9);
  game.reveal(40);
  assert.equal(game.status, "ready");
  assert.equal(game.cells[40].revealed, false);
  time = 20000;
  assert.equal(game.seconds, 0);
  game.toggleFlag(40);
  assert.equal(game.remaining, 10);
  game.reveal(40);
  assert.ok(game.cells[40].revealed);
  const flags = game.flags;
  game.toggleFlag(40);
  assert.equal(game.flags, flags);
});

test("classic flag counter can go negative and toggling restores it", () => {
  const game = new MinesGame();
  for (let i = 0; i < 12; i++) game.toggleFlag(i);
  assert.equal(game.remaining, -2);
  game.toggleFlag(0);
  assert.equal(game.remaining, -1);
});

test("empty regions open iteratively, reveal border numbers, and leave flagged cells covered", () => {
  const game = fixture();
  game.toggleFlag(80);
  game.reveal(40);
  assert.equal(game.cells[80].revealed, false);
  assert.equal(game.cells[80].flagged, true);
  assert.equal(game.cells[0].revealed, false);
  assert.equal(game.cells[1].revealed, true);
  assert.equal(game.cells[1].adjacent, 1);
  assert.equal(game.revealed, 79);
  assert.equal(game.status, "running");
});

test("clicking a mine loses, records the exploded cell, and blocks further actions", () => {
  const game = fixture([0, 80]);
  game.reveal(0);
  assert.equal(game.status, "over");
  assert.equal(game.exploded, 0);
  const before = structuredClone(game.cells);
  game.toggleFlag(80);
  game.reveal(40);
  game.chord(1);
  assert.deepEqual(game.cells, before);
});

test("revealing every safe square wins without requiring flags and auto-flags mines", () => {
  const game = fixture([0]);
  game.reveal(80);
  assert.equal(game.status, "won");
  assert.equal(game.revealed, 80);
  assert.equal(game.cells[0].flagged, true);
  assert.equal(game.remaining, 0);
  game.toggleFlag(0);
  assert.equal(game.cells[0].flagged, true);
});

test("clicking a revealed number chords its neighbors only with a matching flag count", () => {
  const game = fixture([0, 80]);
  game.reveal(1);
  game.reveal(1);
  assert.equal(game.revealed, 1);
  game.toggleFlag(0);
  game.reveal(1);
  assert.equal(game.cells[2].revealed, true);
  assert.equal(game.cells[9].revealed, true);
  assert.notEqual(game.status, "over");
});

test("a matching count of incorrectly placed flags can trigger a mine on chord", () => {
  const game = fixture([0, 80]);
  game.reveal(1);
  game.toggleFlag(2);
  game.reveal(1);
  assert.equal(game.status, "over");
  assert.equal(game.exploded, 0);
});

test("timer starts on first reveal, handles time zero, freezes on finish, and resets", () => {
  let now = 0;
  const game = new MinesGame("beginner", () => 0.5, () => now);
  game.reveal(40);
  assert.equal(game.status, "running");
  now = 3900;
  assert.equal(game.seconds, 3);
  game.reveal(game.cells.findIndex(cell => cell.mine));
  now = 20000;
  assert.equal(game.seconds, 3);
  game.reset();
  assert.equal(game.seconds, 0);
  assert.equal(game.startedAt, null);
  assert.equal(game.flags, 0);
  assert.equal(game.revealed, 0);
  assert.equal(game.status, "ready");
  assert.ok(game.cells.every(cell => !cell.revealed && !cell.mine && !cell.flagged));
});

test("out-of-range interactions do not alter the board", () => {
  const game = new MinesGame();
  game.reveal(-1);
  game.reveal(81);
  game.toggleFlag(81);
  game.chord(81);
  assert.equal(game.status, "ready");
  assert.equal(game.flags, 0);
  assert.equal(game.revealed, 0);
});
