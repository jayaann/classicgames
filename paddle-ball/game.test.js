"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { PaddleGame } = require("./game.js");

function running() {
  const game = new PaddleGame();
  game.status = "running";
  return game;
}

test("ball moves at the same pace regardless of frame rate", () => {
  const slow = running();
  const fast = running();
  for (let i = 0; i < 30; i++) slow.update(1 / 30);
  for (let i = 0; i < 144; i++) fast.update(1 / 144);
  assert.ok(Math.abs(slow.ball.x - fast.ball.x) < 0.001);
  assert.ok(Math.abs(slow.ball.y - fast.ball.y) < 0.001);
  assert.ok(Math.abs(Math.hypot(slow.ball.vx, slow.ball.vy) - 260) < 0.001);
});

test("ball rebounds from the left, right, and top walls", () => {
  for (const [x, y, vx, vy, axis, sign] of [
    [8, 100, -90, -100, "vx", 1],
    [392, 100, 90, -100, "vx", -1],
    [200, 8, 90, -100, "vy", 1]
  ]) {
    const game = running();
    Object.assign(game.ball, { x, y, vx, vy });
    game.update(0.04);
    assert.equal(Math.sign(game.ball[axis]), sign);
    assert.equal(game.status, "running");
    assert.equal(game.score, 0);
  }
});

test("paddle catch bounces upward, scores once, and preserves ball speed", () => {
  const game = running();
  Object.assign(game.ball, { x: 200, y: 450, vx: 0, vy: game.speed });
  game.update(0.1);
  assert.ok(game.ball.vy < 0);
  assert.equal(game.score, 1);
  assert.ok(Math.abs(Math.hypot(game.ball.vx, game.ball.vy) - 260) < 0.001);
  game.update(0.1);
  assert.equal(game.score, 1);
});

test("catching opposite paddle edges aims the ball in opposite directions", () => {
  for (const x of [154, 246]) {
    const game = running();
    Object.assign(game.ball, { x, y: 450, vx: 0, vy: game.speed });
    game.update(0.1);
    assert.equal(Math.sign(game.ball.vx), x < 200 ? -1 : 1);
    assert.ok(game.ball.vy < 0);
    assert.equal(game.score, 1);
  }
});

test("missing the paddle loses the game instead of bouncing off the bottom", () => {
  const game = running();
  Object.assign(game.ball, { x: 30, y: 450, vx: 0, vy: 180 });
  for (let i = 0; i < 6; i++) game.update(0.1);
  assert.equal(game.status, "over");
  assert.equal(game.score, 0);
  assert.ok(game.ball.vy > 0);
});

test("paddle cannot rescue a ball that has already passed below it", () => {
  const game = running();
  Object.assign(game.ball, { x: 200, y: 480, vx: 0, vy: 180 });
  for (let i = 0; i < 4; i++) game.update(0.1);
  assert.equal(game.status, "over");
  assert.equal(game.score, 0);
});

test("keyboard and pointer movement stay inside the court", () => {
  const game = running();
  game.moveTo(-100);
  assert.equal(game.paddle.x, 0);
  game.update(0.1, -1);
  assert.equal(game.paddle.x, 0);
  game.moveTo(1000);
  assert.equal(game.paddle.x, 296);
  game.update(0.1, 1);
  assert.equal(game.paddle.x, 296);
  game.moveTo(200);
  game.update(0.1, 1);
  assert.ok(Math.abs(game.paddle.x - 190) < 0.001);
});

test("pause freezes play, reset clears score and restores initial positions", () => {
  const game = running();
  game.status = "paused";
  const before = structuredClone({ ball: game.ball, paddle: game.paddle });
  game.update(0.1, 1);
  game.moveTo(300);
  assert.deepEqual({ ball: game.ball, paddle: game.paddle }, before);
  game.score = 12;
  game.reset();
  assert.equal(game.status, "ready");
  assert.equal(game.score, 0);
  assert.equal(game.ball.x, 200);
  game.moveTo(100);
  assert.equal(game.ball.x, 100);
});

test("pace changes speed without changing direction, position, score, or status", () => {
  const game = running();
  game.update(0.1);
  game.score = 3;
  const { x, y, vx, vy } = game.ball;
  for (const speed of [180, 360, 260]) {
    game.setSpeed(speed);
    assert.ok(Math.abs(Math.hypot(game.ball.vx, game.ball.vy) - speed) < 0.001);
    assert.ok(Math.abs(game.ball.vx / game.ball.vy - vx / vy) < 0.001);
    assert.equal(game.ball.x, x);
    assert.equal(game.ball.y, y);
    assert.equal(game.score, 3);
    assert.equal(game.status, "running");
  }
});

test("each selected pace survives paddle returns and restarts", () => {
  for (const speed of [180, 260, 360]) {
    const game = running();
    game.setSpeed(speed);
    Object.assign(game.ball, { x: 180, y: 455, vx: 0, vy: speed });
    game.update(0.05);
    assert.equal(game.score, 1);
    assert.ok(game.ball.vy < 0);
    assert.ok(Math.abs(Math.hypot(game.ball.vx, game.ball.vy) - speed) < 0.001);
    game.reset();
    assert.equal(game.status, "ready");
    assert.ok(Math.abs(Math.hypot(game.ball.vx, game.ball.vy) - speed) < 0.001);
  }
});

test("pace can be changed while paused without resuming or moving the ball", () => {
  const game = running();
  game.status = "paused";
  const { x, y } = game.ball;
  game.setSpeed(180);
  game.update(0.1);
  assert.equal(game.status, "paused");
  assert.equal(game.ball.x, x);
  assert.equal(game.ball.y, y);
  assert.ok(Math.abs(Math.hypot(game.ball.vx, game.ball.vy) - 180) < 0.001);
});

test("invalid pace is rejected without changing game speed", () => {
  const game = running();
  for (const speed of [0, -1, NaN, Infinity, "120"]) {
    assert.throws(() => game.setSpeed(speed), RangeError);
    assert.equal(game.speed, 260);
  }
});
