import { drawFox } from './fox';
import { FoxPose, FoxTrail } from './fox-trail';
import { eveningPortrait, eveningRiver, Frame, frameFor, Landscape, trailFor } from './landscape';
import { PaintedCurrent, WindAndWater } from './wind-and-water';

const unit = (n: number) => n - Math.floor(n);
const bound = (n: number) => Math.max(0, Math.min(1, n));
const seed = (i: number) => unit(Math.sin(i * 127.1 + 311.7) * 43758.5453);
const glints = Array.from({ length: 48 }, (_, i) => ({
  start: seed(i),
  bank: seed(i + 59) - 0.5,
  length: seed(i + 130),
  speed: 0.024 + seed(i + 94) * 0.019,
}));
const motes = Array.from({ length: 16 }, (_, i) => ({
  x: i % 2 ? 0.68 + seed(i + 18) * 0.31 : 0.015 + seed(i + 18) * 0.28,
  y: 0.51 + seed(i + 27) * 0.44,
  phase: seed(i + 94) * Math.PI * 2,
  size: 0.65 + seed(i) * 1.15,
}));

export class ForestScene {
  private readonly events = new AbortController();
  private readonly reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)');
  private readonly observer?: ResizeObserver;
  private art?: Landscape;
  private trail?: FoxTrail;
  private wind?: WindAndWater;
  private current?: PaintedCurrent;
  private foliage?: Path2D;
  private ctx?: CanvasRenderingContext2D;
  private frame: Frame = { x: 0, y: 0, width: 1, height: 1 };
  private width = 1;
  private height = 1;
  private time = 0;
  private lastTick = 0;
  private animation = 0;
  private paused = false;

  constructor(
    private readonly host: HTMLElement,
    private readonly image: HTMLImageElement,
    private readonly water: HTMLCanvasElement,
    private readonly wildlife: HTMLCanvasElement,
  ) {
    const options = { signal: this.events.signal };
    image.addEventListener('load', this.load, options);
    host.addEventListener('pointerdown', this.point, { ...options, passive: true });
    host.addEventListener('pointermove', this.point, { ...options, passive: true });
    host.addEventListener('pointerleave', () => this.trail?.release(), options);
    host.addEventListener('pointercancel', () => this.trail?.release(), options);
    host.addEventListener(
      'pointerup',
      (e) => {
        if (e.pointerType !== 'mouse') this.trail?.release();
      },
      options,
    );
    host.addEventListener('keydown', this.key, options);
    document.addEventListener('visibilitychange', this.refresh, options);
    this.reduced?.addEventListener(
      'change',
      () => {
        if (this.reduced?.matches) this.trail?.settle();
        this.refresh();
      },
      options,
    );
    water.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault();
        this.wind = undefined;
        this.refresh();
      },
      options,
    );
    water.addEventListener('webglcontextrestored', this.load, options);
    if (typeof ResizeObserver !== 'undefined') {
      this.observer = new ResizeObserver(this.layout);
      this.observer.observe(host);
    }
    window.addEventListener('resize', this.layout, options);
    if (image.complete && image.naturalWidth) this.load();
  }

  private readonly load = (): void => {
    if (!this.image.naturalWidth) return;
    const art = this.image.naturalHeight > this.image.naturalWidth ? eveningPortrait : eveningRiver;
    this.ctx = this.wildlife.getContext('2d') ?? undefined;
    if (!this.ctx) return;
    if (art !== this.art) {
      const stops = trailFor(art);
      const previousX = this.trail?.pose().x ?? stops[2].x;
      const nearest = stops.reduce(
        (best, stop, i) => (Math.abs(stop.x - previousX) < Math.abs(stops[best].x - previousX) ? i : best),
        0,
      );
      this.trail = new FoxTrail(stops, nearest);
      this.art = art;
      this.current = new PaintedCurrent(art);
      this.foliage = new Path2D(art.undergrowth);
    }
    this.wind ??= WindAndWater.create(this.water);
    this.wind?.setPainting(this.image, art);
    this.layout();
  };

  private readonly layout = (): void => {
    if (!this.art) return;
    const { width, height } = this.host.getBoundingClientRect();
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    this.frame = frameFor(width, height, this.art);
    for (const axis of ['x', 'y', 'width', 'height'] as const) {
      this.host.style.setProperty('--frame-' + axis, this.frame[axis] + 'px');
    }
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3_200_000 / (width * height)));
    for (const canvas of [this.water, this.wildlife]) {
      const w = Math.max(1, Math.round(width * ratio));
      const h = Math.max(1, Math.round(height * ratio));
      if (canvas.width !== w) canvas.width = w;
      if (canvas.height !== h) canvas.height = h;
    }
    this.refresh();
  };

  private readonly point = (event: PointerEvent): void => {
    if (!this.trail || this.paused || !event.isPrimary) return;
    const x = event.clientX - this.host.getBoundingClientRect().left;
    // Let the outermost foliage lead into the woods even on cropped aspect ratios.
    const location =
      x < this.width * 0.045 ? 0 : x > this.width * 0.955 ? 1 : (x - this.frame.x) / this.frame.width;
    this.trail.follow(location, !!this.reduced?.matches);
    if (this.reduced?.matches) this.paint(this.trail.pose());
  };

  private readonly key = (e: KeyboardEvent): void => {
    if (!this.trail || e.altKey || e.ctrlKey || e.metaKey) return;
    if (e.code === 'Space' || e.key === ' ') {
      e.preventDefault();
      if (!e.repeat) {
        this.paused = !this.paused;
        this.refresh();
      }
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
      e.preventDefault();
      if (!this.paused) {
        this.trail.step(e.key === 'ArrowLeft' ? -1 : 1, !!this.reduced?.matches);
        if (this.reduced?.matches) this.paint(this.trail.pose());
      }
    }
  };

  private readonly refresh = (): void => {
    if (this.animation) cancelAnimationFrame(this.animation);
    this.animation = 0;
    this.lastTick = 0;
    if (!this.trail || document.hidden) return;
    this.water.style.visibility = this.wind && !this.reduced?.matches ? 'visible' : 'hidden';
    this.paint(this.trail.pose());
    if (!this.reduced?.matches && !this.paused) this.animation = requestAnimationFrame(this.tick);
  };

  private readonly tick = (now: number): void => {
    // The painted motion is intentionally slow. Sleeping tabs never accumulate elapsed travel.
    const elapsed = now - this.lastTick;
    if (elapsed >= 1000 / 30 - 1 || !this.lastTick) {
      const dt = this.lastTick ? Math.min(0.08, elapsed / 1000) : 0;
      this.lastTick = now;
      this.time += dt;
      this.paint(this.trail!.advance(dt));
    }
    this.animation = requestAnimationFrame(this.tick);
  };

  private paint(pose: FoxPose): void {
    const ctx = this.ctx;
    const art = this.art;
    if (!ctx || !art || !this.current || !this.trail) return;
    const frame = this.frame;
    const px = this.wildlife.width / this.width;
    const py = this.wildlife.height / this.height;
    const sx = frame.width / art.width;
    const sy = frame.height / art.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.wildlife.width, this.wildlife.height);
    ctx.setTransform(sx * px, 0, 0, sy * py, frame.x * px, frame.y * py);
    if (!this.reduced?.matches) {
      if (this.wind) this.wind.draw(frame, this.width, this.height, this.time);
      else this.current.draw(ctx, this.image, this.time);
      this.shimmer(ctx, art);
    }

    const x = pose.x * art.width;
    const y = pose.y * art.height;
    const scale = (Math.min(sx, sy) * art.foxWidth) / 120;
    const stops = this.trail.stops;
    const end = stops.length - 1;
    const cover = Math.min(
      bound((pose.x - stops[0].x) / ((stops[1].x - stops[0].x) * 0.55)),
      bound((stops[end].x - pose.x) / ((stops[end].x - stops[end - 1].x) * 0.55)),
    );
    ctx.save();
    ctx.globalAlpha = cover;
    ctx.translate(x - 5, pose.floor * art.height + 1);
    ctx.scale((scale / sx) * (34 + 5 * pose.leap), (scale / sy) * (4.4 + 2 * pose.leap));
    const shadow = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
    shadow.addColorStop(0, 'rgba(37,48,37,' + (0.4 - pose.leap * 0.22) + ')');
    shadow.addColorStop(1, 'rgba(37,48,37,0)');
    ctx.fillStyle = shadow;
    ctx.fillRect(-1, -1, 2, 2);
    ctx.restore();
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale / sx, scale / sy);
    ctx.globalAlpha = cover;
    drawFox(ctx, pose, this.time);
    ctx.restore();

    if (this.foliage && (pose.x < 0.26 || pose.x > 0.76)) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x - art.foxWidth, y - art.foxWidth * 0.72, art.foxWidth * 2, art.foxWidth * 0.8);
      ctx.clip();
      ctx.clip(this.foliage);
      ctx.drawImage(this.image, 0, 0, art.width, art.height);
      ctx.restore();
    }
  }

  private shimmer(ctx: CanvasRenderingContext2D, art: Landscape): void {
    const time = this.time;
    ctx.save();
    ctx.clip(this.current!.water, 'evenodd');
    ctx.lineCap = 'round';
    for (const glint of glints) {
      const phase = unit(glint.start + time * glint.speed);
      const depth = phase * phase;
      const y = art.horizon + depth * (art.height - art.horizon);
      const x =
        art.width * (0.55 + glint.bank * (0.13 + depth * 1.02) + 0.014 * Math.sin(phase * 7 + glint.start));
      const length = art.width * (0.002 + depth * (0.006 + glint.length * 0.018));
      const opacity = Math.sin(phase * Math.PI) * (0.09 + glint.length * 0.16);
      ctx.strokeStyle = 'rgba(255,231,168,' + opacity + ')';
      ctx.lineWidth = 0.6 + depth * 1.05;
      ctx.beginPath();
      ctx.moveTo(x - length, y);
      ctx.quadraticCurveTo(x - length * 0.12, y + depth * 2.3, x + length * 0.72, y + depth * 0.6);
      ctx.stroke();
    }
    ctx.restore();
    for (const mote of motes) {
      const x = (mote.x + 0.009 * Math.sin(time * 0.28 + mote.phase)) * art.width;
      const y = (mote.y + 0.008 * Math.cos(time * 0.34 + mote.phase * 2)) * art.height;
      const glow = 0.12 + 0.49 * Math.max(0, Math.sin(time * 0.71 + mote.phase)) ** 2;
      ctx.beginPath();
      ctx.fillStyle = 'rgba(255,229,145,' + glow + ')';
      ctx.arc(x, y, mote.size, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  destroy(): void {
    if (this.animation) cancelAnimationFrame(this.animation);
    this.observer?.disconnect();
    this.events.abort();
    this.wind?.destroy();
  }
}
