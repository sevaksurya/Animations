import { Brush, clamp, gradient, H, horizon, lerp, oval, polygon, seeded, vertical } from './drawing';
import type { Stone } from './crossing';

// Reflections are sampled from the actual tree line. Short horizontal slices
// scatter the colors without copying each treetop upside down in perfect detail.
export function water(c: Brush, w: number, scale: number, night: boolean) {
  const random = seeded(362);
  for (let y = horizon; y < H;) {
    const t = (y - horizon) / (H - horizon);
    const h = 0.8 + random() * (0.7 + t * 4);
    const dx = (random() - 0.5) * (4 + t * 67);
    const sy = Math.max(0, (horizon - 4 - (y - horizon) * 1.29 + random() * 7 * t) * scale);
    c.drawImage(c.canvas, 0, sy, w * scale, h * scale, dx - w * 0.02, y, w * 1.04, h + 1);
    y += h;
  }
  c.fillStyle = night
    ? vertical(c, horizon, H, [0, '#adc9faab'], [0.3, '#46649897'], [1, '#132248ed'])
    : vertical(c, horizon, H, [0, '#ffdf8dad'], [0.38, '#f789718f'], [0.69, '#ad566b8a'], [1, '#503457e9']);
  c.fillRect(0, horizon, w, H - horizon);
  const glow = night ? '#adcfff' : '#ffbc67';
  c.fillStyle = gradient(
    c.createLinearGradient(w * 0.275, 0, w * 0.755, 0),
    [0, glow + '00'],
    [0.33, glow + '39'],
    [0.5, glow + '8a'],
    [0.67, glow + '39'],
    [1, glow + '00'],
  );
  c.fillRect(0, horizon, w, H - horizon);
  const core = night ? '#adcdff' : '#ffde6d';
  c.fillStyle = gradient(c.createLinearGradient(w * 0.41, 0, w * 0.62, 0), [0, core + '00'], [0.5, core + '55'], [1, core + '00']);
  c.fillRect(0, horizon, w, H - horizon);
  const shine = night ? '#e5fdff' : '#fffaa8';
  for (let i = 0; i < w * 1.12; i++) {
    const p = random();
    const x = w * (0.5 + (random() - 0.5) * (0.32 + 0.58 * p));
    const y = horizon + (H - horizon) * p;
    const light = Math.abs(x / w - 0.515) < 0.04 || random() > 0.62;
    c.globalAlpha = 0.06 + random() * 0.23;
    const length = (random() * w * 0.062 + 1) * (0.36 + p);
    const d = 0.3 + random() * (0.68 + 2.4 * p);
    polygon(
      c,
      light ? shine : night ? '#0d1c46' : '#722c53',
      x - length * 0.5,
      y,
      x + length * 0.08,
      y - d * 0.4,
      x + length * 0.5,
      y,
      x - length * 0.13,
      y + d * 0.6,
    );
  }
  c.globalAlpha = 1;
}

export function current(c: Brush, w: number, night: boolean, time: number) {
  const random = seeded(443);
  const sun = night ? '#dff6ff' : '#fffaca';
  const gold = night ? '#9ddefa' : '#ffd479';
  const s = Math.min(1, w / 920);
  // Perspective accelerates both the surface and the highlights as they approach.
  for (let i = 0; i < 395; i++) {
    const phase = random() * 6.28;
    const z = (random() + time * (0.041 + random() * 0.043)) % 1;
    const p = z * (0.21 + 0.79 * z);
    const glint = i < 180;
    const side = glint ? (random() + random() + random() - 1.5) * 0.117 : random() - 0.5;
    const centre = glint ? 0.515 : 0.5;
    const x = w * (centre + side * (0.17 + 0.83 * z)) + Math.sin(phase + time * 1.67) * (1 + 4 * p) * s;
    const y = horizon + p * (H - horizon + 3);
    const length = (0.12 + 0.88 * random()) * (7 + z * 40) * s;
    const a = 0.5 + 0.5 * Math.sin(time * 2.59 + phase * 7);
    const d = (0.57 + random() * 2.7) * (0.36 + p) * (glint ? 1.4 : 1);
    c.globalAlpha = (glint ? 0.43 + 0.56 * a : 0.13 + 0.46 * a) * clamp((1 - p) * 2.5 + 0.23);
    polygon(
      c,
      glint && random() > 0.2 ? sun : gold,
      x - length,
      y,
      x - length * 0.35,
      y - d * 0.52,
      x + length * 0.75,
      y - d * 0.19,
      x + length,
      y,
      x + length * 0.13,
      y + d * 0.41,
    );
  }
  // Loose leaves in the current make its direction readable past the rocks.
  for (let i = 0; i < 7; i++) {
    const z = (time * 0.085 + i / 7) % 1;
    const flow = z * z;
    const offset = Math.cos(i * 2.2) * 0.205;
    const x = w * (0.505 + offset * (0.13 + flow * 0.87)) + s * 9 * Math.sin(time + i);
    const y = horizon + flow * (H - horizon + 8);
    const r = s * (1 + flow * 7);
    c.globalAlpha = clamp(z * 2) * 0.71;
    oval(c, night ? '#16234f' : '#873d48', x, y + 1.7, r * 1.39, r * 0.31);
    c.save();
    c.translate(x, y);
    c.rotate(Math.sin(i + time * 1.73) * 0.3);
    polygon(c, night ? '#9ab2d8' : '#ffd173', -r, 0, -r * 0.5, -r * 0.41, r * 0.42, -r * 0.14, r, 0.13, -r * 0.28, r * 0.28);
    c.restore();
  }
  c.globalAlpha = 1;
}

export function ripples(c: Brush, rocks: Stone[], night: boolean, time: number) {
  c.save();
  c.strokeStyle = night ? '#cae5ff' : '#ffe4a0';
  for (const { x, y, width: b, height: h } of rocks) {
    const base = y + h;
    for (let i = 0; i < 3; i++) {
      const p = (i / 3 + time * 0.39 + x * 0.03) % 1;
      c.globalAlpha = Math.sin(p * Math.PI) * 0.67;
      c.lineWidth = clamp(h * 0.041, 0.6, 1.85);
      c.beginPath();
      c.ellipse(x, base - p * h * 0.1, b * (0.47 + p * 0.32), h * (0.09 + p * 0.26), 0, -0.77, 0.75);
      c.stroke();
      c.beginPath();
      c.ellipse(x, base - p * h * 0.06, b * (0.47 + p * 0.23), h * (0.11 + p * 0.18), 0, 2.16, 3.91);
      c.stroke();
    }
  }
  c.restore();
}

export function stones(c: Brush, w: number, night: boolean, route: Stone[]) {
  const random = seeded(891);
  const s = clamp(w / 1400, 0.45, 1.1);
  const rocks: Stone[] = [];
  for (const [u, y, b, h] of [
    [0.448, 574, 24, 5],
    [0.504, 589, 16, 4],
    [0.571, 603, 38, 10],
    [0.54, 608, 18, 5],
    [0.385, 624, 31, 8],
    [0.414, 625, 11, 4],
    [0.65, 630, 59, 14],
    [0.606, 643, 29, 7],
    [0.351, 657, 61, 15],
    [0.374, 661, 17, 5],
    [0.474, 672, 34, 9],
    [0.618, 682, 68, 16],
    [0.582, 690, 23, 6],
    [0.274, 694, 93, 25],
    [0.309, 698, 33, 11],
    [0.698, 712, 57, 20],
    [0.735, 706, 94, 29],
    [0.418, 725, 39, 11],
    [0.442, 731, 23, 7],
    [0.259, 852, 106, 33],
    [0.314, 870, 63, 16],
    [0.735, 868, 113, 27],
    [0.665, 878, 58, 22],
  ]) {
    const width = b * Math.min(s, w / 975),
      height = h * s;
    rocks.push({ x: u * w, y: y - height, width, height });
  }
  rocks.push(...route);
  rocks.sort((a, b) => a.y - b.y);
  for (const [index, { x, y, width: b, height: h }] of rocks.entries()) {
    const distance = (y - horizon) / (H - horizon);
    const near = y > 745;
    const base = y + h;
    const shadow = night ? '#0b1230' : '#381a3e';
    c.fillStyle = vertical(c, base - 2, base + h * 1.65, [0, shadow + 'bb'], [1, shadow + '00']);
    for (let k = 0; k < 20; k++) {
      const length = b * (0.83 - k * 0.017) * (0.61 + random() * 0.48);
      c.fillRect(x - length * 0.5 + (random() - 0.5) * b * 0.16, base + h * k * 0.08 - 2, length, h * 0.082 + 0.24);
    }
    oval(c, shadow + '75', x, base, b * 0.66, h * 0.089);
    c.save();
    c.translate(x, y);
    c.scale(x > w * 0.5 ? -b : b, h);
    const a = 0.186 + random() * 0.134;
    const lit = night ? '#9bbfea' : '#ffb372';
    const side = near ? (night ? '#15203d' : '#40253e') : night ? '#243965' : '#7a4056';
    const face = near ? (night ? '#090f25' : '#22182c') : night ? '#132047' : '#4d2943';
    const top = near ? (night ? '#485c8e' : '#985064') : night ? '#5877a3' : '#bf695f';
    // Keep the ledge around the center flat while varying the shoulders and fracture planes.
    switch (index % 3) {
      case 0:
        polygon(c, face, -0.52, 0.91, -0.446, 0.48, -a, 0.06, -0.12, 0, 0.217, 0, 0.36, 0.16, 0.49, 0.87, 0.438, 1, -0.36, 1);
        polygon(c, side, 0.105, 0.35, 0.22, 0.03, 0.37, 0.17, 0.5, 0.91, 0.414, 0.97, 0.254, 0.87);
        polygon(c, side, -0.52, 0.91, -0.446, 0.48, -a, 0.06, -0.32, 0.54);
        polygon(c, top, -a, 0.05, -0.12, -0.012, 0.216, -0.012, 0.37, 0.17, 0.107, 0.31, -0.008, 0.22, -0.18, 0.255);
        polygon(c, lit, -a, 0.05, -0.12, -0.018, 0.219, -0.018, 0.37, 0.17, 0.206, 0.04, -0.1, 0.04);
        polygon(c, face, 0.2, 0.61, 0.28, 0.32, 0.235, 0.68, 0.352, 0.99, 0.1, 0.99);
        polygon(c, side, -0.27, 0.91, -0.2, 0.45, -0.18, 0.54, -0.12, 0.33, -0.18, 0.7);
        break;
      case 1:
        polygon(c, face, -0.49, 0.95, -0.51, 0.65, -0.33, 0.42, -0.24, 0, 0.21, 0, 0.35, 0.24, 0.43, 0.66, 0.51, 0.96, 0.29, 1, -0.3, 1);
        polygon(c, side, -0.51, 0.65, -0.33, 0.42, -0.24, 0, -0.27, 0.54, -0.13, 0.54, -0.36, 0.68);
        polygon(c, side, 0.016, 0.99, 0.088, 0.43, 0.21, 0.03, 0.35, 0.24, 0.429, 0.66, 0.38, 0.81, 0.116, 0.71);
        polygon(c, top, -0.24, 0.02, 0.21, 0, 0.35, 0.24, 0.12, 0.26, 0.071, 0.36, -0.12, 0.31);
        polygon(c, lit, -0.24, 0.02, 0.21, -0.014, 0.35, 0.24, 0.18, 0.05);
        polygon(c, face, 0.18, 0.55, 0.31, 0.42, 0.33, 0.64, 0.4, 0.85, 0.26, 0.77);
        polygon(c, top, 0.349, 0.24, 0.43, 0.66, 0.46, 0.74, 0.38, 0.68);
        break;
      default:
        polygon(c, face, -0.53, 0.93, -0.42, 0.27, -0.12, 0.015, 0.27, 0, 0.31, 0.08, 0.49, 0.83, 0.47, 1, -0.36, 1);
        polygon(c, side, -0.42, 0.27, -0.16, 0.03, -0.29, 0.48, -0.23, 0.72, -0.35, 0.5, -0.44, 0.66);
        polygon(c, side, 0.15, 0.29, 0.3, 0.038, 0.49, 0.83, 0.35, 0.72, 0.28, 0.81, 0.26, 0.58);
        polygon(c, top, -0.42, 0.27, -0.12, 0.015, 0.27, 0, 0.31, 0.08, 0.15, 0.29, -0.08, 0.21, -0.16, 0.28);
        polygon(c, lit, -0.32, 0.19, -0.12, -0.012, 0.27, -0.012, 0.31, 0.08, 0.15, 0.05, -0.09, 0.04);
        polygon(c, side, -0.17, 0.49, -0.004, 0.34, 0.08, 0.41, -0.02, 0.43, -0.08, 0.57);
    }
    c.restore();
    c.globalAlpha = lerp(0.4, 0.87, distance);
    polygon(
      c,
      night ? '#b0ceff' : '#ffcf7e',
      x - b * 0.65,
      base,
      x - b * 0.32,
      base - h * 0.02,
      x + b * 0.23,
      base,
      x - b * 0.43,
      base + h * 0.045,
    );
    if (h > 20) {
      polygon(c, lit, x + b * 0.16, base, x + b * 0.43, base - h * 0.06, x + b * 0.61, base + 0.7, x + b * 0.39, base + 0.85);
    }
    c.globalAlpha = 1;
  }
  return rocks;
}
