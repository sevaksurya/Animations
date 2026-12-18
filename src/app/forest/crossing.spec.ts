import { describe, expect, it } from 'vitest';
import { crossing, FoxTrail, type Stone } from './crossing';
import { idleActivity } from './fox';

// Advance simulated time, independent of browser frame rates and wall-clock timers.
function until(fox: FoxTrail, reached: () => boolean, seconds = 2) {
  for (let frame = 0; frame < seconds * 60; frame++) {
    fox.advance(1 / 60);
    if (reached()) return;
  }
  throw new Error(`Fox did not reach the expected state in ${seconds}s (x=${fox.x}, y=${fox.y})`);
}

function landed(fox: FoxTrail, rock: Stone) {
  return Math.abs(fox.x - rock.x) < 0.001 && Math.abs(fox.y - rock.y) < 0.001 && fox.pose.jump === 0;
}

describe('FoxTrail', () => {
  it.each([410, 829, 830, 1440, 2160])('leaps across successive stone tops at width %i', (width) => {
    const rocks = crossing(width);
    const fox = new FoxTrail(width, rocks);
    expect(landed(fox, rocks[0])).toBe(true);
    fox.follow(rocks[rocks.length - 1].x / width);

    for (const [i, rock] of rocks.slice(1).entries()) {
      until(fox, () => fox.pose.jump > 0 && fox.y < Math.min(rocks[i].y, rock.y));
      expect(fox.x).toBeGreaterThan(rocks[i].x);
      expect(fox.x).toBeLessThan(rock.x);
      until(fox, () => landed(fox, rock));
    }
  });

  it('finishes a jump before turning toward a second click', () => {
    const width = 1440;
    const rocks = crossing(width);
    const fox = new FoxTrail(width, rocks);
    fox.follow(0.8);
    until(fox, () => fox.pose.jump > 0.5);
    fox.follow(rocks[0].x / width);
    until(fox, () => {
      expect(fox.pose.facing).toBe(1);
      return landed(fox, rocks[1]);
    });
    until(fox, () => landed(fox, rocks[0]));
    expect(fox.pose.facing).toBe(-1);
  });

  it.each([0, 1])('hides at edge %i and returns to the closest stone without a second click', (edge) => {
    const width = 1440;
    const rocks = crossing(width);
    const fox = new FoxTrail(width, rocks);
    fox.follow(edge);
    until(fox, () => (edge === 0 ? fox.x < 0 : fox.x > width), 5);
    until(fox, () => landed(fox, rocks[edge ? rocks.length - 1 : 0]), 5);
    expect(fox.pose.facing).toBe(edge === 0 ? 1 : -1);
  });

  it('stays on the selected stone through multiple visits from the firefly', () => {
    const rocks = crossing(1440);
    const fox = new FoxTrail(1440, rocks);
    fox.follow(0.43);
    until(fox, () => landed(fox, rocks[1]));
    for (let visit = 0; visit < 3; visit++) {
      until(fox, () => idleActivity(fox.pose.idle).paw > 0.9, 6);
      expect(idleActivity(fox.pose.idle).watch).toBe(1);
      expect(landed(fox, rocks[1])).toBe(true);
      until(fox, () => idleActivity(fox.pose.idle).sniff > 0.8, 6);
      expect(landed(fox, rocks[1])).toBe(true);
    }
  });

  it('responds to a click mid-gesture and restarts its idle routine on landing', () => {
    const rocks = crossing(1440);
    const fox = new FoxTrail(1440, rocks);
    until(fox, () => idleActivity(fox.pose.idle).paw === 1, 3);
    fox.follow(0.57);
    until(fox, () => fox.pose.jump > 0, 0.2);
    until(fox, () => landed(fox, rocks[2]));
    expect(fox.pose.idle).toBe(0);
    until(fox, () => idleActivity(fox.pose.idle).watch === 1);
  });

  it.each([410, 1440])('steps and crosses in either direction with the keyboard at width %i', (width) => {
    const rocks = crossing(width);
    const fox = new FoxTrail(width, rocks);
    fox.follow('right');
    until(fox, () => landed(fox, rocks[1]));
    fox.follow('left');
    until(fox, () => landed(fox, rocks[0]));
    fox.follow('cross');
    until(fox, () => landed(fox, rocks[rocks.length - 1]), 3);
    fox.follow('cross');
    until(fox, () => landed(fox, rocks[0]), 3);
  });
});
