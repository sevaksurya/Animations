import { describe, expect, it } from 'vitest';
import { Mechanism, passcode } from './mechanism';

describe('Cryptex', () => {
  it('spins the rings independently before settling on the starting word', () => {
    const lock = new Mechanism();
    const start = [...lock.positions];
    lock.advance(100);
    expect(lock.positions[0]).not.toBe(start[0]);
    expect(lock.positions.slice(1)).toEqual(start.slice(1));
    lock.finish();
    expect(lock.word).toBe('VINCI');
    expect(lock.phase).toBe('locked');
    expect(lock.moving).toBe(false);
  });

  it('wraps in both directions and queues rapid steps without losing a letter', () => {
    const lock = new Mechanism(false);
    lock.step(1, 0, 'Z');
    lock.step(1, 1);
    lock.finish();
    expect(lock.word).toBe('VANCI');
    lock.step(1, -1);
    lock.step(1, -1);
    lock.finish();
    expect(lock.word).toBe('VYNCI');
  });

  it('waits for the last ring to snap into place before sliding out the scroll', () => {
    const lock = new Mechanism(false);
    Array.from(passcode.slice(0, 4)).forEach((letter, i) => lock.step(i, 0, letter));
    lock.finish();
    expect(lock.phase).toBe('locked');
    lock.grab(4);
    lock.drag(4.3 - 26);
    lock.advance(1000);
    expect(lock.word).toBe(passcode);
    expect(lock.phase).toBe('locked');
    lock.release();
    lock.advance(180);
    expect(lock.phase).toBe('opening');
    expect(lock.opening).toBe(0);
    lock.advance(920);
    expect(lock.opening).toBeCloseTo(0.5);
    lock.advance(600);
    expect(lock.phase).toBe('open');
    expect(lock.opening).toBe(1);
  });

  it('counts quick consecutive taps and lets a drag interrupt a queued turn', () => {
    const lock = new Mechanism(false);
    for (let i = 0; i < 5; i++) {
      lock.grab(0);
      lock.release(1);
      lock.advance(15);
    }
    lock.finish();
    expect(lock.word).toBe('AINCI');
    lock.step(0, 1);
    lock.grab(0);
    lock.drag(-1.2);
    lock.release();
    lock.finish();
    expect(lock.word).toBe('ZINCI');
  });

  it('can interrupt the intro, auto-solve, replay and relock with reduced motion', () => {
    const lock = new Mechanism();
    lock.advance(375);
    lock.solve();
    lock.finish();
    expect(lock.phase).toBe('open');
    expect(lock.word).toBe(passcode);
    lock.close(true);
    lock.advance(600);
    expect(lock.opening).toBeCloseTo(0.5);
    lock.finish();
    expect(lock.phase).toBe('open');
    expect(lock.word).toBe(passcode);
    lock.close(false);
    lock.finish();
    expect(lock.phase).toBe('locked');
    expect(lock.opening).toBe(0);
    expect(lock.word).not.toBe(passcode);
  });

  it('can cancel an automatic solve with a shuffle', () => {
    const lock = new Mechanism(false);
    lock.solve();
    lock.advance(1200);
    lock.shuffle();
    lock.finish();
    expect(lock.word).not.toBe(passcode);
    expect(lock.phase).toBe('locked');
  });
});
