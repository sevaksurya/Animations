import type { Species } from './anatomy';
import { bloom } from './breeze';
import { advanceWings, rad } from './motion';
import { profiles } from './profiles';

export type Point = { x: number; y: number };
export type Sample = Point & { time: number; distance: number };
export const persistence = 4;
const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n));

// Resting places on either side of the introductory ribbon, from head to tail.
const flock: (Point & { span: number; tilt: number; species: Species })[] = [
  { x: 0.685, y: 0.236, span: 122, tilt: 0.58, species: 'morpho' },
  { x: 0.775, y: 0.464, span: 69, tilt: -0.46, species: 'tiger' },
  { x: 0.595, y: 0.438, span: 91, tilt: 0.31, species: 'monarch' },
  { x: 0.505, y: 0.634, span: 69, tilt: 0.76, species: 'morpho' },
  { x: 0.429, y: 0.31, span: 81, tilt: -0.35, species: 'tiger' },
  { x: 0.322, y: 0.526, span: 98, tilt: 0.43, species: 'emperor' },
  { x: 0.228, y: 0.354, span: 55, tilt: 0.61, species: 'monarch' },
  { x: 0.176, y: 0.6, span: 78, tilt: -0.43, species: 'emperor' },
];

export type Butterfly = (typeof flock)[number] & {
  home: Point;
  baseSpan: number;
  depth: number;
  rest: number;
  glide: number;
  pitchOffset: number;
  bankLimit: number;
  rejoin: number;
  pace: number;
  angle: number;
  phase: number;
  bank: number;
  beat: number;
  effort: number;
  vx: number;
  vy: number;
  returnAt: number;
};

export function opening(width: number, height: number): Sample[] {
  // On narrow screens the same curve climbs vertically through the meadow.
  const portrait = height > width;
  const samples: Sample[] = [];
  let distance = 0;
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    const wave = Math.sin(t * Math.PI * 2 - 0.38);
    const x = width * (portrait ? 0.23 + 0.58 * t + 0.215 * wave : 0.107 + 0.705 * t);
    const y = height * (portrait ? 0.739 - 0.526 * t : 0.649 - 0.35 * t - 0.15 * wave);
    const last = samples.at(-1);
    if (last) distance += Math.hypot(x - last.x, y - last.y);
    samples.push({ x, y, distance, time: (t - 1) * persistence });
  }
  return samples;
}

// Interpolate by time, so faster strokes spread the butterflies farther apart.
export function pastPosition(path: Sample[], time: number): Point {
  for (let i = path.length - 1; i >= 0; i--) {
    const a = path[i],
      b = path[i + 1];
    if (time < a.time) continue;
    if (!b) return a;
    const f = (time - a.time) / (b.time - a.time);
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f };
  }
  return path[0];
}

export class Flight {
  readonly intro: Sample[];
  readonly butterflies: Butterfly[];
  readonly path: Sample[] = [];
  readonly scale: number;
  time = 0;
  private held = false;
  private started = 0;
  private lastInput = 0;
  private aim?: Point;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    this.scale = clamp(Math.min(width / 1120, height / 700), 0.56, 1.45);
    this.intro = opening(width, height);
    this.butterflies = flock.map((b, i) => {
      const home =
        width >= height
          ? { x: b.x * width, y: b.y * height }
          : {
              x: (i % 2 ? 0.73 : 0.277) * width + Math.sin(2.4 * i) * 0.118 * width,
              y: (0.21 + i * 0.071) * height,
            };
      return {
        ...b,
        ...home,
        home,
        baseSpan: b.span,
        depth: 0,
        rest: 0,
        glide: 0,
        pitchOffset: 0,
        bankLimit: 0.54,
        rejoin: 1,
        pace: 1,
        span: b.span * this.scale,
        angle: b.tilt,
        phase: i * 2.4,
        vx: 0,
        vy: 0,
        returnAt: -Infinity,
        bank: 0,
        beat: i * 2.1,
        effort: 0,
      };
    });
  }

  get introOpacity() {
    return this.path.length ? Math.max(0, 1 - (this.time - this.started) / 1.35) : 1;
  }

  get pointer() {
    return this.aim ?? this.tip;
  }

  get tip() {
    return this.path.at(-1) ?? this.intro.at(-1)!;
  }

  get gathering() {
    return this.held;
  }

  gather() {
    const { x, y } = this.pointer;
    this.move(x, y);
    this.held = true;
    // A new hold can recall the flock halfway through its previous escape.
    for (const b of this.butterflies) b.returnAt = -Infinity;
  }

  stopGathering() {
    if (this.held) this.lastInput = this.time;
    this.held = false;
  }

  move(x: number, y: number, jump = false) {
    this.lastInput = this.time;
    this.aim = { x, y };
    if (!this.path.length || jump) {
      if (!this.path.length) this.started = this.time;
      this.path.length = 0;
      this.path.push({ x, y, distance: 0, time: this.time });
    }
  }

  // Let the brush catch up gradually, independent of pointer event frequency.
  private trace(dt: number) {
    if (!this.aim || !dt) return;
    const last = this.tip;
    const dx = this.aim.x - last.x,
      dy = this.aim.y - last.y;
    const gap = Math.hypot(dx, dy);
    if (!gap) return;
    const ease = gap < 0.5 ? 1 : 1 - Math.exp(-dt * 10);
    if (this.time - last.time > dt + 0.001) this.path.push({ ...last, time: this.time - dt });
    this.path.push({
      x: last.x + dx * ease,
      y: last.y + dy * ease,
      distance: last.distance + gap * ease,
      time: this.time,
    });
  }

  scatter() {
    this.stopGathering();
    const { x, y } = this.pointer;
    this.lastInput = this.time;
    for (const b of this.butterflies) {
      const p = b.species === 'morpho' ? null : profiles[b.species];
      const dx = b.x - x,
        dy = b.y - y;
      const direction = Math.hypot(dx, dy) < 5 ? b.phase : Math.atan2(dy, dx);
      const angle = direction + (p?.escapeAngle ?? 24) * rad * Math.sin(this.time * 3 + b.phase);
      const speed = this.scale * (660 + 240 * Math.cos(b.phase + this.time));
      b.vx = speed * Math.cos(angle);
      b.vy = speed * Math.sin(angle);
      b.returnAt = this.time + (p?.escapeTime ?? 1.12 + 0.24 * Math.sin(b.phase));
    }
  }

  advance(dt: number) {
    this.time += dt;
    this.trace(dt);
    while (this.path.length > 1 && this.path[1].time < this.time - persistence) this.path.shift();
    const t = this.time;
    this.butterflies.forEach((b, i) => {
      const phase = b.phase;
      const speed = Math.hypot(b.vx, b.vy) / this.scale;
      const effort = t < b.returnAt ? 1 : Math.min(1, speed / 480);
      b.effort += (effort - b.effort) * (1 - Math.exp(-dt * 9));
      const p = b.species === 'morpho' ? null : profiles[b.species];
      const delay = 0.025 + i * 0.165 + (p ? p.lag - 0.32 : 0);
      const settle = this.path.length ? clamp((t - this.tip.time - delay) * 1.3, 0, 1) : 0;
      const hover = settle * Math.max(0, Math.sin(t * 2.7 + phase)) ** 3;
      advanceWings(b, t, dt, hover);
      b.depth = (0.55 * Math.sin(t * 0.87 + phase) + 0.32 * Math.cos(t * 1.33 - phase)) * (1 - b.rest);
      const landing = this.held ? undefined : this.flower(i);
      const rest = landing && Math.hypot(landing.x - b.x, landing.y - b.y) < b.span * 0.16 ? 1 : 0;
      b.rest += (rest - b.rest) * (1 - Math.exp(-dt * 7));
      if (!this.path.length) {
        const x = b.home.x + this.scale * (28 * Math.sin(t * 0.82 + phase) + 9 * Math.cos(t * 3.4 + phase));
        const y = b.home.y + this.scale * (22 * Math.cos(t * 1.16 + phase) - 10 * Math.sin(t * 3.1 - phase));
        const aim = this.approach(x, y, landing);
        const ease = 1 - Math.exp(-dt * (landing ? 4 : 2.2));
        b.x += (aim.x - b.x) * ease;
        b.y += (aim.y - b.y) * ease;
        const turn = landing ? Math.sin(landing.weight * Math.PI) * (i === 6 ? -1 : 1) : 0;
        b.angle = b.tilt + (1 - b.rest) * 0.28 * Math.sin(t * 1.5 + phase) + 1.6 * turn;
        return;
      }
      const launch = clamp((t - this.started - delay * 0.5) * 4, 0, 1);
      const target = this.held ? this.pointer : pastPosition(this.path, t - delay);
      const radius = this.held
        ? (46 + 9 * i + 7 * Math.sin(t * 2 + phase)) * this.scale
        : (34 + settle * (64 + i * 16) + 12 * Math.sin(t * 2.5 + phase)) * this.scale;
      const theta = this.held
        ? phase + t * 0.85
        : phase + t * (0.2 * (p?.speed ?? 2.25) + 0.1 * Math.cos(phase)) + Math.sin(t * 1.5 + phase) * 0.21;
      // Move the orbit inward at the edges while keeping the light on the pointer.
      const inset = (this.held ? 87 : 35 + 120 * settle) * this.scale;
      const drift = this.held ? 0 : hover * (p?.hoverRadius ?? 0.2) * b.span;
      const { x, y } = this.approach(
        clamp(target.x, inset, this.width - inset) + Math.cos(theta) * radius + drift * Math.cos(3 * t + phase),
        clamp(target.y, inset, this.height - inset) +
          Math.sin(theta) * radius * 0.78 +
          drift * 0.4 * Math.sin(4 * t - phase),
        landing,
      );
      if (t < b.returnAt) {
        // Drift on the initial impulse, curving slightly as air resistance slows it.
        const turn = Math.sin(phase) * dt * 1.4;
        const drag = Math.exp((-dt * 2.1) / b.pace);
        const { vx, vy } = b;
        b.vx = (vx - vy * turn) * drag;
        b.vy = (vy + vx * turn) * drag;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
      } else {
        // Critically damped pursuit eases the flock back into the moving trail.
        const response = this.held
          ? 10
          : landing
            ? 3
            : launch *
              (p ? (0.76 / p.steering) * (0.26 + 0.74 * b.rejoin) : Math.min(9, 3 + (t - b.returnAt) * 6));
        const decay = Math.exp(-response * dt);
        const ax = b.vx + response * (b.x - x),
          ay = b.vy + response * (b.y - y);
        b.x = x + (b.x - x + ax * dt) * decay;
        b.y = y + (b.y - y + ay * dt) * decay;
        b.vx = (b.vx - response * ax * dt) * decay;
        b.vy = (b.vy - response * ay * dt) * decay;
      }
      const heading = b.rest > 0.1 ? b.tilt : Math.atan2(b.vx, -b.vy) + 0.14 * Math.sin(t * 2 + phase);
      const turn = heading - b.angle;
      const delta = Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, speed / 48 + b.rest);
      b.angle += delta * (1 - Math.exp(-dt * 5));
      b.bank += (clamp(delta, -b.bankLimit, b.bankLimit) - b.bank) * (1 - Math.exp(-dt * 6));
    });
    if (this.path.length) this.separate(dt);
  }

  // The two paintings place the larger flower heads at different heights.
  // Alternate visits, leaving the rest of the flock close to the pointer.
  private flower(i: number) {
    const idle = this.time - this.lastInput - 7;
    const age = idle % 10;
    if (idle < 0 || age > 7) return;
    const left = Math.floor(idle / 10) % 2 === 0;
    if (i !== (left ? 6 : 1)) return;
    const progress = Math.min(1, age / 1.8, (7 - age) / 1.7);
    const { x, y } = bloom(this, left ? 0 : 1);
    return {
      x,
      y,
      weight: progress * progress * (3 - 2 * progress),
    };
  }

  private approach(x: number, y: number, flower?: Point & { weight: number }) {
    if (!flower) return { x, y };
    const w = flower.weight;
    return { x: x + (flower.x - x) * w, y: y + (flower.y - y) * w - this.scale * 65 * Math.sin(w * Math.PI) };
  }

  // Spread overlapping wings, including when the pointer rests against an edge.
  private separate(dt: number) {
    for (const [i, a] of this.butterflies.entries()) {
      for (let j = 0; j < i; j++) {
        const b = this.butterflies[j];
        const dx = a.x - b.x || 0.01,
          dy = a.y - b.y;
        const distance = Math.hypot(dx, dy);
        const overlap = (a.span + b.span) * 0.6 - distance;
        if (overlap <= 0) continue;
        const shift = (overlap * 0.5 * (1 - Math.exp(-dt * 40))) / distance;
        a.x += dx * shift;
        a.y += dy * shift;
        b.x -= dx * shift;
        b.y -= dy * shift;
      }
    }
    for (const b of this.butterflies) {
      const margin = b.span * 0.64;
      if (b.x < margin || b.x > this.width - margin) b.vx *= -0.55;
      if (b.y < margin || b.y > this.height - margin) b.vy *= -0.55;
      b.x = clamp(b.x, margin, this.width - margin);
      b.y = clamp(b.y, margin, this.height - margin);
    }
  }
}
