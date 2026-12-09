"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { BattleshipGame, Targeter, FLEET } = require("./game.js");

function battle(random = () => 0) {
  const game = new BattleshipGame(random);
  assert.equal(game.randomize().ok, true);
  assert.equal(game.start().ok, true);
  return game;
}

function checkFleet(board) {
  assert.deepEqual(board.ships.map(ship => ship.length), [5, 4, 3, 3, 2]);
  const cells = board.ships.flatMap(ship => ship.cells);
  assert.equal(cells.length, 17);
  assert.equal(new Set(cells).size, 17);
  board.ships.forEach((ship, id) => {
    assert.equal(ship.hits, 0);
    assert.equal(ship.cells.length, ship.length);
    const vertical = ship.cells[1] - ship.cells[0] === 10;
    ship.cells.forEach((index, step) => {
      assert.ok(index >= 0 && index < 100);
      assert.equal(index, ship.cells[0] + step * (vertical ? 10 : 1));
      if (!vertical) assert.equal(Math.floor(index / 10), Math.floor(ship.cells[0] / 10));
      assert.equal(board.cells[index], id);
    });
  });
}

test("starts with empty oceans and refuses to start an incomplete fleet", () => {
  const game = new BattleshipGame();
  assert.equal(game.status, "setup");
  assert.equal(game.player.ships.length, 0);
  assert.equal(game.enemy.ships.length, 0);
  assert.equal(game.start().ok, false);
  assert.equal(game.fire(0).ok, false);
  assert.equal(game.computerTurn().ok, false);
});

test("manual placement supports horizontal and vertical ships without wrapping or overlapping", () => {
  const game = new BattleshipGame();
  assert.equal(game.place(6).ok, false);
  assert.equal(game.place(60, true).ok, false);
  assert.equal(game.place(0).ok, true);
  assert.deepEqual(game.player.ships[0].cells, [0, 1, 2, 3, 4]);
  assert.equal(game.place(2, true).ok, false);
  assert.equal(game.place(9, true).ok, true);
  assert.deepEqual(game.player.ships[1].cells, [9, 19, 29, 39]);
  assert.equal(game.place(10).ok, true);
  assert.equal(game.place(20).ok, true);
  assert.equal(game.place(30).ok, true);
  checkFleet(game.player);
  assert.equal(game.place(50).ok, false);
  assert.equal(game.start().ok, true);
  assert.equal(game.status, "player");
});

test("preview does not change board state, and undo removes only the last ship", () => {
  const game = new BattleshipGame();
  assert.deepEqual(game.preview(20), [20, 21, 22, 23, 24]);
  assert.equal(game.player.ships.length, 0);
  assert.equal(game.undo().ok, false);
  game.place(0);
  game.place(9, true);
  assert.equal(game.undo().ok, true);
  assert.equal(game.player.ships.length, 1);
  assert.equal(game.player.cells[9], null);
  assert.equal(game.player.cells[0], 0);
  assert.equal(game.place(10, true).ok, true);
  assert.equal(game.player.cells[10], 1);
});

test("random fleets always contain all five straight nonoverlapping ships", () => {
  for (const random of [() => 0, () => 0.5, () => 0.999999, Math.random]) {
    for (let i = 0; i < 10; i++) {
      const game = battle(random);
      checkFleet(game.player);
      checkFleet(game.enemy);
      assert.notEqual(game.player.cells, game.enemy.cells);
    }
  }
});

test("hits and misses are recorded, neither keeps the turn, and untouched ship names stay hidden", () => {
  const game = battle();
  const hit = game.fire(game.enemy.ships[0].cells[0]);
  assert.equal(hit.hit, true);
  assert.equal(hit.sunk, false);
  assert.equal(Object.hasOwn(hit, "name"), false);
  assert.equal(game.status, "computer");
  assert.equal(game.enemy.ships[0].hits, 1);
  assert.equal(game.fire(99).ok, false);
  const reply = game.computerTurn();
  assert.equal(reply.ok, true);
  assert.equal(game.status, "player");
  const missIndex = game.enemy.cells.findIndex(cell => cell === null);
  const miss = game.fire(missIndex);
  assert.equal(miss.hit, false);
  assert.equal(game.enemy.shots[missIndex], "miss");
  assert.equal(game.status, "computer");
});

test("repeated and invalid shots do not consume a turn or add damage", () => {
  const game = battle();
  game.fire(0);
  game.computerTurn();
  for (const index of [0, -1, 100, 1.5, NaN, "1"]) {
    assert.equal(game.fire(index).ok, false);
    assert.equal(game.status, "player");
  }
  assert.equal(game.enemy.ships[0].hits, 1);
  assert.equal(game.enemy.shots.filter(Boolean).length, 1);
});

test("a ship sinks only after all of its squares are hit", () => {
  const game = battle();
  const cells = [...game.enemy.ships[4].cells];
  const first = game.fire(cells[0]);
  assert.equal(first.sunk, false);
  game.computerTurn();
  const last = game.fire(cells[1]);
  assert.equal(last.sunk, true);
  assert.equal(last.name, "Destroyer");
  assert.equal(game.enemy.ships[4].hits, 2);
});

test("sinking the enemy's entire fleet wins and stops further turns", () => {
  const game = battle();
  const targets = game.enemy.ships.flatMap(ship => ship.cells);
  for (const index of targets) {
    const result = game.fire(index);
    assert.equal(result.ok, true);
    if (game.status === "computer") {
      // Force misses so this test isolates the player's victory condition.
      const miss = game.player.cells.findIndex((cell, candidate) => cell === null && !game.ai.shots.has(candidate));
      game.ai.targets = [miss];
      game.computerTurn();
    }
  }
  assert.equal(game.status, "won");
  assert.equal(game.enemy.shots.filter(shot => shot === "hit").length, 17);
  assert.equal(game.fire(99).ok, false);
  assert.equal(game.computerTurn().ok, false);
});

test("losing all player ships ends the battle without allowing another shot", () => {
  const game = battle();
  for (const index of game.player.ships.flatMap(ship => ship.cells)) {
    const miss = game.enemy.cells.findIndex((cell, candidate) => cell === null && game.enemy.shots[candidate] === null);
    game.fire(miss);
    game.ai.targets = [index];
    const result = game.computerTurn();
    assert.equal(result.hit, true);
  }
  assert.equal(game.status, "lost");
  assert.equal(game.fire(99).ok, false);
  assert.equal(game.computerTurn().ok, false);
});

test("setup actions cannot change ships after the battle begins", () => {
  const game = battle();
  const before = structuredClone(game.player);
  assert.equal(game.place(50).ok, false);
  assert.equal(game.undo().ok, false);
  assert.equal(game.randomize().ok, false);
  assert.equal(game.start().ok, false);
  assert.equal(game.preview(50), null);
  assert.deepEqual(game.player, before);
});

test("computer targeter uses only shot feedback, follows hits without wrapping, and never repeats", () => {
  const ai = new Targeter(() => 0);
  assert.equal(ai.choose(), 0);
  ai.record({ index: 9, hit: true, sunk: false });
  assert.deepEqual(ai.targets, [8, 19]);
  assert.equal(ai.choose(), 8);
  ai.record({ index: 8, hit: false, sunk: false });
  assert.equal(ai.choose(), 19);
  ai.record({ index: 19, hit: true, sunk: true });
  assert.deepEqual(ai.targets, []);
  while (ai.shots.size < 100) {
    const index = ai.choose();
    assert.ok(!ai.shots.has(index));
    assert.ok(index >= 0 && index < 100);
    ai.record({ index, hit: false, sunk: false });
  }
  assert.throws(() => ai.choose(), /No untried squares/);
});

test("a complete computer-opponent game always finishes within 100 shots per side", () => {
  for (let run = 0; run < 10; run++) {
    const game = battle(Math.random);
    let turns = 0;
    while (game.status === "player" && turns < 100) {
      const target = game.enemy.shots.findIndex(shot => shot === null);
      assert.equal(game.fire(target).ok, true);
      if (game.status === "computer") assert.equal(game.computerTurn().ok, true);
      turns++;
    }
    assert.ok(["won", "lost"].includes(game.status));
    assert.equal(new Set([...game.ai.shots]).size, game.player.shots.filter(Boolean).length);
  }
});

test("reset clears fleets, shots, targeting history, and restores setup", () => {
  const game = battle();
  game.fire(0);
  game.computerTurn();
  game.reset();
  assert.equal(game.status, "setup");
  assert.equal(game.player.ships.length, 0);
  assert.equal(game.enemy.ships.length, 0);
  assert.ok(game.player.shots.every(shot => shot === null));
  assert.ok(game.enemy.shots.every(shot => shot === null));
  assert.equal(game.ai.shots.size, 0);
  assert.equal(game.ai.targets.length, 0);
});
