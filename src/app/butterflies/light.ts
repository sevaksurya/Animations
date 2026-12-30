import { Flight, persistence, Point, Sample } from './flight';
import type { Species } from './anatomy';
import { drawButterfly } from './wings';
import { Breeze } from './breeze';

export const colors = [
  { name: 'Prism', hue: 0 },
  { name: 'Violet', hue: 268 },
  { name: 'Rose', hue: 325 },
  { name: 'Aqua', hue: 176 },
  { name: 'Gold', hue: 41 },
];

type Context = CanvasRenderingContext2D;
type Burst = Point & { time: number; hue: number };
const tau = Math.PI * 2;
const rippleDuration = 1.35;
// Wide, faint strokes fall off around a thin core of light.
const halo = [
  [26, 0.035],
  [16, 0.065],
  [9, 0.14],
  [4, 0.4],
] as const;

function sprite(hue: number, kind: 'dust' | 'star' | 'glow') {
  const image = document.createElement('canvas');
  const size = kind === 'star' ? 96 : 48;
  image.width = image.height = size;
  const c = image.getContext('2d')!;
  c.translate(size / 2, size / 2);
  c.scale(size / 2, size / 2);
  const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  const color = (light: number, opacity: number) => `hsla(${hue},100%,${light}%,${opacity})`;
  gradient.addColorStop(0, kind === 'glow' ? color(64, 1) : 'white');
  gradient.addColorStop(0.13, kind === 'glow' ? color(62, 0.75) : color(89, 1));
  gradient.addColorStop(0.25, color(65, kind === 'glow' ? 0.5 : 0.43));
  gradient.addColorStop(0.55, color(60, 0.13));
  gradient.addColorStop(1, color(50, 0));
  c.fillStyle = gradient;
  c.fillRect(-1, -1, 2, 2);
  if (kind === 'star') {
    c.fillStyle = '#fffded';
    c.beginPath();
    c.moveTo(0, -1);
    for (let i = 0; i < 4; i++) {
      c.bezierCurveTo(0.055, -0.1, 0.1, -0.055, 1, 0);
      c.rotate(Math.PI / 2);
    }
    c.fill();
  }
  return image;
}

// Reuse the light textures and the random offsets, so individual specks
// stay attached to their place along the stroke as its oldest points expire.
const speck = () => ({
  phase: Math.random() * tau,
  radius: Math.random() ** 2 * 67,
  size: Math.random() ** 3,
  speed: Math.random() * 3 + 1,
});

export class Light {
  private readonly breeze = new Breeze();
  private readonly hues = Array.from({ length: 36 }, (_, i) => ({
    glow: sprite(i * 10, 'glow'),
    dust: sprite(i * 10, 'dust'),
    star: sprite(i * 10, 'star'),
  }));
  private readonly dust = Array.from({ length: 2048 }, speck);
  private readonly ambient = Array.from({ length: 148 }, () => ({
    ...speck(),
    x: Math.random(),
    y: Math.random(),
  }));
  private readonly bursts: Burst[] = [];
  hue = 0;

  constructor(
    private readonly c: Context,
    private readonly flight: Flight,
    private readonly atlases: Record<Species, HTMLImageElement>,
  ) {}

  burst(x: number, y: number) {
    this.bursts.push({ x, y, time: this.flight.time, hue: this.tipHue() });
    if (this.bursts.length > 6) this.bursts.shift();
  }

  private tipHue() {
    const { path, tip } = this.flight;
    return this.hue || (path.length ? 176 + tip.distance * 0.24 : 40);
  }

  private tint(hue: number) {
    return this.hues[Math.round(hue / 10) % 36];
  }

  private stamp(image: HTMLCanvasElement, x: number, y: number, size: number, opacity: number) {
    this.c.globalAlpha = Math.min(1, opacity);
    this.c.drawImage(image, x - size / 2, y - size / 2, size, size);
  }

  private background() {
    const { width, height, time, scale } = this.flight;
    this.ambient.forEach((s, i) => {
      const glint = 0.55 + 0.45 * Math.cos(s.phase + s.speed * time * 0.65);
      const x = s.x * width + Math.sin(s.phase + time * 0.4) * s.radius * 0.44;
      const y = s.y * height + Math.cos(s.phase + time * 0.33) * s.radius * 0.54;
      const mote = this.tint(i % 3 === 0 ? 40 : i % 2 ? 262 : 190);
      this.stamp(i % 12 === 0 ? mote.star : mote.dust, x, y, (4 + s.size * 16) * scale, 0.12 + 0.85 * glint);
      if (i % 6 === 0) this.stamp(mote.glow, x, y, 40 * scale, 0.24 * glint);
    });
  }

  private ribbon(path: Sample[], intro: boolean) {
    if (path.length < 2) return;
    const { time, scale, introOpacity } = this.flight;
    const now = intro ? 0 : time;
    const end = path.at(-1)!.distance;
    const opacity = intro ? introOpacity : 1;
    // Sample along arc length instead of pointer events. Thin the samples
    // during very long, fast scribbles to keep the per-frame work bounded.
    const spacing = Math.max(3 * scale, Math.ceil((end - path[0].distance) / 900));
    let index = Math.ceil(path[0].distance / spacing);
    let previous: Point[] = [];
    const c = this.c;
    c.lineCap = 'butt';
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      if (b.distance === a.distance) continue;
      for (; index * spacing <= b.distance; index++) {
        const d = index * spacing;
        const f = (d - a.distance) / (b.distance - a.distance);
        const life = 1 - (now - a.time - (b.time - a.time) * f) / persistence;
        if (life <= 0) continue;
        const alpha = opacity * (intro ? Math.sqrt(life) : life);
        const x = a.x + (b.x - a.x) * f,
          y = a.y + (b.y - a.y) * f;
        const hue = this.hue || (intro ? 171 + (229 * d) / end : 176 + d * 0.24);
        const ink = this.tint(hue);
        const beat = d / (scale * 56) - time * 0.7;
        const wave = Math.sin(beat);
        const amplitude = Math.min(1, (end - d) / (scale * 110)) * scale;
        this.stamp(ink.glow, x, y, scale * 102, alpha * 0.06);
        this.stamp(ink.glow, x, y, scale * 24, alpha * 0.25);

        const next: Point[] = [];
        for (const strand of [0, 1, 2, 3]) {
          const angle = beat * (0.75 + strand * 0.16) + strand * 2.2;
          const radius = amplitude * (strand ? strand * 6.7 : 1.8);
          const sx = x + radius * Math.cos(angle) * 0.73,
            sy = y + radius * Math.sin(angle);
          if (previous.length) {
            const last = previous[strand];
            c.globalAlpha = alpha * (strand ? 0.36 + 0.19 * wave : 0.93);
            c.lineWidth = scale * (strand ? 0.94 : 1.7);
            c.strokeStyle = `hsl(${Math.round(hue + strand * 8)},100%,${strand ? 78 : 89}%)`;
            c.beginPath();
            c.moveTo(last.x, last.y);
            c.lineTo(sx, sy);
            c.stroke();
          }
          next.push({ x: sx, y: sy });
        }
        previous = next;
        for (let j = 0; j < 3; j++) {
          const s = this.dust[(index * 3 + j) % this.dust.length];
          const distance = (s.radius + 3) * scale * (1.48 - life * 0.62);
          const twinkle = 0.57 + 0.43 * Math.cos(s.phase + s.speed * time);
          const px = x + distance * Math.sin(s.phase + time * 0.14);
          const py = y + distance * Math.cos(s.phase + time * 0.14) - scale * (1 - life) * 11;
          const star = s.size > 0.89 && j === 1;
          const light = j === 2 ? this.tint(42) : this.tint(hue + 17 * Math.sin(s.phase));
          this.stamp(
            star ? light.star : light.dust,
            px,
            py,
            (star ? 10 + 15 * twinkle : 4.2 + 10 * s.size) * scale,
            alpha * (0.3 + 0.96 * twinkle),
          );
        }
      }
    }
  }

  private ripple({ x, y, hue, time }: Burst) {
    const { scale } = this.flight;
    const c = this.c;
    const age = this.flight.time - time;
    const ink = this.tint(hue);
    // The trailing wave starts just after the first and fades out with it.
    for (const delay of [0, 0.18]) {
      const t = (age - delay) / (rippleDuration - delay);
      if (t <= 0) continue;
      const radius = (delay ? 154 : 196) * scale * (1 - (1 - t) ** 2.4);
      const fade = (1 - t) ** 1.4 * (delay ? 0.52 : 1);
      c.beginPath();
      c.arc(x, y, radius, 0, tau);
      c.strokeStyle = `hsl(${hue},100%,63%)`;
      for (const [width, opacity] of halo) {
        c.globalAlpha = fade * opacity;
        c.lineWidth = Math.min(radius, scale * width * (1 + 0.55 * t));
        c.stroke();
      }
      c.globalAlpha = fade;
      c.strokeStyle = '#fff9ee';
      c.lineWidth = scale * 1.45;
      c.stroke();
      if (delay) continue;
      for (let i = 0; i < 28; i++) {
        const s = this.dust[55 + i];
        const r = radius + scale * 6 * Math.sin(s.phase + t * 8);
        const angle = s.phase + t * 0.38;
        const pulse = 0.55 + 0.45 * Math.sin(s.phase + age * s.speed * 5);
        this.stamp(
          i % 4 ? ink.dust : ink.star,
          x + Math.cos(angle) * r,
          y + Math.sin(angle) * r,
          scale * (7 + 14 * pulse),
          fade * pulse,
        );
      }
    }
    if (age >= 1) return;
    for (let i = 0; i < 55; i++) {
      const s = this.dust[i];
      const radius = (1 - (1 - age) ** 3) * scale * (32 + 2 * s.radius);
      this.stamp(
        i % 5 ? ink.dust : ink.star,
        x + Math.sin(s.phase) * radius,
        y + Math.cos(s.phase) * radius + age * age * 44,
        scale * (10 + 18 * s.size),
        1 - age,
      );
    }
  }

  private gather(hue: number) {
    const { time, pointer, scale } = this.flight;
    const ink = this.tint(hue);
    for (let i = 0; i < 42; i++) {
      const t = (time * 0.76 + i / 42) % 1;
      const angle = ((i % 3) * tau) / 3 + time * 0.94 + t * 3.2;
      const radius = scale * (9 + (1 - t) ** 2 * 112);
      this.stamp(
        i % 7 ? ink.dust : ink.star,
        pointer.x + Math.cos(angle) * radius,
        pointer.y + Math.sin(angle) * radius,
        scale * (9 + 9 * this.dust[i].size),
        Math.sin(Math.PI * t),
      );
    }
  }

  draw() {
    const { width, height, time, scale, introOpacity, path, intro, tip, pointer, butterflies } = this.flight;
    const c = this.c;
    c.clearRect(0, 0, width, height);
    this.breeze.draw(c, this.flight);
    c.save();
    c.globalCompositeOperation = 'lighter';
    this.background();
    if (introOpacity > 0) this.ribbon(intro, true);
    this.ribbon(path, false);
    const hue = this.tipHue();
    const light = this.tint(hue);
    const pulse = Math.sin(time * 3) * 0.12 + 1;
    this.stamp(light.glow, tip.x, tip.y, 124 * scale * pulse, 0.72);
    if (this.flight.gathering) this.gather(hue);
    while (this.bursts.length && time - this.bursts[0].time >= rippleDuration) this.bursts.shift();
    for (const burst of this.bursts) this.ripple(burst);
    for (const b of [...butterflies].sort((a, b) => a.depth - b.depth)) {
      this.stamp(this.tint(216).glow, b.x, b.y, b.span * 2.5, 0.32 * (1 - b.rest));
      drawButterfly(c, this.atlases[b.species], b, time);
    }
    this.stamp(light.dust, tip.x, tip.y, 42 * scale, 0.9);
    this.stamp(light.star, tip.x, tip.y, (path.length ? 28 : 48) * scale * pulse, 1);
    if (path.length) this.stamp(light.dust, pointer.x, pointer.y, 18, 0.98);
    c.restore();
  }
}
