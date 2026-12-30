import type { Butterfly } from './flight';
import { profiles } from './profiles';

export const rad = Math.PI / 180;
export const cycle = Math.PI * 2;
const mix = (a: number, b: number, f: number) => a + (b - a) * f;

// The input sequences include extra samples at the tops and bottoms of
// strokes. Interpolate by their timestamps, not by frame number.
function sample(keys: number[][], t: number) {
  let i = 1;
  while (i < keys.length - 1 && keys[i][0] < t) i++;
  const a = keys[i - 1],
    b = keys[i];
  const f = Math.min(1, Math.max(0, (t - a[0]) / (b[0] - a[0])));
  return a.map((value, j) => mix(value, b[j], f));
}

export function advanceWings(b: Butterfly, time: number, dt: number, hover: number) {
  if (b.species === 'morpho') {
    // The Blue Morpho pack contains artwork only, so retain its procedural beat.
    const cadence = 23 - 0.07 * b.baseSpan + 1.9 * Math.sin(time * 2.2 + b.phase);
    b.beat += dt * (cadence + 12 * b.effort);
    return;
  }
  const p = profiles[b.species];
  const age = time - b.returnAt;
  const action =
    age < 0
      ? sample(p.escape, 1 + age / p.escapeTime)
      : age < p.returnTime
        ? sample(p.returning, age / p.returnTime)
        : null;
  const variation = 1 + p.variation * Math.sin(time * 2.37 + b.phase);
  const rate = action?.[1] ?? mix(1, p.hoverRate, hover);
  // Slow the source cycles for legible wing motion on ordinary displays.
  b.beat += dt * cycle * p.hz * 0.4 * rate * variation;
  b.pitchOffset = (action?.[3] ?? hover * p.hoverPitch) * rad;
  b.bankLimit = Math.max(p.bank, action?.[2] ?? 0) * rad;
  b.rejoin = action?.[4] ?? 1;
  b.pace = action?.[5] ?? 1;

  const hold = mix(p.glideDuration[0], p.glideDuration[1], 0.5 + 0.34 * Math.cos(b.phase));
  const interval = mix(p.glideInterval[0], p.glideInterval[1], 0.5 + 0.34 * Math.sin(b.phase));
  const elapsed = (time + b.phase) % (hold + interval);
  const blend = Math.max(0, Math.min(1, elapsed / (hold * 0.17), (hold - elapsed) / (hold * 0.19)));
  b.glide = action ? 0 : blend * (1 - b.effort) * (1 - hover);
}

export function wingPose(b: Butterfly, t: number) {
  const { beat, phase, rest } = b;
  let fore, hind, sweep, hindSweep, pitch, bank, bob;
  let flex = 0,
    hindFlex = 0,
    yaw = 0,
    outer = 0;
  if (b.species === 'morpho') {
    const drift = Math.sin(t * 2.45 + phase + 0.45 * Math.sin(t * 1.7 - phase));
    const glide = Math.max(0, drift) ** 3 * (1 - b.effort);
    const stroke = beat + 0.16 * Math.cos(beat);
    const lift = (angle: number) =>
      0.15 + (1 - glide) * ((1.42 + 0.19 * b.effort) * ((1 - Math.cos(angle)) * 0.5) ** 1.45 - 0.29);
    fore = lift(stroke);
    hind = lift(stroke - 0.1 * Math.cos(fore));
    sweep = 0.065 * Math.sin(beat);
    hindSweep = sweep * 0.4;
    pitch = 0.32 + 0.11 * Math.cos(t * 2 + phase) + 0.075 * Math.sin(stroke) * (1 - glide);
    bank = (b.bank + 0.29 * Math.sin(t * 1.8 + phase) + 0.11 * Math.sin(t * 3.1)) * 1.14;
    bob = 0.027 * (1 - glide) * Math.sin(stroke - 0.6);
  } else {
    const p = profiles[b.species];
    const [, front, back, fs, hs, ff, hf, bodyPitch, bodyYaw, roll, heave] = sample(
      p.stroke,
      (beat / cycle) % 1,
    );
    const flap = 1 - b.glide;
    fore = rad * mix(p.glideFore, front, flap);
    hind = rad * mix(p.glideHind, back, flap);
    // Positive sweep in the files moves both tips toward the head.
    sweep = -rad * fs * flap;
    hindSweep = -rad * hs * flap;
    flex = rad * ff * flap;
    hindFlex = rad * hf * flap;
    pitch = rad * mix(p.glidePitch, bodyPitch, flap) + b.pitchOffset;
    yaw = rad * bodyYaw * flap;
    bank = b.bank + rad * roll * flap + 0.16 * Math.sin(t * 1.7 + phase);
    outer = (p.outerLift * rad * b.bank) / b.bankLimit;
    bob = -heave * flap;
  }
  // Settle on the bloom with a slow partial fold, removing lift and heave.
  const air = 1 - rest;
  const fold = 0.98 + 0.25 * Math.sin(t * 1.7 + phase);
  return {
    fore: mix(fore, fold, rest),
    hind: mix(hind, fold, rest),
    sweep: sweep * air,
    hindSweep: hindSweep * air,
    flex: flex * air,
    hindFlex: hindFlex * air,
    pitch: mix(pitch, 0.12, rest),
    yaw: yaw * air,
    bank: bank * air,
    outer: outer * air,
    bob: bob * b.span * air,
  };
}
