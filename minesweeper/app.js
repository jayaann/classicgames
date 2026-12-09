"use strict";

const board = document.getElementById("board");
const difficulty = document.getElementById("difficulty");
const statusLabel = document.getElementById("status");
const counter = document.getElementById("counter");
const timer = document.getElementById("timer");
const flagButton = document.getElementById("flag-mode");
const mouth = document.getElementById("mouth");
const eyes = document.getElementById("eyes");
const shades = document.getElementById("shades");
let game = new MinesGame();
let flagMode = false;
let buttons = [];
let focused = 0;

function renderClock() {
  timer.textContent = String(Math.min(999, game.seconds)).padStart(3, "0");
}

function paint() {
  const lost = game.status === "over";
  buttons.forEach((button, index) => {
    const cell = game.cells[index];
    const visibleMine = lost && cell.mine && !cell.flagged;
    const wrong = lost && cell.flagged && !cell.mine;
    button.className = "cell";
    button.textContent = "";
    delete button.dataset.number;
    let label = "covered";
    if (cell.flagged && !wrong) {
      button.classList.add("flagged");
      button.textContent = "\u2691";
      label = "flagged";
    } else if (wrong) {
      button.classList.add("revealed", "wrong");
      button.textContent = "\u00d7";
      label = "incorrect flag";
    } else if (visibleMine) {
      button.classList.add("revealed", "mine");
      if (index === game.exploded) button.classList.add("exploded");
      button.textContent = "\u2739";
      label = "mine";
    } else if (cell.revealed) {
      button.classList.add("revealed");
      if (cell.adjacent) {
        button.textContent = cell.adjacent;
        button.dataset.number = cell.adjacent;
      }
      label = cell.adjacent ? `${cell.adjacent} adjacent ${cell.adjacent === 1 ? "mine" : "mines"}` : "empty";
    }
    button.setAttribute("aria-label", `Row ${Math.floor(index / game.columns) + 1}, column ${index % game.columns + 1}: ${label}`);
  });
  counter.textContent = game.remaining < 0 ? `-${String(-game.remaining).padStart(2, "0")}` : String(game.remaining).padStart(3, "0");
  counter.setAttribute("aria-label", `${game.remaining} mines minus flags`);
  eyes.style.display = lost || game.status === "won" ? "none" : "";
  shades.toggleAttribute("hidden", game.status !== "won");
  mouth.setAttribute("d", lost ? "M9 24 Q16 16 23 24 M8 9 L14 15 M14 9 L8 15 M18 9 L24 15 M24 9 L18 15" : "M9 19 Q16 27 23 19");
  if (lost) statusLabel.textContent = "Boom! Click the smiley to try again.";
  else if (game.status === "won") statusLabel.textContent = `You win! All mines found in ${game.seconds} seconds.`;
  else if (game.status === "ready") statusLabel.textContent = "Click any square to begin.";
  else statusLabel.textContent = `${game.revealed} of ${game.cells.length - game.mines} safe squares revealed.`;
  renderClock();
}

function newGame() {
  game = new MinesGame(difficulty.value);
  flagMode = false;
  flagButton.setAttribute("aria-pressed", "false");
  flagButton.textContent = "\u2691 Flag mode: OFF";
  board.replaceChildren();
  board.style.gridTemplateColumns = `repeat(${game.columns}, 28px)`;
  board.setAttribute("aria-rowcount", game.rows);
  board.setAttribute("aria-colcount", game.columns);
  buttons = [];
  focused = 0;
  for (let row = 0; row < game.rows; row++) {
    const rowElement = document.createElement("div");
    rowElement.setAttribute("role", "row");
    for (let column = 0; column < game.columns; column++) {
      const button = document.createElement("button");
      const index = row * game.columns + column;
      button.type = "button";
      button.dataset.index = index;
      button.setAttribute("role", "gridcell");
      button.setAttribute("aria-rowindex", row + 1);
      button.setAttribute("aria-colindex", column + 1);
      button.tabIndex = index === 0 ? 0 : -1;
      buttons.push(button);
      rowElement.append(button);
    }
    board.append(rowElement);
  }
  document.querySelector(".board-scroll").scrollLeft = 0;
  paint();
}

function focusCell(index, moveFocus = true) {
  buttons[focused].tabIndex = -1;
  focused = index;
  buttons[focused].tabIndex = 0;
  if (moveFocus) buttons[focused].focus({ preventScroll: true });
}

function activate(index) {
  focusCell(index, false);
  if (flagMode) game.toggleFlag(index);
  else game.reveal(index);
  paint();
}

board.addEventListener("focusin", event => {
  const button = event.target.closest("[data-index]");
  if (button) focusCell(Number(button.dataset.index), false);
});
board.addEventListener("click", event => {
  const button = event.target.closest("[data-index]");
  if (!button) return;
  activate(Number(button.dataset.index));
});
board.addEventListener("contextmenu", event => {
  const button = event.target.closest("[data-index]");
  if (!button) return;
  event.preventDefault();
  const index = Number(button.dataset.index);
  focusCell(index, false);
  game.toggleFlag(index);
  paint();
});
board.addEventListener("keydown", event => {
  const button = event.target.closest("[data-index]");
  if (!button || event.ctrlKey || event.metaKey || event.altKey) return;
  const index = Number(button.dataset.index);
  const row = Math.floor(index / game.columns);
  const column = index % game.columns;
  const moves = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [-1, 0], ArrowDown: [1, 0] };
  if (moves[event.key]) {
    event.preventDefault();
    const [dy, dx] = moves[event.key];
    const nextRow = Math.max(0, Math.min(game.rows - 1, row + dy));
    const nextColumn = Math.max(0, Math.min(game.columns - 1, column + dx));
    const next = nextRow * game.columns + nextColumn;
    focusCell(next);
    buttons[next].scrollIntoView({ block: "nearest", inline: "nearest" });
  } else if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    if (!event.repeat) activate(index);
  } else if (event.key.toLowerCase() === "f") {
    event.preventDefault();
    if (!event.repeat) { game.toggleFlag(index); paint(); }
  }
});
flagButton.addEventListener("click", () => {
  flagMode = !flagMode;
  flagButton.setAttribute("aria-pressed", String(flagMode));
  flagButton.textContent = `\u2691 Flag mode: ${flagMode ? "ON" : "OFF"}`;
});
document.getElementById("reset").addEventListener("click", newGame);
difficulty.addEventListener("change", newGame);
document.getElementById("help").addEventListener("click", event => {
  const instructions = document.getElementById("instructions");
  instructions.hidden = !instructions.hidden;
  event.currentTarget.setAttribute("aria-expanded", String(!instructions.hidden));
});
setInterval(renderClock, 250);
newGame();
