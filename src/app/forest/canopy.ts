import { Brush, clamp, polygon, Random, seeded } from './drawing';
import { leaves } from './woods';

function crown(c: Brush, random: Random, x: number, y: number, r: number, ink: string) {
  leaves(c, random, x, y, r, ink);
  for (let j = 0; j < 11; j++) {
    const a = random() * 6.28;
    leaves(c, random, x + r * Math.cos(a) * 0.85, y + r * Math.sin(a) * 0.53, (0.12 + random() * 0.29) * r, ink);
  }
}

// Coordinates are local to the bank. The tip of a branch pivots around the trunk.
export function oldTree(c: Brush, w: number, night: boolean, side: number) {
  const random = seeded(side === 1 ? 24 : 16);
  const ink = night ? '#080e20' : '#171321';
  const shade = night ? '#101833' : '#29192c';
  const rim = night ? '#223157' : '#4c2737';
  c.save();
  if (side < 0) {
    c.translate(w, 0);
    c.scale(-1, 1);
  }
  c.scale(w / 1600, 1);
  if (side < 0) c.transform(0.94, 0, 0.044, 1, 3, -37);

  // A second slender trunk, with broken lower branches.
  polygon(c, shade, 153, 742, 176, 623, 169, 481, 179, 164, 168, -32, 201, -32, 199, 111, 205, 261, 195, 370, 202, 551, 199, 705, 227, 780);
  polygon(c, rim, 199, 561, 191, 402, 201, 254, 191, 133, 205, 248, 194, 370);
  polygon(c, shade, 185, 433, 217, 377, 233, 366, 260, 316, 238, 363, 272, 348, 236, 371, 219, 393, 188, 459);
  polygon(c, shade, 183, 303, 157, 235, 98, 182, 157, 221, 187, 281);
  polygon(c, shade, 188, 266, 229, 180, 294, 137, 303, 83, 306, 138, 375, 101, 299, 147, 243, 191, 184, 301);
  for (const [x, y, r] of [
    [175, 24, 149],
    [258, 53, 106],
    [357, 48, 92],
    [430, 56, 46],
    [281, 148, 40],
    [380, 110, 33],
    [157, 179, 70],
  ]) {
    crown(c, random, x, y, r, shade);
  }
  const trunk = new Path2D(
    'M-90 836 L8 721 Q53 607 46 468 L36 332 L52 230 L16 17 L-6 -44 L124 -44 ' +
      'L115 57 L128 132 L164 120 L246 101 L308 48 L348 8 L360 -24 L372 -24 L357 22 ' +
      'L326 51 L416 24 L504 27 L416 34 L383 49 L335 58 L263 120 L190 143 L142 181 ' +
      'L114 266 L108 400 L116 468 L109 563 Q107 651 137 715 L190 765 L106 737 L-46 828 Z',
  );
  c.fillStyle = ink;
  c.fill(trunk);
  polygon(c, ink, 114, 258, 184, 206, 228, 191, 240, 158, 237, 187, 302, 166, 358, 174, 306, 175, 203, 211, 105, 302);
  polygon(c, ink, 300, 169, 371, 151, 410, 115, 378, 152, 448, 153, 371, 157);
  polygon(c, ink, 105, 444, 119, 375, 159, 333, 168, 291, 164, 342, 143, 366);
  polygon(c, ink, 139, 360, 180, 344, 169, 351, 153, 356);
  polygon(c, ink, 56, 423, 0, 337, -4, 253, 8, 326, 58, 387);
  polygon(c, shade, 124, 701, 89, 616, 85, 487, 68, 369, 87, 395, 91, 311, 111, 233, 96, 348, 101, 443, 111, 527, 100, 557);
  polygon(c, shade, 13, 719, 55, 594, 69, 481, 68, 621);
  polygon(c, rim, 112, 410, 108, 383, 109, 296, 136, 212, 113, 306);
  polygon(c, shade, 146, 160, 232, 118, 181, 138, 117, 211);
  for (const [x, y, r] of [
    [18, 122, 146],
    [132, 58, 131],
    [255, -10, 132],
    [421, -17, 112],
    [524, 0, 56],
    [303, 26, 75],
    [230, 128, 51],
    [62, 209, 79],
    [36, 284, 46],
    [343, 64, 38],
    [470, 31, 44],
    [409, 148, 32],
  ]) {
    crown(c, random, x + (random() - 0.5) * 38, y + (random() - 0.5) * 32, r, ink);
  }
  c.restore();
}

function twig(c: Brush, x: number, y: number, angle: number, len: number, phase: number, t: number) {
  c.save();
  c.translate(x, y);
  c.rotate(angle + 0.07 * Math.sin(t * 1.27 + phase));
  c.scale(len / 100, len / 100);
  c.beginPath();
  c.moveTo(-2, 0);
  c.quadraticCurveTo(1, 46, 24, 91);
  c.quadraticCurveTo(2, 42, 2, 0);
  c.fill();
  for (let i = 0; i < 9; i++) {
    const u = (i + 2) / 11,
      s = i % 2 === 0 ? 1 : -1;
    const b = (30 - i * 1.2) * (1 + Math.sin(i * 3 + phase) * 0.25);
    c.save();
    c.translate(23 * u * u, 90 * u);
    c.rotate(-0.22 - s * (1.13 - u * 0.69) + 0.16 * Math.sin(t * 1.8 + phase + i));
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(b * 0.44, b * 0.19, b * 0.19, b * 0.67, 0, b);
    c.quadraticCurveTo(-b * 0.39, b * 0.4, 0, 0);
    c.fill();
    c.restore();
  }
  c.restore();
}

export function twigs(c: Brush, w: number, night: boolean, t: number) {
  for (const side of [1, -1]) {
    const random = seeded(144 + side);
    c.save();
    if (side < 0) {
      c.translate(w, 0);
      c.scale(-1, 1);
    }
    c.scale(w / 1600, 1);
    if (side < 0) c.transform(0.94, 0, 0.044, 1, 3, -37);
    c.fillStyle = night ? '#080e20' : '#171321';
    for (const [x, y, angle, size] of [
      [358, 25, -1, 82],
      [454, 19, -0.6, 104],
      [509, 3, -1.1, 94],
      [401, 132, 0.4, 81],
      [405, 150, -0.94, 55],
      [280, 164, -0.4, 112],
      [310, 168, -1, 55],
      [233, 184, 0.47, 66],
      [101, 236, -0.27, 112],
      [72, 267, 0.41, 114],
      [377, 4, -0.5, 112],
    ]) {
      twig(c, x, y, angle, size * clamp(w / 1450, 0.77, 1.1), random() * 6, t);
    }
    c.restore();
  }
}
