import { clamp, glow, oval } from './drawing';

/** Time and idle duration are in seconds. Stride and pitch are in radians. */
export interface FoxPose {
  facing: 1 | -1;
  time: number;
  stride: number;
  run: number;
  jump: number;
  pitch: number;
  idle: number;
  night: number;
}

type Context = CanvasRenderingContext2D;

// Limb poses are relative to the shoulder or hip in X and the ground in Y.
// The last value rolls the paw off its toes as the leg lifts.
type Leg = [
  kneeX: number,
  kneeY: number,
  jointX: number,
  jointY: number,
  ankleX: number,
  ankleY: number,
  roll: number,
];
type LegIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;
type Gait = [Leg, Leg, Leg, Leg, Leg, Leg, Leg, Leg];

const front: Gait = [
  [8, -38, 32, -28, 42, -20, 0.14],
  [5, -33, 19, -12, 24, -3, 0],
  [-9, -32, -5, -12, -6, -3, 0],
  [-18, -37, -23, -18, -28, -10, 1.08],
  [-15, -32, 1, -19, -9, -16, 1.97],
  [-10, -32, 12, -21, 5, -14, 1.65],
  [-4, -33, 18, -23, 16, -12, 1.2],
  [3, -38, 26, -33, 33, -27, 0.72],
];
const hind: Gait = [
  [-9, -36, -33, -26, -46, -17, 1.4],
  [-2, -32, -24, -23, -31, -13, 1.49],
  [12, -31, -7, -23, -8, -11, 1.1],
  [20, -35, 4, -27, 14, -13, 0.64],
  [24, -35, 16, -25, 31, -10, 0],
  [19, -30, 13, -19, 22, -3, 0],
  [6, -31, -12, -19, -8, -3, 0.05],
  [-2, -34, -23, -22, -35, -9, 0.9],
];

// Cache only the fixed silhouettes, lazily so importing the component also works on the server.
const shapes = new Map<string, Path2D>();

function shape(ctx: Context, fill: string, path: string) {
  let outline = shapes.get(path);
  if (!outline) {
    outline = new Path2D(path);
    shapes.set(path, outline);
  }
  ctx.fillStyle = fill;
  ctx.fill(outline);
}

function mix(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function tint(day: number, night: number, blend: number) {
  const channel = (shift: number) => Math.round(mix((day >> shift) & 255, (night >> shift) & 255, blend));
  return `rgb(${channel(16)}, ${channel(8)}, ${channel(0)})`;
}

// Smooth interpolation through the eight poses of a gallop, including the wrap.
function cycle(poses: Gait, phase: number) {
  const step = Math.floor(phase);
  const t = phase - step;
  const at = (offset: number) => poses[(step + offset) & 7]!;
  const previous = at(-1),
    current = at(0),
    next = at(1),
    after = at(2);
  return (index: LegIndex) => {
    const a = previous[index],
      b = current[index],
      c = next[index],
      d = after[index];
    return b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
  };
}

// Taper each section independently so the joints can fold back under the body.
function segment(ctx: Context, x: number, y: number, r: number, u: number, v: number, s: number) {
  const angle = Math.atan2(v - y, u - x) + Math.PI / 2;
  const limb = new Path2D();
  limb.arc(x, y, r, angle, angle + Math.PI);
  limb.arc(u, v, s, angle + Math.PI, angle + 2 * Math.PI);
  ctx.fill(limb);
}

function leg(ctx: Context, pose: FoxPose, rear: boolean, far: boolean, torsoY: number, fill: string, paw = 0) {
  const phase = (pose.stride * 4) / Math.PI + (far ? 0.85 : 0);
  const rest: Leg = rear
    ? [far ? 13 : 7, -34, far ? -1 : -11, -20, far ? 7 : -14, -3, 0]
    : far
      ? [-10, -33, -11, -11, -13, -3, 0]
      : [-5 + 7 * paw, -33, 3 + 18 * paw, -11 - 21 * paw, 5 + 23 * paw, -3 - 21 * paw, 0.94 * paw];
  // Fold the forelegs on the way up and bring the hind feet forward for landing.
  const rise = Math.min(1, Math.max(0, -pose.pitch * 4));
  const fall = Math.min(1, Math.max(0, pose.pitch * 4));
  const leap: Leg = rear
    ? [-5 + 15 * fall, -36, -26 + 19 * fall, -28, (far ? -33 : -42) + 32 * fall, -19, 1.32]
    : [
        -4 * rise,
        -35,
        23 - 8 * rise,
        -26,
        (far ? 16 : 34) - 23 * rise,
        (far ? -18 : -21) + 7 * fall,
        (far ? 1.46 : 0.34) + rise - 0.3 * fall,
      ];
  const gallop = cycle(rear ? hind : front, phase);
  const sample = (i: LegIndex) => mix(mix(rest[i], gallop(i), pose.run), leap[i], pose.jump);
  const kneeX = sample(0),
    kneeY = sample(1);
  const jointX = sample(2),
    jointY = sample(3);
  const roll = sample(6);
  // Keep the tips of the rotating toes above the ground during push-off.
  const toe = 7 * Math.sin(roll) + 3 * Math.cos(roll);
  const ankleX = sample(4),
    ankleY = Math.min(-3, -toe, sample(5));
  const kneeRadius = rear ? 7.4 : 4.6;
  ctx.save();
  ctx.translate(rear ? -33 : 31, 0);
  ctx.fillStyle = fill;
  segment(ctx, 0, torsoY, rear ? 14.7 : 10, kneeX, kneeY, kneeRadius);
  segment(ctx, kneeX, kneeY, kneeRadius, jointX, jointY, 3.1);
  segment(ctx, jointX, jointY, 3.1, ankleX, ankleY, 2.3);
  ctx.translate(ankleX, ankleY);
  ctx.rotate(roll);
  shape(ctx, fill, 'M-2.3 0 Q-3 3 0 3 L7 3 Q8 0 4 -1 L1 -2 Z');
  ctx.restore();
}

function ease(t: number) {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
}

// A firefly drifts in, pauses by the muzzle, then arcs back over the water.
// Use the same local coordinates for its flight and the fox's gaze in either direction.
export function idleActivity(idle: number) {
  const t = idle % 9;
  const approach = 1 - ease((t - 0.8) / 1.85);
  const leave = ease((t - 3.7) / 1.6);
  const x = 96 + 56 * approach + 36 * leave + 5 * Math.sin(t * 5);
  const y = -68 - 89 * approach - 100 * leave + 10 * Math.sin(t * 6);
  const watch = ease((t - 0.9) / 0.7) * (1 - ease((t - 4.9) / 0.9));
  const paw = ease((t - 1.95) / 0.55) * (1 - ease((t - 3.75) / 0.5));
  const sniff = Math.sin(Math.PI * clamp((t - 6) / 1.85)) ** 2;
  return { x, y, watch, paw, sniff };
}

/** Draw around the midpoint of the paws. Pitch is in local radians, positive nose down. */
export function drawFox(ctx: Context, x: number, y: number, height: number, pose: FoxPose): void {
  const { time, stride, run, jump, night } = pose;
  const fly = idleActivity(pose.idle);
  const watch = fly.watch * (1 - run);
  const sniff = fly.sniff * (1 - run);
  const fur = tint(0x241828, 0x101829, night);
  const shade = tint(0x150f20, 0x080e20, night);
  const russet = tint(0x8b4032, 0x475673, night);
  const rim = tint(0xffb764, 0xbad7ff, night);
  const groundRun = run * (1 - jump);
  const breath = Math.sin(time * 2.6) * (1 - run);
  const torsoY = -52 - 0.65 * breath - 3.3 * Math.cos(stride * 2) * groundRun;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale((pose.facing * height) / 100, height / 100);
  ctx.translate(0, torsoY);
  ctx.rotate(pose.pitch);
  ctx.translate(0, -torsoY);
  leg(ctx, pose, true, true, torsoY, shade);
  leg(ctx, pose, false, true, torsoY, shade);

  // Brush swings from the hip. Its tip trails the rest by part of a stride.
  ctx.save();
  ctx.translate(-34, torsoY);
  ctx.rotate(
    0.04 +
      Math.sin(time * 1.7) * 0.058 +
      run * 0.22 +
      jump * 0.12 +
      Math.sin(stride - 0.6) * 0.074 * groundRun +
      watch * (0.32 + 0.23 * Math.sin(time * 7)) +
      0.09 * sniff,
  );
  shape(ctx, fur, 'M0 -13 C-39 -12 -53 9 -81 18 L-91 34 L-84 42 C-62 46 -43 32 -31 28 L-36 33 Q-22 28 2 9 Z');
  shape(ctx, rim, 'M0 -13 C-39 -12 -53 9 -81 18 C-53 12 -39 -12 0 -13');
  ctx.translate(-81, 18);
  ctx.transform(1, Math.sin(time * 2.2 - 1.1) * 0.12 + Math.cos(stride) * 0.11 * groundRun, 0, 1, 0, 0);
  shape(
    ctx,
    russet,
    'M0 0 Q-25 11 -41 7 Q-31 18 -12 21 L-18 22 Q-10 24 -3 24 L-8 18 L1 19 L-10 13 L0 13 L-5 9 Z',
  );
  shape(ctx, rim, 'M0 0 Q-25 11 -41 7 Q-25 13 0 0');
  ctx.restore();

  ctx.save();
  ctx.translate(0, torsoY);
  shape(
    ctx,
    fur,
    'M-48 1 C-48 -20 -32 -21 -20 -20 Q2 -17 24 -20 Q49 -23 44 3 L40 13 C25 26 7 13 -10 12 Q-19 11 -33 18 Z',
  );
  shape(ctx, russet, 'M-45 -11 Q-39 -22 -20 -20 Q2 -17 24 -20 Q1 -14 -22 -17 Q-39 -19 -45 -11');
  shape(ctx, rim, 'M-45 -11 Q-39 -22 -20 -20 Q2 -17 24 -20 Q1 -16 -20 -19 Q-39 -21 -45 -11');

  // The neck pivots above the front paws so the muzzle can reach the ground.
  ctx.translate(31, 1);
  const look = watch * (Math.atan2(fly.y - torsoY - 1, fly.x - 31) + 0.3);
  ctx.rotate(look + 0.04 * breath + 0.21 * run + 1.25 * sniff + 0.04 * Math.sin(time * 11) * sniff);
  shape(ctx, shade, 'M20 -24 L30 -46 Q33 -40 31 -24 Z');
  shape(ctx, russet, 'M30 -46 Q33 -40 31 -27 L29 -28 Z');
  shape(
    ctx,
    fur,
    'M-12 -12 Q-9 -18 14 -30 L22 -31 L31 -28 Q36 -27 39 -23 L53 -18 Q55 -16 51 -13 L34 -9 Q26 -7 21 3 L21 -2 Q18 12 8 18 L-8 14 Z',
  );
  ctx.save();
  ctx.translate(19, -26);
  const flick = Math.pow(Math.max(0, Math.sin(time * 1.47)), 36);
  ctx.rotate(-0.55 * run - flick * (0.42 + Math.sin(time * 21) * 0.15));
  shape(ctx, fur, 'M-6 4 Q-10 -9 -8 -24 Q1 -17 8 0 Z');
  shape(ctx, russet, 'M-8 -24 Q1 -17 8 0 Q0 -9 -6 -13 Z');
  shape(ctx, rim, 'M-8 -24 Q1 -17 8 0 Q0 -15 -8 -22 Z');
  ctx.restore();
  shape(ctx, russet, 'M17 -1 Q24 -10 35 -10 Q26 -7 21 3 L21 -2 Q18 12 8 18 L15 3 L12 5 Z');
  shape(ctx, rim, 'M30 -28 Q36 -27 39 -23 L53 -18 L38 -21 Q35 -25 30 -26 Z');
  shape(ctx, rim, 'M30 -21 L34 -22 Q32 -18 30 -21');
  ctx.restore();

  leg(ctx, pose, true, false, torsoY, fur);
  leg(ctx, pose, false, false, torsoY, fur, fly.paw);
  if (watch > 0) {
    ctx.globalAlpha = watch * (0.87 + 0.13 * Math.cos(time * 9));
    glow(ctx, fly.x, fly.y, 26, '#ffdf50dc');
    oval(ctx, '#fffdd8', fly.x, fly.y, 4.5);
  }
  ctx.restore();
}
