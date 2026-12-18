export type Pen = CanvasRenderingContext2D;

export function surface(width: number, height: number): Pen {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(width);
  canvas.height = Math.ceil(height);
  return canvas.getContext('2d')!;
}

export function randomStream(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function stops(gradient: CanvasGradient, colors: [number, string][]) {
  for (const [position, color] of colors) gradient.addColorStop(position, color);
  return gradient;
}

export function diamond(p: Pen, x: number, y: number, w: number, h: number) {
  p.beginPath();
  p.moveTo(x, y - h);
  p.lineTo(x + w, y);
  p.lineTo(x, y + h);
  p.lineTo(x - w, y);
  p.closePath();
  p.fill();
}

export function disc(p: Pen, x: number, y: number, r: number, color: string | CanvasGradient) {
  p.fillStyle = color;
  p.beginPath();
  p.arc(x, y, r, 0, 2 * Math.PI);
  p.fill();
}

// Geometry in the closed view, with the horizontal axis at y = 0.
export const pitch = 128;
export const shoulder = 180;
export const radius = 146;
export const ringCenter = (i: number) => shoulder + (i + 0.5) * pitch;
export const bevel = (y: number) => 1 - Math.sqrt(Math.max(0, 1 - y * y));
