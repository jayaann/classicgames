(function (root) {
  "use strict";

  const SUITS = ["hearts", "diamonds", "clubs", "spades"];
  const red = card => card.suit === "hearts" || card.suit === "diamonds";
  const follows = (lower, upper) => lower.rank === upper.rank + 1 && red(lower) !== red(upper);

  function makeDeck() {
    return SUITS.flatMap(suit => Array.from({ length: 13 }, (_, index) => ({
      id: `${suit}-${index + 1}`, suit, rank: index + 1, faceUp: false
    })));
  }

  class SolitaireGame {
    constructor(random = Math.random) {
      this.random = random;
      this.newGame(1, "beginner");
    }

    newGame(drawCount = this.drawCount, difficulty = this.difficulty) {
      if (drawCount !== 1 && drawCount !== 3) throw new RangeError("Draw count must be 1 or 3.");
      if (difficulty !== "beginner" && difficulty !== "classic") throw new RangeError("Difficulty must be beginner or classic.");
      this.difficulty = difficulty;
      this.drawCount = difficulty === "beginner" ? 1 : drawCount;
      this.deal = makeDeck();
      for (let i = this.deal.length - 1; i > 0; i--) {
        const j = Math.floor(this.random() * (i + 1));
        [this.deal[i], this.deal[j]] = [this.deal[j], this.deal[i]];
      }
      this.restart();
    }

    restart() {
      this.stock = this.deal.map(card => ({ ...card, faceUp: false }));
      this.waste = [];
      this.foundations = SUITS.map(() => []);
      this.tableau = Array.from({ length: 7 }, (_, column) => {
        const pile = [];
        for (let row = 0; row <= column; row++) pile.push(this.stock.pop());
        if (this.difficulty === "beginner") pile.forEach(card => { card.faceUp = true; });
        else pile.at(-1).faceUp = true;
        return pile;
      });
      this.moves = 0;
      this.started = false;
      this.won = false;
      this.history = [];
    }

    snapshot() {
      return JSON.parse(JSON.stringify({ stock: this.stock, waste: this.waste, foundations: this.foundations, tableau: this.tableau, moves: this.moves, won: this.won }));
    }

    remember() {
      this.history.push(this.snapshot());
      this.started = true;
      this.moves++;
    }

    draw() {
      if (this.won) return { ok: false, message: "This deal is complete. Start a new game to play again." };
      if (!this.stock.length && !this.waste.length) return { ok: false, message: "The stock and waste are empty." };
      this.remember();
      if (!this.stock.length) {
        this.stock = this.waste.reverse();
        this.waste = [];
        this.stock.forEach(card => { card.faceUp = false; });
        return { ok: true, message: "Waste recycled. Draw again to turn over cards." };
      }
      const count = Math.min(this.drawCount, this.stock.length);
      for (let i = 0; i < count; i++) {
        const card = this.stock.pop();
        card.faceUp = true;
        this.waste.push(card);
      }
      return { ok: true, message: `${count === 1 ? "One card" : `${count} cards`} drawn. Only the top waste card can move.` };
    }

    pile(location) {
      if (!location || !Number.isInteger(location.pile)) return null;
      if (location.type === "tableau") return this.tableau[location.pile] || null;
      if (location.type === "foundation") return this.foundations[location.pile] || null;
      if (location.type === "waste" && location.pile === 0) return this.waste;
      return null;
    }

    cardsAt(source) {
      const pile = this.pile(source);
      if (!pile || !Number.isInteger(source.index) || source.index < 0 || source.index >= pile.length) return [];
      if (source.type !== "tableau" && source.index !== pile.length - 1) return [];
      const cards = pile.slice(source.index);
      if (cards.some(card => !card.faceUp)) return [];
      for (let i = 1; i < cards.length; i++) if (!follows(cards[i - 1], cards[i])) return [];
      return cards;
    }

    canMove(source, target) {
      if (this.won || !target || source?.type === target.type && source?.pile === target.pile) return false;
      const cards = this.cardsAt(source);
      const pile = this.pile(target);
      if (!cards.length || !pile) return false;
      if (target.type === "foundation") {
        return cards.length === 1 && cards[0].suit === SUITS[target.pile] && cards[0].rank === pile.length + 1;
      }
      if (target.type === "tableau") {
        return pile.length ? pile.at(-1).faceUp && follows(pile.at(-1), cards[0]) : cards[0].rank === 13;
      }
      return false;
    }

    move(source, target) {
      if (!this.canMove(source, target)) return { ok: false, message: "That move is not allowed. Build columns downward in alternating colors; only Kings fill empty columns. Foundations build up by suit from Ace." };
      this.remember();
      const from = this.pile(source);
      const cards = from.splice(source.index);
      this.pile(target).push(...cards);
      const revealed = source.type === "tableau" && from.length && !from.at(-1).faceUp;
      if (revealed) from.at(-1).faceUp = true;
      this.won = this.foundations.every(pile => pile.length === 13);
      return { ok: true, message: this.won ? "You won! All four suits are home." : revealed ? "Cards moved. A hidden card was turned over." : "Cards moved." };
    }

    undo() {
      const previous = this.history.pop();
      if (!previous) return { ok: false, message: "There are no moves to undo." };
      Object.assign(this, previous);
      return { ok: true, message: "Move undone." };
    }

    sources() {
      const sources = [];
      this.tableau.forEach((pile, column) => pile.forEach((card, index) => {
        if (card.faceUp) sources.push({ type: "tableau", pile: column, index });
      }));
      if (this.waste.length) sources.push({ type: "waste", pile: 0, index: this.waste.length - 1 });
      this.foundations.forEach((pile, column) => {
        if (pile.length) sources.push({ type: "foundation", pile: column, index: pile.length - 1 });
      });
      return sources;
    }

    foundationTarget(source) {
      const card = this.cardsAt(source)[0];
      if (!card) return null;
      const target = { type: "foundation", pile: SUITS.indexOf(card.suit) };
      return this.canMove(source, target) ? target : null;
    }

    hint() {
      if (this.won) return null;
      const sources = this.sources().filter(source => source.type !== "foundation");
      const reveals = source => source.type === "tableau" && source.index > 0 && !this.tableau[source.pile][source.index - 1].faceUp;
      const options = [];
      for (const source of sources) {
        const foundation = this.foundationTarget(source);
        if (foundation) options.push({ source, target: foundation, priority: reveals(source) ? 5 : 3 });
        for (let pile = 0; pile < 7; pile++) {
          const target = { type: "tableau", pile };
          if (!this.canMove(source, target)) continue;
          if (!this.tableau[pile].length && source.type === "tableau" && source.index === 0) continue;
          options.push({ source, target, priority: reveals(source) ? 6 : source.type === "waste" ? 4 : 1 });
        }
      }
      options.sort((a, b) => b.priority - a.priority);
      if (options.length) return options[0];
      if (this.stock.length || this.waste.length) return { draw: true, recycle: !this.stock.length };
      // A foundation card may be needed to uncover a blocked column.
      for (const source of this.sources().filter(source => source.type === "foundation")) {
        for (let pile = 0; pile < 7; pile++) {
          const target = { type: "tableau", pile };
          if (this.canMove(source, target)) return { source, target };
        }
      }
      return null;
    }

    canAutoFinish() {
      if (this.won || this.stock.length || this.waste.length || this.tableau.some(pile => pile.some(card => !card.faceUp))) return false;
      const piles = this.tableau.map(pile => pile.slice());
      const ranks = this.foundations.map(pile => pile.length);
      let remaining = piles.reduce((count, pile) => count + pile.length, 0);
      while (remaining > 0) {
        const pile = piles.find(pile => pile.length && pile.at(-1).rank === ranks[SUITS.indexOf(pile.at(-1).suit)] + 1);
        if (!pile) return false;
        ranks[SUITS.indexOf(pile.pop().suit)]++;
        remaining--;
      }
      return true;
    }

    autoStep() {
      if (!this.canAutoFinish()) return { ok: false, message: "Auto finish needs empty stock and waste, all cards face up, and no blocked foundation cards." };
      for (let pile = 0; pile < 7; pile++) {
        const source = { type: "tableau", pile, index: this.tableau[pile].length - 1 };
        const target = this.foundationTarget(source);
        if (target) return this.move(source, target);
      }
      return { ok: false, message: "No foundation move is available." };
    }
  }

  const api = { SolitaireGame, SUITS, makeDeck };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else Object.assign(root, api);
})(globalThis);
