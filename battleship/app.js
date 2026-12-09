"use strict";

const game = new BattleshipGame();
const playerGrid = document.getElementById("player-grid");
const enemyGrid = document.getElementById("enemy-grid");
const statusLabel = document.getElementById("status");
const phaseLabel = document.getElementById("phase");
const rotateButton = document.getElementById("rotate");
const startButton = document.getElementById("start");
const undoButton = document.getElementById("undo");
const playerButtons = [];
const enemyButtons = [];
const focused = { player: 0, enemy: 0 };
const transmissions = [];
let vertical = false;
let previewIndex = null;
let lastPlayerShot = null;
let lastEnemyShot = null;
let computerTimer;

const coordinate = index => `${String.fromCharCode(65 + Math.floor(index / 10))}${index % 10 + 1}`;

function buildGrid(grid, buttons, side) {
  const heading = document.createElement("div");
  heading.setAttribute("role", "row");
  for (let column = 0; column <= 10; column++) {
    const label = document.createElement("span");
    label.className = "axis top";
    label.setAttribute("role", "columnheader");
    label.textContent = column || "";
    heading.append(label);
  }
  grid.append(heading);
  for (let row = 0; row < 10; row++) {
    const rowElement = document.createElement("div");
    rowElement.setAttribute("role", "row");
    const label = document.createElement("span");
    label.className = "axis";
    label.setAttribute("role", "rowheader");
    label.textContent = String.fromCharCode(65 + row);
    rowElement.append(label);
    for (let column = 0; column < 10; column++) {
      const index = row * 10 + column;
      const button = document.createElement("button");
      button.type = "button";
      button.className = "cell";
      button.dataset.index = index;
      button.dataset.side = side;
      button.setAttribute("role", "gridcell");
      button.setAttribute("aria-rowindex", row + 2);
      button.setAttribute("aria-colindex", column + 2);
      button.tabIndex = index === 0 ? 0 : -1;
      buttons.push(button);
      rowElement.append(button);
    }
    grid.append(rowElement);
  }
}

function renderFleet(id, board, own) {
  const container = document.getElementById(id);
  container.replaceChildren();
  FLEET.forEach((type, index) => {
    const ship = board.ships[index];
    const sunk = ship && ship.hits === ship.length;
    const pending = own && game.status === "setup" && !ship;
    const item = document.createElement("span");
    item.className = `fleet-item${sunk ? " sunk" : ""}${pending ? " pending" : ""}${pending && index === board.ships.length ? " current" : ""}`;
    item.setAttribute("aria-label", `${type.name}, ${type.length} squares: ${sunk ? "sunk" : pending ? "not placed" : own ? "afloat" : "not sunk"}`);
    const segments = document.createElement("span");
    segments.className = "segments";
    segments.setAttribute("aria-hidden", "true");
    for (let n = 0; n < type.length; n++) segments.append(document.createElement("i"));
    item.append(segments, document.createTextNode(type.name));
    container.append(item);
  });
}

function renderBoard(board, buttons, own, ended) {
  buttons.forEach((button, index) => {
    const ship = board.cells[index] === null ? null : board.ships[board.cells[index]];
    const shot = board.shots[index];
    const sunk = ship && ship.hits === ship.length;
    const shown = ship && (own || ended || sunk);
    button.className = "cell";
    button.textContent = "";
    let label = "untried water";
    if (shown) {
      button.classList.add(own ? "ship" : "revealed-ship");
      label = `${ship.name}${sunk ? ", sunk" : ""}`;
    }
    if (shot) {
      button.classList.add(shot);
      if (shot === "hit") button.textContent = "\u00d7";
      label = shot === "hit" ? (sunk ? `sunk ${ship.name}` : "hit") : "miss";
    }
    if (sunk) button.classList.add("sunk");
    if (index === (own ? lastEnemyShot : lastPlayerShot)) button.classList.add("last");
    button.setAttribute("aria-label", `${coordinate(index)}: ${label}`);
    button.setAttribute("aria-disabled", String(own ? game.status !== "setup" : game.status !== "player" || Boolean(shot)));
  });
}

function drawPreview() {
  playerButtons.forEach(button => button.classList.remove("preview", "invalid"));
  if (previewIndex === null || game.status !== "setup" || game.player.ships.length === FLEET.length) return;
  const cells = game.preview(previewIndex, vertical);
  if (cells) cells.forEach(index => playerButtons[index].classList.add("preview"));
  else playerButtons[previewIndex].classList.add("invalid");
}

function render() {
  const setup = game.status === "setup";
  const ended = game.status === "won" || game.status === "lost";
  document.body.classList.toggle("battle-live", !setup);
  document.getElementById("setup").hidden = !setup;
  phaseLabel.textContent = setup ? "DEPLOY YOUR FLEET" : ended ? "BATTLE COMPLETE" : game.status === "player" ? "YOUR TURN" : "INCOMING TRANSMISSION";
  renderBoard(game.player, playerButtons, true, ended);
  renderBoard(game.enemy, enemyButtons, false, ended);
  renderFleet("player-fleet", game.player, true);
  renderFleet("enemy-fleet", game.enemy, false);
  const afloat = board => board.ships.filter(ship => ship.hits < ship.length).length;
  document.getElementById("player-afloat").textContent = setup ? `${game.player.ships.length} / 5 deployed` : `${afloat(game.player)} / 5 afloat`;
  document.getElementById("enemy-afloat").textContent = setup ? "5 ships hidden" : `${afloat(game.enemy)} / 5 afloat`;
  const fired = game.enemy.shots.filter(Boolean).length;
  const hits = game.enemy.shots.filter(shot => shot === "hit").length;
  document.getElementById("shots").textContent = `${fired} shots fired / ${hits} hits`;
  startButton.disabled = game.player.ships.length !== FLEET.length;
  undoButton.disabled = game.player.ships.length === 0;
  document.getElementById("result").hidden = !ended;
  if (ended) {
    document.getElementById("result-title").textContent = game.status === "won" ? "Victory. Clear seas." : "Your fleet is lost.";
    document.getElementById("result-text").textContent = game.status === "won" ? `All five enemy ships sunk in ${fired} shots. Well played, captain.` : "The computer sank all five ships. A fresh ocean awaits.";
  }
  drawPreview();
}

function setupMessage() {
  const next = FLEET[game.player.ships.length];
  return next ? `Place your ${next.name} (${next.length} squares).` : "All five ships deployed. Ready for battle.";
}

function logShot(actor, result) {
  const text = `${actor} ${coordinate(result.index)}: ${result.sunk ? `${result.name} sunk!` : result.hit ? "Hit!" : "Miss."}`;
  transmissions.unshift(text);
  if (transmissions.length > 8) transmissions.pop();
  const log = document.getElementById("log");
  log.replaceChildren();
  transmissions.forEach(message => {
    const item = document.createElement("li");
    item.textContent = message;
    log.append(item);
  });
  document.getElementById("log-panel").hidden = false;
  return text;
}

function focusCell(side, index, moveFocus = true) {
  const buttons = side === "player" ? playerButtons : enemyButtons;
  buttons[focused[side]].tabIndex = -1;
  focused[side] = index;
  buttons[index].tabIndex = 0;
  if (moveFocus) buttons[index].focus({ preventScroll: true });
}

function activate(side, index) {
  focusCell(side, index, false);
  if (side === "player") {
    const result = game.place(index, vertical);
    statusLabel.textContent = result.ok ? setupMessage() : result.reason;
    render();
    return;
  }
  const result = game.fire(index);
  if (!result.ok) {
    statusLabel.textContent = result.reason;
    return;
  }
  lastPlayerShot = index;
  const text = logShot("You fired at", result);
  statusLabel.textContent = game.status === "won" ? `${text} You win!` : `${text} Computer's turn...`;
  render();
  if (game.status !== "computer") return;
  computerTimer = setTimeout(() => {
    const reply = game.computerTurn();
    if (!reply.ok) throw new Error(reply.reason);
    lastEnemyShot = reply.index;
    const message = logShot("Computer fired at", reply);
    statusLabel.textContent = game.status === "lost" ? `${message} Your fleet is lost.` : `${message} Your turn.`;
    render();
  }, 650);
}

function rotate() {
  if (game.status !== "setup") return;
  vertical = !vertical;
  rotateButton.setAttribute("aria-pressed", String(vertical));
  rotateButton.textContent = `\u21bb ${vertical ? "VERTICAL" : "HORIZONTAL"}`;
  drawPreview();
}

function newGame() {
  clearTimeout(computerTimer);
  game.reset();
  vertical = false;
  previewIndex = null;
  lastPlayerShot = null;
  lastEnemyShot = null;
  transmissions.length = 0;
  document.getElementById("log").replaceChildren();
  document.getElementById("log-panel").hidden = true;
  rotateButton.setAttribute("aria-pressed", "false");
  rotateButton.textContent = "\u21bb HORIZONTAL";
  focusCell("player", 0, false);
  focusCell("enemy", 0, false);
  statusLabel.textContent = setupMessage();
  render();
}

buildGrid(playerGrid, playerButtons, "player");
buildGrid(enemyGrid, enemyButtons, "enemy");
for (const grid of [playerGrid, enemyGrid]) {
  grid.addEventListener("click", event => {
    const button = event.target.closest("[data-index]");
    if (button) activate(button.dataset.side, Number(button.dataset.index));
  });
  grid.addEventListener("focusin", event => {
    const button = event.target.closest("[data-index]");
    if (!button) return;
    focusCell(button.dataset.side, Number(button.dataset.index), false);
    if (button.dataset.side === "player") { previewIndex = Number(button.dataset.index); drawPreview(); }
  });
  grid.addEventListener("keydown", event => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const button = event.target.closest("[data-index]");
    if (!button) return;
    const index = Number(button.dataset.index);
    const moves = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
    if (moves[event.key]) {
      event.preventDefault();
      const [dy, dx] = moves[event.key];
      const row = Math.max(0, Math.min(9, Math.floor(index / 10) + dy));
      const col = Math.max(0, Math.min(9, index % 10 + dx));
      focusCell(button.dataset.side, row * 10 + col);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!event.repeat) activate(button.dataset.side, index);
    }
  });
}
playerGrid.addEventListener("pointerover", event => {
  const button = event.target.closest("[data-index]");
  if (button) { previewIndex = Number(button.dataset.index); drawPreview(); }
});
playerGrid.addEventListener("pointerleave", () => { previewIndex = null; drawPreview(); });
document.addEventListener("keydown", event => {
  if (event.key.toLowerCase() === "r" && !event.repeat && !event.ctrlKey && !event.metaKey && !event.altKey) {
    event.preventDefault();
    rotate();
  }
});
rotateButton.addEventListener("click", rotate);
document.getElementById("random").addEventListener("click", () => {
  const result = game.randomize();
  statusLabel.textContent = result.ok ? setupMessage() : result.reason;
  previewIndex = null;
  render();
});
undoButton.addEventListener("click", () => {
  const result = game.undo();
  statusLabel.textContent = result.ok ? setupMessage() : result.reason;
  render();
});
startButton.addEventListener("click", () => {
  const result = game.start();
  statusLabel.textContent = result.ok ? "Your turn. Choose a square in enemy waters." : result.reason;
  previewIndex = null;
  render();
  if (result.ok) {
    focusCell("enemy", 0);
    enemyGrid.scrollIntoView({ block: "nearest" });
  }
});
document.getElementById("new-game").addEventListener("click", newGame);
document.getElementById("play-again").addEventListener("click", () => {
  newGame();
  playerGrid.scrollIntoView({ block: "nearest" });
  focusCell("player", 0);
});
render();
