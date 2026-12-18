import { Brush, gradient, glow, horizon, oval, polygon, Random, seeded, TAU, vertical } from './drawing';

function cloud(c: Brush, random: Random, x: number, y: number, length: number, h: number, night: boolean) {
  // Long, lit lower edges under broken wisps of cloud.
  c.save();
  c.translate(x, y);
  c.scale(length / 300, h / 30);
  c.globalAlpha = night ? 0.16 : 0.46;
  const pts = [-160, 0];
  let thickness = 0;
  for (let i = -150; i < 150; i += 2 + random() * 9) {
    thickness = thickness * 0.79 + (random() - 0.45) * 9;
    const envelope = Math.sin(((i + 150) * Math.PI) / 300);
    pts.push(i, -Math.max(0, (13 + 6 * Math.sin(i / 21) + thickness) * envelope));
  }
  pts.push(163, 0, 69, 1, 97, 2, 11, 3, 31, 4.8, -83, 3, -62, 1);
  polygon(c, vertical(c, -22, 4, [0, night ? '#b1bbfa00' : '#ec908977'], [1, night ? '#94acdb' : '#ffedba']), ...pts);
  c.fillStyle = night ? '#9fb6ec' : '#ffe7b0';
  for (let i = 0; i < 5; i++) c.fillRect(random() * 235 - 140, random() * 9 + 2, random() * 80, random() * 1.7 + 0.25);
  c.restore();
}

function ridge(c: Brush, w: number, random: Random, line: number[], high: string, low: string, roughness: number) {
  const coords: number[] = [0, horizon + 2];
  function part(x: number, y: number, endX: number, endY: number, noise: number) {
    if (endX - x < 3) {
      coords.push(endX, endY);
      return;
    }
    const mid = (x + endX) / 2,
      h = (y + endY) / 2 + (random() - 0.5) * noise;
    part(x, y, mid, h, noise * 0.63);
    part(mid, h, endX, endY, noise * 0.63);
  }
  coords.push(0, line[1]);
  for (let i = 2; i < line.length; i += 2) part(w * line[i - 2], line[i - 1], w * line[i], line[i + 1], roughness);
  polygon(c, vertical(c, 300, horizon, [0, high], [1, low]), ...coords, w, horizon + 2);
}

export function sky(c: Brush, w: number, night: boolean) {
  const random = seeded(72);
  c.fillStyle = night
    ? vertical(c, 0, horizon, [0, '#0c102b'], [0.43, '#233664'], [0.77, '#516ca6'], [1, '#a997be'])
    : vertical(c, 0, horizon, [0, '#9c5a73'], [0.29, '#e47f70'], [0.63, '#ffab62'], [1, '#ffdb92']);
  c.fillRect(0, 0, w, horizon + 1);
  const x = w * 0.515,
    y = night ? 268 : 350;
  const r = Math.min(w * 0.076, night ? 39 : 49);
  if (night) {
    const stars = seeded(31);
    for (let i = 0; i < w * 0.37; i++) {
      const a = stars() * w,
        b = stars() ** 1.2 * 460;
      const size = stars() ** 4 * 1.25 + 0.35;
      c.globalAlpha = (0.22 + 0.7 * stars()) * (1 - b / 530);
      oval(c, '#f4f9ff', a, b, size);
      if (size > 1.42) {
        glow(c, a, b, 7, '#8ee4ff66');
        polygon(c, '#ebffff', a - 4, b, a - 0.7, b - 0.6, a, b - 5, a + 0.7, b - 0.6, a + 4, b, a + 0.7, b + 0.6, a, b + 5, a - 0.7, b + 0.6);
      }
    }
    c.globalAlpha = 1;
  }
  glow(c, x, y, Math.min(650, w * 0.55), night ? '#668fef61' : '#ffcd7344');
  glow(c, x, y, r * 5.5, night ? '#7fcefe54' : '#ffe379aa');
  glow(c, x, y, r * 2.25, night ? '#bceaff61' : '#fff297d1');
  glow(c, x, y, r * 1.24, night ? '#d6fcffaf' : '#ffffdbbe');
  oval(c, night ? '#e6f7ff' : '#ffffda', x, y, r);
  if (night) {
    const moon = seeded(118);
    for (let i = 0; i < 15; i++) {
      const a = moon() * TAU,
        d = Math.sqrt(moon()) * 0.79 * r;
      oval(c, '#95bfe515', x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.03 + 0.14 * moon()));
    }
  }

  const s = Math.min(1, w / 1100);
  for (const [u, b, l, h] of [
    [0.3, 159, 289, 20],
    [0.214, 186, 233, 10],
    [0.73, 111, 240, 18],
    [0.81, 109, 333, 40],
    [0.69, 240, 420, 20],
    [0.77, 261, 224, 8],
    [0.22, 303, 434, 28],
    [0.4, 310, 199, 6],
    [0.62, 382, 292, 10],
    [0.39, 389, 219, 8],
    [0.85, 338, 650, 34],
    [0.23, 343, 262, 7],
  ])
    cloud(c, random, w * u, b, l * s, h * Math.sqrt(s), night);

  ridge(
    c,
    w,
    random,
    [0, 268, 0.25, 312, 0.325, 361, 0.388, 340, 0.47, 408, 0.536, 424, 0.595, 390, 0.65, 354, 0.7, 366, 0.84, 237, 1, 208],
    night ? '#435386' : '#dd8274',
    night ? '#a0a3cd' : '#ffd28a',
    16,
  );
  ridge(
    c,
    w,
    random,
    [0, 252, 0.15, 271, 0.297, 350, 0.35, 394, 0.397, 401, 0.512, 462, 0.58, 436, 0.69, 407, 0.84, 332, 1, 278],
    night ? '#2b4275' : '#b36168',
    night ? '#858bb4' : '#ffc382',
    14,
  );
  ridge(
    c,
    w,
    random,
    [0, 346, 0.2, 380, 0.38, 431, 0.446, 456, 0.52, 493, 0.615, 437, 0.68, 420, 0.815, 327, 1, 287],
    night ? '#263965' : '#96505c',
    night ? '#8999c0' : '#ffc180',
    13,
  );
  if (!night) {
    glow(c, x, y + 66, 235, '#ffdd782e');
    glow(c, x, y, r * 1.9, '#fff7b45c');
    oval(c, '#ffffdb', x, y, r);
  }
  c.fillStyle = gradient(
    c.createLinearGradient(0, 410, 0, horizon),
    [0, night ? '#abdbff00' : '#ffdb8700'],
    [1, night ? '#dbecff66' : '#ffe492bb'],
  );
  c.fillRect(0, 410, w, horizon - 410);
}

export function birds(c: Brush, w: number, t: number, night: boolean) {
  if (night) return;
  c.save();
  const scale = Math.min(1, w / 920);
  c.translate(w * (0.43 + 0.036 * Math.sin(t * 0.12)), 258 + Math.sin(t * 0.29) * 12);
  c.scale(scale, scale);
  c.fillStyle = '#673844d9';
  for (const [x, y, s] of [
    [-68, 18, 0.64],
    [-40, 6, 0.86],
    [-13, 1, 0.57],
    [2, -19, 1.03],
    [43, -8, 0.76],
    [68, 5, 0.49],
  ]) {
    c.save();
    c.translate(x, y + Math.sin(t * 0.72 + x) * 6);
    c.rotate(0.16 * Math.sin(x + t * 0.63));
    c.scale(s, s);
    const flap = 6 + Math.sin(4 * t + x) * 4;
    c.beginPath();
    c.moveTo(-12, -flap);
    c.quadraticCurveTo(-5, -flap - 0.4, 0, -1);
    c.quadraticCurveTo(4, -flap - 0.4, 12, -flap + 1);
    c.quadraticCurveTo(5, -flap + 2.5, 0, 2);
    c.quadraticCurveTo(-6, -flap + 2, -12, -flap);
    c.fill();
    c.restore();
  }
  c.restore();
}
