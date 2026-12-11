"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { SolitaireGame, SUITS, makeDeck } = require("./game.js");

const card = (suit, rank, faceUp = true) => ({ id: `${suit}-${rank}`, suit, rank, faceUp });
const source = (pile, index = 0, type = "tableau") => ({ type, pile, index });
const target = (pile, type = "tableau") => ({ type, pile });
const allCards = game => [...game.stock, ...game.waste, ...game.tableau.flat(), ...game.foundations.flat()];

function empty() {
  const game = new SolitaireGame(() => .5);
  game.stock = [];
  game.tableau = Array.from({ length: 7 }, () => []);
  return game;
}

function finishable() {
  const game = empty();
  game.foundations = SUITS.map(suit => Array.from({ length: 10 }, (_, rank) => card(suit, rank + 1)));
  SUITS.forEach((suit, pile) => {
    game.tableau[pile] = [card(suit, 13)];
    game.tableau[4].push(card(suit, 11));
    game.tableau[5].push(card(suit, 12));
  });
  return game;
}

test("deals all 52 unique cards into 24 stock and seven correctly exposed columns", () => {
  for (const random of [() => 0, () => .5, () => .999999]) {
    const game = new SolitaireGame(random);
    game.newGame(1, "classic");
    assert.equal(game.stock.length, 24);
    assert.equal(new Set(allCards(game).map(card => card.id)).size, 52);
    assert.deepEqual(game.tableau.map(pile => pile.length), [1, 2, 3, 4, 5, 6, 7]);
    assert.ok(game.stock.every(card => !card.faceUp));
    assert.ok(game.tableau.every(pile => pile.at(-1).faceUp && pile.slice(0, -1).every(card => !card.faceUp)));
    assert.equal(game.moves, 0);
    assert.equal(game.started, false);
    assert.equal(game.won, false);
  }
});

test("draw one exposes only the next stock card and is completely undoable", () => {
  const game = new SolitaireGame(() => .5);
  const before = game.snapshot();
  const next = game.stock.at(-1).id;
  assert.equal(game.draw().ok, true);
  assert.equal(game.stock.length, 23);
  assert.equal(game.waste.length, 1);
  assert.equal(game.waste[0].id, next);
  assert.equal(game.waste[0].faceUp, true);
  assert.equal(game.moves, 1);
  assert.equal(game.started, true);
  assert.equal(game.undo().ok, true);
  assert.deepEqual(game.snapshot(), before);
  assert.equal(game.started, true);
});

test("draw three preserves order and handles the final short packet", () => {
  const game = empty();
  game.drawCount = 3;
  game.stock = [card("clubs", 1, false), card("clubs", 2, false), card("clubs", 3, false), card("clubs", 4, false)];
  game.draw();
  assert.deepEqual(game.waste.map(card => card.rank), [4, 3, 2]);
  assert.equal(game.cardsAt(source(0, 0, "waste")).length, 0);
  assert.equal(game.cardsAt(source(0, 2, "waste"))[0].rank, 2);
  game.draw();
  assert.deepEqual(game.waste.map(card => card.rank), [4, 3, 2, 1]);
  assert.equal(game.stock.length, 0);
});

test("recycling preserves next-pass order, turns cards down, and supports undo", () => {
  const game = new SolitaireGame(() => .5);
  game.newGame(3, "classic");
  const firstPacket = game.stock.slice(-3).reverse().map(card => card.id);
  for (let i = 0; i < 8; i++) game.draw();
  const beforeRecycle = game.snapshot();
  game.draw();
  assert.equal(game.stock.length, 24);
  assert.equal(game.waste.length, 0);
  assert.ok(game.stock.every(card => !card.faceUp));
  game.draw();
  assert.deepEqual(game.waste.map(card => card.id), firstPacket);
  game.undo();
  game.undo();
  assert.deepEqual(game.snapshot(), beforeRecycle);
});

test("legal alternating descending stacks move together, reveal a card, and undo the reveal", () => {
  const game = empty();
  game.tableau[0] = [card("hearts", 4, false), card("spades", 7), card("diamonds", 6)];
  game.tableau[1] = [card("hearts", 8)];
  const before = game.snapshot();
  assert.equal(game.move(source(0, 1), target(1)).ok, true);
  assert.equal(game.tableau[0][0].faceUp, true);
  assert.deepEqual(game.tableau[1].map(card => card.rank), [8, 7, 6]);
  game.undo();
  assert.deepEqual(game.snapshot(), before);
});

test("invalid moves neither mutate cards nor create history or start the timer", () => {
  const game = empty();
  game.tableau[0] = [card("hearts", 7)];
  game.tableau[1] = [card("diamonds", 8)];
  const before = game.snapshot();
  for (const [from, to] of [[source(0), target(1)], [source(0), target(0)], [source(0), target(2)], [source(0), target(0, "foundation")], [source(-1), target(1)], [source(0, -1), target(1)], [source(0, 5), target(1)], [source(0), target(99)], [undefined, target(1)], [source(0), undefined]]) {
    assert.equal(game.move(from, to).ok, false);
    assert.deepEqual(game.snapshot(), before);
  }
  assert.equal(game.history.length, 0);
  assert.equal(game.started, false);
});

test("face-down cards and malformed internal sequences cannot be moved", () => {
  const game = empty();
  game.tableau[0] = [card("hearts", 8, false), card("clubs", 7)];
  game.tableau[1] = [card("spades", 9)];
  assert.equal(game.canMove(source(0), target(1)), false);
  game.tableau[0][0].faceUp = true;
  game.tableau[0][1] = card("diamonds", 7);
  assert.equal(game.canMove(source(0), target(1)), false);
});

test("only Kings and valid King-led sequences can fill empty columns", () => {
  const game = empty();
  game.tableau[0] = [card("clubs", 13), card("hearts", 12)];
  assert.equal(game.canMove(source(0), target(1)), true);
  assert.equal(game.canMove(source(0, 1), target(1)), false);
  assert.equal(game.move(source(0), target(1)).ok, true);
  assert.equal(game.tableau[0].length, 0);
  assert.equal(game.tableau[1].length, 2);
});

test("foundations require their own suit, start at Ace, and accept a single next rank", () => {
  const game = empty();
  game.tableau[0] = [card("hearts", 1)];
  assert.equal(game.canMove(source(0), target(1, "foundation")), false);
  assert.equal(game.move(source(0), target(0, "foundation")).ok, true);
  game.waste = [card("hearts", 3), card("hearts", 2)];
  assert.equal(game.move(source(0, 0, "waste"), target(0, "foundation")).ok, false);
  assert.equal(game.move(source(0, 1, "waste"), target(0, "foundation")).ok, true);
  assert.equal(game.move(source(0, 0, "waste"), target(0, "foundation")).ok, true);
  assert.deepEqual(game.foundations[0].map(card => card.rank), [1, 2, 3]);
});

test("foundation top cards can return to the tableau but buried foundation cards cannot", () => {
  const game = empty();
  game.foundations[0] = [card("hearts", 1), card("hearts", 2)];
  game.tableau[0] = [card("clubs", 3)];
  assert.equal(game.move(source(0, 0, "foundation"), target(0)).ok, false);
  assert.equal(game.move(source(0, 1, "foundation"), target(0)).ok, true);
  assert.equal(game.foundations[0].length, 1);
  assert.equal(game.tableau[0].at(-1).rank, 2);
});

test("hints are legal, do not mutate state, and prioritize uncovering hidden cards", () => {
  const game = empty();
  game.tableau[0] = [card("diamonds", 4, false), card("clubs", 7)];
  game.tableau[1] = [card("hearts", 8)];
  game.tableau[2] = [card("hearts", 1)];
  const before = game.snapshot();
  const hint = game.hint();
  assert.deepEqual(hint.source, source(0, 1));
  assert.equal(game.canMove(hint.source, hint.target), true);
  assert.deepEqual(game.snapshot(), before);
  assert.equal(game.history.length, 0);
});

test("hints suggest stock/recycling, avoid moving an entire King column to an empty one, and handle no moves", () => {
  const game = empty();
  game.stock = [card("clubs", 6, false)];
  assert.equal(game.hint().draw, true);
  game.draw();
  assert.equal(game.hint().recycle, true);
  game.waste = [];
  game.tableau[0] = [card("clubs", 13)];
  assert.equal(game.hint(), null);
});

test("hints can suggest returning a foundation card when that is the only available move", () => {
  const game = empty();
  game.foundations[0] = [card("hearts", 1)];
  game.tableau[0] = [card("clubs", 2)];
  const hint = game.hint();
  assert.equal(hint.source.type, "foundation");
  assert.equal(game.canMove(hint.source, hint.target), true);
});

test("auto finish requires empty stock and waste and all remaining cards face up", () => {
  const game = finishable();
  assert.equal(game.canAutoFinish(), true);
  game.tableau[0][0].faceUp = false;
  assert.equal(game.canAutoFinish(), false);
  assert.equal(game.autoStep().ok, false);
  game.tableau[0][0].faceUp = true;
  game.stock = [card("clubs", 1, false)];
  assert.equal(game.canAutoFinish(), false);
  game.stock = [];
  game.waste = [card("clubs", 1)];
  assert.equal(game.canAutoFinish(), false);
});

test("auto finish reaches victory, stops further moves, and each step is undoable", () => {
  const game = finishable();
  const before = game.snapshot();
  let steps = 0;
  while (!game.won && steps < 20) {
    assert.equal(game.autoStep().ok, true);
    steps++;
  }
  assert.equal(steps, 12);
  assert.equal(game.won, true);
  assert.equal(game.moves, 12);
  assert.deepEqual(game.foundations.map(pile => pile.length), [13, 13, 13, 13]);
  assert.equal(new Set(allCards(game).map(card => card.id)).size, 52);
  assert.equal(game.draw().ok, false);
  assert.equal(game.hint(), null);
  assert.equal(game.canAutoFinish(), false);
  assert.equal(game.move(source(0, 12, "foundation"), target(0)).ok, false);
  game.undo();
  assert.equal(game.won, false);
  for (let i = 1; i < 12; i++) game.undo();
  assert.deepEqual(game.snapshot(), before);
});

test("restart restores the same deal and mode; new game resets history and validates mode", () => {
  const game = new SolitaireGame(() => .5);
  game.newGame(3, "classic");
  const before = game.snapshot();
  game.draw(); game.draw();
  game.restart();
  assert.deepEqual(game.snapshot(), before);
  assert.equal(game.drawCount, 3);
  assert.equal(game.history.length, 0);
  assert.equal(game.started, false);
  assert.equal(game.undo().ok, false);
  assert.throws(() => game.newGame(2), RangeError);
  assert.equal(game.drawCount, 3);
  game.newGame(1);
  assert.equal(game.drawCount, 1);
  assert.equal(makeDeck().length, 52);
});

test("many legal moves, draws, recycles, and undos preserve every card exactly once", () => {
  for (const drawCount of [1, 3]) {
    const game = new SolitaireGame();
    game.newGame(drawCount, "classic");
    for (let i = 0; i < 450 && !game.won; i++) {
      const hint = game.hint();
      if (i % 7 === 0 && game.history.length) game.undo();
      else if (hint?.source) assert.equal(game.move(hint.source, hint.target).ok, true);
      else if (hint?.draw) game.draw();
      else break;
      const cards = allCards(game);
      assert.equal(cards.length, 52);
      assert.equal(new Set(cards.map(card => card.id)).size, 52);
      assert.ok(game.stock.every(card => !card.faceUp));
      assert.ok(game.waste.every(card => card.faceUp));
      game.tableau.forEach(pile => {
        const index = pile.findIndex(card => card.faceUp);
        if (index >= 0) assert.ok(pile.slice(index).every(card => card.faceUp));
      });
    }
  }
});

test("Beginner is the default, exposes every tableau card, and always draws one", () => {
  const game = new SolitaireGame(() => .5);
  assert.equal(game.difficulty, "beginner");
  assert.equal(game.drawCount, 1);
  assert.equal(game.tableau.flat().length, 28);
  assert.ok(game.tableau.flat().every(card => card.faceUp));
  assert.ok(game.stock.every(card => !card.faceUp));
  assert.equal(new Set(allCards(game).map(card => card.id)).size, 52);
  game.draw();
  assert.equal(game.waste.length, 1);
  game.newGame(3, "beginner");
  assert.equal(game.drawCount, 1);
  game.draw();
  assert.equal(game.waste.length, 1);
});

test("Beginner restart and undo retain visible cards; Classic restores hidden-card rules and draw three", () => {
  const game = new SolitaireGame(() => .5);
  const initial = game.snapshot();
  game.draw();
  game.undo();
  assert.deepEqual(game.snapshot(), initial);
  game.draw();
  game.restart();
  assert.deepEqual(game.snapshot(), initial);
  assert.equal(game.difficulty, "beginner");
  game.newGame(3, "classic");
  assert.equal(game.difficulty, "classic");
  assert.equal(game.drawCount, 3);
  assert.equal(game.tableau.flat().filter(card => !card.faceUp).length, 21);
  assert.equal(game.history.length, 0);
  game.draw();
  assert.equal(game.waste.length, 3);
  assert.throws(() => game.newGame(1, "unknown"), RangeError);
  assert.equal(game.difficulty, "classic");
  assert.equal(game.drawCount, 3);
});

test("all-visible Beginner columns still require a valid movable sequence", () => {
  const game = empty();
  game.tableau[0] = [card("hearts", 8), card("diamonds", 5), card("clubs", 4)];
  game.tableau[1] = [card("spades", 9)];
  game.tableau[2] = [card("spades", 6)];
  assert.deepEqual(game.cardsAt(source(0)), []);
  assert.equal(game.move(source(0), target(1)).ok, false);
  assert.equal(game.move(source(0, 1), target(2)).ok, true);
  assert.equal(game.tableau[0][0].faceUp, true);
  assert.equal(game.tableau[2].length, 3);
});

test("auto finish stays disabled when visible Beginner cards block a lower foundation rank", () => {
  const game = empty();
  game.tableau[0] = [card("hearts", 1), card("hearts", 2)];
  const before = game.snapshot();
  assert.equal(game.canAutoFinish(), false);
  assert.equal(game.autoStep().ok, false);
  assert.deepEqual(game.snapshot(), before);
  game.tableau[0].reverse();
  assert.equal(game.canAutoFinish(), true);
  assert.equal(game.autoStep().ok, true);
  assert.equal(game.foundations[0][0].rank, 1);
});
