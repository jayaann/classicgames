"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { SnakeGame } = require("./snake.js");
const { readFileSync } = require("node:fs");
const vm = require("node:vm");

function running(size = 20) {
  const game = new SnakeGame(size, () => 0);
  game.status = "running";
  return game;
}

test("browser timer uses slower paces, gentle acceleration, and a safe speed cap", () => {
  const html = readFileSync(`${__dirname}/index.html`, "utf8");
  const options = [...html.matchAll(/<option value="(\d+)"( selected)?>/g)];
  const elements = new Map();
  let delay;
  const sandbox = vm.createContext({
    SnakeGame,
    console,
    localStorage: { getItem: () => null },
    setTimeout: (_callback, milliseconds) => { delay = milliseconds; return 1; },
    clearTimeout: () => {},
    window: { addEventListener: () => {} },
    document: {
      addEventListener: () => {},
      querySelectorAll: () => [],
      getElementById: id => {
        if (!elements.has(id)) elements.set(id, {
          width: 400, height: 400,
          value: options.find(option => option[2])[1],
          addEventListener: () => {},
          getContext: () => ({ fillRect: () => {} })
        });
        return elements.get(id);
      }
    }
  });
  vm.runInContext(readFileSync(`${__dirname}/app.js`, "utf8"), sandbox);
  vm.runInContext("game.status = 'running'; schedule()", sandbox);
  assert.equal(delay, 220);
  for (const [index, option] of options.entries()) {
    elements.get("speed").value = option[1];
    vm.runInContext("game.score = 0; schedule()", sandbox);
    assert.equal(delay, [280, 220, 160][index]);
    vm.runInContext("game.score = 50; schedule()", sandbox);
    assert.equal(delay, Number(option[1]) - 4);
    vm.runInContext("game.score = 10000; schedule()", sandbox);
    assert.equal(delay, 120);
  }
});

test("starts with three segments and food outside the snake", () => {
  const game = new SnakeGame();
  assert.equal(game.status, "ready");
  assert.equal(game.snake.length, 3);
  assert.ok(!game.snake.some(part => part.x === game.food.x && part.y === game.food.y));
});

test("moves one cell without growing and ignores reverse input", () => {
  const game = running();
  game.turn("left");
  game.tick();
  assert.deepEqual(game.snake[0], { x: 11, y: 10 });
  assert.equal(game.snake.length, 3);
});

test("queues rapid valid turns without permitting a reversal", () => {
  const game = running();
  game.turn("up");
  game.turn("down");
  game.turn("left");
  game.turn("down");
  game.tick();
  assert.deepEqual(game.snake[0], { x: 10, y: 9 });
  game.tick();
  assert.deepEqual(game.snake[0], { x: 9, y: 9 });
});

test("food grows snake, awards points and respawns in a free cell", () => {
  const game = running();
  game.food = { x: 11, y: 10 };
  game.tick();
  assert.equal(game.score, 10);
  assert.equal(game.snake.length, 4);
  assert.ok(!game.snake.some(part => part.x === game.food.x && part.y === game.food.y));
});

test("wall and body collisions end the game", () => {
  const game = running(6);
  for (let i = 0; i < 3; i++) game.tick();
  assert.equal(game.status, "over");
  const other = running();
  other.snake = [{ x: 3, y: 3 }, { x: 3, y: 4 }, { x: 4, y: 4 }, { x: 4, y: 3 }, { x: 4, y: 2 }];
  other.tick();
  assert.equal(other.status, "over");
});

test("moving into the vacating tail is legal", () => {
  const game = running();
  game.snake = [{ x: 3, y: 3 }, { x: 3, y: 4 }, { x: 4, y: 4 }, { x: 4, y: 3 }];
  game.tick();
  assert.equal(game.status, "running");
  assert.deepEqual(game.snake[0], { x: 4, y: 3 });
});

test("paused game does not move or queue input, reset restores initial state", () => {
  const game = running();
  game.status = "paused";
  const before = structuredClone(game.snake);
  game.turn("up");
  game.tick();
  assert.deepEqual(game.snake, before);
  assert.equal(game.turns.length, 0);
  game.score = 100;
  game.reset();
  assert.equal(game.score, 0);
  assert.equal(game.status, "ready");
  assert.equal(game.snake.length, 3);
});

test("eating the final free cell wins without looping on food placement", () => {
  const game = running(6);
  game.snake = [{ x: 4, y: 0 }];
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 6; x++) {
      if (y === 0 && (x === 4 || x === 5)) continue;
      game.snake.push({ x, y });
    }
  }
  game.food = { x: 5, y: 0 };
  game.tick();
  assert.equal(game.status, "won");
  assert.equal(game.snake.length, 36);
  assert.equal(game.food, null);
});
