(function (root) {
  "use strict";

  class PaddleGame {
    constructor() {
      this.width = 400;
      this.height = 520;
      this.speed = 260;
      this.reset();
    }

    reset() {
      this.paddle = { x: 148, y: 464, width: 104, height: 12 };
      this.ball = { x: 200, y: 447, radius: 7, vx: this.speed / 2, vy: -this.speed * Math.sqrt(3) / 2 };
      this.score = 0;
      this.status = "ready";
    }

    setSpeed(speed) {
      if (!Number.isFinite(speed) || speed <= 0) throw new RangeError("Ball speed must be a positive finite number.");
      const ratio = speed / Math.hypot(this.ball.vx, this.ball.vy);
      this.ball.vx *= ratio;
      this.ball.vy *= ratio;
      this.speed = speed;
    }

    moveTo(center) {
      if (this.status !== "running" && this.status !== "ready") return;
      this.paddle.x = Math.max(0, Math.min(this.width - this.paddle.width, center - this.paddle.width / 2));
      if (this.status === "ready") this.ball.x = this.paddle.x + this.paddle.width / 2;
    }

    update(seconds, movement = 0) {
      if (this.status !== "running") return;
      let remaining = Math.min(seconds, 0.1);
      while (remaining > 0 && this.status === "running") {
        const dt = Math.min(remaining, 1 / 240);
        remaining -= dt;
        this.moveTo(this.paddle.x + this.paddle.width / 2 + movement * 420 * dt);
        const ball = this.ball;
        const previousY = ball.y;
        ball.x += ball.vx * dt;
        ball.y += ball.vy * dt;
        if (ball.x < ball.radius) {
          ball.x = 2 * ball.radius - ball.x;
          ball.vx = Math.abs(ball.vx);
        } else if (ball.x > this.width - ball.radius) {
          ball.x = 2 * (this.width - ball.radius) - ball.x;
          ball.vx = -Math.abs(ball.vx);
        }
        if (ball.y < ball.radius) {
          ball.y = 2 * ball.radius - ball.y;
          ball.vy = Math.abs(ball.vy);
        }
        const contactY = this.paddle.y - ball.radius;
        if (ball.vy > 0 && previousY <= contactY && ball.y >= contactY &&
            ball.x + ball.radius >= this.paddle.x && ball.x - ball.radius <= this.paddle.x + this.paddle.width) {
          const offset = Math.max(-1, Math.min(1, (ball.x - this.paddle.x - this.paddle.width / 2) / (this.paddle.width / 2)));
          const speed = this.speed;
          const angle = offset * Math.PI / 3;
          ball.vx = speed * Math.sin(angle);
          ball.vy = -speed * Math.cos(angle);
          ball.y = contactY - (ball.y - contactY);
          this.score++;
        }
        if (ball.y - ball.radius > this.height) this.status = "over";
      }
    }
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { PaddleGame };
  else root.PaddleGame = PaddleGame;
})(globalThis);
