"use strict";

const game = new PaddleGame();
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const startButton = document.getElementById("start");
const pauseButton = document.getElementById("pause");
const statusLabel = document.getElementById("status");
const storageNote = document.getElementById("storage-note");
const speed = document.getElementById("speed");
const heldKeys = new Map();
const heldPointers = new Map();
let best = 0;
let previousTime;
let frame;

try {
  const saved = Number(localStorage.getItem("pocket-paddle-best"));
  if (Number.isSafeInteger(saved) && saved >= 0) best = saved;
} catch (error) {
  console.warn("Best score storage is unavailable.", error);
  storageNote.hidden = false;
}

function draw() {
  ctx.fillStyle = "#102127";
  ctx.fillRect(0, 0, game.width, game.height);
  ctx.fillStyle = "#1c3439";
  for (let y = 16; y < game.height; y += 24) {
    for (let x = 20; x < game.width; x += 24) ctx.fillRect(x, y, 2, 2);
  }
  ctx.strokeStyle = "#a5d6c3";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(2, game.height - 70);
  ctx.lineTo(2, 2);
  ctx.lineTo(game.width - 2, 2);
  ctx.lineTo(game.width - 2, game.height - 70);
  ctx.stroke();
  ctx.setLineDash([5, 8]);
  ctx.strokeStyle = "#b67e5c55";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, game.height - 14);
  ctx.lineTo(game.width, game.height - 14);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.shadowColor = "#b2e3cc";
  ctx.shadowBlur = 14;
  ctx.fillStyle = "#b2e3cc";
  ctx.fillRect(game.paddle.x, game.paddle.y, game.paddle.width, game.paddle.height);
  ctx.shadowColor = "#f3b77f";
  ctx.fillStyle = "#f3b77f";
  ctx.beginPath();
  ctx.arc(game.ball.x, game.ball.y, game.ball.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowBlur = 0;
  document.getElementById("score").textContent = String(game.score).padStart(2, "0");
  document.getElementById("best").textContent = String(best).padStart(2, "0");
}

function showOverlay(title, subtitle, button) {
  document.getElementById("message").textContent = title;
  document.getElementById("subtitle").textContent = subtitle;
  startButton.textContent = button;
  overlay.hidden = false;
}

function clearInput() {
  heldKeys.clear();
  heldPointers.clear();
}

function animate(time) {
  const seconds = previousTime === undefined ? 0 : (time - previousTime) / 1000;
  previousTime = time;
  const directions = [...heldKeys.values(), ...heldPointers.values()];
  const movement = Number(directions.includes("right")) - Number(directions.includes("left"));
  game.update(seconds, movement);
  if (game.score > best) {
    best = game.score;
    try {
      localStorage.setItem("pocket-paddle-best", String(best));
    } catch (error) {
      console.warn("Best score could not be saved.", error);
      storageNote.hidden = false;
    }
  }
  draw();
  if (game.status === "over") {
    clearInput();
    pauseButton.disabled = true;
    statusLabel.textContent = "ONE MORE ROUND?";
    showOverlay("Just missed it.", `${game.score} ${game.score === 1 ? "return" : "returns"}. Ready for another round?`, "PLAY AGAIN");
    startButton.focus({ preventScroll: true });
  } else if (game.status === "running") frame = requestAnimationFrame(animate);
}

function start() {
  cancelAnimationFrame(frame);
  if (game.status !== "paused") game.reset();
  clearInput();
  game.status = "running";
  previousTime = undefined;
  overlay.hidden = true;
  pauseButton.disabled = false;
  pauseButton.textContent = "PAUSE";
  statusLabel.textContent = "KEEP IT IN PLAY";
  draw();
  frame = requestAnimationFrame(animate);
}

function pause() {
  if (game.status === "paused") return start();
  if (game.status !== "running") return;
  cancelAnimationFrame(frame);
  clearInput();
  game.status = "paused";
  pauseButton.textContent = "RESUME";
  statusLabel.textContent = "TAKE A BREATHER";
  showOverlay("Ball on hold.", "Your next return can wait.", "RESUME");
}

const keyDirections = { ArrowLeft: "left", ArrowRight: "right", a: "left", d: "right" };
document.addEventListener("keydown", event => {
  if (event.target instanceof HTMLSelectElement || event.ctrlKey || event.metaKey || event.altKey) return;
  const direction = keyDirections[event.key] || keyDirections[event.key.toLowerCase()];
  if (direction) {
    event.preventDefault();
    if (game.status === "ready") start();
    heldKeys.set(event.code, direction);
  } else if (event.code === "Space") {
    event.preventDefault();
    if (event.repeat) return;
    if (game.status === "running" || game.status === "paused") pause();
    else start();
  } else if (event.key === "Escape" && game.status === "running") pause();
});
document.addEventListener("keyup", event => heldKeys.delete(event.code));

for (const direction of ["left", "right"]) {
  const button = document.getElementById(direction);
  button.addEventListener("pointerdown", event => {
    event.preventDefault();
    if (game.status === "ready") start();
    if (game.status !== "running") return;
    heldPointers.set(event.pointerId, direction);
    button.setPointerCapture(event.pointerId);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    button.addEventListener(type, event => heldPointers.delete(event.pointerId));
  }
}
function positionPaddle(event) {
  const rect = canvas.getBoundingClientRect();
  game.moveTo((event.clientX - rect.left) * game.width / rect.width);
  draw();
}
canvas.addEventListener("pointerdown", event => {
  canvas.setPointerCapture(event.pointerId);
  positionPaddle(event);
});
canvas.addEventListener("pointermove", event => {
  if (event.pointerType === "mouse" || event.buttons) positionPaddle(event);
});
startButton.addEventListener("click", start);
speed.addEventListener("change", () => {
  clearInput();
  game.setSpeed(Number(speed.value));
});
pauseButton.addEventListener("click", pause);
document.getElementById("restart").addEventListener("click", () => {
  game.reset();
  start();
});
window.addEventListener("blur", () => {
  clearInput();
  if (game.status === "running") pause();
});
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    clearInput();
    if (game.status === "running") pause();
  }
});
draw();
