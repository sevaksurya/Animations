export interface TrailStop {
  x: number;
  y: number;
  ground: 'woods' | 'bank' | 'stone';
}

export interface FoxPose {
  x: number;
  y: number;
  floor: number;
  facing: number;
  stride: number;
  run: number;
  leap: number;
  idle: number;
}

interface Crossing {
  from: number;
  to: number;
  elapsed: number;
  duration: number;
  jumping: boolean;
}

/** Decisions are made on landing, so a pointer reversal never cuts a leap short. */
export class FoxTrail {
  private at: number;
  private destination: number;
  private crossing?: Crossing;
  private facing = 1;
  private rest = 0;
  private stride = 0;
  private exploreIn = 18;
  private landingPause = 0;
  private holdingPointer = false;
  private excursion = 0;

  constructor(
    readonly stops: readonly TrailStop[],
    home: number,
  ) {
    this.at = this.destination = home;
  }

  follow(x: number, reducedMotion: boolean): void {
    let nearest = 0;
    this.stops.forEach((stop, index) => {
      if (Math.abs(stop.x - x) < Math.abs(this.stops[nearest].x - x)) nearest = index;
    });
    this.choose(nearest, reducedMotion);
  }

  step(direction: number, reducedMotion: boolean): void {
    this.choose(this.destination + direction, reducedMotion);
  }

  release(): void {
    this.holdingPointer = false;
    this.exploreIn = 10;
  }

  settle(): void {
    if (this.crossing) this.at = this.crossing.to;
    this.destination = this.at;
    this.crossing = undefined;
    this.rest = 0;
  }

  private choose(index: number, reducedMotion: boolean): void {
    this.destination = Math.max(0, Math.min(this.stops.length - 1, index));
    this.holdingPointer = true;
    this.exploreIn = 16;
    if (reducedMotion) {
      this.facing = Math.sign(this.destination - this.at) || this.facing;
      this.at = this.destination;
      this.crossing = undefined;
      this.rest = 0;
    }
  }

  advance(dt: number): FoxPose {
    if (this.crossing) {
      const leg = this.crossing;
      leg.elapsed = Math.min(leg.duration, leg.elapsed + dt);
      if (!leg.jumping) this.stride += dt * 14;
      if (leg.elapsed < leg.duration) return this.pose();
      this.at = leg.to;
      this.crossing = undefined;
      this.landingPause = leg.jumping ? 0.095 : 0;
      this.rest = 0;
    }

    this.rest += dt;
    this.landingPause = Math.max(0, this.landingPause - dt);
    const last = this.stops.length - 1;
    if (this.at === this.destination) {
      this.exploreIn -= dt;
      if ((this.at === 0 || this.at === last) && this.rest > 1.6) {
        // Step back into view once the fox has spent a moment in the woods.
        this.destination = this.at === 0 ? 1 : last - 1;
      } else if (!this.holdingPointer && this.exploreIn <= 0) {
        const visits = [last - 2, last, 2, 0];
        let next = visits[this.excursion++ % visits.length];
        if (next === this.at) next = visits[this.excursion++ % visits.length];
        this.destination = next;
        this.exploreIn = 10 + (this.excursion % 3) * 3;
      }
    }
    if (this.at !== this.destination && this.landingPause === 0) {
      this.facing = Math.sign(this.destination - this.at);
      const to = this.at + this.facing;
      const start = this.stops[this.at];
      const end = this.stops[to];
      const jumping = start.ground === 'stone' || end.ground === 'stone';
      const distance = Math.abs(end.x - start.x);
      this.crossing = {
        from: this.at,
        to,
        elapsed: 0,
        jumping,
        duration: Math.max(0.4, Math.min(1.2, distance / (jumping ? 0.17 : 0.19))),
      };
      this.rest = 0;
    }
    return this.pose();
  }

  pose(): FoxPose {
    const stop = this.stops[this.at];
    const resting = {
      x: stop.x,
      y: stop.y,
      floor: stop.y,
      facing: this.facing,
      stride: this.stride,
      run: 0,
      leap: 0,
      idle: this.rest,
    };
    if (!this.crossing) return resting;
    const { from, to, elapsed, duration, jumping } = this.crossing;
    const start = this.stops[from];
    const end = this.stops[to];
    const t = elapsed / duration;
    const x = start.x + (end.x - start.x) * t;
    const floor = start.y + (end.y - start.y) * t;
    const arc = jumping ? 4 * t * (1 - t) : 0;
    const lift = arc * Math.min(0.081, 0.018 + Math.abs(end.x - start.x) * 0.31);
    return {
      ...resting,
      x,
      floor,
      y: floor - lift,
      idle: 0,
      run: jumping ? 0 : 1,
      leap: arc,
      stride: jumping ? Math.PI * (t * 1.56 - 0.28) : this.stride,
    };
  }
}
