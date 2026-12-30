import { describe, expect, it } from 'vitest';
import { bloom } from './breeze';
import { Flight, pastPosition, persistence } from './flight';
import { cycle, rad, wingPose } from './motion';

function tick(scene: Flight, frames: number) {
  for (let i = 0; i < frames; i++) scene.advance(1 / 60);
}

function distances(scene: Flight) {
  const { x, y } = scene.pointer;
  return scene.butterflies.map((b) => Math.hypot(b.x - x, b.y - y));
}

describe('Butterfly Trail', () => {
  it('honors each supplied wingbeat curve, including the hindwing delay and the loop boundary', () => {
    const scene = new Flight(1200, 800);
    for (const [species, peak, angle] of [
      ['monarch', 0.286022, 86.5],
      ['tiger', 0.3105, 83],
      ['emperor', 0.283255, 85],
    ] as const) {
      const b = scene.butterflies.find((b) => b.species === species)!;
      b.beat = 0;
      const start = wingPose(b, 0);
      expect(start.fore).toBeCloseTo(0);
      expect(start.hind).toBeLessThan(0);
      b.beat = peak * cycle;
      expect(wingPose(b, 0).fore / rad).toBeCloseTo(angle);
      b.beat = cycle;
      expect(wingPose(b, 0)).toEqual(start);
    }
  });

  it('lets a visitor ride a swaying flower, then take off when the pointer moves', () => {
    for (const [width, height] of [
      [1200, 800],
      [390, 844],
    ]) {
      const scene = new Flight(width, height);
      tick(scene, 60 * 11);
      const resting = scene.butterflies.filter((b) => b.rest > 0.95);
      expect(resting).toHaveLength(1);
      const visitor = resting[0];
      expect(visitor.y).toBeGreaterThan(height * 0.8);
      expect(visitor.x).toBeLessThan(width * 0.2);
      const start = visitor.x;
      tick(scene, 45);
      const flower = bloom(scene, 0);
      expect(Math.abs(visitor.x - start)).toBeGreaterThan(1);
      expect(Math.hypot(visitor.x - flower.x, visitor.y - flower.y)).toBeLessThan(flower.radius * 0.2);
      scene.move(width * 0.65, height * 0.28);
      tick(scene, 150);
      expect(visitor.rest).toBeLessThan(0.01);
      expect(visitor.y).toBeLessThan(height * 0.65);
    }
  });

  it('keeps a held flock airborne and follows a moving hold until it is cancelled', () => {
    const scene = new Flight(1200, 800);
    scene.move(300, 450);
    scene.gather();
    tick(scene, 60 * 11);
    expect(scene.butterflies.every((b) => b.rest === 0)).toBe(true);
    expect(Math.max(...distances(scene))).toBeLessThan(160 * scene.scale);
    scene.move(910, 320);
    tick(scene, 60);
    expect(Math.max(...distances(scene))).toBeLessThan(160 * scene.scale);

    scene.stopGathering();
    expect(scene.gathering).toBe(false);
    expect(scene.butterflies.every((b) => b.returnAt <= scene.time)).toBe(true);
    tick(scene, 60 * 11);
    expect(scene.butterflies.some((b) => b.rest > 0.95)).toBe(true);
  });

  it('scatters the gathered flock on release and recalls it during escape on a new hold', () => {
    const scene = new Flight(1400, 900);
    scene.move(700, 450);
    scene.gather();
    tick(scene, 90);
    const gathered = distances(scene);
    scene.scatter();
    expect(scene.gathering).toBe(false);
    tick(scene, 15);
    distances(scene).forEach((distance, i) => expect(distance).toBeGreaterThan(gathered[i] + 50));

    scene.gather();
    expect(scene.gathering).toBe(true);
    tick(scene, 45);
    expect(Math.max(...distances(scene))).toBeLessThan(160 * scene.scale);
  });

  it('restarts the escape on a second click and uses different return times', () => {
    const scene = new Flight(1366, 768);
    scene.move(650, 325);
    scene.scatter();
    tick(scene, 30);
    const butterfly = (species: string) => scene.butterflies.find((b) => b.species === species)!;
    expect(butterfly('emperor').returnAt).toBeLessThan(scene.time);
    expect(butterfly('monarch').returnAt).toBeGreaterThan(scene.time);
    scene.scatter();
    expect(butterfly('emperor').returnAt).toBeGreaterThan(scene.time);
  });

  it('alternates strokes and glides, then increases wingbeat speed on escape', () => {
    const scene = new Flight(1200, 800);
    const leader = scene.butterflies[0];
    const lifts = [];
    for (let frame = 0; frame < 180; frame++) {
      tick(scene, 1);
      lifts.push(wingPose(leader, scene.time).fore);
    }
    expect(Math.max(...lifts)).toBeGreaterThan(1);
    // The first glide holds the wings almost open for several frames.
    expect(Math.max(...lifts.slice(25, 37))).toBeLessThan(0.4);
    const idleRate = leader.beat / scene.time;
    scene.move(600, 400);
    scene.scatter();
    const start = leader.beat;
    tick(scene, 30);
    expect((leader.beat - start) / 0.5).toBeGreaterThan(idleRate * 1.3);
  });

  it('eases the brush around a turn and staggers pursuit along the stroke', () => {
    const scene = new Flight(1200, 800);
    scene.move(100, 200);
    for (let i = 1; i <= 60; i++) {
      tick(scene, 1);
      scene.move(100 + Math.min(i, 30) * 20, 200 + Math.max(0, i - 30) * 12);
    }
    const first = pastPosition(scene.path, 0.25);
    expect(first.x).toBeGreaterThan(100);
    expect(first.x).toBeLessThan(400);
    expect(pastPosition(scene.path, 0.5).y).toBeCloseTo(200);
    const afterTurn = pastPosition(scene.path, 0.75);
    expect(afterTurn.x).toBeGreaterThan(650);
    expect(afterTurn.y).toBeGreaterThan(200);
    expect(afterTurn.y).toBeLessThan(380);
    const [leader, , mid] = scene.butterflies;
    const tail = scene.butterflies.at(-1)!;
    expect(leader.y).toBeGreaterThan(mid.y);
    expect(mid.x).toBeGreaterThan(tail.x);
  });

  it('expires the trail but keeps the flock near a stationary pointer', () => {
    const scene = new Flight(1300, 900);
    scene.move(100, 400);
    tick(scene, 2);
    scene.move(840, 370);
    tick(scene, 120);
    expect(scene.path.length).toBeGreaterThan(1);
    expect(scene.tip).toMatchObject({ x: 840, y: 370 });
    tick(scene, 60 * persistence);
    expect(scene.introOpacity).toBe(0);
    expect(scene.path).toHaveLength(1);
    expect(scene.pointer).toMatchObject({ x: 840, y: 370 });
    for (const b of scene.butterflies) {
      expect(Math.hypot(b.x - 840, b.y - 370)).toBeLessThan(270);
    }
  });

  it('scatters away from the click and returns to the moving pointer', () => {
    const scene = new Flight(1400, 900);
    scene.move(700, 450);
    tick(scene, 240);
    const before = distances(scene);
    scene.scatter();
    tick(scene, 30);
    distances(scene).forEach((distance, i) => expect(distance).toBeGreaterThan(before[i] + 80));
    scene.move(500, 350);
    tick(scene, 220);
    expect(Math.max(...distances(scene))).toBeLessThan(300);
  });

  it('starts a new touch stroke without a connecting line and keeps wings on screen', () => {
    const scene = new Flight(390, 844);
    scene.move(210, 380);
    tick(scene, 3);
    scene.move(300, 130);
    scene.move(0, 0, true);
    expect(scene.path).toHaveLength(1);
    expect(scene.tip.distance).toBe(0);
    tick(scene, 180);
    for (const b of scene.butterflies) {
      expect(b.x).toBeGreaterThan(b.span / 2);
      expect(b.y).toBeGreaterThan(b.span / 2);
    }
  });
});
