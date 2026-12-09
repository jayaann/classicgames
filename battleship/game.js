(function (root) {
  "use strict";

  const FLEET = [
    { name: "Carrier", length: 5 },
    { name: "Battleship", length: 4 },
    { name: "Cruiser", length: 3 },
    { name: "Submarine", length: 3 },
    { name: "Destroyer", length: 2 }
  ];
  const validIndex = index => Number.isInteger(index) && index >= 0 && index < 100;
  const emptyBoard = () => ({ cells: Array(100).fill(null), shots: Array(100).fill(null), ships: [] });

  function placement(board, length, index, vertical) {
    if (!validIndex(index)) return null;
    const row = Math.floor(index / 10);
    const column = index % 10;
    if ((vertical ? row : column) + length > 10) return null;
    const cells = Array.from({ length }, (_, step) => index + step * (vertical ? 10 : 1));
    return cells.every(cell => board.cells[cell] === null) ? cells : null;
  }

  function addShip(board, ship, cells) {
    const id = board.ships.length;
    board.ships.push({ ...ship, cells, hits: 0 });
    cells.forEach(index => { board.cells[index] = id; });
  }

  function randomFleet(random) {
    const board = emptyBoard();
    for (const ship of FLEET) {
      const options = [];
      for (let index = 0; index < 100; index++) {
        for (const vertical of [false, true]) {
          const cells = placement(board, ship.length, index, vertical);
          if (cells) options.push(cells);
        }
      }
      addShip(board, ship, options[Math.floor(random() * options.length)]);
    }
    return board;
  }

  function shoot(board, index) {
    if (!validIndex(index)) return { ok: false, reason: "Choose a square on the grid." };
    if (board.shots[index] !== null) return { ok: false, reason: "That square has already been targeted. Choose another." };
    const id = board.cells[index];
    const hit = id !== null;
    board.shots[index] = hit ? "hit" : "miss";
    if (!hit) return { ok: true, index, hit: false, sunk: false };
    const ship = board.ships[id];
    ship.hits++;
    const sunk = ship.hits === ship.length;
    return { ok: true, index, hit: true, sunk, ...(sunk ? { name: ship.name } : {}) };
  }

  class Targeter {
    constructor(random = Math.random) {
      this.random = random;
      this.shots = new Set();
      this.targets = [];
    }

    choose() {
      while (this.targets.length) {
        const index = this.targets.shift();
        if (!this.shots.has(index)) return index;
      }
      const remaining = Array.from({ length: 100 }, (_, index) => index).filter(index => !this.shots.has(index));
      const parity = remaining.filter(index => (Math.floor(index / 10) + index % 10) % 2 === 0);
      const pool = parity.length ? parity : remaining;
      if (!pool.length) throw new Error("No untried squares remain.");
      return pool[Math.floor(this.random() * pool.length)];
    }

    record({ index, hit, sunk }) {
      this.shots.add(index);
      if (sunk) {
        this.targets = [];
        return;
      }
      if (!hit) return;
      const row = Math.floor(index / 10);
      const column = index % 10;
      const neighbors = [];
      if (column < 9) neighbors.push(index + 1);
      if (column > 0) neighbors.push(index - 1);
      if (row < 9) neighbors.push(index + 10);
      if (row > 0) neighbors.push(index - 10);
      this.targets.unshift(...neighbors.filter(cell => !this.shots.has(cell) && !this.targets.includes(cell)));
    }
  }

  class BattleshipGame {
    constructor(random = Math.random) {
      this.random = random;
      this.reset();
    }

    reset() {
      this.player = emptyBoard();
      this.enemy = emptyBoard();
      this.ai = new Targeter(this.random);
      this.status = "setup";
    }

    preview(index, vertical = false) {
      if (this.status !== "setup" || this.player.ships.length === FLEET.length) return null;
      return placement(this.player, FLEET[this.player.ships.length].length, index, vertical);
    }

    place(index, vertical = false) {
      if (this.status !== "setup") return { ok: false, reason: "Ships cannot be moved after the battle begins." };
      if (this.player.ships.length === FLEET.length) return { ok: false, reason: "Your fleet is ready. Start the battle, or undo a placement." };
      const cells = this.preview(index, vertical);
      if (!cells) return { ok: false, reason: "The ship must stay inside the grid and cannot overlap another ship." };
      addShip(this.player, FLEET[this.player.ships.length], cells);
      return { ok: true };
    }

    undo() {
      if (this.status !== "setup") return { ok: false, reason: "Ships cannot be moved after the battle begins." };
      const ship = this.player.ships.pop();
      if (!ship) return { ok: false, reason: "No ships have been placed yet." };
      ship.cells.forEach(index => { this.player.cells[index] = null; });
      return { ok: true };
    }

    randomize() {
      if (this.status !== "setup") return { ok: false, reason: "Start a new game to rearrange your fleet." };
      this.player = randomFleet(this.random);
      return { ok: true };
    }

    start() {
      if (this.status !== "setup") return { ok: false, reason: "The battle has already started." };
      if (this.player.ships.length !== FLEET.length) return { ok: false, reason: "Place all five ships before starting the battle." };
      this.enemy = randomFleet(this.random);
      this.status = "player";
      return { ok: true };
    }

    fire(index) {
      if (this.status !== "player") return { ok: false, reason: this.status === "computer" ? "Wait for the computer's turn." : "Start a battle before firing." };
      const result = shoot(this.enemy, index);
      if (result.ok) this.status = this.enemy.ships.every(ship => ship.hits === ship.length) ? "won" : "computer";
      return result;
    }

    computerTurn() {
      if (this.status !== "computer") return { ok: false, reason: "It is not the computer's turn." };
      const result = shoot(this.player, this.ai.choose());
      if (!result.ok) throw new Error(result.reason);
      this.ai.record(result);
      this.status = this.player.ships.every(ship => ship.hits === ship.length) ? "lost" : "player";
      return result;
    }
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { BattleshipGame, Targeter, FLEET };
  else Object.assign(root, { BattleshipGame, FLEET });
})(globalThis);
