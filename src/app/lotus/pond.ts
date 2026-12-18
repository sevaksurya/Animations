const rings = 7;
const delay = 175;
const duration = 2700;
const lifetime = duration + (rings - 1) * delay;
const idleInterval = 1720;
const moveGap = 200;

interface Drop {
  x: number;
  y: number;
  start: number;
}

/** Transparent pond surface. Pointer positions are in viewport coordinates. */
export class RipplePond {
  private readonly brush: CanvasRenderingContext2D;
  private readonly motion = matchMedia('(prefers-reduced-motion: reduce)');
  private readonly resize = new ResizeObserver(() => this.layout());
  private readonly visibility = new IntersectionObserver(([entry]) => {
    this.visible = entry.isIntersecting;
    this.update();
  });
  private visible = true;
  private frame = 0;
  private width = 0;
  private height = 0;
  private drops: Drop[] = [];
  private lastDrop = -Infinity;
  private pointer?: { x: number; y: number; idleAt: number };

  constructor(private canvas: HTMLCanvasElement) {
    this.brush = canvas.getContext('2d')!;
    this.layout();
    this.resize.observe(canvas);
    this.visibility.observe(canvas);
    this.motion.addEventListener('change', this.update);
    document.addEventListener('visibilitychange', this.update);
  }

  private layout() {
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    this.width = width;
    this.height = height;
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt(3000000 / (width * height)));
    this.canvas.width = Math.round(width * scale);
    this.canvas.height = Math.round(height * scale);
    this.brush.setTransform(scale, 0, 0, scale, 0, 0);
  }

  private get paused() {
    return this.motion.matches || !this.visible || document.hidden;
  }

  move(clientX: number, clientY: number) {
    if (this.paused) return;
    const now = performance.now();
    this.pointer = { x: clientX, y: clientY, idleAt: now + idleInterval };
    if (now - this.lastDrop >= moveGap) this.splash(clientX, clientY);
  }

  leave() {
    this.pointer = undefined;
  }

  splash(clientX: number, clientY: number) {
    if (this.paused) return;
    const { left, top } = this.canvas.getBoundingClientRect();
    this.lastDrop = performance.now();
    if (this.drops.length >= 24) this.drops.shift();
    this.drops.push({ x: clientX - left, y: clientY - top, start: this.lastDrop });
    if (!this.frame) this.frame = requestAnimationFrame(this.draw);
  }

  private update = () => {
    if (!this.paused) return;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
    this.lastDrop = -Infinity;
    this.drops.length = 0;
    this.leave();
    this.brush.clearRect(0, 0, this.width, this.height);
  };

  private draw = (now: number) => {
    if (this.pointer && now >= this.pointer.idleAt) {
      this.splash(this.pointer.x, this.pointer.y);
      this.pointer.idleAt = now + idleInterval;
    }
    const c = this.brush;
    c.clearRect(0, 0, this.width, this.height);
    const reach = Math.min(500, Math.max(this.width, this.height) * 0.45);
    this.drops = this.drops.filter((drop) => now - drop.start < lifetime);
    c.strokeStyle = '#c2f9e8';
    for (const { x, y, start } of this.drops) {
      for (let i = 0; i < rings; i++) {
        const p = (now - start - i * delay) / duration;
        if (p < 0) break;
        if (p >= 1) continue;
        const radius = reach * (1 - (1 - p) ** 2.8);
        const alpha = (1 - p) * (0.78 - i * 0.12);
        const width = (1.9 - i * 0.22) * (1 - p * 0.55);
        c.beginPath();
        c.arc(x, y, radius, 0, Math.PI * 2);
        // A wide, faint stroke gives the crest a halo without per-ring blur filters.
        c.globalAlpha = alpha * 0.12;
        c.lineWidth = width * 5;
        c.stroke();
        c.globalAlpha = alpha * 0.75;
        c.lineWidth = width;
        c.stroke();
      }
    }
    this.frame = this.drops.length ? requestAnimationFrame(this.draw) : 0;
  };

  destroy() {
    cancelAnimationFrame(this.frame);
    this.resize.disconnect();
    this.visibility.disconnect();
    this.motion.removeEventListener('change', this.update);
    document.removeEventListener('visibilitychange', this.update);
  }
}
