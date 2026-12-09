"use strict";

const game = new SquadronGame();
const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const overlay = document.getElementById("overlay");
const startButton = document.getElementById("start");
const pauseButton = document.getElementById("pause");
const statusLabel = document.getElementById("status");
const keys = new Map();
const pointers = new Map();
const touchButtons = [...document.querySelectorAll("[data-control]")];
const scoreLabel = document.getElementById("score");
const bestLabel = document.getElementById("best");
const waveLabel = document.getElementById("wave");
const livesLabel = document.getElementById("lives");
const sprites = [
  ["00100100", "01111110", "11011011", "11111111", "00111100", "01100110", "11000011"],
  ["01000010", "00111100", "01111110", "11011011", "11111111", "10100101", "01000010"],
  ["00011000", "00111100", "11111111", "11011011", "01111110", "00100100", "01000010"],
  ["0001000", "0001000", "0011100", "0011100", "1111111", "1111111", "1101011", "1000001"]
];
const stars = Array.from({ length: 75 }, (_, i) => ({ x: (i * 131 + 19) % 420, y: (i * 83 + 31) % 560, speed: 10 + i % 4 * 9, color: ["#8190ba", "#e2cb94", "#9ba9d5"][i % 3] }));
let best = 0;
let storageAvailable = true;
let frame;
let previousTime;
let lastStatus = "";

try {
  const saved = Number(localStorage.getItem("pocket-squadron-best"));
  if (Number.isSafeInteger(saved) && saved >= 0) best = saved;
} catch (error) { storageFailed(error); }

function storageFailed(error) {
  console.warn("Best score storage is unavailable.", error);
  storageAvailable = false;
  document.getElementById("storage-note").hidden = false;
}

function saveBest() {
  if (game.score <= best) return;
  best = game.score;
  if (storageAvailable) {
    try { localStorage.setItem("pocket-squadron-best", String(best)); }
    catch (error) { storageFailed(error); }
  }
}

function sprite(pattern, x, y, color, angle = 0) {
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(angle);
  ctx.fillStyle = color;
  pattern.forEach((row, py) => [...row].forEach((pixel, px) => {
    if (pixel === "1") ctx.fillRect((px - row.length / 2) * 3, (py - pattern.length / 2) * 3, 3, 3);
  }));
  ctx.restore();
}

function draw() {
  ctx.fillStyle = "#06091a";
  ctx.fillRect(0, 0, 420, 560);
  for (const star of stars) {
    ctx.fillStyle = star.color;
    ctx.fillRect(star.x, (star.y + game.time * star.speed) % 560, 1.5, 1.5);
  }
  for (const enemy of game.enemies) {
    const type = Math.min(enemy.row, 2);
    const tilt = enemy.mode === "diving" ? Math.cos(enemy.age * 3.8) * .5 * enemy.direction : 0;
    sprite(sprites[type], enemy.x, enemy.y, ["#ffd176", "#ff91ba", "#85b9ff"][type], tilt);
  }
  ctx.fillStyle = "#c2f4ff";
  for (const shot of game.shots) ctx.fillRect(shot.x - 1.5, shot.y - 6, 3, 12);
  ctx.fillStyle = "#ff8b79";
  for (const bomb of game.bombs) ctx.fillRect(bomb.x - 2, bomb.y - 4, 4, 9);
  if (game.status !== "over" && (game.invulnerable === 0 || Math.floor(game.time * 12) % 2 === 0)) {
    sprite(sprites[3], game.player.x, game.player.y, "#c2f4ff");
    ctx.fillStyle = "#ffb36b";
    ctx.fillRect(game.player.x - 2, game.player.y + 12, 4, 5 + Math.floor(game.time * 30) % 5);
  }
  for (const effect of game.effects) {
    ctx.fillStyle = effect.color;
    for (let n = 0; n < 8; n++) {
      const angle = n * Math.PI / 4;
      const radius = effect.age * 85;
      ctx.fillRect(effect.x + Math.cos(angle) * radius - 2, effect.y + Math.sin(angle) * radius - 2, 4, 4);
    }
  }
  if (game.nextWave) {
    ctx.fillStyle = "#ffd176";
    ctx.font = "bold 20px Courier New";
    ctx.textAlign = "center";
    ctx.fillText("SECTOR CLEAR", 210, 300);
  }
  scoreLabel.textContent = String(game.score).padStart(5, "0");
  bestLabel.textContent = String(best).padStart(5, "0");
  waveLabel.textContent = String(game.wave).padStart(2, "0");
  livesLabel.textContent = `SHIPS ${game.lives}`;
  const status = game.status === "running" ? (game.nextWave ? "SECTOR CLEAR" : game.invulnerable ? "SHIELDS ACTIVE" : "WATCH THE DIVERS") : game.status === "paused" ? "MISSION PAUSED" : game.status === "over" ? "MISSION COMPLETE" : "AWAITING LAUNCH";
  if (status !== lastStatus) { statusLabel.textContent = status; lastStatus = status; }
}

function clearInput() {
  keys.clear();
  pointers.clear();
  touchButtons.forEach(button => button.classList.remove("held"));
}

function showOverlay(title, text, label) {
  document.getElementById("message").textContent = title;
  document.getElementById("subtitle").textContent = text;
  document.getElementById("overline").textContent = game.status === "over" ? "SIGNAL LOST / TRY AGAIN" : "ALL PILOTS TO YOUR STATIONS";
  startButton.textContent = label;
  overlay.hidden = false;
}

function animate(time) {
  const dt = previousTime === undefined ? 0 : (time - previousTime) / 1000;
  previousTime = time;
  const held = new Set([...keys.values(), ...pointers.values()]);
  game.update(dt, Number(held.has("right")) - Number(held.has("left")), held.has("fire"));
  saveBest();
  draw();
  if (game.status === "over") {
    clearInput();
    pauseButton.disabled = true;
    showOverlay("Your signal lives on.", `${game.score} points. Wave ${game.wave}. The stars are waiting for another pilot.`, "FLY AGAIN");
    startButton.focus({ preventScroll: true });
  } else if (game.status === "running") frame = requestAnimationFrame(animate);
}

function start() {
  cancelAnimationFrame(frame);
  if (game.status === "over") game.reset();
  clearInput();
  game.start();
  overlay.hidden = true;
  pauseButton.disabled = false;
  pauseButton.textContent = "PAUSE";
  previousTime = undefined;
  canvas.focus({ preventScroll: true });
  draw();
  frame = requestAnimationFrame(animate);
}

function pause() {
  if (game.status === "paused") return start();
  if (game.status !== "running") return;
  cancelAnimationFrame(frame);
  game.pause();
  clearInput();
  pauseButton.textContent = "RESUME";
  showOverlay("Holding position.", "Take a breath. Your formation will be right here.", "RESUME MISSION");
  draw();
}

startButton.addEventListener("click", start);
pauseButton.addEventListener("click", pause);
document.getElementById("restart").addEventListener("click", () => {
  saveBest();
  game.reset();
  start();
});
const bindings = { ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right", " ": "fire" };
document.addEventListener("keydown", event => {
  if (event.ctrlKey || event.altKey || event.metaKey || /^(INPUT|SELECT|TEXTAREA)$/.test(event.target.tagName)) return;
  if ((event.key === "p" || event.key === "P" || event.key === "Escape") && !event.repeat) { event.preventDefault(); pause(); return; }
  if (!(event.key in bindings)) return;
  if (event.target.closest("button, summary") && event.key === " ") return;
  event.preventDefault();
  if (game.status === "running") keys.set(event.code, bindings[event.key]);
});
document.addEventListener("keyup", event => {
  keys.delete(event.code);
});
for (const button of touchButtons) {
  button.addEventListener("pointerdown", event => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    event.preventDefault();
    if (game.status !== "running") return;
    button.setPointerCapture(event.pointerId);
    pointers.set(event.pointerId, button.dataset.control);
    button.classList.add("held");
  });
  const release = event => {
    pointers.delete(event.pointerId);
    button.classList.toggle("held", [...pointers.values()].includes(button.dataset.control));
  };
  button.addEventListener("pointerup", release);
  button.addEventListener("pointercancel", release);
  button.addEventListener("lostpointercapture", release);
  button.addEventListener("contextmenu", event => event.preventDefault());
}
window.addEventListener("blur", () => { if (game.status === "running") pause(); else clearInput(); });
document.addEventListener("visibilitychange", () => { if (document.hidden && game.status === "running") pause(); });
draw();
