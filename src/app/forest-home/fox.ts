import { FoxPose } from './fox-trail';

const shapes = new Map<string, Path2D>();

function shape(d: string): Path2D {
  let path = shapes.get(d);
  if (!path) {
    path = new Path2D(d);
    shapes.set(d, path);
  }
  return path;
}

function paint(ctx: CanvasRenderingContext2D, color: string | CanvasGradient, d: string): void {
  ctx.fillStyle = color;
  ctx.fill(shape(d));
}

function limb(
  ctx: CanvasRenderingContext2D,
  hipX: number,
  hind: boolean,
  far: boolean,
  pose: FoxPose,
  phase: number,
  raisedPaw: number,
): void {
  const swing = Math.sin(phase);
  const reach = swing * 9 * pose.run + (hind ? -13 : 13) * pose.leap;
  const lift = Math.max(0, Math.cos(phase)) * 6 * pose.run + (hind ? 10 : 8) * pose.leap;
  const foot = hipX + (hind ? -3 : 1) + reach + (far ? -4 : 0);
  const sole = -lift - raisedPaw - (far ? 1.25 : 0);
  const knee = hipX + (hind ? 5.5 : -1.9) + reach * 0.27;
  const ankle = foot + (hind ? -2.2 : -0.5) - reach * 0.16;
  const kneeY = -14 - lift * 0.37;
  const ankleY = sole - 6.3;
  const coat = ctx.createLinearGradient(0, -24, 0, sole);
  coat.addColorStop(0, far ? '#894729' : '#c76936');
  coat.addColorStop(0.44, far ? '#76422e' : '#a3542c');
  coat.addColorStop(0.72, far ? '#433a32' : '#5d4132');
  coat.addColorStop(1, far ? '#2e3230' : '#393532');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(hipX - 4.3, -25);
  ctx.quadraticCurveTo(hipX - 4.5, -19, knee - 2.7, kneeY);
  ctx.lineTo(ankle - 1.45, ankleY);
  ctx.lineTo(foot - 1.4, sole - 0.8);
  ctx.quadraticCurveTo(foot - 0.6, sole + 0.2, foot + 3.7, sole - 0.15);
  ctx.quadraticCurveTo(foot + 5.2, sole - 1.1, foot + 2, sole - 2.2);
  ctx.lineTo(foot + 1.3, sole - 3);
  ctx.lineTo(ankle + 1.2, ankleY);
  ctx.lineTo(knee + 2.6, kneeY + 0.1);
  ctx.quadraticCurveTo(hipX + 4.5, -19.5, hipX + 4.8, -24);
  ctx.closePath();
  ctx.fill();
}

/** Articulated profile drawn with the same warm light and cut brush shapes as the banks. */
export function drawFox(ctx: CanvasRenderingContext2D, pose: FoxPose, time: number): void {
  const busy = Math.min(1, pose.run + pose.leap);
  const cycle = pose.idle % 12.8;
  const sniff = cycle > 3.2 && cycle < 6.4 ? Math.sin(((cycle - 3.2) / 3.2) * Math.PI) ** 2 : 0;
  const listening = cycle > 8 && cycle < 10 ? Math.sin(((cycle - 8) / 2) * Math.PI) ** 2 : 0;
  ctx.save();
  ctx.scale(pose.facing, 1);
  ctx.translate(0, -Math.abs(Math.cos(pose.stride)) * pose.run * 1.7);
  ctx.rotate(pose.leap * 0.105 * Math.sin(pose.stride - 1.1));
  limb(ctx, -17.8, true, true, pose, pose.stride + Math.PI, 0);
  limb(ctx, 12.6, false, true, pose, pose.stride + 0.35, 0);

  ctx.save();
  ctx.translate(-21, -25.5 + 0.55 * Math.sin(time * 1.7));
  ctx.rotate(
    -0.1 + Math.sin(time * 1.52) * 0.048 + listening * 0.16 + busy * (0.15 + Math.sin(pose.stride) * 0.16),
  );
  const tail =
    'M3 -4 C-7 -8 -11 -3 -19 -.8 C-29 3 -40 3 -51 -4 L-49 2 -52 0 C-46 10 -39 16 -29 17 L-31 15 C-21 18 -12 14 -6 8 L-7 11 Q1 8 5 1Z';
  const brush = ctx.createLinearGradient(-20, -4, -16, 17);
  brush.addColorStop(0, '#dc8441');
  brush.addColorStop(0.52, '#bc6335');
  brush.addColorStop(1, '#885035');
  paint(ctx, brush, tail);
  ctx.clip(shape(tail));
  paint(ctx, '#ebd5ac', 'M-57 -13 L-29 -3 -35 2 -29 3 -36 5 -32 7 -37 10 -33 10 -36 14 -32 14 -34 20 H-58Z');
  paint(ctx, '#f7e7bd', 'M-55 -7 Q-44 1 -34 1 L-40 3 -34 4 -42 5 -38 7 Q-47 5 -54 0Z');
  paint(ctx, '#a98160', 'M-51 4 Q-46 10 -35 12 L-40 12 -31 15 -39 15Z');
  paint(ctx, '#ec9d56', 'M-27 2 Q-19 2 -12 -2 L-18 3 -13 1 Q-19 7 -30 6 L-24 4Z');
  paint(ctx, '#a75a33', 'M-28 13 Q-16 12 -9 5 L-13 12 -10 10 Q-17 17 -30 16Z');
  ctx.restore();

  limb(ctx, -17, true, false, pose, pose.stride + 0.19, 0);
  limb(ctx, 15.2, false, false, pose, pose.stride + Math.PI + 0.38, sniff * 2.4);
  ctx.save();
  ctx.translate(0, Math.sin(time * 1.8) * 0.39 * (1 - busy));
  const back = ctx.createLinearGradient(-2, -35, 0, -13);
  back.addColorStop(0, '#ee9e55');
  back.addColorStop(0.23, '#d9793d');
  back.addColorStop(0.73, '#c36335');
  back.addColorStop(1, '#9c5737');
  paint(
    ctx,
    back,
    'M-26 -23 C-25 -29 -22 -33 -14 -34 Q-4 -35 3 -33 Q12 -32 17 -39 L25 -36 Q25 -26 20 -20 L21 -17 18 -19 Q17 -14 13 -13 L12 -16 10 -14 8 -17 Q-2 -15 -10 -18 L-9 -16 -14 -19 Q-19 -16 -22 -15 L-21 -19 -25 -17Z',
  );
  paint(ctx, '#e99b53', 'M-23 -29 Q-18 -36 -5 -34 Q2 -34 7 -33 Q-2 -31 -8 -32 L-5 -31 Q-14 -32 -23 -27Z');
  paint(ctx, '#a95432', 'M-22 -19 Q-18 -25 -12 -27 Q-15 -23 -13 -21 L-16 -22 -15 -18 -19 -19 -22 -15Z');
  paint(ctx, '#dfa16b', 'M-8 -19 Q3 -18 11 -22 L10 -18 14 -20 12 -16 8 -17 Q2 -15 -8 -19Z');
  paint(ctx, '#e5914b', 'M-3 -29 L5 -31 2 -29 7 -29 3 -27Z');
  paint(ctx, '#bb6034', 'M-5 -26 L2 -28 0 -26 4 -27 0 -24Z');
  paint(ctx, '#f0b371', 'M-17 -31 L-10 -33 -12 -31 -8 -32 -12 -30Z');

  ctx.translate(19, -34);
  ctx.rotate(
    0.3 * sniff +
      0.042 * Math.sin(time * 8.3) * sniff -
      0.11 * listening +
      pose.run * Math.cos(pose.stride) * 0.045,
  );
  paint(ctx, '#a65330', 'M-5 -6 Q-8 -14 -6 -23 Q0 -21 4 -12 L6 -6Z');
  paint(ctx, '#493c33', 'M-6 -23 Q-3 -22 0 -18 L-5 -18Z');
  paint(ctx, '#cf8459', 'M-5 -18 Q-2 -18 1 -13 L-4 -12Z');
  const ruff = ctx.createLinearGradient(-8, -7, 5, 15);
  ruff.addColorStop(0, '#c56a38');
  ruff.addColorStop(0.55, '#e48c48');
  ruff.addColorStop(1, '#b86639');
  paint(ctx, ruff, 'M-1 -12 Q-8 -9 -11 -2 L-8 -3 -13 4 -9 3 -12 9 -7 7 -8 12 -4 10 -3 16 1 11 3 14 Q9 8 10 0Z');
  paint(ctx, '#eed1a1', 'M-3 -1 Q4 0 12 -4 L16 0 10 5 11 4 6 10 5 8 1 14 1 10 -3 15 -2 9 -6 10 -4 5 -7 6Z');
  paint(ctx, '#f8e4b8', 'M0 2 L11 -1 9 3 5 4 1 9 2 5 -2 7Z');
  paint(
    ctx,
    '#ce713b',
    'M-7 -6 Q-4 -14 4 -16 Q10 -17 15 -12 L19 -7 27 -4 26 -1 16 2 8 4 3 2 -3 4 -1 1 -7 2 -5 -1 -9 0Z',
  );
  paint(ctx, '#e99a53', 'M-6 -8 Q0 -16 7 -15 L12 -13 8 -13 14 -11 10 -10 Q4 -12 -1 -7 L2 -10Z');
  paint(ctx, '#f4d8a6', 'M-4 0 Q1 -1 4 -5 Q8 -1 13 -3 L18 -4 26 -3 25 -.5 16 2 9 4 4 3 -1 6 0 3 -5 4Z');
  paint(ctx, '#f9e4b9', 'M10 0 Q18 -1 25 -3 L23 -.5 14 2 8 3Z');
  paint(ctx, '#624634', 'M18 .2 L26 -2 24 -.2 18 1Z');
  paint(ctx, '#303333', 'M23.8 -5 Q26 -5.4 28 -4.3 L27 -2.3 25.4 -1.8 23.5 -3.8Z');
  paint(ctx, '#f5c78a', 'M24.7 -4.8 L27 -4.5 25 -4.1Z');
  ctx.save();
  const earBeat = Math.max(0, Math.cos(time * 1.24 - 1.3)) ** 25;
  ctx.translate(3.5, -11);
  ctx.rotate(-0.22 * earBeat + listening * 0.14);
  paint(ctx, '#d57b40', 'M-5 2 Q-5 -5 -.5 -15.8 Q3 -14 6.1 -1 L4.2 2Z');
  paint(ctx, '#4b3c36', 'M-.5 -15.8 Q2 -14.3 3.6 -9 L.7 -10.5 -2.7 -10Z');
  paint(ctx, '#995f4d', 'M-2.8 -1.4 L-.2 -10.7 Q2.2 -7.8 3.7 -.4Z');
  paint(ctx, '#dc9466', 'M-2.8 -.8 L-.3 -7.7 .7 -2.3 2 -.2Z');
  paint(ctx, '#f4b773', 'M-4 1 Q-4 -6 -.5 -12 L-2.4 -.4Z');
  ctx.restore();
  const blink = time % 5.3 > 5.12;
  paint(ctx, '#694932', 'M8 -9.4 Q10 -10.9 13.7 -9 L11.2 -9.2Z');
  paint(
    ctx,
    '#322e2b',
    blink ? 'M9 -7.7 Q11 -6.8 13.4 -8 L12 -7.1 10 -7Z' : 'M8.9 -7.9 Q11.2 -9.2 13.4 -7.7 Q11.5 -5.7 9.7 -6.9Z',
  );
  if (!blink) paint(ctx, '#ffdaa0', 'M11.5 -8.2 l.9 .15 -.4 .65 -.6 -.2Z');
  paint(ctx, '#b36e47', 'M14 -4 l.8 -.2 .1 .6 -.6 .1Z M16 -3.7 l.65 .05 -.1 .45 -.55 .05Z');
  ctx.restore();
  ctx.restore();
}
