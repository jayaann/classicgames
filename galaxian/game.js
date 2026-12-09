(function (root) {
  "use strict";

  class SquadronGame {
    constructor(random = Math.random) {
      this.random = random;
      this.width = 420;
      this.height = 560;
      this.reset();
    }

    reset() {
      this.score = 0;
      this.lives = 3;
      this.wave = 1;
      this.time = 0;
      this.status = "ready";
      this.player = { x: 210, y: 510 };
      this.invulnerable = 0;
      this.cooldown = 0;
      this.shots = [];
      this.bombs = [];
      this.effects = [];
      this.nextWave = 0;
      this.makeWave();
    }

    makeWave() {
      this.enemies = [];
      for (let row = 0; row < 4; row++) {
        for (let column = 0; column < 8; column++) {
          this.enemies.push({ row, column, x: 0, y: 0, mode: "formation", age: 0, fired: false });
        }
      }
      this.positionFormation();
      this.diveClock = 1.8;
      this.bombClock = 1.2;
    }

    home(enemy) {
      return { x: 63 + enemy.column * 42 + Math.sin(this.time * .85) * 28, y: 68 + enemy.row * 35 + Math.sin(this.time * 1.3) * 6 };
    }

    positionFormation() {
      for (const enemy of this.enemies) {
        if (enemy.mode === "formation") Object.assign(enemy, this.home(enemy));
      }
    }

    start() {
      if (this.status === "ready" || this.status === "paused") this.status = "running";
    }

    pause() {
      if (this.status === "running") this.status = "paused";
    }

    dive(enemy) {
      enemy.mode = "diving";
      enemy.age = 0;
      enemy.startX = enemy.x;
      enemy.startY = enemy.y;
      enemy.targetX = this.player.x;
      enemy.direction = enemy.x < this.width / 2 ? 1 : -1;
      enemy.fired = false;
    }

    bomb(enemy) {
      const speed = 160 + Math.min(this.wave, 12) * 9;
      const dx = this.player.x - enemy.x;
      const dy = Math.max(100, this.player.y - enemy.y);
      const length = Math.hypot(dx, dy);
      this.bombs.push({ x: enemy.x, y: enemy.y + 12, vx: dx / length * speed, vy: dy / length * speed });
    }

    damage() {
      if (this.invulnerable > 0 || this.status !== "running") return;
      this.effects.push({ x: this.player.x, y: this.player.y, age: 0, color: "#a9ecff" });
      this.lives--;
      this.bombs = [];
      this.player.x = this.width / 2;
      this.invulnerable = 2.4;
      if (!this.lives) this.status = "over";
    }

    update(seconds, movement = 0, firing = false) {
      if (this.status !== "running") return;
      if (!Number.isFinite(seconds) || seconds < 0 || !Number.isFinite(movement)) throw new RangeError("Time and movement must be finite; time cannot be negative.");
      let remaining = Math.min(seconds, .1);
      while (remaining > 0 && this.status === "running") {
        const dt = Math.min(remaining, 1 / 120);
        remaining -= dt;
        this.step(dt, Math.max(-1, Math.min(1, movement)), firing);
      }
    }

    step(dt, movement, firing) {
      this.time += dt;
      this.player.x = Math.max(16, Math.min(this.width - 16, this.player.x + movement * 280 * dt));
      this.invulnerable = Math.max(0, this.invulnerable - dt);
      this.cooldown = Math.max(0, this.cooldown - dt);
      this.effects = this.effects.filter(effect => (effect.age += dt) < .45);
      if (firing && this.cooldown === 0 && this.shots.length < 3) {
        this.shots.push({ x: this.player.x, y: this.player.y - 17 });
        this.cooldown = .23;
      }
      for (const shot of this.shots) shot.y -= 490 * dt;
      for (const bomb of this.bombs) { bomb.x += bomb.vx * dt; bomb.y += bomb.vy * dt; }
      this.positionFormation();
      const diveSpeed = 155 + Math.min(this.wave, 12) * 10;
      for (const enemy of this.enemies) {
        if (enemy.mode === "diving") {
          enemy.age += dt;
          const progress = Math.min(1, enemy.age / 2);
          enemy.x = enemy.startX + (enemy.targetX - enemy.startX) * progress + Math.sin(enemy.age * 3.8) * 58 * enemy.direction;
          enemy.x = Math.max(14, Math.min(this.width - 14, enemy.x));
          enemy.y = enemy.startY + enemy.age * diveSpeed;
          if (!enemy.fired && enemy.age > 1 && enemy.y < 420) { this.bomb(enemy); enemy.fired = true; }
          if (enemy.y > this.height + 24) { enemy.mode = "returning"; enemy.y = -24; }
        } else if (enemy.mode === "returning") {
          const home = this.home(enemy);
          const distance = Math.hypot(home.x - enemy.x, home.y - enemy.y);
          if (distance < 220 * dt) { enemy.mode = "formation"; Object.assign(enemy, home); }
          else { enemy.x += (home.x - enemy.x) / distance * 220 * dt; enemy.y += (home.y - enemy.y) / distance * 220 * dt; }
        }
      }
      for (const shot of this.shots) {
        const index = this.enemies.findIndex(enemy => Math.abs(shot.x - enemy.x) < 15 && Math.abs(shot.y - enemy.y) < 13);
        if (index < 0) continue;
        const [enemy] = this.enemies.splice(index, 1);
        shot.y = -100;
        this.score += (enemy.row === 0 ? 80 : enemy.row === 1 ? 50 : 30) * (enemy.mode === "diving" ? 2 : 1);
        this.effects.push({ x: enemy.x, y: enemy.y, age: 0, color: enemy.row === 0 ? "#ffd176" : "#ff91ba" });
      }
      const hitByBomb = this.bombs.some(bomb => Math.abs(bomb.x - this.player.x) < 12 && Math.abs(bomb.y - this.player.y) < 13);
      const hitByShip = this.enemies.some(enemy => Math.abs(enemy.x - this.player.x) < 23 && Math.abs(enemy.y - this.player.y) < 20);
      if (hitByBomb || hitByShip) this.damage();
      this.shots = this.shots.filter(shot => shot.y > -10);
      this.bombs = this.bombs.filter(bomb => bomb.y < this.height + 20 && bomb.x > -20 && bomb.x < this.width + 20);
      if (!this.enemies.length) {
        if (!this.nextWave) { this.nextWave = 1.6; this.bombs = []; }
        else {
          this.nextWave -= dt;
          if (this.nextWave <= 0) { this.wave++; this.nextWave = 0; this.shots = []; this.makeWave(); }
        }
        return;
      }
      this.diveClock -= dt;
      this.bombClock -= dt;
      if (this.diveClock <= 0) {
        const available = this.enemies.filter(enemy => enemy.mode === "formation");
        const active = this.enemies.filter(enemy => enemy.mode !== "formation").length;
        if (available.length && active < Math.min(5, 1 + this.wave)) this.dive(available[Math.floor(this.random() * available.length)]);
        this.diveClock = Math.max(.45, 1.7 - this.wave * .1);
      }
      if (this.bombClock <= 0) {
        const available = this.enemies.filter(enemy => enemy.mode === "formation");
        if (available.length && this.bombs.length < 10) this.bomb(available[Math.floor(this.random() * available.length)]);
        this.bombClock = Math.max(.38, 1.45 - this.wave * .08);
      }
    }
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { SquadronGame };
  else root.SquadronGame = SquadronGame;
})(globalThis);
