import { bevel, diamond, disc, Pen, randomStream, stops, surface } from './art';

// Axial cross sections of the two turned brass parts. Each pair is a distance
// from the end of the shaft and the radius at that point, including the beads.
const cap = [
  [6, 84],
  [9, 104],
  [14, 117],
  [19, 122],
  [23, 122],
  [25, 119],
  [26, 116],
  [28, 125],
  [31, 134],
  [34, 137],
  [37, 137],
  [38, 133],
  [40, 133],
  [43, 148],
  [48, 157],
  [51, 159],
  [56, 159],
  [59, 155],
  [60, 151],
  [61, 153],
  [64, 154],
  [66, 152],
  [67, 149],
  [129, 149],
  [130, 152],
  [132, 154],
  [135, 154],
  [137, 150],
  [139, 150],
  [142, 159],
  [146, 164],
  [152, 164],
  [155, 162],
  [158, 156],
  [159, 153],
  [161, 155],
  [163, 155],
  [164, 151],
  [166, 151],
  [168, 156],
  [171, 158],
  [176, 158],
  [179, 155],
  [181, 149],
  [183, 147],
  [185, 146],
  [188, 139],
];
const spacer = [
  [0, 144],
  [1, 148],
  [3, 150],
  [5, 150],
  [6, 147],
  [7, 146],
  [8, 147],
  [9, 150],
  [11, 150],
  [13, 148],
  [14, 144],
];

// Unwrapped relief. Project this onto the cylinder and sample its slope as
// part of the surface normal so the scrollwork catches the same light.
function relief() {
  const p = surface(128, 1024);
  p.fillStyle = 'black';
  p.fillRect(0, 0, 128, 1024);
  p.scale(2, 2);
  p.translate(32, 256);
  p.lineJoin = p.lineCap = 'round';
  p.strokeStyle = p.fillStyle = '#eee';
  for (const side of [-1, 1]) {
    p.save();
    p.scale(side, 1);
    p.fillRect(28, -256, 1.2, 512);
    for (let i = -32; i < 33; i++) {
      diamond(p, 25.7, i * 8, 1.4, 3);
    }
    for (let i = -3; i <= 3; i++) {
      p.save();
      p.translate(0, i * 84);
      p.lineWidth = 2;
      p.stroke(new Path2D('M0 -42 C0 -24 22 -24 22 -7 C22 7 4 8 4 -3 C4 -12 16 -13 14 -6'));
      p.fill(new Path2D('M0 -37 Q2 -27 20 -21 Q10 -22 8 -18 Q5 -24 0 -25 Z'));
      p.fill(new Path2D('M0 -21 Q3 -14 13 -15 Q4 -13 0 -5 Z'));
      p.fill(new Path2D('M0 2 C2 10 21 9 22 1 Q22 15 8 14 Q2 12 0 22 Z'));
      p.fill(new Path2D('M3 21 Q4 15 14 17 Q23 16 22 8 Q26 21 16 28 Q20 21 13 21 Q7 18 3 25 Z'));
      p.lineWidth = 1.4;
      p.stroke(new Path2D('M0 42 Q0 28 8 25 C15 22 17 32 10 32 Q8 32 9 29'));
      disc(p, 13, -6, 2.6, '#fff');
      diamond(p, 20, -31, 2, 5);
      p.restore();
    }
    p.restore();
  }
  return p.getImageData(0, 0, 128, 1024).data;
}

// A strip of softboxes, dark room reflections and a narrow rim light.
function reflection(y: number) {
  const glint = (center: number, width: number) => 1 / (1 + ((y - center) / width) ** 4);
  return (
    0.16 -
    0.095 * y +
    0.2 * glint(-0.94, 0.05) +
    0.46 * glint(-0.64, 0.18) +
    0.55 * glint(-0.55, 0.054) +
    0.19 * glint(-0.27, 0.24) +
    0.17 * glint(0.1, 0.08) +
    0.24 * glint(0.76, 0.09) +
    0.32 * glint(0.962, 0.025)
  );
}

export function turnBrass(end: boolean) {
  const section = end ? cap : spacer;
  const width = end ? 206 : 14;
  const p = surface(width * 2, 680);
  const image = p.createImageData(width * 2, 680);
  const pixels = image.data;
  const pattern = end ? relief() : undefined;
  const rand = randomStream(386);
  const brush = Array.from({ length: width * 2 }, () => rand() - 0.5);

  for (let j = 0; j < image.height; j++) {
    const y = (j + 0.5) / 2 - 170;
    const bow = end ? 13 * bevel(y / 164) : 0;
    let segment = 1;
    const row = Math.round(512 + 149 * Math.asin(Math.max(-1, Math.min(1, y / 149))) * 2);
    const light = reflection(y / 156);
    for (let i = 0; i < image.width; i++) {
      const x = (i + 0.5) / 2 - bow;
      if (x < section[0][0]) continue;
      while (segment < section.length && x > section[segment][0]) segment++;
      if (segment === section.length) break;
      const [a, r] = section[segment - 1];
      const [b, s] = section[segment];
      const slope = (s - r) / (b - a);
      const edge = r + (x - a) * slope - Math.abs(y);
      if (edge < -0.25) continue;
      const grain = (rand() + rand() - 1) * 0.09 + brush[Math.floor(x * 2)] * 0.065;
      let patina = 0;
      let value = light * (1 - Math.min(0.88, Math.abs(slope) * 0.41));
      value += Math.tanh(slope) * 0.27 + Math.abs(Math.tanh(slope)) * 0.21;
      value += 0.1 * Math.sin(((x - a) / (b - a)) * Math.PI);
      if (slope > 0 && x - a < 0.65) value += 0.39;
      if (slope < 0 && b - x < 0.75) value *= 0.15;
      if (pattern && x > 67 && x < 129) {
        const ix = (row * 128 + Math.round((x - 66) * 2)) * 4;
        const h = pattern[ix] / 255;
        const facing = (pattern[ix + 8] + pattern[ix + 1024] - pattern[ix - 8] - pattern[ix - 1024]) / 510;
        patina = 1 - h;
        value = (0.13 + light * 0.86) * h + 0.73 * facing + 0.025;
      }
      if (end && x > 38 && x < 41) value *= 0.38;
      if (!end && Math.abs(x - 7) < 0.9) value *= 0.24;
      value += grain * (1 + patina * 0.7) + (rand() > 0.987 ? -0.145 : 0);
      const shine = Math.max(0, value - 0.72);
      const k = 4 * (j * image.width + i);
      pixels[k] = 29 + 267 * value - 8 * patina;
      pixels[k + 1] = 15 + 192 * value + 54 * shine + 12 * patina;
      pixels[k + 2] = 8 + 93 * value + 218 * shine + 15 * patina;
      pixels[k + 3] = 255 * (edge * 2 + 0.5);
    }
  }
  p.putImageData(image, 0, 0);
  p.scale(2, 2);
  p.translate(0, 170);
  if (end) marker(p);
  else {
    p.fillStyle = '#42240d';
    diamond(p, 7, 0, 6.2, 10);
    p.fillStyle = '#f2cd85';
    diamond(p, 7, -0.6, 5, 8);
    p.fillStyle = '#5f381b';
    diamond(p, 7, 0, 2.8, 5);
  }
  return p.canvas;
}

function marker(p: Pen) {
  p.save();
  p.translate(98, 0);
  const metal = stops(p.createLinearGradient(0, -20, 3, 22), [
    [0, '#955127'],
    [0.22, '#fff1b7'],
    [0.44, '#d29a4a'],
    [0.56, '#79411c'],
    [0.74, '#b77a31'],
    [1, '#492814'],
  ]);
  p.shadowColor = '#110900dd';
  p.shadowOffsetY = 5;
  p.shadowBlur = 8;
  p.fillStyle = metal;
  const arrow = new Path2D('M0 -22 L52 -10 L66 -14 L102 0 L66 14 L52 10 L0 22 Z');
  p.fill(arrow);
  p.shadowColor = 'transparent';
  p.strokeStyle = '#492610';
  p.lineWidth = 1.2;
  p.stroke(arrow);
  p.fillStyle = '#372719';
  p.fill(new Path2D('M19 -6 L64 -3 L64 -8 L91 0 L64 8 L64 3 L19 6 Z'));
  p.fillStyle = metal;
  diamond(p, 65, 0, 10, 4);
  disc(p, 0, 0, 36, '#291607');
  disc(p, 0, 0, 35, metal);
  disc(p, 0, 0, 32, '#3e2915');
  for (let i = 0; i < 32; i++) {
    p.rotate(Math.PI / 16);
    disc(p, 29.5, 0, 1.75, '#b5813f');
    disc(p, 29, -0.3, 0.8, '#ffe6a4');
  }
  disc(p, 0, 0, 27, metal);
  disc(p, 0, 0, 25, '#181b17');
  p.fillStyle = metal;
  for (let i = 0; i < 16; i++) {
    p.rotate(Math.PI / 8);
    diamond(p, 0, -14, 3.65, i % 2 ? 11 : 6);
  }
  disc(p, 0, 0, 14, '#402209');
  disc(p, 0, 0, 12.5, metal);
  disc(p, 0, 0, 10.5, '#0a1a17');
  disc(
    p,
    0,
    0,
    9.4,
    stops(p.createRadialGradient(1, 5, 0, 0, 1, 10), [
      [0, '#8cffe4'],
      [0.26, '#32b4a4'],
      [0.68, '#0e5b58'],
      [1, '#001715'],
    ]),
  );
  disc(p, -3.8, -4, 2.2, '#efffffdc');
  disc(p, 0, -6, 1, '#ffffffab');
  p.restore();
}
