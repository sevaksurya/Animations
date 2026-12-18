export type Brush = CanvasRenderingContext2D;
export type Random = () => number;
export type Paint = string | CanvasGradient;

export const H = 900;
export const horizon = 542;
export const TAU = Math.PI * 2;
export const clamp = (v: number, min = 0, max = 1) => Math.max(min, Math.min(v, max));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * p;

// Keep the same forest when changing light or pixel density.
export function seeded(seed: number): Random {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function polygon(c: Brush, paint: Paint, ...xy: number[]) {
  c.beginPath();
  for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.closePath();
  c.fillStyle = paint;
  c.fill();
}

export function oval(c: Brush, paint: Paint, x: number, y: number, rx: number, ry = rx) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, TAU);
  c.fillStyle = paint;
  c.fill();
}

export function gradient(g: CanvasGradient, ...stops: [number, string][]) {
  for (const [offset, color] of stops) g.addColorStop(offset, color);
  return g;
}

export function vertical(c: Brush, y: number, end: number, ...stops: [number, string][]) {
  return gradient(c.createLinearGradient(0, y, 0, end), ...stops);
}

export function glow(c: Brush, x: number, y: number, r: number, color: string) {
  const g = gradient(c.createRadialGradient(x, y, 0, x, y, r), [0, color], [1, color.slice(0, 7) + '00']);
  c.fillStyle = g;
  c.fillRect(x - r, y - r, 2 * r, 2 * r);
}

export function layer(w: number, scale: number, h = H): Brush {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(w * scale);
  canvas.height = Math.ceil(h * scale);
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  return c;
}
