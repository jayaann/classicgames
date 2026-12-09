"use strict";

const game = new BlocksGame();
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const preview = document.getElementById("next").getContext("2d");
const overlay = document.getElementById("overlay");
const startButton = document.getElementById("start");
const pauseButton = document.getElementById("pause");
const statusLabel = document.getElementById("status");
const speed = document.getElementById("speed");
const storageNote = document.getElementById("storage-note");
const colors = { I: "#79d7e8", O: "#efcf80", T: "#c1a0ec", S: "#99d6ac", Z: "#ee929f", J: "#8faef0", L: "#edb084" };
const heldPointers = new Map();
let best = 0;
let frame;
let previousTime;

try {
  const saved = Number(localStorage.getItem("pocket-blocks-best"));
  if (Number.isSafeInteger(saved) && saved >= 0) best = saved;
} catch (error) {
  console.warn("Best score storage is unavailable.", error);
  storageNote.hidden = false;
}

function block(context, x, y, size, type, ghost = false) {
  if (ghost) {
    context.strokeStyle = colors[type];
    context.lineWidth = 1.5;
    context.strokeRect(x + 3, y + 3, size - 6, size - 6);
    return;
  }
  context.fillStyle = colors[type];
  context.fillRect(x + 1, y + 1, size - 2, size - 2);
  context.fillStyle = "#ffffff44";
  context.fillRect(x + 3, y + 3, size - 6, 3);
  context.fillStyle = "#0000001f";
  context.fillRect(x + 3, y + size - 6, size - 6, 3);
}

function drawPiece(y, ghost = false) {
  const piece = game.piece;
  piece.matrix.forEach((row, dy) => row.forEach((cell, dx) => {
    if (cell && y + dy >= 0) block(ctx, (piece.x + dx) * 30, (y + dy) * 30, 30, piece.type, ghost);
  }));
}

function draw() {
  ctx.fillStyle = "#111a2a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  for (let y = 0; y < game.height; y++) {
    for (let x = 0; x < game.width; x++) {
      if (game.board[y][x]) block(ctx, x * 30, y * 30, 30, game.board[y][x]);
      else {
        ctx.strokeStyle = "#222e45";
        ctx.lineWidth = 0.5;
        ctx.strokeRect(x * 30, y * 30, 30, 30);
      }
    }
  }
  if (game.status !== "over") {
    drawPiece(game.ghostY(), true);
    drawPiece(game.piece.y);
  }
  preview.clearRect(0, 0, 100, 240);
  game.queue.forEach((type, index) => {
    const matrix = SHAPES[type];
    const cells = [];
    matrix.forEach((row, y) => row.forEach((cell, x) => { if (cell) cells.push({ x, y }); }));
    const minX = Math.min(...cells.map(cell => cell.x));
    const minY = Math.min(...cells.map(cell => cell.y));
    const width = Math.max(...cells.map(cell => cell.x)) - minX + 1;
    cells.forEach(({ x, y }) => block(preview, (100 - width * 22) / 2 + (x - minX) * 22, index * 80 + 10 + (y - minY) * 22, 22, type));
  });
  document.getElementById("score").textContent = String(game.score).padStart(4, "0");
  document.getElementById("best").textContent = String(best).padStart(4, "0");
  document.getElementById("level").textContent = String(game.level).padStart(2, "0");
  document.getElementById("lines").textContent = String(game.lines).padStart(2, "0");
}

function showOverlay(title, subtitle, button) {
  document.getElementById("message").textContent = title;
  document.getElementById("subtitle").textContent = subtitle;
  startButton.textContent = button;
  overlay.hidden = false;
}

function sync() {
  if (game.score > best) {
    best = game.score;
    try { localStorage.setItem("pocket-blocks-best", String(best)); }
    catch (error) {
      console.warn("Best score could not be saved.", error);
      storageNote.hidden = false;
    }
  }
  draw();
  if (game.status === "over") {
    cancelAnimationFrame(frame);
    heldPointers.clear();
    pauseButton.disabled = true;
    statusLabel.textContent = "ROOM FOR ANOTHER ROUND?";
    showOverlay("Stacked up.", `${game.score} points. ${game.lines} lines cleared.`, "PLAY AGAIN");
    startButton.focus({ preventScroll: true });
  }
}

function perform(action) {
  if (game.status !== "running") return;
  if (action === "left") game.move(-1);
  else if (action === "right") game.move(1);
  else if (action === "down") game.softDrop();
  else if (action === "rotate") game.rotate();
  else if (action === "reverse") game.rotate(false);
  else if (action === "drop") game.hardDrop();
  sync();
}

function animate(time) {
  const elapsed = previousTime === undefined ? 0 : Math.min(time - previousTime, 100);
  previousTime = time;
  for (const hold of heldPointers.values()) {
    hold.elapsed += elapsed;
    if (hold.elapsed >= hold.next) {
      hold.next += 65;
      perform(hold.action);
    }
  }
  game.update(elapsed);
  sync();
  if (game.status === "running") frame = requestAnimationFrame(animate);
}

function start() {
  cancelAnimationFrame(frame);
  if (game.status !== "paused") game.reset();
  game.status = "running";
  heldPointers.clear();
  previousTime = undefined;
  overlay.hidden = true;
  pauseButton.disabled = false;
  pauseButton.textContent = "PAUSE";
  statusLabel.textContent = "ROTATE. PLACE. CLEAR.";
  draw();
  frame = requestAnimationFrame(animate);
}

function pause() {
  if (game.status === "paused") return start();
  if (game.status !== "running") return;
  cancelAnimationFrame(frame);
  heldPointers.clear();
  game.status = "paused";
  pauseButton.textContent = "RESUME";
  statusLabel.textContent = "TAKE A BREATHER";
  showOverlay("A little space.", "Your next piece can wait.", "RESUME");
}

const keys = { ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right", ArrowDown: "down", s: "down", ArrowUp: "rotate", w: "rotate", x: "rotate", z: "reverse", " ": "drop" };
document.addEventListener("keydown", event => {
  if (event.target instanceof HTMLSelectElement || event.ctrlKey || event.metaKey || event.altKey || event.key === "Tab") return;
  if (event.key === "Escape" || event.key.toLowerCase() === "p") {
    event.preventDefault();
    if (!event.repeat) pause();
    return;
  }
  if (event.key === "Enter") {
    if (event.target.tagName !== "BUTTON" && !event.repeat && game.status !== "running") {
      event.preventDefault();
      start();
    }
    return;
  }
  const action = keys[event.key] || keys[event.key.toLowerCase()];
  if (!action) return;
  event.preventDefault();
  if (game.status === "ready") {
    start();
    if (action === "drop") return;
  }
  if (event.repeat && ["drop", "rotate", "reverse"].includes(action)) return;
  perform(action);
});

document.querySelectorAll("[data-repeat]").forEach(button => {
  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    if (game.status !== "running") return;
    perform(button.dataset.repeat);
    heldPointers.set(event.pointerId, { action: button.dataset.repeat, elapsed: 0, next: 180 });
    button.setPointerCapture(event.pointerId);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(type, event => heldPointers.delete(event.pointerId));
  }
  button.addEventListener("click", event => { if (event.detail === 0) perform(button.dataset.repeat); });
});
document.getElementById("rotate").addEventListener("click", () => perform("rotate"));
document.getElementById("drop").addEventListener("click", () => perform("drop"));
startButton.addEventListener("click", start);
pauseButton.addEventListener("click", pause);
document.getElementById("restart").addEventListener("click", () => { game.reset(); start(); });
speed.addEventListener("change", () => { heldPointers.clear(); game.setPace(speed.value); });
window.addEventListener("blur", () => { if (game.status === "running") pause(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && game.status === "running") pause(); });
draw();
