export const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const passcode = 'APPLE';
const initial = 'VINCI';
const indices = (word: string) => Array.from(word, (c) => alphabet.indexOf(c));
const wrap = (i: number) => ((i % 26) + 26) % 26;
const nearest = (start: number, index: number) => index + 26 * Math.round((start - index) / 26);

interface Turn {
  start: number;
  end: number;
  duration: number;
  elapsed: number;
  manual: boolean;
}

export type Phase = 'locked' | 'solving' | 'opening' | 'open' | 'closing';

export class Mechanism {
  readonly positions = indices(initial);
  phase: Phase = 'locked';
  opening = 0;
  private readonly turns: (Turn | undefined)[] = [];
  private held?: { ring: number; tapOrigin: number };
  private elapsed = 0;
  private replay = false;

  constructor(intro = true) {
    if (intro) {
      this.positions.forEach((_, i) => (this.positions[i] += (i % 2 ? 1 : -1) * (9 + i)));
      this.sequence(initial, false);
    }
  }

  get moving() {
    return this.phase === 'opening' || this.phase === 'closing' || this.turns.some(Boolean);
  }

  get word() {
    return this.positions.map((v) => alphabet[wrap(Math.round(v))]).join('');
  }

  private manualTarget(i: number) {
    const pending = this.turns[i];
    return pending?.manual ? pending.end : Math.round(this.positions[i]);
  }

  private turn(i: number, end: number, duration: number, manual: boolean, delay = 0) {
    this.turns[i] = { start: this.positions[i], end, duration, elapsed: -delay, manual };
  }

  private sequence(word: string, solve: boolean) {
    this.phase = solve || this.replay ? 'solving' : 'locked';
    this.held = undefined;
    indices(word).forEach((target, i) => {
      const start = this.positions[i];
      let end = nearest(start, target);
      if (Math.abs(end - start) < 4) end += end > start ? -26 : 26;
      this.turn(i, end, (solve ? 1680 : 1090) + 80 * i, false, i * (solve ? 230 : 110));
    });
  }

  shuffle() {
    this.replay = false;
    let word = this.positions.map(() => alphabet[Math.floor(Math.random() * 26)]).join('');
    while (word === passcode || word === this.word) {
      word = alphabet[wrap(alphabet.indexOf(word[0]) + 1)] + word.slice(1);
    }
    this.sequence(word, false);
  }

  solve() {
    this.sequence(passcode, true);
  }

  close(replay: boolean) {
    this.phase = 'closing';
    this.elapsed = 0;
    this.replay = replay;
  }

  step(i: number, delta: number, letter?: string) {
    if (this.phase !== 'locked' || this.held !== undefined) return;
    const current = this.manualTarget(i);
    const end = letter ? nearest(current, alphabet.indexOf(letter)) : current + delta;
    this.turn(i, end, letter ? 420 : 205, true);
  }

  grab(i: number) {
    this.held = { ring: i, tapOrigin: this.manualTarget(i) };
    this.turns[i] = undefined;
  }

  drag(position: number) {
    if (this.held) this.positions[this.held.ring] = position;
  }

  release(delta = 0) {
    if (this.held === undefined) return;
    const { ring, tapOrigin } = this.held;
    this.held = undefined;
    // Taps accumulate even when the previous click is still settling. A drag
    // instead takes hold of the real angular position and snaps from there.
    this.turn(ring, delta ? tapOrigin + delta : Math.round(this.positions[ring]), 165, true);
  }

  advance(milliseconds: number) {
    if (this.phase === 'opening' || this.phase === 'closing') {
      this.elapsed += milliseconds;
      const opening = this.phase === 'opening';
      const t = Math.max(0, Math.min(1, this.elapsed / 1200));
      const eased = t * t * (3 - 2 * t);
      this.opening = opening ? eased : 1 - eased;
      if (t === 1) {
        if (opening) this.phase = 'open';
        else if (this.replay) this.sequence(initial, false);
        else this.shuffle();
      }
      return;
    }
    this.turns.forEach((turn, i) => {
      if (!turn) return;
      turn.elapsed += milliseconds;
      if (turn.elapsed < 0) return;
      const t = Math.min(1, turn.elapsed / turn.duration);
      const eased = 1 - (1 - t) ** 3 * (1 + 3 * t);
      this.positions[i] = turn.start + (turn.end - turn.start) * eased;
      if (t === 1) {
        this.positions[i] = wrap(turn.end);
        this.turns[i] = undefined;
      }
    });
    if (this.held !== undefined || this.moving || this.phase === 'open') return;
    if (this.replay) {
      this.replay = false;
      this.solve();
    } else if (this.word === passcode) {
      this.elapsed = -320;
      this.phase = 'opening';
    }
  }

  finish() {
    while (this.moving) this.advance(5000);
  }
}
