"use strict";

const game = new SolitaireGame();
const board = document.getElementById("board");
const stockButton = document.getElementById("stock");
const statusLabel = document.getElementById("status");
const selectionLabel = document.getElementById("selection");
const drawSelect = document.getElementById("draw-count");
const difficultySelect = document.getElementById("difficulty");
const undoButton = document.getElementById("undo");
const autoButton = document.getElementById("auto");
const confirmPanel = document.getElementById("confirm");
const symbols = { hearts: "\u2665", diamonds: "\u2666", clubs: "\u2663", spades: "\u2660" };
const ranks = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const rankNames = ["", "Ace", "2", "3", "4", "5", "6", "7", "8", "9", "10", "Jack", "Queen", "King"];
const name = card => `${rankNames[card.rank]} of ${card.suit}`;
let selected = null;
let hint = null;
let startedAt = null;
let finishedElapsed = null;
let autoTimer = null;
let celebrationTimer = null;
let pendingConfirm = null;
let returnFocus = null;
let drag = null;
let suppressClickUntil = 0;

function elapsed() {
  return finishedElapsed ?? (startedAt === null ? 0 : Math.floor((performance.now() - startedAt) / 1000));
}

function formatTime(seconds) {
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

function updateTime() {
  document.getElementById("time").textContent = formatTime(elapsed());
}

function say(message) { statusLabel.textContent = message; }
function same(a, b) { return a && b && a.type === b.type && a.pile === b.pile && a.index === b.index; }

function locationOf(element) {
  return { type: element.dataset.type, pile: Number(element.dataset.pile), index: Number(element.dataset.index) };
}

function pileName(target) {
  return target.type === "foundation" ? `${SUITS[target.pile]} foundation` : `column ${target.pile + 1}`;
}

function cancelAuto() {
  clearTimeout(autoTimer);
  autoTimer = null;
  autoButton.disabled = !game.canAutoFinish();
}

function cancelDrag() {
  if (!drag) return;
  const previous = drag;
  drag = null;
  previous.ghost?.remove();
  if (board.hasPointerCapture(previous.pointerId)) board.releasePointerCapture(previous.pointerId);
}

function cardElement(card, source, actionable = true) {
  const element = document.createElement(actionable && card.faceUp ? "button" : "div");
  element.className = `card${card.faceUp ? "" : " back"}${card.suit === "hearts" || card.suit === "diamonds" ? " red" : ""}`;
  if (!card.faceUp) {
    element.setAttribute("role", "img");
    element.setAttribute("aria-label", "Face-down card");
    return element;
  }
  if (element.tagName === "BUTTON") {
    element.type = "button";
    Object.assign(element.dataset, { type: source.type, pile: source.pile, index: source.index, card: card.id });
    element.setAttribute("aria-label", `${name(card)}, ${source.type === "waste" ? "top of waste" : pileName(source)}`);
    element.setAttribute("aria-pressed", String(Boolean(same(selected, source))));
  } else element.setAttribute("aria-hidden", "true");
  for (const bottom of [false, true]) {
    const corner = document.createElement("span");
    corner.className = `corner${bottom ? " bottom" : ""}`;
    corner.setAttribute("aria-hidden", "true");
    corner.append(document.createTextNode(ranks[card.rank]));
    const suit = document.createElement("small");
    suit.textContent = symbols[card.suit];
    corner.append(suit);
    element.append(corner);
  }
  const center = document.createElement("span");
  center.className = "center";
  center.setAttribute("aria-hidden", "true");
  if (card.rank > 10) {
    const royal = document.createElement("span");
    royal.className = "royal";
    royal.textContent = ranks[card.rank];
    center.append(royal);
  }
  const suit = document.createElement("span");
  suit.textContent = symbols[card.suit];
  center.append(suit);
  element.append(center);
  if (same(selected, source)) element.classList.add("selected");
  if (same(hint?.source, source)) element.classList.add("hinted");
  return element;
}

function slot(type, pile, label, symbol) {
  const element = document.createElement("button");
  element.type = "button";
  element.className = "slot";
  Object.assign(element.dataset, { type, pile });
  element.setAttribute("aria-label", label);
  const mark = document.createElement("span");
  mark.className = "suit-mark";
  mark.setAttribute("aria-hidden", "true");
  mark.textContent = symbol;
  element.append(mark);
  if (hint?.target?.type === type && hint.target.pile === pile) element.classList.add("hinted");
  return element;
}

function render() {
  const focusCard = document.activeElement?.dataset.card;
  const focusSlot = document.activeElement?.classList.contains("slot") ? { ...document.activeElement.dataset } : null;
  const stockEmpty = !game.stock.length;
  stockButton.classList.toggle("stock-back", !stockEmpty);
  stockButton.classList.toggle("hinted", Boolean(hint?.draw));
  stockButton.setAttribute("aria-label", stockEmpty ? game.waste.length ? "Recycle waste into stock" : "Stock is empty" : `Draw ${game.drawCount === 1 ? "one card" : "three cards"}, ${game.stock.length} remaining`);
  stockButton.disabled = game.won || stockEmpty && !game.waste.length;
  document.getElementById("stock-symbol").textContent = game.waste.length ? "\u21bb" : "\u00b7";
  document.getElementById("stock-count").textContent = game.stock.length;
  const waste = document.getElementById("waste");
  waste.replaceChildren();
  if (!game.waste.length) {
    const mark = document.createElement("span");
    mark.className = "empty-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = "\u00b7";
    waste.append(mark);
  }
  game.waste.slice(-3).forEach((card, index, visible) => {
    const top = index === visible.length - 1;
    const element = cardElement(card, { type: "waste", pile: 0, index: game.waste.length - 1 }, top);
    element.style.transform = `translateX(${(index - visible.length + 1) * 3}px)`;
    waste.append(element);
  });
  game.foundations.forEach((pile, index) => {
    const container = document.getElementById(`foundation-${index}`);
    container.replaceChildren(slot("foundation", index, `${SUITS[index]} foundation, ${pile.length ? name(pile.at(-1)) : "empty, start with Ace"}`, symbols[SUITS[index]]));
    if (pile.length) container.append(cardElement(pile.at(-1), { type: "foundation", pile: index, index: pile.length - 1 }));
    container.classList.toggle("hinted", hint?.target?.type === "foundation" && hint.target.pile === index);
  });
  const tableau = document.getElementById("tableau");
  tableau.replaceChildren();
  for (let column = 0; column < 7; column++) {
    const container = document.createElement("div");
    container.className = "column";
    Object.assign(container.dataset, { type: "tableau", pile: column, column: column + 1 });
    container.append(slot("tableau", column, `Column ${column + 1}${game.tableau[column].length ? ", move selected cards here" : ", empty, Kings only"}`, "K"));
    tableau.append(container);
  }
  const width = tableau.firstElementChild.getBoundingClientRect().width;
  const faceUpStep = Math.max(24, Math.round(width * .29));
  const faceDownStep = Math.max(8, Math.round(width * .16));
  const cardHeight = width * 1.4;
  game.tableau.forEach((pile, column) => {
    const container = tableau.children[column];
    let y = 0;
    pile.forEach((card, index) => {
      const element = cardElement(card, { type: "tableau", pile: column, index });
      element.style.top = `${y}px`;
      container.append(element);
      if (index < pile.length - 1) y += card.faceUp ? faceUpStep : faceDownStep;
    });
    container.style.height = `${Math.max(cardHeight + faceUpStep * 3, y + cardHeight)}px`;
    container.classList.toggle("hinted", hint?.target?.type === "tableau" && hint.target.pile === column);
  });
  document.getElementById("moves").textContent = game.moves;
  document.getElementById("home").textContent = `${game.foundations.reduce((count, pile) => count + pile.length, 0)} / 52`;
  document.getElementById("mode").textContent = `${game.difficulty.toUpperCase()} / DRAW ${game.drawCount === 1 ? "ONE" : "THREE"}`;
  difficultySelect.value = game.difficulty;
  drawSelect.value = String(game.drawCount);
  drawSelect.disabled = game.difficulty === "beginner";
  drawSelect.title = drawSelect.disabled ? "Beginner mode uses one-card draws" : "Choose one-card or three-card draws";
  undoButton.disabled = !game.history.length;
  autoButton.disabled = !game.canAutoFinish() || autoTimer !== null;
  document.getElementById("hint").disabled = game.won;
  selectionLabel.textContent = selected ? `${name(game.cardsAt(selected)[0])} selected. Choose a destination.` : "Tap a card, then its destination.";
  document.getElementById("victory").hidden = !game.won;
  updateTime();
  if (focusCard) document.querySelector(`[data-card="${focusCard}"]`)?.focus({ preventScroll: true });
  else if (focusSlot?.type) document.querySelector(`.slot[data-type="${focusSlot.type}"][data-pile="${focusSlot.pile}"]`)?.focus({ preventScroll: true });
}

function celebrate() {
  const container = document.getElementById("celebration");
  container.replaceChildren();
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) {
    for (let i = 0; i < 24; i++) {
      const card = document.createElement("span");
      card.className = `confetti-card${i % 4 < 2 ? " red" : ""}`;
      card.textContent = symbols[SUITS[i % 4]];
      card.style.left = `${(i * 37) % 93}%`;
      card.style.animationDelay = `${i * .06}s`;
      container.append(card);
    }
  }
  clearTimeout(celebrationTimer);
  celebrationTimer = setTimeout(() => container.replaceChildren(), 4500);
}

function finishAction(result) {
  if (!result.ok) { say(result.message); return false; }
  if (startedAt === null && game.started) startedAt = performance.now();
  selected = null;
  hint = null;
  if (game.won) {
    finishedElapsed = elapsed();
    document.getElementById("victory-text").textContent = `${game.moves} moves in ${formatTime(finishedElapsed)}. A little patience paid off.`;
    cancelAuto();
    celebrate();
  }
  render();
  say(result.message);
  return true;
}

function select(source) {
  const cards = game.cardsAt(source);
  if (game.won) return;
  if (!cards.length) { say("Only a bottom card or a valid downward, alternating-color sequence can move."); return; }
  selected = source;
  hint = null;
  render();
  say(`${name(cards[0])}${cards.length > 1 ? ` and ${cards.length - 1} following cards` : ""} selected. Choose a column or foundation.`);
}

function activate(element) {
  if (game.won) return;
  cancelAuto();
  const location = locationOf(element);
  const isCard = Boolean(element.dataset.card);
  if (selected) {
    if (isCard && same(selected, location)) { selected = null; hint = null; render(); say("Selection cleared."); return; }
    const result = game.move(selected, location);
    if (result.ok) { finishAction(result); return; }
    if (!isCard) { say(result.message); return; }
    select(location);
    return;
  }
  if (isCard) select(location);
  else say(location.type === "foundation" ? "Choose a card first. Foundations start with Ace and build up by suit." : "Choose a face-up card first. Empty columns accept Kings.");
}

stockButton.addEventListener("click", () => { cancelAuto(); finishAction(game.draw()); });
board.addEventListener("click", event => {
  if (event.detail > 0 && performance.now() < suppressClickUntil) return;
  const target = event.target.closest(".card[data-card], .slot[data-type]");
  if (!target) return;
  if (target.dataset.card && event.detail === 2 && !game.won) {
    event.preventDefault();
    const source = locationOf(target);
    const foundation = game.foundationTarget(source);
    cancelAuto();
    if (foundation) finishAction(game.move(source, foundation));
    else say("That card cannot go to its foundation yet.");
    return;
  }
  activate(target);
});
board.addEventListener("keydown", event => {
  const button = event.target.closest("button");
  if (!button || event.key !== "Enter" && event.key !== " ") return;
  event.preventDefault();
  if (!event.repeat) button.click();
});
board.addEventListener("pointerdown", event => {
  const target = event.target.closest(".card[data-card]");
  if (!target || event.button !== 0 || game.won || drag) return;
  const source = locationOf(target);
  if (!game.cardsAt(source).length) return;
  const rect = target.getBoundingClientRect();
  drag = { pointerId: event.pointerId, source, startX: event.clientX, startY: event.clientY, dx: event.clientX - rect.x, dy: event.clientY - rect.y, width: rect.width, ghost: null };
});

board.addEventListener("pointermove", event => {
  if (!drag || drag.pointerId !== event.pointerId) return;
  if (!drag.ghost && Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 7) {
    cancelAuto();
    const ghost = document.createElement("div");
    ghost.className = "drag-ghost";
    ghost.style.width = `${drag.width}px`;
    game.cardsAt(drag.source).forEach((card, index) => {
      const copy = cardElement(card, drag.source, false);
      copy.style.top = `${index * Math.max(24, drag.width * .29)}px`;
      ghost.append(copy);
    });
    document.body.append(ghost);
    drag.ghost = ghost;
    board.setPointerCapture(event.pointerId);
  }
  if (drag.ghost) {
    event.preventDefault();
    drag.ghost.style.left = `${event.clientX - drag.dx}px`;
    drag.ghost.style.top = `${event.clientY - drag.dy}px`;
  }
});

board.addEventListener("pointerup", event => {
  if (!drag || drag.pointerId !== event.pointerId) return;
  if (!drag.ghost) { drag = null; return; }
  const source = drag.source;
  const target = document.elementFromPoint(event.clientX, event.clientY)?.closest("[data-type][data-pile]");
  suppressClickUntil = performance.now() + 350;
  cancelDrag();
  if (target && board.contains(target)) finishAction(game.move(source, locationOf(target)));
  else say("Drop on a tableau column or foundation. The cards were not moved.");
});
board.addEventListener("pointercancel", event => { if (drag?.pointerId === event.pointerId) cancelDrag(); });
board.addEventListener("lostpointercapture", event => {
  if (event.target === board && drag?.pointerId === event.pointerId) cancelDrag();
});
window.addEventListener("blur", cancelDrag);

undoButton.addEventListener("click", () => {
  cancelAuto();
  const wasWon = game.won;
  const result = game.undo();
  if (!result.ok) { say(result.message); return; }
  if (wasWon) {
    startedAt = performance.now() - finishedElapsed * 1000;
    finishedElapsed = null;
  }
  clearTimeout(celebrationTimer);
  document.getElementById("celebration").replaceChildren();
  finishAction(result);
});

document.getElementById("hint").addEventListener("click", () => {
  cancelAuto();
  selected = null;
  hint = game.hint();
  render();
  if (!hint) say("No useful move was found. Try Undo or restart this deal. Hints do not prove a deal unwinnable.");
  else if (hint.draw) say(hint.recycle ? "Recycle the waste, then draw again. There may be useful cards on another pass." : "Turn the stock to look for another card.");
  else say(`Hint: move ${name(game.cardsAt(hint.source)[0])} to ${pileName(hint.target)}.`);
});

autoButton.addEventListener("click", () => {
  cancelAuto();
  const step = () => {
    autoTimer = null;
    if (!finishAction(game.autoStep()) || game.won) return;
    autoTimer = setTimeout(step, matchMedia("(prefers-reduced-motion: reduce)").matches ? 35 : 110);
    autoButton.disabled = true;
  };
  step();
});

function resetTable(mode, restart = false, difficulty = game.difficulty) {
  cancelAuto();
  cancelDrag();
  clearTimeout(celebrationTimer);
  document.getElementById("celebration").replaceChildren();
  if (restart) game.restart(); else game.newGame(mode, difficulty);
  selected = hint = null;
  startedAt = finishedElapsed = null;
  render();
  say(restart ? "Same deal, fresh start. Good luck!" : game.difficulty === "beginner" ? "Beginner mode: all column cards are visible. Draw one card at a time." : "Classic deal. Uncover the hidden cards and build your foundations.");
  stockButton.focus({ preventScroll: true });
}

function closeConfirm() {
  confirmPanel.hidden = true;
  document.querySelector(".window").inert = false;
  pendingConfirm = null;
  returnFocus?.focus({ preventScroll: true });
}

function requestDeal(mode, restart = false, difficulty = game.difficulty) {
  cancelAuto();
  if (!game.started || game.won) { resetTable(mode, restart, difficulty); return; }
  pendingConfirm = () => resetTable(mode, restart, difficulty);
  returnFocus = document.activeElement;
  document.getElementById("confirm-title").textContent = restart ? "Restart this deal?" : "Start a new deal?";
  document.getElementById("confirm-text").textContent = restart ? "Your progress will be cleared, but the cards will be dealt in the same order." : `Your current progress will be lost. The new ${difficulty === "beginner" ? "Beginner" : "Classic"} deal will use draw ${mode === 1 ? "one" : "three"}.`;
  document.querySelector(".window").inert = true;
  confirmPanel.hidden = false;
  document.getElementById("confirm-no").focus();
}

document.getElementById("new-game").addEventListener("click", () => requestDeal(game.drawCount));
document.getElementById("restart").addEventListener("click", () => requestDeal(game.drawCount, true));
document.getElementById("play-again").addEventListener("click", () => requestDeal(game.drawCount));
drawSelect.addEventListener("change", () => { const mode = Number(drawSelect.value); drawSelect.value = String(game.drawCount); requestDeal(mode); });
difficultySelect.addEventListener("change", () => {
  const difficulty = difficultySelect.value;
  difficultySelect.value = game.difficulty;
  requestDeal(difficulty === "beginner" ? 1 : game.drawCount, false, difficulty);
});
document.getElementById("confirm-no").addEventListener("click", closeConfirm);
document.getElementById("confirm-yes").addEventListener("click", () => {
  const action = pendingConfirm;
  closeConfirm();
  action?.();
});
document.getElementById("help").addEventListener("click", () => {
  const instructions = document.getElementById("instructions");
  instructions.open = true;
  instructions.scrollIntoView({ behavior: "instant", block: "start" });
  instructions.querySelector("summary").focus({ preventScroll: true });
});
document.addEventListener("keydown", event => {
  if (!confirmPanel.hidden) {
    if (event.key === "Escape") { event.preventDefault(); closeConfirm(); }
    if (event.key === "Tab") {
      event.preventDefault();
      const yes = document.getElementById("confirm-yes");
      const no = document.getElementById("confirm-no");
      (document.activeElement === yes ? no : yes).focus();
    }
    return;
  }
  if (event.key === "Escape") {
    cancelAuto(); cancelDrag(); selected = hint = null; render(); say("Selection cleared.");
  }
});
let resizeFrame;
window.addEventListener("resize", () => {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(() => { cancelDrag(); render(); });
});
setInterval(updateTime, 250);
render();
