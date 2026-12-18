import { banks, understory } from './banks';
import { oldTree, twigs } from './canopy';
import { crossing, FoxTarget, FoxTrail, Stone } from './crossing';
import { Brush, clamp, glow, H, layer, oval, seeded } from './drawing';
import { drawFox } from './fox';
import { current, ripples, stones, water } from './river';
import { birds, sky } from './sky';
import { distantWoods, grove } from './woods';

function motes(c: Brush, w: number, night: boolean, t: number) {
  const random = seeded(259);
  const color = night ? '#ffed9e' : '#ffe595';
  for (let i = 0; i < w * 0.063; i++) {
    const p = random() * 6.28;
    const edge = random() < 0.5;
    const u = random() * 0.37;
    const x = (edge ? u : 1 - u) * w + Math.sin(p + t * 0.51) * 21;
    const y = 232 + random() * 580 + Math.cos(t * 0.49 + p) * 15;
    const r = (0.48 + 1.68 * random() ** 1.9) * clamp(w / 1060, 0.63, 1);
    c.globalAlpha = (0.51 + 0.47 * Math.cos(p * 7 + t * (0.74 + random()))) * (night ? 1 : 0.8);
    if (r > 1.1) glow(c, x, y, r * 6, color + '80');
    oval(c, color, x, y, r);
  }
  c.globalAlpha = 1;
}

// A few loose leaves fall from the overhanging branches. Their projected
// width narrows as they turn and the drift follows the breeze in the crowns.
function driftingLeaves(c: Brush, w: number, night: boolean, time: number) {
  const random = seeded(511);
  const size = clamp(w / 1320, 0.52, 1.13);
  for (let i = 0; i < 10; i++) {
    const side = i % 2 ? -1 : 1;
    const phase = random() * 6.28;
    const fall = (random() + time * (0.052 + 0.032 * random())) % 1;
    const angle = phase + time * 1.6;
    const flutter = Math.sin(angle);
    const x = (0.5 - side * (0.38 - random() * 0.15 - fall * 0.128)) * w + flutter * 27 * size;
    const y = 60 + fall * 607 + 7 * Math.cos(2 * angle);
    const r = (3 + random() * 4) * size;
    c.save();
    c.globalAlpha = 0.79 * clamp(Math.min(fall, 1 - fall) * 5);
    c.translate(x, y);
    c.rotate(-0.3 + Math.cos(angle) * 0.81);
    c.scale(r, r * (0.14 + Math.abs(flutter) * 0.83));
    c.fillStyle = i % 3 === 0 ? (night ? '#0a1534' : '#3f2537') : night ? '#7398c5' : '#f9af5d';
    c.beginPath();
    c.moveTo(-1, 0);
    c.quadraticCurveTo(-0.08, -1, 1, -0.13);
    c.quadraticCurveTo(0.22, 0.78, -1, 0);
    c.fill();
    c.restore();
  }
}

/** Immutable artwork is cached by depth. All positions use a 900-unit-high view. */
class Scenery {
  private readonly back: Brush;
  private readonly near: Brush;
  private readonly front: Brush;
  private readonly trees: Brush[];
  private readonly rocks: Stone[];

  constructor(
    private w: number,
    private scale: number,
    private night: boolean,
    route: Stone[],
  ) {
    this.back = layer(w, scale);
    sky(this.back, w, night);
    distantWoods(this.back, w, night);
    water(this.back, w, scale, night);
    this.trees = [1, -1].map((side) => {
      const c = layer(w * 0.47, scale, 640);
      if (side < 0) c.translate(-w * 0.53, 0);
      grove(c, w, night, side);
      return c;
    });
    this.near = layer(w, scale, 522);
    this.near.translate(0, -378);
    this.front = layer(w, scale);
    for (const side of [1, -1]) {
      banks(this.near, w, night, side);
      oldTree(this.front, w, night, side);
      understory(this.front, w, night, side);
    }
    this.rocks = stones(this.near, w, night, route);
  }

  paint(c: Brush, fox: FoxTrail) {
    const { w, scale, night } = this;
    const t = fox.pose.time;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(this.back.canvas, 0, 0);
    c.setTransform(scale, 0, 0, scale, 0, 0);
    birds(c, w, t, night);
    current(c, w, night, t);
    for (const [i, trees] of this.trees.entries()) {
      const wind = 0.004 * Math.sin(t * 0.72 + i * 0.7) + 0.0018 * Math.sin(1.5 * t + i);
      c.save();
      c.transform(1, 0, wind, 1, (i === 0 ? 0 : w * 0.53) - 610 * wind, 0);
      c.drawImage(trees.canvas, 0, 0, trees.canvas.width / scale, trees.canvas.height / scale);
      c.restore();
    }
    c.drawImage(this.near.canvas, 0, 378, this.near.canvas.width / scale, this.near.canvas.height / scale);
    ripples(c, this.rocks, night, t);
    fox.pose.night = night ? 1 : 0;
    drawFox(c, fox.x, fox.y, fox.height, fox.pose);
    c.drawImage(this.front.canvas, 0, 0, this.front.canvas.width / scale, this.front.canvas.height / scale);
    twigs(c, w, night, t);
    motes(c, w, night, t);
    driftingLeaves(c, w, night, t);
  }
}

export class ForestScene {
  private readonly c: Brush;
  private readonly media = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly resize = new ResizeObserver(() => this.layout());
  private readonly visibility = new IntersectionObserver(([entry]) => {
    this.visible = entry.isIntersecting;
    this.schedule();
  });
  private visible = true;
  private paused = false;
  private last = 0;
  private nextPaint = 0;
  private frame = 0;
  private scene?: Scenery;
  private fox?: FoxTrail;
  private fade?: { image: HTMLCanvasElement; elapsed: number };
  private night = false;

  constructor(
    private canvas: HTMLCanvasElement,
    night: boolean,
    paused: boolean,
  ) {
    this.c = canvas.getContext('2d', { alpha: false })!;
    this.night = night;
    this.paused = paused;
    this.resize.observe(canvas);
    this.visibility.observe(canvas);
    this.media.addEventListener('change', this.schedule);
    document.addEventListener('visibilitychange', this.schedule);
    this.layout();
  }

  private layout() {
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    const density = Math.min(2, devicePixelRatio, Math.sqrt(3300000 / (width * height)));
    const pw = Math.round(width * density),
      ph = Math.round(height * density);
    if (this.scene && this.canvas.width === pw && this.canvas.height === ph) return;
    this.canvas.width = pw;
    this.canvas.height = ph;
    const w = (H * pw) / ph;
    const route = crossing(w);
    this.fox = new FoxTrail(w, route);
    this.scene = new Scenery(w, ph / H, this.night, route);
    this.fade = undefined;
    this.scene.paint(this.c, this.fox);
    this.schedule();
  }

  setMode(night: boolean) {
    if (this.night === night) return;
    this.night = night;
    if (!this.fox) return;
    if (!this.media.matches && !this.paused && this.visible) {
      const copy = layer(this.canvas.width, 1, this.canvas.height);
      copy.drawImage(this.canvas, 0, 0);
      this.fade = { image: copy.canvas, elapsed: 0 };
    }
    const w = this.fox.width;
    this.scene = new Scenery(w, this.canvas.height / H, night, crossing(w));
    if (!this.fade) this.scene.paint(this.c, this.fox);
    this.schedule();
  }

  setPaused(paused: boolean) {
    if (paused === this.paused) return;
    this.paused = paused;
    this.schedule();
  }

  follow(target: FoxTarget) {
    if (!this.paused && !this.media.matches) this.fox?.follow(target);
  }

  private schedule = () => {
    cancelAnimationFrame(this.frame);
    this.last = this.nextPaint = 0;
    if (this.media.matches || this.paused || document.hidden || !this.visible) {
      if (this.fade && this.fox) this.scene?.paint(this.c, this.fox);
      this.fade = undefined;
      return;
    }
    this.frame = requestAnimationFrame(this.tick);
  };

  private tick = (now: number) => {
    // Cap high-refresh displays while preserving elapsed time for the physics.
    this.frame = requestAnimationFrame(this.tick);
    if (now < this.nextPaint - 0.6) return;
    this.nextPaint = Math.max(now - 6, this.nextPaint) + 1000 / 60;
    const dt = this.last ? Math.min(0.06, (now - this.last) / 1000) : 0;
    this.last = now;
    if (this.fox && this.scene) {
      this.fox.advance(dt);
      this.scene.paint(this.c, this.fox);
      if (this.fade) {
        this.fade.elapsed += dt;
        this.c.setTransform(1, 0, 0, 1, 0, 0);
        this.c.globalAlpha = clamp(1 - this.fade.elapsed / 0.64);
        this.c.drawImage(this.fade.image, 0, 0);
        this.c.globalAlpha = 1;
        if (this.fade.elapsed >= 0.64) this.fade = undefined;
      }
    }
  };

  destroy() {
    cancelAnimationFrame(this.frame);
    this.resize.disconnect();
    this.visibility.disconnect();
    this.media.removeEventListener('change', this.schedule);
    document.removeEventListener('visibilitychange', this.schedule);
  }
}
