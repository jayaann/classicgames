"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { SquadronGame } = require("./game.js");

function running() {
  const game = new SquadronGame(() => .5);
  game.start();
  return game;
}

function advance(game, seconds, movement = 0, firing = false) {
  for (let elapsed = 0; elapsed < seconds; elapsed += 1 / 120) game.update(1 / 120, movement, firing);
}

test("starts ready with three ships and a complete, on-screen formation", () => {
  const game = new SquadronGame();
  assert.equal(game.status, "ready");
  assert.equal(game.enemies.length, 32);
  assert.equal(game.lives, 3);
  assert.equal(new Set(game.enemies.map(enemy => `${enemy.x},${enemy.y}`)).size, 32);
  assert.ok(game.enemies.every(enemy => enemy.x > 14 && enemy.x < 406 && enemy.y > 0));
  game.update(1, 1, true);
  assert.equal(game.time, 0);
  assert.equal(game.shots.length, 0);
});

test("movement respects both screen edges and clamps long frame gaps", () => {
  const game = running();
  game.update(100, 1);
  assert.ok(Math.abs(game.player.x - 238) < .001);
  advance(game, 2, 1);
  assert.equal(game.player.x, 404);
  advance(game, 3, -1);
  assert.equal(game.player.x, 16);
  assert.throws(() => game.update(NaN), RangeError);
  assert.throws(() => game.update(-1), RangeError);
});

test("held fire is rate limited, capped, and removes off-screen projectiles", () => {
  const game = running();
  game.enemies.forEach(enemy => { enemy.column = 0; });
  advance(game, .1, 0, true);
  assert.equal(game.shots.length, 1);
  advance(game, .5, 0, true);
  assert.equal(game.shots.length, 3);
  advance(game, .15, 0, true);
  assert.equal(game.shots.length, 3);
  advance(game, 1);
  assert.equal(game.shots.length, 0);
});

test("shots remove a single enemy and award rank-specific scores", () => {
  for (const [row, points] of [[0, 80], [1, 50], [2, 30], [3, 30]]) {
    const game = running();
    const enemy = game.enemies.find(enemy => enemy.row === row);
    game.shots = [{ x: enemy.x, y: enemy.y + 3 }];
    game.update(1 / 120);
    assert.equal(game.score, points);
    assert.equal(game.enemies.length, 31);
    assert.equal(game.shots.length, 0);
  }
});

test("diving targets the departure position and doubles an enemy's points", () => {
  const game = running();
  const enemy = game.enemies[0];
  game.dive(enemy);
  const target = enemy.targetX;
  game.player.x = 16;
  game.update(1 / 120);
  assert.equal(enemy.targetX, target);
  game.shots = [{ x: enemy.x, y: enemy.y + 4 }];
  game.update(1 / 120);
  assert.equal(game.score, 160);
});

test("surviving divers wrap above the screen and return to formation", () => {
  const game = running();
  game.invulnerable = 100;
  game.diveClock = game.bombClock = 100;
  const enemy = game.enemies[0];
  game.dive(enemy);
  let returned = false;
  for (let i = 0; i < 1000; i++) {
    game.update(1 / 120);
    if (enemy.mode === "returning") returned = true;
    if (returned && enemy.mode === "formation") break;
  }
  assert.equal(returned, true);
  assert.equal(enemy.mode, "formation");
  assert.equal(game.enemies.length, 32);
  assert.ok(Math.abs(enemy.x - game.home(enemy).x) < 2);
});

test("formation initiates diving attacks and shoots aimed bombs", () => {
  const game = running();
  advance(game, 2);
  assert.ok(game.enemies.some(enemy => enemy.mode === "diving"));
  assert.ok(game.bombs.length > 0);
  const enemy = { x: 30, y: 80 };
  game.bomb(enemy);
  const bomb = game.bombs.at(-1);
  assert.ok(bomb.vx > 0 && bomb.vy > 0);
});

test("bomb hits consume one life, clear bombs, and grant temporary protection", () => {
  const game = running();
  game.bombs = [{ x: 210, y: 510, vx: 0, vy: 0 }, { x: 210, y: 510, vx: 0, vy: 0 }];
  game.update(1 / 120);
  assert.equal(game.lives, 2);
  assert.equal(game.bombs.length, 0);
  assert.ok(game.invulnerable > 2);
  game.damage();
  assert.equal(game.lives, 2);
  advance(game, 2.5);
  game.bombs = [{ x: game.player.x, y: 510, vx: 0, vy: 0 }];
  game.update(1 / 120);
  assert.equal(game.lives, 1);
});

test("diving ship contact also costs a life", () => {
  const game = running();
  const enemy = game.enemies[0];
  game.dive(enemy);
  enemy.startX = 210;
  enemy.targetX = 210;
  enemy.startY = 509;
  game.update(1 / 120);
  assert.equal(game.lives, 2);
});

test("last life ends the mission and freezes gameplay", () => {
  const game = running();
  game.lives = 1;
  game.damage();
  assert.equal(game.status, "over");
  assert.equal(game.lives, 0);
  const snapshot = JSON.stringify(game);
  game.start();
  game.update(.1, 1, true);
  assert.equal(JSON.stringify(game), snapshot);
});

test("pause freezes state and resume continues without resetting", () => {
  const game = running();
  advance(game, .5, 1, true);
  game.pause();
  const snapshot = JSON.stringify(game);
  game.update(.1, -1, true);
  assert.equal(JSON.stringify(game), snapshot);
  game.start();
  game.update(.1);
  assert.equal(game.status, "running");
  assert.ok(game.time > .5);
});

test("clearing a wave pauses attacks and spawns a fresh harder formation", () => {
  const game = running();
  game.score = 1230;
  game.enemies = [];
  game.bombs = [{ x: 10, y: 50, vx: 0, vy: 100 }];
  game.update(.1);
  assert.ok(game.nextWave > 0);
  assert.equal(game.bombs.length, 0);
  advance(game, 1.8);
  assert.equal(game.wave, 2);
  assert.equal(game.enemies.length, 32);
  assert.equal(game.score, 1230);
  assert.equal(game.lives, 3);
  assert.equal(game.nextWave, 0);
});

test("reset clears a partial mission, attacks, score, and protection", () => {
  const game = running();
  advance(game, 4, 1, true);
  game.damage();
  game.score = 400;
  game.reset();
  assert.equal(game.status, "ready");
  assert.equal(game.score, 0);
  assert.equal(game.lives, 3);
  assert.equal(game.wave, 1);
  assert.equal(game.time, 0);
  assert.equal(game.player.x, 210);
  assert.equal(game.invulnerable, 0);
  assert.equal(game.shots.length + game.bombs.length + game.effects.length, 0);
  assert.equal(game.enemies.length, 32);
});
