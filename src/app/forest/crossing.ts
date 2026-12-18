import { clamp, lerp, TAU } from './drawing';
import type { FoxPose } from './fox';

export interface Stone {
  x: number;
  y: number;
  width: number;
  height: number;
}

// Both the shoreline and the fox use these two ledges as their ground plane.
export function ledge(width: number, left: boolean) {
  const edge = width * (width < 830 ? 0.209 : 0.231);
  const foothold = edge - Math.min(width * 0.046, 42);
  return { edge, x: left ? foothold : width - foothold, y: left ? 772 : 779 };
}

export function crossing(width: number): Stone[] {
  const scale = clamp(width / 1280, 0.52, 1.1);
  // Wide, nearly level tops give each paw a place to land.
  const points =
    width < 830
      ? [
          [0.289, 773, 0.171, 38],
          [0.495, 798, 0.146, 34],
          [0.706, 761, 0.164, 42],
        ]
      : [
          [0.32, 765, 0.131, 51],
          [0.446, 793, 0.086, 37],
          [0.569, 766, 0.091, 40],
          [0.701, 786, 0.119, 49],
        ];
  return points.map(([x, y, w, h]) => ({ x: width * x, y, width: width * w, height: h * scale }));
}

interface Stop {
  x: number;
  y: number;
}
interface Trip {
  from: Stop;
  to: Stop;
  t: number;
  duration: number;
  leap: boolean;
}

export type FoxTarget = number | 'left' | 'right' | 'cross';

/** Route through stone centers. A change of direction waits for the next safe landing. */
export class FoxTrail {
  readonly height: number;
  readonly stops: Stop[];
  readonly pose: FoxPose = { facing: 1, time: 0, stride: 0, run: 0, jump: 0, pitch: 0, idle: 0, night: 0 };
  private place = 2;
  private goal = 2;
  private trip?: Trip;
  x: number;
  y: number;

  constructor(
    readonly width: number,
    rocks: Stone[],
  ) {
    this.height = Math.min(width * 0.091, clamp(width / 20, 43, 62));
    this.stops = [
      { x: -this.height * 1.7, y: 750 },
      ledge(width, true),
      ...rocks.map(({ x, y }) => ({ x, y })),
      ledge(width, false),
      { x: width + this.height * 1.7, y: 742 },
    ];
    this.x = rocks[0].x;
    this.y = rocks[0].y;
  }

  follow(target: FoxTarget) {
    const last = this.stops.length - 1;
    if (target === 'cross') {
      this.goal = this.x < this.width / 2 ? last - 2 : 2;
    } else if (typeof target === 'string') {
      this.goal = clamp(this.goal + (target === 'left' ? -1 : 1), 0, last);
    } else if (target < 0.077 || target > 0.923) {
      this.goal = target < 0.5 ? 0 : last;
    } else {
      const x = target * this.width;
      let nearest = 1;
      for (let i = 2; i < last; i++) {
        if (Math.abs(this.stops[i].x - x) < Math.abs(this.stops[nearest].x - x)) nearest = i;
      }
      this.goal = nearest;
      if (!this.trip && this.place === nearest && Math.abs(x - this.x) > this.height * 0.16) {
        this.pose.facing = x > this.x ? 1 : -1;
        this.pose.idle = 0;
      }
    }
  }

  advance(dt: number) {
    const p = this.pose;
    p.time += dt;
    const last = this.stops.length - 1;
    if (!this.trip && this.place !== this.goal) {
      const dir = this.goal > this.place ? 1 : -1;
      const from = this.stops[this.place],
        to = this.stops[this.place + dir];
      const leap = this.place > 0 && this.place < last && this.place + dir > 0 && this.place + dir < last;
      const duration = clamp(Math.abs(from.x - to.x) / (this.height * 6.1), 0.39, leap ? 0.73 : 1.2);
      this.trip = { from, to, t: 0, duration, leap };
      this.place += dir;
      if (p.facing !== dir) p.idle = 0;
      p.facing = dir;
    }
    p.run = clamp(p.run + (this.trip ? 9 : -7) * dt);
    if (this.trip) {
      const leg = this.trip;
      leg.t = Math.min(leg.t + dt / leg.duration, 1);
      const t = leg.t;
      const air = leg.leap ? clamp((t - 0.085) / 0.83) : 0;
      const arc = 4 * air * (1 - air);
      const lift = this.height * 0.83 + Math.abs(leg.from.y - leg.to.y) * 0.65;
      const x = lerp(leg.from.x, leg.to.x, t);
      p.stride += (TAU * Math.abs(x - this.x)) / (2.4 * this.height);
      this.x = x;
      this.y = lerp(leg.from.y, leg.to.y, t) - arc * lift;
      p.jump = Math.min(arc * 1.9, 1);
      p.pitch = p.jump * ((air - 0.5) * 0.83 + ((leg.to.y - leg.from.y) / this.height) * 0.17);
      if (t === 1) {
        this.trip = undefined;
        p.idle = 0;
      }
      return;
    }

    p.idle += dt;
    // Edge clicks send the fox offscreen briefly. Otherwise stay where it was called.
    if ((this.place === 0 || this.place === last) && p.idle > 1.35) {
      this.goal = this.place === 0 ? 2 : last - 2;
    }
  }
}
