"use strict";

const game = new SnakeGame();
const canvas = document.getElementById("game");
const context = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const startButton = document.getElementById("start");
const pauseButton = document.getElementById("pause");
const speed = document.getElementById("speed");
const storageNote = document.getElementById("storage-note");
let timer;
let best = 0;

try {
  const saved = Number(localStorage.getItem("pocket-snake-best"));
  if (Number.isSafeInteger(saved) && saved >= 0) best = saved;
} catch (error) {
  console.warn("Best score storage is unavailable.", error);
  storageNote.hidden = false;
}

function draw() {
  const cell = canvas.width / game.size;
  context.fillStyle = "#b7c98a";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#afc183";
  for (let y = 0; y < game.size; y++) {
    for (let x = 0; x < game.size; x++) context.fillRect(x * cell + 2, y * cell + 2, cell - 4, cell - 4);
  }
  context.fillStyle = "#29371e";
  game.snake.forEach((part, index) => {
    context.fillRect(part.x * cell + 1, part.y * cell + 1, cell - 2, cell - 2);
    if (index !== 0) {
      context.fillStyle = "#91a56c";
      context.fillRect(part.x * cell + 6, part.y * cell + 6, cell - 12, cell - 12);
      context.fillStyle = "#29371e";
    }
  });
  if (game.food) {
    const { x, y } = game.food;
    context.fillRect(x * cell + 5, y * cell + 3, cell - 10, cell - 6);
    context.fillRect(x * cell + 3, y * cell + 5, cell - 6, cell - 10);
  }
  document.getElementById("score").textContent = String(game.score).padStart(3, "0");
  document.getElementById("best").textContent = String(best).padStart(3, "0");
  document.getElementById("level").textContent = `LVL ${1 + Math.floor(game.score / 50)}`;
}

function showOverlay(title, subtitle, button) {
  document.getElementById("message").textContent = title;
  document.getElementById("subtitle").textContent = subtitle;
  startButton.textContent = button;
  overlay.hidden = false;
}

function schedule() {
  clearTimeout(timer);
  if (game.status !== "running") return;
  timer = setTimeout(() => {
    game.tick();
    if (game.score > best) {
      best = game.score;
      try {
        localStorage.setItem("pocket-snake-best", String(best));
      } catch (error) {
        console.warn("Best score could not be saved.", error);
        storageNote.hidden = false;
      }
    }
    draw();
    if (game.status === "over" || game.status === "won") {
      showOverlay(game.status === "won" ? "YOU WIN!" : "GAME OVER", `Score: ${game.score}. Hungry for another round?`, "PLAY AGAIN");
      document.getElementById("state").textContent = game.status === "won" ? "BOARD COMPLETE!" : "ONE MORE TRY?";
      pauseButton.disabled = true;
      startButton.focus({ preventScroll: true });
    } else schedule();
  }, Math.max(120, Number(speed.value) - Math.floor(game.score / 50) * 4));
}

function start() {
  if (game.status !== "paused") game.reset();
  game.status = "running";
  overlay.hidden = true;
  pauseButton.disabled = false;
  pauseButton.textContent = "PAUSE";
  document.getElementById("state").textContent = "EAT. GROW. REPEAT.";
  draw();
  schedule();
}

function pause() {
  if (game.status === "paused") return start();
  if (game.status !== "running") return;
  game.status = "paused";
  clearTimeout(timer);
  pauseButton.textContent = "RESUME";
  document.getElementById("state").textContent = "TAKE A BREATHER";
  showOverlay("PAUSED", "Your next bite can wait.", "RESUME");
}

function move(direction) {
  if (game.status === "ready") start();
  game.turn(direction);
}

startButton.addEventListener("click", start);
pauseButton.addEventListener("click", pause);
document.getElementById("restart").addEventListener("click", () => {
  game.reset();
  start();
});
document.querySelectorAll("[data-direction]").forEach(button => {
  button.addEventListener("click", () => move(button.dataset.direction));
});
const keys = {
  ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right",
  w: "up", s: "down", a: "left", d: "right",
  2: "up", 8: "down", 4: "left", 6: "right"
};
document.addEventListener("keydown", event => {
  if (event.target instanceof HTMLSelectElement || event.ctrlKey || event.metaKey || event.altKey) return;
  const direction = keys[event.key] || keys[event.key.toLowerCase()];
  if (direction) {
    event.preventDefault();
    move(direction);
  } else if (event.code === "Space" && event.target.tagName !== "BUTTON") {
    event.preventDefault();
    if (event.repeat) return;
    if (game.status === "ready" || game.status === "over" || game.status === "won") start();
    else pause();
  } else if (event.key === "Escape" && game.status === "running") pause();
});
let touchStart;
canvas.addEventListener("pointerdown", event => {
  touchStart = { x: event.clientX, y: event.clientY };
  canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointerup", event => {
  if (!touchStart) return;
  const dx = event.clientX - touchStart.x;
  const dy = event.clientY - touchStart.y;
  touchStart = null;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 12) return;
  move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
});
canvas.addEventListener("pointercancel", () => { touchStart = null; });
document.addEventListener("visibilitychange", () => {
  if (document.hidden && game.status === "running") pause();
});
window.addEventListener("blur", () => {
  if (game.status === "running") pause();
});
speed.addEventListener("change", schedule);
draw();
