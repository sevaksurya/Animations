import { anatomy, type Part } from './anatomy';
import type { Butterfly } from './flight';
import { wingPose } from './motion';

export function drawButterfly(
  c: CanvasRenderingContext2D,
  atlas: HTMLImageElement,
  b: Butterfly,
  time: number,
) {
  const rig = anatomy[b.species];
  const pose = wingPose(b, time);
  const roll = -pose.bank;
  const scale = (b.span * (1 + 0.13 * b.depth)) / rig.span;
  const sinPitch = Math.sin(pose.pitch),
    cosPitch = Math.cos(pose.pitch);
  const cosRoll = Math.cos(roll),
    sinRoll = Math.sin(roll);
  c.save();
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  c.imageSmoothingQuality = 'high';
  c.translate(b.x, b.y + pose.bob);
  c.rotate(b.angle + pose.yaw);
  c.scale(scale, scale);

  const drawPart = (part: Part, angle = roll, sweep = 0, flex = 0) => {
    const [, , w, h] = part.source;
    const [px, py] = part.pivot;
    const dx = px - rig.anchor[0],
      dy = py - rig.anchor[1];
    const x = part.destination[0] - px,
      y = part.destination[1] - py;
    const cosine = Math.cos(angle),
      sine = Math.sin(angle);
    const cosS = Math.cos(sweep),
      sinS = Math.sin(sweep);
    // Project the local axes of the wing and its surface normal after
    // sweep, elevation, bank and pitch. The thorax carries the pivot.
    const ux = cosine * cosS,
      uy = cosPitch * sinS - sinPitch * sine * cosS;
    const vx = -cosine * sinS,
      vy = cosPitch * cosS + sinPitch * sine * sinS;
    const nx = -sine,
      ny = -sinPitch * cosine;
    const hingeX = cosRoll * dx,
      hingeY = cosPitch * dy - sinPitch * sinRoll * dx;

    function panel(left: number, right: number, axisX: number, axisY: number, offset: number) {
      const reverse = axisX * vy - axisY * vx < 0;
      const [sx, sy] = reverse && part.reverse ? part.reverse : part.source;
      c.save();
      c.transform(axisX, axisY, vx, vy, hingeX + offset * (ux - axisX), hingeY + offset * (uy - axisY));
      c.drawImage(atlas, sx + left, sy, right - left, h, x + left * 4, y, (right - left) * 4, h * 4);
      c.restore();
    }

    if (!flex) {
      panel(0, w, ux, uy, 0);
      return;
    }
    // The outer 43% bends around a second hinge. Slight overlap keeps
    // bilinear sampling continuous along that seam.
    const leftWing = dx < 0;
    const split = w * (leftWing ? 0.43 : 0.57);
    const bend = x + split * 4;
    const fx = ux * Math.cos(flex) + nx * Math.sin(flex);
    const fy = uy * Math.cos(flex) + ny * Math.sin(flex);
    panel(leftWing ? split - 0.9 : 0, leftWing ? w : split + 0.9, ux, uy, 0);
    panel(leftWing ? 0 : split - 0.9, leftWing ? split + 0.9 : w, fx, fy, bend);
  };
  drawPart(rig.legs);
  for (const near of [false, true]) {
    if (near) {
      const twitch = 0.05 * Math.sin(time * 5 + b.phase);
      drawPart(rig.antennae[0], roll, twitch);
      drawPart(rig.antennae[1], roll, -twitch);
      drawPart(rig.body);
    }
    for (let i = 0; i < 2; i++) {
      const side = i === 0 ? -1 : 1;
      const front = roll + side * pose.fore - pose.outer;
      const back = roll + side * pose.hind;
      // A folded wing facing the camera passes over the body, revealing
      // its underside. A wing below the body stays behind it.
      const above = Math.cos(front) < 0 && pose.fore > 0;
      if (above !== near) continue;
      const hind = () => drawPart(rig.hindwings[i], back, side * pose.hindSweep, side * pose.hindFlex);
      if (!near) hind();
      drawPart(rig.forewings[i], front, side * pose.sweep, side * pose.flex);
      if (near) hind();
    }
  }
  c.restore();
}
