type Context = CanvasRenderingContext2D;
type Meadow = { width: number; height: number; time: number; scale: number };

// A broad gust travels across the meadow. The smaller fluctuations keep
// neighbouring stems in the same breeze without moving in lockstep.
function wind(x: number, t: number) {
  return (
    0.72 * Math.sin(t * 1.45 - 8 * x) + 0.32 * Math.sin(t * 2.24 - 19 * x) + 0.15 * Math.sin(t * 3.4 + 47 * x)
  );
}

// Normalized centres and flower radii for the landscape and portrait paintings.
// The first two blooms are also the butterflies' landing sites.
const wide = [
  [0.092, 0.835, 58],
  [0.89, 0.805, 42],
  [0.175, 0.744, 16],
  [0.797, 0.722, 15],
  [0.065, 0.738, 21],
  [0.817, 0.832, 13],
  [0.248, 0.775, 16],
  [0.688, 0.855, 14],
  [0.316, 0.816, 11],
  [0.412, 0.86, 12],
  [0.564, 0.848, 9],
  [0.967, 0.698, 19],
];
const tall = [
  [0.127, 0.914, 31],
  [0.85, 0.896, 28],
  [0.225, 0.847, 13],
  [0.743, 0.804, 12],
  [0.062, 0.737, 16],
  [0.637, 0.902, 10],
  [0.37, 0.869, 9],
  [0.931, 0.799, 13],
];

export function bloom({ width, height, time, scale }: Meadow, i: number) {
  const [u, v, r] = (height >= width ? tall : wide)[i];
  const radius = Math.min(scale * r, width * 0.065);
  const gust = wind(u, time - 0.13 * Math.cos(i * 5));
  const bend = gust * (i < 2 ? 0.034 : 0.065) * (1 - v) * height;
  return {
    x: u * width + bend,
    y: v * height + (0.55 * bend * bend) / ((1 - v) * height),
    angle: Math.sin(i * 2.44 - 0.65) * 0.42 + gust * 0.1,
    root: u * width + Math.cos(i * 2.63) * scale * 34,
    radius,
  };
}

// Paint the petals once, including their fine veins and the gold stamens.
function blossom(hue: number, index: number) {
  const image = document.createElement('canvas');
  image.width = image.height = 192;
  const c = image.getContext('2d')!;
  c.translate(96, 96);
  const petals = 6 - (index % 2);
  for (let i = 0; i < petals; i++) {
    c.save();
    c.rotate((i * Math.PI * 2) / petals + 0.1 * Math.cos(i * 9));
    c.scale(0.97 + 0.11 * Math.sin(i * 7), 0.94 + 0.09 * Math.cos(i * 5));
    const color = c.createLinearGradient(0, 0, 5, -88);
    color.addColorStop(0, '#302354');
    color.addColorStop(0.32, `hsl(${hue - 9},41%,41%)`);
    color.addColorStop(0.85, `hsl(${hue},45%,${51 + 5 * Math.cos(i * 7)}%)`);
    color.addColorStop(1, `hsl(${hue + 6},50%,62%)`);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 5);
    c.bezierCurveTo(-15, -10, -57, -74, -16, -87);
    c.quadraticCurveTo(-6, -91, 0, -85);
    c.bezierCurveTo(33, -93, 46, -44, 0, 5);
    c.fill();
    c.clip();
    for (let j = -12; j <= 12; j++) {
      c.strokeStyle = j % 3 ? '#dad8ff16' : '#37216932';
      c.lineWidth = 1.8 + 1.45 * Math.sin(j * 5 + i);
      c.beginPath();
      c.moveTo(j * 0.5, -19 + 11 * Math.sin(j * 2));
      c.quadraticCurveTo(j * 2.5, -53, j * 2.15 + 4, -76 + 11 * Math.cos(j * 9 + i));
      c.stroke();
    }
    c.restore();
  }
  for (let j = 0; j < 9; j++) {
    const x = Math.sin(j * 2.4) * 15 + 4,
      y = -17 - Math.cos(j * 3.7) * 10;
    c.beginPath();
    c.moveTo(0, 3);
    c.quadraticCurveTo(0, y * 0.68, x, y);
    c.strokeStyle = '#e0b086aa';
    c.lineWidth = 2.3;
    c.stroke();
    c.beginPath();
    c.ellipse(x, y, 2.2, 4, j, 0, Math.PI * 2);
    c.fillStyle = j % 3 ? '#daa98c' : '#ecce94';
    c.fill();
  }
  return image;
}

export class Breeze {
  private readonly flowers = [256, 243, 270, 284, 231].map(blossom);

  draw(c: Context, meadow: Meadow) {
    const { width, height, time, scale } = meadow;
    c.save();
    // Blades fan out from irregular clumps, sharing the same passing gust.
    const count = Math.min(54, Math.round(width / (28 * scale)));
    const blades = ['#305674', '#1b3f63', '#23456d', '#132c53', '#0e2443', '#152b52'];
    for (const [layer, color] of blades.entries()) {
      c.beginPath();
      for (let i = 0; i <= count; i++) {
        const u = (i + 0.39 * Math.sin(i * 23)) / count;
        const seed = i * 17 + layer * 71;
        const length = height * (0.115 + 0.13 * (2 * u - 1) ** 4) * (0.32 + 0.68 * Math.sin(seed) ** 2);
        const x = width * u + scale * 5 * Math.sin(seed * 3);
        const lean = length * (0.58 * Math.cos(seed * 5) + 0.11 * wind(u, time + layer * 0.045));
        const mid = x + lean * 0.18;
        const rise = height - length * (0.67 + 0.34 * Math.cos(seed * 2));
        const thickness = scale * (1.8 + 1.2 * Math.sin(seed * 7));
        c.moveTo(x - thickness, height + 1);
        c.quadraticCurveTo(mid - thickness, rise, x + lean, height - length);
        c.quadraticCurveTo(mid + thickness, rise, x + thickness, height + 1);
      }
      const shade = c.createLinearGradient(0, height, 0, height * 0.85);
      shade.addColorStop(0, '#071231');
      shade.addColorStop(1, color);
      c.fillStyle = shade;
      c.globalAlpha = 0.78;
      c.fill();
    }
    c.imageSmoothingQuality = 'high';
    const plants = height >= width ? tall : wide;
    for (let i = plants.length - 1; i >= 0; i--) {
      const { x, y, root, angle, radius } = bloom(meadow, i);
      const mid = root + (x - root) * 0.2;
      const base = height + 4;
      c.beginPath();
      c.moveTo(root, base);
      c.quadraticCurveTo(mid, base - (base - y) * 0.72, x, y);
      c.lineWidth = scale * (i < 2 ? 3 : 1.6);
      c.strokeStyle = '#3b6382';
      c.globalAlpha = 0.68;
      c.stroke();
      // Attach the leaves to points along the curved stem.
      for (const t of [0.48, 0.71]) {
        const stemX = root + (x - root) * t * (0.4 + 0.6 * t);
        const stemY = base + (y - base) * t * (1.44 - 0.44 * t);
        const size = Math.min(24 * scale, (base - y) * 0.14);
        const dx = size * (t < 0.5 ? 1 : -1) * (i % 2 ? 1 : -1);
        c.beginPath();
        c.moveTo(stemX, stemY);
        c.quadraticCurveTo(stemX + dx * 0.19, stemY - size, stemX + dx, stemY - size);
        c.quadraticCurveTo(stemX + dx * 0.6, stemY - size * 0.25, stemX, stemY);
        c.fillStyle = '#355d72';
        c.fill();
      }
      c.save();
      c.translate(x, y);
      c.rotate(angle);
      c.scale(1, 0.74 + 0.09 * Math.sin(i * 9 + angle));
      c.globalAlpha = 0.95;
      c.drawImage(this.flowers[i % this.flowers.length], -radius, -radius, radius * 2, radius * 2);
      c.restore();
    }
    c.restore();
  }
}
