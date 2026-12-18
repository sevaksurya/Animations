import { diamond, Pen, pitch, radius, randomStream, stops, surface } from './art';

const tile = 144;
const twoR = 2 * radius;
const rand = randomStream(0xcee);
const grid = Float32Array.from({ length: 256 * 256 }, () => rand() - 0.5);

function noise(x: number, y: number) {
  const a = Math.floor(x);
  const b = Math.floor(y);
  const tx = (x - a) ** 2 * (3 - 2 * (x - a));
  const ty = (y - b) ** 2 * (3 - 2 * (y - b));
  const row = (j: number) => {
    const offset = (j & 255) << 8;
    return (1 - tx) * grid[offset + (a & 255)] + tx * grid[offset + ((a + 1) & 255)];
  };
  return (1 - ty) * row(b) + ty * row(b + 1);
}

// White stone with warped veins at several scales, baked once for all five wheels.
function stone() {
  const p = surface(pitch, (tile / 2) * 26);
  const image = p.createImageData(p.canvas.width, p.canvas.height);
  const random = randomStream(98);
  for (let i = 0; i < image.data.length; i += 4) {
    const x = ((i / 4) % pitch) / 36;
    const y = Math.floor(i / 4 / pitch) / 36;
    const cloud = noise(x, y);
    const fine = noise(x * 6, y * 6) + 0.4 * noise(x * 16, y * 16);
    const vein = Math.abs(noise(x * 0.48, y * 0.45 + x * 0.3) + 0.26 * cloud + 0.11 * fine);
    const grain = 13 * (random() - 0.5) + 17 * cloud + 12 * fine;
    const tone = grain - 31 / (1 + (vein * 62) ** 2) - 12 / (1 + (vein * 10) ** 2);
    image.data[i] = 248 + tone;
    image.data[i + 1] = 236 + tone;
    image.data[i + 2] = 212 + tone * 0.86;
    image.data[i + 3] = 255;
  }
  p.putImageData(image, 0, 0);
  return p.canvas;
}

export function alphabet() {
  const p = surface(pitch * 2, tile * 26);
  p.scale(2, 2);
  p.drawImage(stone(), 0, 0);
  p.textAlign = 'center';
  p.font = 'bold 57px "Times New Roman", serif';
  const ink = stops(p.createLinearGradient(40, 0, 80, 0), [
    [0, '#271d14'],
    [0.4, '#382d21'],
    [1, '#211712'],
  ]);
  for (let i = 0; i < 26; i++) {
    const y = ((i + 0.5) * tile) / 2;
    const letter = String.fromCharCode(65 + i);
    p.fillStyle = '#ffffeee0';
    p.fillText(letter, pitch / 2, y + 21);
    p.fillStyle = '#9c8365';
    p.fillText(letter, pitch / 2, y + 18.6);
    p.fillStyle = ink;
    p.fillText(letter, pitch / 2, y + 19.7);
    for (const sign of [-1, 1]) {
      const edge = y + (sign * tile) / 4;
      p.fillStyle = '#65472e88';
      p.fillRect(10, edge - 0.5, 108, 1);
      p.fillStyle = '#fffdf59c';
      p.fillRect(11, edge + 0.5, 106, 1);
      p.fillStyle = '#84623a';
      diamond(p, 64, edge, 5.5, 3);
    }
  }
  return p.canvas;
}

export function lighting(p: Pen, x: number) {
  p.save();
  p.translate(x, -radius);
  p.fillStyle = stops(p.createLinearGradient(0, 0, 0, twoR), [
    [0, '#110d0ada'],
    [0.016, '#422913ac'],
    [0.065, '#4d31189e'],
    [0.17, '#6d4e2d61'],
    [0.245, '#fffbe84d'],
    [0.34, '#c5975722'],
    [0.4, '#ffffe200'],
    [0.57, '#ffc1600d'],
    [0.655, '#532e0c46'],
    [0.81, '#29190794'],
    [0.92, '#180f08d6'],
    [0.974, '#362610b6'],
    [1, '#100705e8'],
  ]);
  p.fillRect(-pitch / 2, 0, pitch, twoR);
  p.fillStyle = stops(p.createLinearGradient(-pitch / 2, 0, pitch / 2, 0), [
    [0, '#150800'],
    [0.054, '#220f01cd'],
    [0.071, '#51311480'],
    [0.09, '#ffeeb559'],
    [0.155, '#ac79412b'],
    [0.36, '#fffedc00'],
    [0.72, '#96551b03'],
    [0.9, '#73421430'],
    [0.938, '#2a0c029c'],
    [1, '#160900'],
  ]);
  p.fillRect(-pitch / 2, 0, pitch, twoR);
  p.restore();
}

// Project each letter from its angular position on the cylinder. The camera is
// 1.64 radii from the axis. The far side disappears at the two tangents.
const distance = 1.64;
const step = Math.PI / 13;
const limit = Math.acos(1 / distance);
function screenY(turn: number) {
  const angle = Math.max(-limit, Math.min(limit, turn * step));
  const y = (Math.sqrt(distance ** 2 - 1) * Math.sin(angle)) / (distance - Math.cos(angle));
  return Math.round(twoR * (y + 1));
}

export function spin(p: Pen, strip: HTMLCanvasElement, position: number) {
  // Integer boundaries on a double-resolution surface prevent hairline seams.
  const bands = 8;
  const first = Math.floor(position) - 4;
  let top = 0;
  for (let i = first; i <= first + 9; i++) {
    const row = ((i % 26) + 26) % 26;
    for (let n = 0; n < bands; n++) {
      const bottom = screenY(i - position - 0.5 + (n + 1) / bands);
      if (bottom > top) {
        p.drawImage(
          strip,
          0,
          (row + n / bands) * tile,
          pitch * 2,
          tile / bands,
          0,
          top,
          pitch * 2,
          bottom - top,
        );
      }
      top = bottom;
    }
  }
}
