import { describe, expect, it } from 'vitest';
import { FoxTrail } from './fox-trail';
import { eveningPortrait, eveningRiver, trailFor } from './landscape';

describe('the fox crossing', () => {
  for (const art of [eveningRiver, eveningPortrait]) {
    it(
      'visits the stones in order and finishes its jump before turning on a ' + art.width + 'px painting',
      () => {
        const stops = trailFor(art);
        const fox = new FoxTrail(stops, 2);
        fox.follow(stops[4].x, false);
        fox.advance(0);
        const midair = fox.advance(0.2);
        expect(midair.x).toBeGreaterThan(stops[2].x);
        expect(midair.y).toBeLessThan(midair.floor);
        fox.follow(stops[1].x, false);
        const positions = Array.from({ length: 360 }, () => fox.advance(1 / 60));
        expect(Math.max(...positions.map((p) => p.x))).toBeCloseTo(stops[3].x, 6);
        expect(fox.pose().x).toBe(stops[1].x);
        expect(fox.pose().facing).toBe(-1);
      },
    );
  }

  it('reappears from the woods and waits near the bank', () => {
    const stops = trailFor(eveningRiver);
    const fox = new FoxTrail(stops, 1);
    fox.follow(0, false);
    const visit = Array.from({ length: 330 }, () => fox.advance(1 / 60));
    expect(Math.min(...visit.map((p) => p.x))).toBe(stops[0].x);
    expect(fox.pose().x).toBe(stops[1].x);
  });

  it('places the fox directly on the selected stone with reduced motion', () => {
    const stops = trailFor(eveningRiver);
    const fox = new FoxTrail(stops, 2);
    fox.follow(stops[5].x, true);
    expect(fox.pose()).toMatchObject({ x: stops[5].x, y: stops[5].y, leap: 0, run: 0 });
    fox.step(-1, true);
    expect(fox.pose().x).toBe(stops[4].x);
  });
});
