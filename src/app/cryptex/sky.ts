import { diamond, disc, Pen, randomStream, surface } from './art';

const tau = 2 * Math.PI;

// Clouds and fine grain share one seamless noise tile at different scales.
function patina(p: Pen, width: number, height: number) {
  const random = randomStream(349);
  const tile = surface(256, 256);
  const image = tile.createImageData(256, 256);
  for (let i = 0; i < image.data.length; i += 4) {
    image.data[i] = image.data[i + 1] = image.data[i + 2] = random() * 255;
    image.data[i + 3] = 255;
  }
  tile.putImageData(image, 0, 0);
  p.save();
  p.globalCompositeOperation = 'overlay';
  for (const size of [128, 64, 32, 16, 8, 4, 2, 1]) {
    p.save();
    p.scale(size, size);
    p.fillStyle = p.createPattern(tile.canvas, 'repeat')!;
    p.globalAlpha = size > 10 ? 0.105 : size === 1 ? 0.11 : 0.045;
    p.fillRect(0, 0, width / size, height / size);
    p.restore();
  }
  p.restore();
}

function astrolabe(p: Pen) {
  const gold = '#e4b770';
  const circle = (r: number, alpha: number, weight = 0.8, x = 0, y = 0) => {
    p.beginPath();
    p.arc(x, y, r, 0, tau);
    p.lineWidth = weight;
    p.globalAlpha = alpha;
    p.stroke();
  };
  p.strokeStyle = p.fillStyle = gold;
  circle(577, 0.16);
  circle(550, 0.26);
  circle(544, 0.13);
  circle(522, 0.26);
  circle(478, 0.26);
  circle(472, 0.15);
  circle(409, 0.15);
  circle(405, 0.12);
  circle(301, 0.13);
  p.setLineDash([1.3, 4]);
  circle(570, 0.29);
  circle(438, 0.21);
  p.setLineDash([]);
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  p.font = '17px Georgia, serif';
  const numerals = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
  for (let i = 0; i < 360; i++) {
    p.globalAlpha = i % 5 ? 0.27 : 0.42;
    p.fillRect(-0.55, -544, 1.1, i % 5 ? 6 : 17);
    if (i % 15 === 0) {
      p.globalAlpha = 0.4;
      if (i % 30 === 0) {
        p.fillText(numerals[i / 30], 0, -499);
        p.globalAlpha = 0.22;
        diamond(p, 0, -566, 3, 14);
        circle(7, 0.27, 1, 0, -565);
        circle(243, 0.086, 0.9, 0, -229);
        p.globalAlpha = 0.1;
        p.fillRect(-0.45, -472, 0.9, 260);
      } else {
        diamond(p, 0, -500, 3.2, 6);
        circle(3, 0.47, 1, 0, -472);
      }
      for (const sign of [-1, 1]) {
        for (let j = 1; j < 7; j++) {
          p.globalAlpha = 0.37;
          disc(p, j * 8.5 * sign, -500 + j * j * 0.074, 0.85, gold);
        }
      }
    }
    p.rotate(tau / 360);
  }
}

export function paintSky(canvas: HTMLCanvasElement) {
  const density = Math.min(2, devicePixelRatio, 2400 / Math.max(1, canvas.clientWidth));
  const w = (canvas.width = Math.ceil(canvas.clientWidth * density));
  const h = (canvas.height = Math.ceil(canvas.clientHeight * density));
  if (!w || !h) return;
  const p = canvas.getContext('2d')!;
  p.save();
  p.scale(w, h);
  const light = p.createRadialGradient(0.5, 0.47, 0, 0.5, 0.48, 0.68);
  light.addColorStop(0, '#21494b');
  light.addColorStop(0.39, '#103034');
  light.addColorStop(0.72, '#07191f');
  light.addColorStop(1, '#02090e');
  p.fillStyle = light;
  p.fillRect(0, 0, 1, 1);
  p.restore();
  patina(p, w, h);
  p.save();
  p.translate(w / 2, h * 0.49);
  const scale = Math.min(Math.max(0.7 * h, 0.83 * w), h * 1.3) / 1160;
  p.scale(scale, scale);
  astrolabe(p);
  p.restore();
  const random = randomStream(37);
  for (let i = 0; i < (w * h) / (840 * density ** 2); i++) {
    p.globalAlpha = random() * 0.45;
    disc(p, random() * w, random() * h, (0.25 + 0.9 * random() ** 4) * density, '#f8cf87');
  }
  p.globalAlpha = 1;
}

export function dust(p: Pen, time: number) {
  const { width: w, height: h } = p.canvas;
  const random = randomStream(435);
  p.clearRect(0, 0, w, h);
  for (let i = 0; i < Math.min(145, (w * h) / 6500); i++) {
    const t = time * (0.22 + random() * 0.33);
    const x = w * random() + 16 * Math.sin(t + i);
    const y = (h + 60) * (1 - ((random() + time * 0.013) % 1)) - 30;
    const radius = 0.45 + 1.4 * random() ** 3;
    p.globalAlpha = 0.47 + Math.sin(t * 2 + i) * 0.42;
    if (radius > 1.1) {
      const glow = p.createRadialGradient(x, y, 0, x, y, radius * 6);
      glow.addColorStop(0, '#ffb448a0');
      glow.addColorStop(1, '#ffb44800');
      disc(p, x, y, radius * 6, glow);
    }
    disc(p, x, y, radius, '#ffdc91');
  }
  p.globalAlpha = 1;
}
