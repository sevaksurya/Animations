import { type Pen as Brush, randomStream, stops } from './art';

type Paint = string | CanvasGradient;
type Random = () => number;
const tau = 2 * Math.PI;

function band(c: Brush, top: number, bottom: number, ...colors: string[]) {
  const paint = c.createLinearGradient(0, top, 0, bottom);
  colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
  return paint;
}

function fill(c: Brush, shape: Path2D | string, paint: Paint) {
  c.fillStyle = paint;
  c.fill(typeof shape === 'string' ? new Path2D(shape) : shape);
}

function trace(c: Brush, path: Path2D | string, width: number, paint: Paint) {
  c.strokeStyle = paint;
  c.lineWidth = width;
  c.stroke(typeof path === 'string' ? new Path2D(path) : path);
}

function oval(x: number, y: number, rx: number, ry = rx) {
  const path = new Path2D();
  path.ellipse(x, y, rx, ry, 0, 0, tau);
  return path;
}

function cradle(c: Brush) {
  const brass = (x: number, y: number, width: number, r: number) => {
    c.fillStyle = band(
      c,
      y - r,
      y + r,
      '#251407',
      '#b47832',
      '#fff3b9',
      '#9c662a',
      '#6a401a',
      '#332012',
      '#1d1009',
      '#9c692e',
      '#392417',
    );
    c.fillRect(x, y - r, width, 2 * r);
  };
  brass(0, 0, 14, 89);
  brass(496, 0, 14, 89);
  for (const y of [-89, 89]) {
    brass(0, y, 510, 5);
    for (const x of [0, 468]) {
      brass(x, y, 42, 8);
      for (const offset of [0, 5, 33, 38]) {
        brass(x + offset, y, 4, 10);
        c.fillStyle = '#2c150fbc';
        c.fillRect(x + offset + 3, y - 10, 1, 20);
      }
    }
  }
  // Two felt-lined sockets grip the vial at the base and the stopper.
  for (const [x, r] of [
    [0, 37],
    [487, 27],
  ]) {
    brass(x, 0, 23, r);
    brass(x + 4, 0, 15, r + 4);
    c.fillStyle = '#200f0b';
    c.fillRect(x === 0 ? 20 : 486, -r, 4, r * 2);
  }
}

function vial(c: Brush, rand: Random) {
  // Back wall, vinegar with an air pocket, then the reflections on the front wall.
  const bottle = new Path2D(
    'M18 0 Q18 -58 42 -60 H392 C437 -60 421 -27 456 -27 H475 V27 H456 C421 27 437 60 392 60 H42 Q18 58 18 0Z',
  );
  const liquid = new Path2D(
    'M26 0 Q26 -52 45 -49 Q52 -44 67 -44 H407 C424 -44 426 -21 456 -21 H471 V21 H456 C419 21 436 54 391 54 H45 Q26 54 26 0Z',
  );
  fill(c, bottle, band(c, -60, 60, '#7a8171', '#d6e1ce', '#6d9b9377', '#1e4444cc', '#122725', '#ccbda0'));
  trace(c, bottle, 1.8, '#c4d1b9');
  fill(
    c,
    liquid,
    band(
      c,
      -49,
      54,
      '#662909',
      '#f8b93f',
      '#ad4610',
      '#752709',
      '#5d1c02',
      '#ac4104',
      '#ffb128',
      '#ffdf6f',
      '#5e2000',
    ),
  );
  trace(c, liquid, 1.6, '#361907bf');
  trace(c, 'M41 -48 Q55 -43 67 -43 H405 C422 -44 430 -17 460 -21', 1.4, '#ffefb7');
  for (let i = 0; i < 33; ++i) {
    const x = i % 2 ? 382 + 33 * rand() : 39 + rand() * 38;
    const y = -39 + 60 * rand();
    const r = 0.35 + rand() ** 4 * 2;
    fill(c, oval(x, y, r), '#310b015e');
    fill(c, oval(x, y + r * 0.57, r * 0.73, r * 0.42), '#fff2b3c0');
  }

  const glints = band(c, -40, -10, '#fffce912', '#fffffda9', '#fffde718');
  fill(c, 'M22 2 Q24 -46 44 -47 H92 V-23 Q29 -28 22 2Z', glints);
  fill(c, 'M368 -43 C435 -53 405 -22 462 -19 V-8 C413 -5 445 -25 368 -17Z', glints);
  trace(c, 'M26 -22 Q31 -39 43 -39 H86 M370 -37 C433 -42 412 -16 458 -16', 2.6, '#fffff8d4');
  trace(c, 'M24 18 Q27 49 44 50 H86 M362 50 C430 58 410 26 452 22', 1.9, '#ffffe49f');
  trace(c, 'M35 -51 Q38 -56 51 -56 H76 M360 -57 C397 -57 410 -59 421 -48', 2, '#fffdf0');
  trace(c, 'M26 -33 Q16 -4 26 35 M427 -37 C432 -26 436 -19 436 4 Q436 20 426 38', 1.2, '#feebbd8c');

  // The cork seats inside a thick, rolled lip of glass.
  c.fillStyle = band(c, -22, 22, '#683518', '#da9952', '#b26a31', '#6d3714', '#381805', '#713b17');
  c.fillRect(467, -22, 25, 44);
  fill(c, oval(492, 0, 4, 22), '#431f0a');
  for (let i = 0; i < 140; i++) {
    c.fillStyle = rand() > 0.4 ? '#30150799' : '#ffea9f6b';
    c.fillRect(468 + rand() * 23, rand() * 42 - 21, rand() * 2.5, rand() * 1.5);
  }
  const mouth = new Path2D();
  mouth.roundRect(453, -32, 20, 64, 5);
  fill(
    c,
    mouth,
    band(c, -32, 32, '#39342b', '#e4f4db', '#927244b3', '#3d2719ab', '#b07730', '#fae8ba', '#1f2624'),
  );
  trace(c, mouth, 1.5, '#ffa');
  trace(c, 'M458 -24 H469 M456 -15 V4 M472 -9 V17', 2, '#ffffe2c4');
}

function writing(c: Brush, rand: Random) {
  for (const y of [-48, -31, -11, 10, 30]) {
    c.save();
    c.translate(0, y);
    c.scale(1, Math.sqrt(1 - (y / 70) ** 2));
    c.transform(1, 0, -0.29, 1, 0, 0);
    // Connected pen strokes with occasional ascenders, descenders and word breaks.
    let x = 91 + rand() * 11;
    while (x < 338) {
      const word = new Path2D();
      word.moveTo(x, 0);
      const length = Math.min(x + 16 + rand() * 42, 358);
      while (x < length) {
        const h = rand() < 0.26 ? 11 + rand() * 6 : 4 + rand() * 4;
        const w = 4 + 5 * rand();
        word.bezierCurveTo(x + w, -h, x + w * rand(), -h, x + w * 0.5, -1);
        word.quadraticCurveTo(x + w * (rand() - 0.5), rand() ** 4 * 15 + 1, x + w, -2);
        x += w;
      }
      trace(c, word, 0.8 + rand() * 0.9, '#522a1495');
      x += 7 + rand() * 9;
    }
    c.restore();
  }
}

function papyrus(c: Brush, rand: Random) {
  const sheet = new Path2D();
  const edge = (x: number, y: number, dx: number, dy: number, n: number) => {
    for (let i = 0; i <= n; ++i) {
      const t = i / n;
      const wear = Math.sin(i * 0.3) + (rand() - 0.5) * 2;
      sheet.lineTo(x + dx * t + (dy ? wear : 0), y + dy * t + (dx ? wear : 0));
    }
  };
  edge(68, -70, 315, 0, 100);
  edge(383, -70, 3, 140, 55);
  edge(386, 70, -315, 0, 100);
  edge(71, 70, -3, -140, 55);
  sheet.closePath();
  c.save();
  c.shadowColor = '#190c01c4';
  c.shadowBlur = 12;
  c.shadowOffsetX = 6;
  c.shadowOffsetY = 4;
  fill(c, sheet, '#3e1606');
  c.restore();

  c.save();
  c.clip(sheet);
  fill(
    c,
    sheet,
    band(
      c,
      -70,
      70,
      '#814520',
      '#e2ac62',
      '#ffebb0',
      '#ffe3a4',
      '#e6b873',
      '#ca8945',
      '#9d5824',
      '#53250c',
      '#a76526',
    ),
  );
  trace(c, sheet, 10, '#8e431c4d');
  trace(c, sheet, 4, '#54230694');
  for (let i = 0; i < 7200; i++) {
    const x = 65 + rand() * 320;
    const y = 70 * Math.sin(Math.PI * (rand() - 0.5));
    const length = 1 + 25 * rand() ** 3;
    c.fillStyle = rand() > 0.5 ? '#57270e19' : '#fff7b621';
    if (rand() > 0.33) c.fillRect(x, y, length, 0.8);
    else c.fillRect(x, y, rand() + 0.4, length);
  }
  for (let i = 0; i < 750; i++) {
    fill(
      c,
      oval(68 + 317 * rand(), 69 * Math.sin(Math.PI * (rand() - 0.5)), 0.4 + 3.8 * rand() ** 8),
      '#6128071f',
    );
  }
  writing(c, rand);
  const fold = 'M67 40 Q129 36 221 41 T391 38';
  trace(c, fold, 7, '#451c0a52');
  trace(c, fold, 3, '#351303bd');
  c.translate(0, -2);
  trace(c, fold, 1.8, '#e49f50');
  trace(c, 'M78 -70 L81 41 M376 40 L373 -70', 2.4, '#8b4d28aa');
  trace(c, 'M82 -70 L85 40 M372 40 L369 -70', 1, '#8b4d28da');
  c.restore();
}

function tie(c: Brush, slope: number) {
  c.save();
  c.transform(1, 0, slope, 1, 225, 0);
  c.fillStyle = '#45170966';
  c.fillRect(-3, -68, 12, 137);
  c.fillStyle = band(c, -70, 70, '#481009', '#b7200d', '#8a0806', '#580005', '#320301');
  c.fillRect(-4, -70, 8, 140);
  for (let y = -69; y < 68; y += 4) {
    const twist = new Path2D();
    twist.moveTo(-4, y + 2);
    twist.quadraticCurveTo(-2, y - 2, 4, y);
    trace(c, twist, 1.2, '#250905aa');
    c.translate(0, 1);
    trace(c, twist, 1, '#ff9b5f80');
    c.translate(0, -1);
  }
  c.fillStyle = '#ff9d794d';
  c.fillRect(-3, -67, 1.2, 133);
  c.restore();
}

function seal(c: Brush) {
  c.save();
  c.translate(225, 0);
  const wax = new Path2D();
  for (let i = 0; i < 200; ++i) {
    const a = (i / 200) * tau;
    const r = 46 + 2.2 * Math.cos(5 * a) + 1.5 * Math.sin(8 * a) + Math.cos(17 * a);
    wax.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  wax.closePath();
  const shadow = stops(c.createRadialGradient(5, 8, 40, 5, 8, 63), [
    [0, '#2a0b00f2'],
    [1, '#2a0b0000'],
  ]);
  fill(c, oval(5, 8, 63), shadow);
  c.translate(1, 3);
  fill(c, wax, '#410205');
  c.translate(-1, -3);
  fill(c, wax, band(c, -47, 47, '#a61313', '#e8351a', '#940907', '#710503', '#9d1910', '#5f0308'));
  trace(c, wax, 1.5, band(c, -48, 48, '#ffab6e', '#ad1408', '#450706'));
  const ring = (r: number, width: number, paint: Paint) => trace(c, oval(0, 0, r), width, paint);
  ring(40, 4, band(c, -40, 40, '#ff7450', '#b2210b', '#5a0002'));
  ring(37, 3.5, band(c, -37, 37, '#520506', '#920806', '#f84520'));
  trace(c, 'M-42 -7 Q-42 -23 -27 -31 M-21 -38 Q-5 -45 7 -42 M10 -42 Q18 -43 24 -37', 1.9, '#ffa26892');
  trace(c, 'M-25 -32 L-22 -34 M-7 -39 L3 -39', 2.1, '#fff7c580');
  fill(c, oval(0, 0, 35.5), band(c, -35, 35, '#590203', '#960b08', '#b6200d', '#690607'));
  ring(34, 1, '#e83614');
  ring(27, 1.2, '#ec692e');
  for (let i = 0; i < 44; ++i) {
    const a = (i * tau) / 44;
    const x = Math.cos(a) * 30.5;
    const y = Math.sin(a) * 30.5;
    fill(c, oval(x, y + 0.7, 1.7), '#610605');
    fill(c, oval(x, y, 1.35), '#ed7434');
  }
  ring(14, 1.2, '#f1a94d');
  for (let i = 0; i < 8; ++i) {
    const r = i % 2 ? 18 : 26;
    const tip = `M0 -${r}`;
    trace(c, tip + ' L6 -6 L0 0 L-6 -6Z', 2, '#631007');
    fill(c, tip + ' L0 0 L-6 -6Z', '#ffdf86');
    fill(c, tip + ' L0 0 L6 -6Z', '#ba6220');
    c.rotate(tau / 8);
  }
  fill(c, oval(0, 0, 5), band(c, -5, 5, '#ffffb9', '#eda32c', '#8c3010'));
  c.restore();
}

/** The 510-unit sliding carrier, drawn once with the axis at y = 0. */
export function drawScroll(ctx: Brush): void {
  const rand = randomStream(35);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  cradle(ctx);
  vial(ctx, rand);
  papyrus(ctx, rand);
  tie(ctx, -0.62);
  tie(ctx, 0.57);
  seal(ctx);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = stops(ctx.createLinearGradient(0, 0, 510, 0), [
    [0, '#150800ac'],
    [0.15, '#15080000'],
    [0.85, '#15080000'],
    [1, '#1508008f'],
  ]);
  ctx.fillRect(0, -100, 510, 200);
  ctx.restore();
}
