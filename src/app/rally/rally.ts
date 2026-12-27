export interface Point {
  x: number;
  y: number;
}

const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(max, n));

export class Rally {
  readonly ball = { x: 0, y: 0, vx: 0, vy: 0, radius: 0 };
  readonly bat = { x: 0, y: 0, width: 0, radius: 0 };
  width = 0;
  height = 0;
  speed = 0;
  hits = 0;
  private contact: 'free' | 'struck' | 'pinned' = 'free';

  constructor(width: number, height: number) {
    this.resize(width, height);
  }

  resize(width: number, height: number) {
    const { ball, bat } = this;
    const size = Math.min(width, height);
    const speed = clamp(size * 0.38, 185, 415);
    bat.width = Math.min(width / 3, clamp(Math.round(size * 0.14), 80, 120));
    bat.radius = size < 550 ? 4 : 5;
    ball.radius = Math.min(size / 8, clamp(Math.round(size * 0.011), 7, 10));
    const r = ball.radius;
    ball.x = clamp(width * (this.width ? ball.x / this.width : 0.29), r, width - r);
    ball.y = clamp(height * (this.height ? ball.y / this.height : 0.68), r, height - r);
    ball.vx = speed * (this.speed ? ball.vx / this.speed : 0.8);
    ball.vy = speed * (this.speed ? ball.vy / this.speed : -0.6);
    bat.x = width * (this.width ? bat.x / this.width : 0.69);
    bat.y = height * (this.height ? bat.y / this.height : 0.71);
    this.width = width;
    this.height = height;
    this.speed = speed;
  }

  // Start a new gesture at the pointer without sweeping from the previous position.
  place(x: number, y: number) {
    this.bat.x = clamp(x, 0, this.width);
    this.bat.y = clamp(y, 0, this.height);
    this.contact = 'free';
    this.strike(0, 0);
    this.bounce();
  }

  advance(seconds: number, target: Point = this.bat) {
    if (seconds <= 0) return;
    const { bat, ball } = this;
    const dx = clamp(target.x, 0, this.width) - bat.x;
    const dy = clamp(target.y, 0, this.height) - bat.y;
    const speed = Math.hypot(ball.vx, ball.vy);
    // Gradually return to cruising speed after a hard swing.
    const drag = (this.speed + (speed - this.speed) * Math.exp(-seconds * 0.72)) / speed;
    ball.vx *= drag;
    ball.vy *= drag;
    // Sample the entire sweep, even when the mouse crosses the ball in a single frame.
    const travel = Math.hypot(dx, dy) + seconds * this.speed * 3;
    const steps = Math.ceil(travel / (ball.radius * 0.5));
    for (let i = 0; i < steps; i++) {
      bat.x += dx / steps;
      bat.y += dy / steps;
      ball.x += (ball.vx * seconds) / steps;
      ball.y += (ball.vy * seconds) / steps;
      this.strike(dx / seconds, dy / seconds);
      this.bounce();
    }
  }

  // The paddle is a horizontal segment with a circular cap at each end.
  private nearestX(x: number) {
    const half = this.bat.width / 2 - this.bat.radius;
    return clamp(x, this.bat.x - half, this.bat.x + half);
  }

  private strike(vx: number, vy: number) {
    const { bat, ball } = this;
    const reach = bat.radius + ball.radius;
    const closest = this.nearestX(ball.x);
    const dx = ball.x - closest;
    const dy = ball.y - bat.y;
    const distance = Math.hypot(dx, dy);
    if (distance > reach + 1) this.contact = 'free';
    if (distance >= reach || this.contact === 'pinned') return;

    const nx = distance ? dx / distance : 0;
    const ny = distance ? dy / distance : ball.vy > 0 ? -1 : 1;
    ball.x = closest + reach * nx;
    ball.y = bat.y + reach * ny;

    const incoming = ball.vx * nx + ball.vy * ny;
    const swing = vx * nx + vy * ny;
    if (this.contact === 'struck' || incoming >= swing) return;

    // Reflect the normal component in the bat's frame of reference.
    const impulse = Math.max(this.speed * 0.25 - incoming, 2 * (swing - incoming));
    ball.vx += impulse * nx;
    ball.vy += impulse * ny;
    const outgoing = Math.hypot(ball.vx, ball.vy);
    const scale = clamp(outgoing, this.speed, this.speed * 3) / outgoing;
    ball.vx *= scale;
    ball.vy *= scale;
    this.contact = 'struck';
    this.hits++;
  }

  private bounce() {
    const b = this.ball;
    const r = b.radius;
    const x = clamp(b.x, r, this.width - r);
    const y = clamp(b.y, r, this.height - r);
    if (x === b.x && y === b.y) return;
    if (x !== b.x) b.vx = (b.x < x ? 1 : -1) * Math.abs(b.vx);
    if (y !== b.y) b.vy = (b.y < y ? 1 : -1) * Math.abs(b.vy);
    b.x = x;
    b.y = y;
    // Allow an edge rebound to escape through the bat if there's no room between them.
    if (Math.hypot(x - this.nearestX(x), y - this.bat.y) <= r + this.bat.radius + 1) this.contact = 'pinned';
  }
}
