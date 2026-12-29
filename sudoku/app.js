"use strict";

const game = new SudokuGame();
const board = document.getElementById("board");
const difficulty = document.getElementById("difficulty");
const statusLabel = document.getElementById("status");
const pauseButton = document.getElementById("pause");
const pauseOverlay = document.getElementById("pause-overlay");
const notesButton = document.getElementById("notes");
const confirmPanel = document.getElementById("confirm");
const cells = [];
const numberButtons = [];
let selected = game.puzzle.findIndex(value => !value);
let noteMode = false;
let checkedErrors = new Set();
let pendingConfirm = null;
let returnFocus = null;

for (let row = 0; row < 9; row++) {
  const rowElement = document.createElement("div");
  rowElement.setAttribute("role", "row");
  for (let column = 0; column < 9; column++) {
    const index = row * 9 + column;
    const cell = document.createElement("button");
    cell.type = "button";
    cell.dataset.index = index;
    cell.setAttribute("role", "gridcell");
    cell.setAttribute("aria-rowindex", row + 1);
    cell.setAttribute("aria-colindex", column + 1);
    cell.addEventListener("click", () => select(index));
    cell.addEventListener("focus", () => {
      if (selected !== index && game.status !== "paused") { selected = index; render(); }
    });
    rowElement.append(cell);
    cells.push(cell);
  }
  board.append(rowElement);
}
for (let value = 1; value <= 9; value++) {
  const button = document.createElement("button");
  button.type = "button";
  button.textContent = value;
  button.dataset.value = value;
  button.setAttribute("aria-label", `Enter ${value}`);
  button.addEventListener("click", () => enter(value));
  document.getElementById("keypad").append(button);
  numberButtons.push(button);
}

function formatTime(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function updateTime() { document.getElementById("time").textContent = formatTime(game.seconds); }
function say(message) { statusLabel.textContent = message; }

function render() {
  const conflicts = game.conflicts();
  const paused = game.status === "paused";
  const won = game.status === "won";
  const selectedValue = game.values[selected];
  cells.forEach((cell, index) => {
    const row = Math.floor(index / 9), column = index % 9;
    cell.className = "cell";
    if (column === 2 || column === 5) cell.classList.add("box-right");
    if (row === 2 || row === 5) cell.classList.add("box-bottom");
    if (column === 8) cell.classList.add("edge-right");
    if (row === 8) cell.classList.add("edge-bottom");
    if (game.puzzle[index]) cell.classList.add("given");
    if (peers(index, selected)) cell.classList.add("peer");
    if (selectedValue && game.values[index] === selectedValue) cell.classList.add("same-number");
    if (conflicts.has(index)) cell.classList.add("conflict");
    if (checkedErrors.has(index)) cell.classList.add("checked-error");
    if (index === selected) cell.classList.add("selected");
    cell.tabIndex = index === selected ? 0 : -1;
    cell.setAttribute("aria-selected", String(index === selected));
    cell.setAttribute("aria-readonly", String(Boolean(game.puzzle[index]) || won || paused));
    cell.setAttribute("aria-invalid", String(conflicts.has(index) || checkedErrors.has(index)));
    cell.replaceChildren();
    const notes = [];
    if (game.values[index]) cell.textContent = game.values[index];
    else if (game.notes[index]) {
      const pencil = document.createElement("span");
      pencil.className = "pencil";
      pencil.setAttribute("aria-hidden", "true");
      for (let value = 1; value <= 9; value++) {
        const mark = document.createElement("span");
        if (game.notes[index] & 1 << (value - 1)) { mark.textContent = value; notes.push(value); }
        pencil.append(mark);
      }
      cell.append(pencil);
    }
    cell.setAttribute("aria-label", `Row ${row + 1}, column ${column + 1}: ${game.values[index] || (notes.length ? `notes ${notes.join(", ")}` : "empty")}${game.puzzle[index] ? ", given" : ""}${conflicts.has(index) ? ", repeated number" : checkedErrors.has(index) ? ", incorrect entry" : ""}`);
  });
  board.style.visibility = paused ? "hidden" : "visible";
  board.inert = paused;
  board.setAttribute("aria-hidden", String(paused));
  pauseOverlay.hidden = !paused;
  pauseButton.disabled = game.status === "ready" || won;
  pauseButton.textContent = paused ? "RESUME" : "PAUSE";
  notesButton.setAttribute("aria-pressed", String(noteMode));
  document.getElementById("undo").disabled = paused || !game.history.length;
  for (const id of ["notes", "erase", "hint", "check"]) document.getElementById(id).disabled = paused || won;
  numberButtons.forEach((button, index) => {
    const count = game.values.filter(value => value === index + 1).length;
    button.classList.toggle("complete", count === 9);
    button.disabled = paused || won;
    button.setAttribute("aria-label", `${noteMode ? "Toggle note" : "Enter"} ${index + 1}, ${count} on board`);
  });
  difficulty.value = game.difficulty;
  document.getElementById("level-label").textContent = LEVELS[game.difficulty].label.toUpperCase();
  document.getElementById("filled").textContent = `${game.values.filter(Boolean).length} / 81`;
  document.getElementById("victory").hidden = !won;
  if (won) document.getElementById("victory-text").textContent = `${LEVELS[game.difficulty].label} completed in ${formatTime(game.seconds)}, with ${game.hintsUsed} ${game.hintsUsed === 1 ? "hint" : "hints"}.`;
  updateTime();
}

function select(index, focus = false) {
  if (game.status === "paused") return;
  selected = index;
  render();
  if (focus) cells[selected].focus({ preventScroll: true });
}

function finishAction(result) {
  if (result.ok) {
    checkedErrors.clear();
    if (result.index !== undefined) selected = result.index;
    render();
  }
  say(result.message);
  return result.ok;
}

function enter(value) {
  const result = game.setValue(selected, value, noteMode && value !== 0);
  if (finishAction(result) && game.status !== "won" && game.conflicts().has(selected)) say("That number repeats in this row, column, or box. Use Undo or Erase to change it.");
}

notesButton.addEventListener("click", () => {
  noteMode = !noteMode;
  render();
  say(noteMode ? "Pencil notes on. Choose numbers to mark possible answers." : "Pencil notes off. Numbers will be entered as answers.");
});
document.getElementById("erase").addEventListener("click", () => enter(0));
document.getElementById("undo").addEventListener("click", () => finishAction(game.undo()));
document.getElementById("hint").addEventListener("click", () => finishAction(game.hint(selected)));
document.getElementById("check").addEventListener("click", () => {
  checkedErrors = new Set(game.mistakes());
  render();
  say(checkedErrors.size ? `${checkedErrors.size} ${checkedErrors.size === 1 ? "entry needs" : "entries need"} another look. Highlighted squares do not match the solution.` : "All entered numbers are correct so far. Keep going!");
});

function togglePause() {
  if (!confirmPanel.hidden) return;
  if (game.status === "paused") {
    game.resume(); render(); cells[selected].focus({ preventScroll: true }); say("Welcome back. Pick up where you left off.");
  } else if (game.status === "running") {
    game.pause(); render(); document.getElementById("resume").focus({ preventScroll: true }); say("Puzzle paused. Your clock is stopped.");
  }
}
pauseButton.addEventListener("click", togglePause);
document.getElementById("resume").addEventListener("click", togglePause);

function resetPuzzle(level, restart = false) {
  if (restart) game.restart(); else game.newGame(level);
  noteMode = false;
  checkedErrors.clear();
  selected = game.puzzle.findIndex(value => !value);
  render();
  say(restart ? "Same puzzle, a fresh start. Your entries and timer have been cleared." : `${LEVELS[level].label} puzzle ready. Every puzzle has exactly one solution.`);
  cells[selected].focus({ preventScroll: true });
}

function requestPuzzle(level, restart = false) {
  if (!game.history.length || game.status === "won") { resetPuzzle(level, restart); return; }
  const wasRunning = game.status === "running";
  if (wasRunning) game.pause();
  pendingConfirm = { level, restart, wasRunning };
  returnFocus = document.activeElement;
  render();
  document.getElementById("confirm-title").textContent = restart ? "Restart this puzzle?" : "Start a new puzzle?";
  document.getElementById("confirm-text").textContent = restart ? "Your entries, notes, and timer will be cleared. The puzzle will stay the same." : `Your entries will be cleared for a new ${LEVELS[level].label.toLowerCase()} puzzle.`;
  document.querySelector("main").inert = true;
  confirmPanel.hidden = false;
  document.getElementById("confirm-no").focus();
}

function closeConfirm(resume = true) {
  const action = pendingConfirm;
  pendingConfirm = null;
  confirmPanel.hidden = true;
  document.querySelector("main").inert = false;
  if (resume && action?.wasRunning) game.resume();
  render();
  returnFocus?.focus({ preventScroll: true });
  return action;
}
document.getElementById("new-game").addEventListener("click", () => requestPuzzle(game.difficulty));
document.getElementById("play-again").addEventListener("click", () => requestPuzzle(game.difficulty));
document.getElementById("restart").addEventListener("click", () => requestPuzzle(game.difficulty, true));
difficulty.addEventListener("change", () => { const level = difficulty.value; difficulty.value = game.difficulty; requestPuzzle(level); });
document.getElementById("confirm-no").addEventListener("click", () => closeConfirm());
document.getElementById("confirm-yes").addEventListener("click", () => { const action = closeConfirm(false); if (action) resetPuzzle(action.level, action.restart); });

board.addEventListener("keydown", event => {
  const row = Math.floor(selected / 9), column = selected % 9;
  const moves = { ArrowLeft: row * 9 + Math.max(0, column - 1), ArrowRight: row * 9 + Math.min(8, column + 1), ArrowUp: Math.max(0, row - 1) * 9 + column, ArrowDown: Math.min(8, row + 1) * 9 + column, Home: row * 9, End: row * 9 + 8 };
  if (Object.hasOwn(moves, event.key)) { event.preventDefault(); select(moves[event.key], true); }
  if (event.key === " " || event.key === "Enter") { event.preventDefault(); select(Number(event.target.closest(".cell").dataset.index)); }
});
document.addEventListener("keydown", event => {
  if (event.ctrlKey || event.metaKey || event.altKey || /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
  if (!confirmPanel.hidden) {
    if (event.key === "Escape") { event.preventDefault(); closeConfirm(); }
    if (event.key === "Tab") {
      event.preventDefault();
      (document.activeElement.id === "confirm-yes" ? document.getElementById("confirm-no") : document.getElementById("confirm-yes")).focus();
    }
    return;
  }
  if (event.key === "p" || event.key === "P" || event.key === "Escape") { event.preventDefault(); if (!event.repeat) togglePause(); return; }
  if (game.status === "paused" || game.status === "won") return;
  if (event.key === "n" || event.key === "N") { event.preventDefault(); if (!event.repeat) notesButton.click(); }
  else if (/^[1-9]$/.test(event.key)) { event.preventDefault(); if (!event.repeat) enter(Number(event.key)); }
  else if (["Backspace", "Delete", "0"].includes(event.key)) { event.preventDefault(); if (!event.repeat) enter(0); }
});
function autoPause() {
  if (game.status === "running" && confirmPanel.hidden) { game.pause(); render(); say("Puzzle paused while you were away."); }
}
window.addEventListener("blur", autoPause);
document.addEventListener("visibilitychange", () => { if (document.hidden) autoPause(); });
setInterval(updateTime, 250);
render();
