import { describe, expect, it } from 'vitest';
import { Rally } from './rally';

describe('Loading Rally', () => {
  it('reaches and reflects from all four edges without leaving the viewport', () => {
    const game = new Rally(1000, 620);
    const { ball } = game;
    game.place(0, 0);
    const edges = new Set<string>();
    for (let frame = 0; frame < 720; frame++) {
      const { vx, vy } = ball;
      game.advance(1 / 60);
      expect(ball.x).toBeGreaterThanOrEqual(ball.radius);
      expect(ball.x).toBeLessThanOrEqual(game.width - ball.radius);
      expect(ball.y).toBeGreaterThanOrEqual(ball.radius);
      expect(ball.y).toBeLessThanOrEqual(game.height - ball.radius);
      if (vx * ball.vx < 0) edges.add(vx < 0 ? 'left' : 'right');
      if (vy * ball.vy < 0) edges.add(vy < 0 ? 'top' : 'bottom');
    }
    expect(edges).toEqual(new Set(['left', 'right', 'top', 'bottom']));
    expect(game.hits).toBe(0);
  });

  it('reflects both components at a corner', () => {
    const game = new Rally(800, 600);
    const { ball } = game;
    ball.x = game.width - ball.radius - 1;
    ball.y = ball.radius + 1;
    game.advance(1 / 60);
    expect(ball.vx).toBeLessThan(0);
    expect(ball.vy).toBeGreaterThan(0);
  });

  it('reflects the ball off the rounded tip and counts a single contact', () => {
    const game = new Rally(900, 600);
    const { ball, bat } = game;
    game.place(ball.x + bat.width / 2 + ball.radius + 1, ball.y);
    game.advance(0.12);
    expect(ball.vx).toBeLessThan(0);
    expect(ball.vy).toBeLessThan(0);
    expect(game.hits).toBe(1);
  });

  it('bounces off the flat face along the length of the paddle', () => {
    const game = new Rally(900, 600);
    const { ball, bat } = game;
    const vx = ball.vx;
    game.place(ball.x - bat.width / 3, ball.y - bat.radius - ball.radius - 1);
    game.advance(1 / 60);
    expect(ball.vx).toBeCloseTo(vx);
    expect(ball.vy).toBeGreaterThan(0);
    expect(game.hits).toBe(1);
  });

  it('can tap the ball directly without sweeping from the previous bat position', () => {
    const game = new Rally(720, 480);
    const { ball } = game;
    game.place(game.width, ball.y);
    expect(game.hits).toBe(0);
    game.place(ball.x, ball.y);
    expect(game.hits).toBe(1);
    expect(ball.vy).toBeGreaterThan(0);
  });

  it('catches a fast swing across the ball in one frame and bounds its speed', () => {
    const game = new Rally(1200, 600);
    const { ball } = game;
    game.place(ball.x + 280, ball.y);
    game.advance(1 / 60, { x: ball.x - 160, y: ball.y });
    expect(ball.vx).toBeLessThan(-game.speed);
    expect(game.hits).toBe(1);
    expect(Math.hypot(ball.vx, ball.vy)).toBeCloseTo(3 * game.speed);
    game.advance(1 / 60);
    expect(Math.hypot(ball.vx, ball.vy)).toBeLessThan(3 * game.speed);
  });

  it('releases a ball pressed against the wall without repeated hits', () => {
    const game = new Rally(720, 420);
    const { ball } = game;
    ball.vx = game.speed;
    ball.vy = 0;
    game.place(ball.x - 120, ball.y);
    game.advance(1 / 60, { x: game.width, y: ball.y });
    expect(ball.x).toBeGreaterThan(game.width - game.bat.width / 2);
    expect(ball.x).toBeLessThanOrEqual(game.width - ball.radius);
    expect(ball.vx).toBeLessThan(0);
    for (let i = 0; i < 24; i++) game.advance(1 / 60);
    expect(ball.x).toBeLessThan(game.width - game.bat.width / 2 - ball.radius);
    expect(ball.vx).toBeLessThan(0);
    expect(game.hits).toBe(1);
  });

  it('fits a new orientation while keeping the ball in play', () => {
    const game = new Rally(1280, 720);
    const { ball } = game;
    ball.x = game.width - ball.radius;
    game.resize(360, 800);
    expect(ball.x).toBeLessThanOrEqual(360 - ball.radius);
    expect(ball.y).toBeCloseTo(800 * 0.68);
    game.advance(1 / 60);
    expect(ball.vx).toBeLessThan(0);
  });
});
