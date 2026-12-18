import { Brush, clamp, glow, gradient, horizon, Paint, polygon, Random, seeded, TAU, vertical } from './drawing';

// Each bough has a raised tip and uneven, descending sprays of needles.
export function pine(c: Brush, random: Random, x: number, base: number, h: number, spread: number, ink: Paint) {
  const top = base - h;
  const trunk = h * (0.006 + random() * 0.006);
  const lean = h * (random() - 0.5) * 0.055;
  const width = h * spread * (0.095 + random() * 0.083);
  polygon(c, ink, x - trunk, base, x + lean - 0.4, top, x + lean + 0.4, top, x + trunk, base);
  const count = Math.floor(clamp(h * 0.095, 5, 33));
  c.beginPath();
  for (const side of [-1, 1]) {
    for (let j = 0; j < count; j++) {
      const v = 0.02 + (0.865 / count) * (j + random() * 0.96);
      const cx = x + lean * (1 - v);
      const y = top + h * v;
      const len = width * v ** 0.75 * (0.52 + random() * 0.81) * side;
      const drop = h * (0.021 + random() * 0.067) * Math.sqrt(v);
      const thick = ((0.71 * h) / count) * (0.4 + random() * 0.97);
      c.moveTo(cx, y);
      const n = h < 80 ? 2 : Math.floor(clamp(Math.abs(len) * 0.21, 3, 18));
      for (let k = 0; k < n; k++) {
        const s = k / n;
        const a = cx + s * len,
          b = y + s * (1.36 - 0.45 * s) * drop;
        c.lineTo(a, b);
        c.lineTo(a + (len / n) * (0.48 + random() * 0.62), b - thick * (0.1 + 0.27 * random()));
      }
      c.lineTo(cx + len, y + drop * 0.61);
      for (let k = n; k > 0; k--) {
        const s = k / n;
        const a = cx + s * len,
          b = y + s * (1.36 - 0.45 * s) * drop;
        c.lineTo(a + (len / n) * random() * 0.65, b + thick * (0.27 + random() * 0.94));
        c.lineTo(a - (len / n) * 0.58, b + thick * random() * 0.51);
      }
      c.lineTo(cx, y + thick);
      c.closePath();
    }
  }
  c.fillStyle = ink;
  c.fill();
}

export function distantWoods(c: Brush, w: number, night: boolean) {
  const random = seeded(492);
  const sx = Math.min(1, w / 1120);
  const inks = night
    ? [
        ['#243967', '#889dc3'],
        ['#253861', '#667fab'],
        ['#182943', '#455d8e'],
        ['#16213f', '#293b6b'],
      ]
    : [
        ['#ac5363', '#ffbf84'],
        ['#914258', '#ef9972'],
        ['#743753', '#d77a68'],
        ['#4a2b46', '#a95557'],
      ];
  // Successive tree lines pinch in towards the stream. Leave a wedge of warm mist at the head.
  for (const [i, [dark, pale]] of inks.entries()) {
    const paint = vertical(c, 235 - i * 41, horizon, [0, dark], [1, pale]);
    const count = Math.ceil(w / (3 + i * 4.8) / Math.sqrt(sx));
    for (let j = 0; j < count; j++) {
      const u = (j + random()) / count;
      const d = Math.abs(u - 0.497) * 2;
      const side = clamp((d - [0.0, 0.12, 0.26, 0.4][i]) * 1.8, 0, 1.3);
      const low = 1 + Math.sin(u * 29 + i * 9) * 0.19 + Math.cos(u * 16 - 2 * i) * 0.16;
      const edge = side ** 1.22 * low;
      const depth = (i === 0 ? 15 : 0) + (73 + 24 * i) * edge;
      const h = (i === 0 ? 14 : 0) + (0.46 + random() * 0.81) * (42 + 91 * i) * edge;
      const y = horizon - depth;
      if (depth < 0.5) continue;
      c.fillStyle = paint;
      c.fillRect(u * w - 12 - i * 8, y, 24 + i * 16, depth + 2);
      pine(c, random, u * w, y + 9, h + 14, 0.7 + 0.35 * sx, paint);
    }
  }
  glow(c, w * 0.51, 498, Math.min(w * 0.29, 360), night ? '#98c6ff55' : '#ffcb8044');
  c.fillStyle = vertical(c, 493, horizon, [0, night ? '#849cd900' : '#ffc98600'], [1, night ? '#9bbde1aa' : '#ffd591ec']);
  c.fillRect(0, 493, w, horizon - 493);
}

// Broken silhouettes keep openings between the leaves, including at small scale.
export function leaves(c: Brush, random: Random, x: number, y: number, r: number, ink: Paint, aspect = 0.68) {
  c.fillStyle = ink;
  c.beginPath();
  const count = Math.ceil(r * 1.4 + 12);
  for (let i = 0; i < count; i++) {
    const a = (TAU * i) / count;
    const rad = r * (0.68 + random() * 0.38 + 0.07 * Math.cos(a * 6));
    c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad * aspect);
  }
  c.closePath();
  c.fill();
  if (r < 4) return;
  c.beginPath();
  for (let j = 0; j < r * 2; j++) {
    const theta = random() * TAU,
      dist = (0.66 + random() * 0.57) * r;
    const u = x + Math.cos(theta) * dist,
      v = y + Math.sin(theta) * dist * aspect;
    const a = theta * 0.6 + random() * 1.8;
    const l = (0.04 + random() * 0.17) * r,
      dx = Math.cos(a) * l,
      dy = Math.sin(a) * l;
    c.moveTo(u - dx, v - dy);
    c.quadraticCurveTo(u + dy * 0.9, v - dx * 0.9, u + dx, v + dy);
    c.quadraticCurveTo(u - dy * 0.75, v + dx * 0.65, u - dx, v - dy);
  }
  c.fill();
}

export function grove(c: Brush, w: number, night: boolean, side: number) {
  const random = seeded(side === 1 ? 827 : 240);
  c.save();
  if (side < 0) {
    c.translate(w, 0);
    c.scale(-1, 1);
  }
  const sx = clamp(w / 1240, 0.51, 1.2);
  const distant = vertical(c, 40, 560, [0, night ? '#162342' : '#492841'], [1, night ? '#384d7a' : '#ba6360']);
  const middle = vertical(c, 80, 580, [0, night ? '#111d3a' : '#352139'], [1, night ? '#243964' : '#824059']);
  const close = vertical(c, 80, 620, [0, night ? '#0b152e' : '#24192d'], [1, night ? '#192949' : '#532f48']);
  // A tree line recedes in height, contrast and spacing toward the bend.
  const mist = night ? '#819ddc' : '#ffb66e';
  for (let j = 0; j < 42; j++) {
    const u = random() * 0.423;
    const h = (1 - u * 2.32) ** 1.68 * (380 + random() * 485);
    pine(c, random, u * w, 545, h + 44, sx * 0.85, distant);
  }
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = vertical(c, 275, 548, [0, mist + '00'], [1, mist + '55']);
  c.fillRect(0, 274, w * 0.46, 274);
  c.globalCompositeOperation = 'source-over';
  const main =
    side === 1
      ? [
          [0.011, 900],
          [0.099, 796],
          [0.154, 568],
          [0.206, 522],
          [0.23, 344],
          [0.262, 402],
          [0.293, 270],
          [0.315, 172],
          [0.341, 154],
          [0.369, 85],
          [0.392, 67],
        ]
      : [
          [0.022, 959],
          [0.078, 661],
          [0.136, 739],
          [0.195, 587],
          [0.223, 435],
          [0.255, 337],
          [0.271, 215],
          [0.312, 262],
          [0.33, 170],
          [0.357, 114],
          [0.372, 71],
        ];
  for (const [u, h] of main) {
    pine(c, random, u * w, 545, h - 29, sx * 0.88, middle);
    pine(c, random, (u - 0.018) * w, 545, h * (0.48 + random() * 0.31), sx, middle);
  }
  // Backlit, slender trunks are visible through the evergreens.
  for (let j = 0; j < 14; j++) {
    const u = random() * 0.205,
      x = u * w,
      l = (random() - 0.5) * 48 * sx;
    const r = (3 + random() * 10) * sx;
    polygon(c, middle, x - r, 632, x - 0.5 * r + l * 0.4, 401, x + l - 2, 0, x + l + 2, 0, x + 0.6 * r + l * 0.4, 401, x + r, 632);
    for (let k = 0; k < 9; k++) {
      const y = random() * 396;
      const a = x + l * (1 - y / 625);
      const len = (random() - 0.5) * 180 * sx;
      polygon(c, middle, a - 2, y, a + len * 0.4, y - 27, a + len, y - 46, a + len * 0.4, y - 23, a + 2, y + 10);
      if (y < 280) leaves(c, random, a + len, y - 50, 14 + random() * 29, middle);
    }
  }
  const near =
    side === 1
      ? [
          [0.04, 808],
          [0.145, 699],
          [0.18, 455],
          [0.221, 317],
          [0.258, 232],
          [0.277, 175],
          [0.33, 110],
        ]
      : [
          [0.087, 807],
          [0.161, 603],
          [0.183, 526],
          [0.21, 364],
          [0.246, 252],
          [0.281, 295],
          [0.302, 167],
          [0.353, 80],
        ];
  for (const [u, h] of near) pine(c, random, u * w, 564, h - 25, sx * 1.08, close);
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = gradient(c.createLinearGradient(w * 0.14, 0, w * 0.438, 0), [0, mist + '00'], [0.48, mist + '30'], [1, mist + 'bd']);
  c.fillRect(0, 0, w * 0.47, 610);
  c.restore();
}
