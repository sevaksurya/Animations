import { Brush, clamp, oval, Paint, polygon, Random, seeded, vertical } from './drawing';
import { ledge } from './crossing';
import { leaves, pine } from './woods';

function grass(c: Brush, random: Random, x: number, y: number, size: number, ink: Paint) {
  c.beginPath();
  for (let j = 0; j < 12; j++) {
    const d = (random() - 0.46) * size,
      h = size * (0.23 + random() * 0.77) - Math.abs(d) * 0.36;
    const lean = d + size * (random() - 0.4) * 0.37;
    c.moveTo(x + d * 0.25, y + 3);
    c.quadraticCurveTo(x + d * 0.5, y - h * 0.65, x + d + lean, y - h);
    c.quadraticCurveTo(x + d * 0.5 + size * 0.083, y - h * 0.48, x + d * 0.25 + size * 0.08, y + 3);
  }
  c.fillStyle = ink;
  c.fill();
}

function fern(c: Brush, x: number, y: number, size: number, lean: number, ink: string) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.rotate(lean);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(-0.14, -0.62, 0.21, -1);
  c.quadraticCurveTo(-0.12, -0.6, 0.026, 0);
  for (const d of [-1, 1]) {
    for (let i = 1; i < 12; i++) {
      const f = (i + (d === 1 ? 0.27 : 0)) / 12;
      const a = -0.28 * (1 - f) * f + 0.21 * f * f,
        b = -1.24 * (1 - f) * f - f * f;
      const l = 0.06 + 0.16 * Math.sin(f * Math.PI);
      c.moveTo(a + 0.008, b);
      c.quadraticCurveTo(a + d * l * 0.47, b - 0.024, a + d * l + 0.044, b - l * 0.85);
      c.quadraticCurveTo(a + d * l * 0.45 + 0.02, b - 0.075, a, b - 0.033);
    }
  }
  c.fillStyle = ink;
  c.fill();
  c.restore();
}

export function banks(c: Brush, w: number, night: boolean, side: number) {
  const random = seeded(side === 1 ? 956 : 719);
  const s = clamp(w / 1300, 0.42, 1.16);
  c.save();
  if (side < 0) {
    c.translate(w, 0);
    c.scale(-1, 1);
  }
  const shades = night
    ? ['#5e76a3', '#3d578a', '#283d6a', '#1a2c53', '#101e3d', '#0a132b']
    : ['#df876c', '#b55d5f', '#8c4357', '#61334b', '#39233d', '#21182d'];
  const lengths = side === 1 ? [0.486, 0.442, 0.395, 0.325, 0.256] : [0.465, 0.421, 0.354, 0.319, 0.222];
  const levels = side === 1 ? [550, 574, 610, 652, 694] : [556, 583, 619, 648, 716];
  for (let i = 0; i < lengths.length; i++) {
    const length = w * lengths[i];
    const base = levels[i];
    const depth = 11 + i * 8;
    // Let the inner reaches of the earlier banks fall behind nearer foliage.
    polygon(
      c,
      shades[i],
      -2,
      base - depth * 3.3,
      length * 0.73,
      base - depth * 1.3,
      length * 0.95,
      base - depth * 0.48,
      length,
      base - 3,
      length * 0.98,
      base,
      length * 0.33,
      base + depth,
      -2,
      base + depth * 2.6,
    );
    polygon(
      c,
      shades[i + 1],
      -2,
      base + depth * 0.76,
      length * 0.68,
      base - 7,
      length * 0.875,
      base - depth * 0.44,
      length * 0.976,
      base - 4,
      length,
      base - 2,
      length * 0.97,
      base + 1,
      length * 0.79,
      base + depth * 0.19,
      length * 0.91,
      base + depth * 0.27,
      length * 0.41,
      base + depth * 0.6,
      -2,
      base + depth * 2.6,
    );
    if (i > 0) {
      const shrubs = seeded(613 + i + side);
      const color = shades[i];
      for (let j = 0; j < 94; j++) {
        const u = shrubs() * 0.87;
        const d = 1 - u / 0.87;
        const height = depth * (0.73 + d * 2.93) + 12 * d;
        const y = base - height + Math.sin(u * 18 + i) * height * 0.09;
        const x = u * length;
        const radius = (2 + height * (0.07 + shrubs() * 0.17)) * s;
        polygon(
          c,
          color,
          x - radius,
          y,
          x,
          y - radius * 0.2,
          x + radius * 0.81,
          y + radius * 0.4,
          x + radius * 1.28,
          base - depth * 0.42,
          x - radius * 2,
          base - depth * 0.42,
        );
        leaves(c, shrubs, x + radius * 0.68, y + radius * 0.63, radius * 0.85, color);
        leaves(c, shrubs, x, y, radius, color);
        if (j % 3 === 0) pine(c, shrubs, x, y + 8, height * (0.45 + shrubs() * 0.92), s * 0.95, color);
      }
    }
    for (let k = 0; k < 58; k++) {
      const u = random() * 0.51 + 0.47;
      const y = base - 4 - depth * (1 - u) * 2.35;
      const r = (1 + random() * 1.25) * depth * (1.03 - u + 0.043) * s;
      leaves(c, random, u * length, y, r + 2, shades[i]);
      if (i > 1) grass(c, random, u * length, y, r * 0.85, shades[i]);
    }
    for (let k = 0; k < 8; k++) {
      const u = 0.5 + random() * 0.4;
      pine(c, random, u * length, base - 4, depth * (1.4 + random() * 6) * (1.04 - u) * 1.6, s, shades[i]);
    }
    // Thin traces of reflected sky along the uneven shoreline.
    for (let k = 0; k < 12; k++) {
      const u = random() * 0.32 + 0.68,
        x = u * length;
      const y = base + depth * (1 - u) * 0.99 + random() * 6;
      oval(c, night ? '#96c3f680' : '#ffbd798c', x, y, random() * length * 0.16, 0.36 + random() * 0.8);
    }
  }

  // The dense bank gives way to reeds along the edge of the shallows.
  for (let j = 0; j < 80; j++) {
    const u = random(),
      x = u * lengths[4] * w;
    const a = Math.sin(u * 11) * 6 + Math.sin(u * 30) * 6;
    const y = levels[4] - (1 - u) * 83 - 10 + a;
    const r = s * (2 + (1 - u) * (11 + random() * 17));
    if (u < 0.89) leaves(c, random, x, y + 11, r, shades[5]);
    grass(c, random, x, y + 8, r * 1.6, shades[4]);
  }
  const { y: ground, edge } = ledge(w, side === 1);
  const ink = shades[5];
  polygon(c, shades[4], 0, 660, edge * 0.32, 688, edge * 0.56, 709, edge * 0.65, 754, edge * 0.84, ground, edge * 0.6, 829, 0, 867);
  for (let i = 0; i < 83; i++) {
    const u = random() ** 0.7;
    const x = u * edge * 0.62,
      y = 703 + u * u * 80;
    leaves(c, random, x, y, (17 + random() * 42) * s, random() < 0.7 ? shades[4] : ink);
  }
  polygon(
    c,
    ink,
    0,
    ground - 41,
    edge * 0.39,
    ground - 32,
    edge * 0.61,
    ground - 6,
    edge * 0.93,
    ground - 2,
    edge,
    ground + 13,
    edge * 0.98,
    ground + 20,
    edge * 1.05,
    ground + 41,
    edge * 1.02,
    ground + 54,
    edge * 0.78,
    ground + 58,
    edge * 0.93,
    ground + 66,
    edge * 0.75,
    871,
    0,
    900,
  );
  polygon(c, shades[3], edge * 0.68, ground, edge * 0.83, ground - 5, edge * 0.936, ground - 3, edge, ground + 14, edge * 0.92, ground + 4);
  polygon(
    c,
    shades[4],
    edge * 0.988,
    ground + 21,
    edge * 1.05,
    ground + 41,
    edge * 1.02,
    ground + 54,
    edge * 0.8,
    ground + 55,
    edge * 0.89,
    ground + 45,
  );
  for (let i = 0; i < 75; i++) {
    const u = random() * 0.77;
    grass(c, random, u * edge, ground - 1, 3 + s * (0.81 - u) * (random() * 55 + 13), ink);
  }
  c.restore();
}

export function understory(c: Brush, w: number, night: boolean, side: number) {
  const random = seeded(741 + side);
  const s = clamp(w / 1330, 0.42, 1.04);
  const ink = night ? '#070d1f' : '#151120';
  c.save();
  if (side < 0) {
    c.translate(w, 0);
    c.scale(-1, 1);
  }
  polygon(c, ink, 0, 711, w * 0.111, 755, w * 0.143, 817, w * 0.204, 864, w * 0.31, 903, 0, 903);
  for (let j = 0; j < 125; j++) {
    const x = random() * 0.309;
    const y = 724 + 199 * Math.pow(x / 0.309, 0.61);
    leaves(c, random, x * w, y, (8 + random() * 40) * s, ink);
    grass(c, random, x * w, y, (22 + random() * 43) * s, ink);
  }
  for (let j = 0; j < 17; j++) {
    const x = random() * 0.26;
    const y = 723 + 201 * Math.pow(x / 0.31, 0.66);
    fern(c, x * w, y, (44 + random() * 72) * s, random() * 1.7 - 0.57, ink);
  }
  for (let j = 0; j < 12; j++) {
    const x = random() * 0.175;
    fern(c, x * w, 920, (54 + random() * 120) * s, random() * 1.9 - 0.72, night ? '#101830' : '#25182d');
  }
  c.restore();
  c.fillStyle = vertical(c, 830, 900, [0, '#0c071800'], [1, '#0c07181c']);
  c.fillRect(0, 830, w, 70);
}
