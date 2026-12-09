"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { BlocksGame, SHAPES } = require("./game.js");

function running() {
  const game = new BlocksGame(() => 0.5);
  game.status = "running";
  return game;
}

function piece(game, type, x, y) {
  game.piece = { type, matrix: SHAPES[type].map(row => [...row]), x, y };
  game.fallElapsed = 0;
  game.lockElapsed = 0;
  game.lockResets = 0;
}

test("seven-piece bags contain each shape exactly once, with three upcoming previews", () => {
  const game = running();
  const types = [];
  for (let i = 0; i < 21; i++) {
    types.push(game.piece.type);
    assert.equal(game.queue.length, 3);
    game.spawn();
  }
  for (let i = 0; i < 21; i += 7) assert.deepEqual([...new Set(types.slice(i, i + 7))].sort(), Object.keys(SHAPES).sort());
});

test("horizontal movement is blocked by walls and settled pieces", () => {
  const game = running();
  piece(game, "O", 0, 5);
  assert.equal(game.move(-1), false);
  game.board[5][2] = "T";
  assert.equal(game.move(1), false);
  assert.equal(game.piece.x, 0);
  game.board[5][2] = null;
  assert.equal(game.move(1), true);
  piece(game, "O", 8, 5);
  assert.equal(game.move(1), false);
});

test("clockwise and counterclockwise rotations are inverses and do not mutate templates", () => {
  const game = running();
  piece(game, "T", 3, 5);
  const before = structuredClone(game.piece.matrix);
  assert.equal(game.rotate(), true);
  assert.notDeepEqual(game.piece.matrix, before);
  assert.equal(game.rotate(false), true);
  assert.deepEqual(game.piece.matrix, before);
  assert.deepEqual(SHAPES.T, before);
  for (let i = 0; i < 4; i++) assert.equal(game.rotate(), true);
  assert.deepEqual(game.piece.matrix, before);
});

test("rotation nudges away from a wall and refuses to overlap blocked cells", () => {
  const game = running();
  piece(game, "I", 0, 5);
  game.rotate();
  game.piece.x = -2;
  assert.equal(game.fits(), true);
  assert.equal(game.rotate(), true);
  assert.equal(game.fits(), true);
  assert.equal(game.piece.x, 0);
  piece(game, "T", 3, 5);
  game.board[7].fill("J");
  const before = structuredClone(game.piece);
  assert.equal(game.rotate(), false);
  assert.deepEqual(game.piece, before);
});

test("gravity follows pace, does not award drop points, and ignores paused time", () => {
  const game = running();
  piece(game, "O", 4, 0);
  for (let i = 0; i < 6; i++) game.update(100);
  assert.equal(game.piece.y, 0);
  game.update(100);
  assert.equal(game.piece.y, 1);
  assert.equal(game.score, 0);
  game.status = "paused";
  for (let i = 0; i < 10; i++) game.update(100);
  assert.equal(game.piece.y, 1);
});

test("landing outline matches hard drop, which locks and awards two points per row", () => {
  const game = running();
  piece(game, "O", 4, 0);
  assert.equal(game.ghostY(), 18);
  game.board[17][4] = "J";
  assert.equal(game.ghostY(), 15);
  game.hardDrop();
  assert.equal(game.score, 30);
  assert.equal(game.board[15][4], "O");
  assert.equal(game.board[16][5], "O");
  assert.equal(game.status, "running");
});

test("soft drop awards one point per row but cannot pass the floor", () => {
  const game = running();
  piece(game, "O", 4, 17);
  assert.equal(game.softDrop(), true);
  assert.equal(game.score, 1);
  assert.equal(game.softDrop(), false);
  assert.equal(game.score, 1);
  assert.equal(game.piece.y, 18);
});

test("one through four lines clear together, score correctly, and retain other rows", () => {
  for (const [count, points] of [[1, 100], [2, 300], [3, 500], [4, 800]]) {
    const game = running();
    piece(game, "I", 3, 0);
    game.rotate();
    game.piece.y = 16;
    game.board[10][0] = "L";
    for (let y = 20 - count; y < 20; y++) {
      game.board[y].fill("O");
      game.board[y][5] = null;
    }
    game.lock();
    assert.equal(game.lastClear, count);
    assert.equal(game.lines, count);
    assert.equal(game.score, points);
    assert.equal(game.board[10 + count][0], "L");
    assert.equal(game.board.length, 20);
    assert.ok(game.board.slice(0, count).every(row => row.every(cell => cell === null)));
    assert.notEqual(game.board[0], game.board[1]);
  }
});

test("clearing ten lines levels up, accelerates gravity, and uses the prior level for that clear", () => {
  const game = running();
  game.lines = 9;
  piece(game, "I", 3, 0);
  game.rotate();
  game.piece.y = 16;
  game.board[19].fill("J");
  game.board[19][5] = null;
  game.lock();
  assert.equal(game.lines, 10);
  assert.equal(game.level, 2);
  assert.equal(game.score, 100);
  assert.equal(game.interval, 595);
  piece(game, "I", 3, 0);
  game.rotate();
  game.piece.y = 16;
  game.board[19].fill("J");
  game.board[19][5] = null;
  game.lock();
  assert.equal(game.score, 300);
});

test("grounded pieces allow 450ms to adjust, with a limited number of lock resets", () => {
  const game = running();
  piece(game, "O", 4, 18);
  for (let i = 0; i < 4; i++) game.update(100);
  assert.equal(game.board[19][4], null);
  assert.equal(game.move(1), true);
  assert.equal(game.lockElapsed, 0);
  for (let i = 0; i < 4; i++) game.update(100);
  assert.equal(game.board[19][5], null);
  game.lockResets = 15;
  assert.equal(game.move(-1), true);
  assert.equal(game.lockElapsed, 400);
  game.update(50);
  assert.equal(game.board[19][4], "O");
});

test("an obstructed spawn and locking above the board both end the game", () => {
  const game = running();
  game.queue = ["O", "I", "T"];
  game.board[0][4] = "L";
  game.spawn();
  assert.equal(game.status, "over");
  const other = running();
  piece(other, "T", 3, -1);
  other.lock();
  assert.equal(other.status, "over");
  assert.ok(other.board.every(row => row.every(cell => cell === null)));
});

test("pace can change while paused, survives restart, and speeds have a lower interval bound", () => {
  const game = running();
  for (const [pace, interval] of [["easy", 1000], ["classic", 700], ["fast", 420]]) {
    game.status = "paused";
    const before = structuredClone(game.piece);
    game.setPace(pace);
    assert.equal(game.interval, interval);
    assert.equal(game.status, "paused");
    assert.deepEqual(game.piece, before);
    game.reset();
    assert.equal(game.pace, pace);
    assert.equal(game.interval, interval);
    game.lines = 1000;
    assert.equal(game.interval, 90);
    game.reset();
  }
  assert.throws(() => game.setPace("invalid"), RangeError);
});

test("paused and finished games reject moves, rotations, and drops", () => {
  for (const status of ["paused", "over", "ready"]) {
    const game = running();
    game.status = status;
    const before = structuredClone({ board: game.board, piece: game.piece });
    game.move(1);
    game.rotate();
    game.softDrop();
    game.hardDrop();
    game.update(100);
    assert.deepEqual({ board: game.board, piece: game.piece }, before);
    assert.equal(game.score, 0);
  }
});
