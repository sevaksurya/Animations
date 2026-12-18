import { Pen, pitch, radius, ringCenter, shoulder, stops, surface } from './art';
import { turnBrass } from './brass';
import { alphabet, lighting, spin } from './marble';
import { drawScroll } from './scroll';

const seam = 1000 - shoulder;
const travel = 510;

// Cache the hand-worked metal and the recessed compartment separately from the
// spinning wheels. Only wheels whose angular position changes need reprojecting.
export class Cylinder {
  private readonly letters = alphabet();
  private readonly rings = Array.from({ length: 5 }, () => surface(2 * pitch, 4 * radius));
  private readonly last: number[] = [];
  private readonly frame = surface(2 * (seam + 10), 680);
  private readonly end = turnBrass(true);
  private readonly drawer = surface(2 * travel, 560);

  constructor() {
    const p = this.frame;
    p.scale(2, 2);
    p.translate(0, 170);
    const spacer = turnBrass(false);
    for (let i = 0; i < 5; i++) lighting(p, ringCenter(i));
    for (let i = 0; i < 5; i++) {
      p.drawImage(spacer, shoulder + (1 + i) * pitch - 7, -170, 14, 340);
    }
    p.drawImage(this.end, 0, -170, 206, 340);
    const tray = this.drawer;
    tray.scale(2, 2);
    tray.translate(0, 140);
    drawScroll(tray);
  }

  draw(p: Pen, positions: readonly number[], opening: number) {
    const gap = travel * opening;
    const width = 1000 + gap;
    p.save();
    p.translate(p.canvas.width / 2, p.canvas.height / 2);
    const scale = p.canvas.width / width;
    p.scale(scale, scale);
    p.translate(-width / 2, 0);
    if (gap > 0) {
      p.save();
      p.beginPath();
      p.rect(seam, -140, gap, 280);
      p.clip();
      p.drawImage(this.drawer.canvas, seam + gap - travel, -140, travel, 280);
      p.globalCompositeOperation = 'source-atop';
      p.fillStyle = stops(p.createLinearGradient(seam, 0, seam + 68, 0), [
        [0, '#110800e6'],
        [1, '#11080000'],
      ]);
      p.fillRect(seam, -100, 68, 200);
      p.restore();
    }
    for (let i = 0; i < 5; i++) {
      if (this.last[i] !== positions[i]) {
        spin(this.rings[i], this.letters, positions[i]);
        this.last[i] = positions[i];
      }
      p.drawImage(this.rings[i].canvas, shoulder + i * pitch - 0.5, -radius, pitch + 1, 2 * radius);
    }
    p.drawImage(this.frame.canvas, 0, -170, seam + 10, 340);
    p.translate(width, 0);
    p.scale(-1, 1);
    p.drawImage(this.end, 0, -170, 206, 340);
    p.restore();
  }
}
