import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  NgZone,
  signal,
  viewChild,
} from '@angular/core';
import { Cylinder } from './cylinder';
import { alphabet, Mechanism, passcode, Phase } from './mechanism';
import { dust, paintSky } from './sky';
import { CryptexSound } from './sound';

interface Drag {
  pointer: number;
  y: number;
  start: number;
  pitch: number;
  moved: boolean;
}

@Component({
  selector: 'cryptex-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './cryptex-page.html',
  styleUrl: './cryptex-page.css',
})
export class CryptexPage {
  private readonly lock = new Mechanism();
  protected readonly target = passcode;
  protected readonly letters = alphabet;
  protected readonly word = signal(this.lock.word);
  protected readonly phase = signal<Phase>('locked');
  protected readonly audible = signal(false);
  protected readonly soundAvailable = signal(true);
  protected readonly pressed = signal(-1);
  protected readonly rings = [0, 1, 2, 3, 4];
  private readonly sky = viewChild.required<ElementRef<HTMLCanvasElement>>('sky');
  private readonly motes = viewChild.required<ElementRef<HTMLCanvasElement>>('motes');
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('cylinder');
  private readonly info = viewChild.required<ElementRef<HTMLDialogElement>>('info');
  private readonly sound = new CryptexSound();
  private drag?: Drag;
  private readonly scroll = { ring: -1, last: 0, delta: 0 };
  private paint = (_elapsed = 0) => {};

  constructor() {
    const destroy = inject(DestroyRef);
    const zone = inject(NgZone);
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    afterNextRender(() => zone.runOutsideAngular(() => this.mount(host, destroy)));
  }

  private mount(host: HTMLElement, destroy: DestroyRef) {
    const barrel = this.canvas().nativeElement.getContext('2d')!;
    const motes = this.motes().nativeElement.getContext('2d')!;
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const cylinder = new Cylinder();
    let visible = false;
    let frame = 0;
    let last = 0;
    let time = 0;
    let lastDust = -1;
    let extension = 0;
    const lock = this.lock;
    const extend = () => {
      barrel.canvas.style.transform = 'scale(' + (1 + extension * lock.opening) + ')';
    };
    this.soundAvailable.set(typeof AudioContext !== 'undefined');
    this.paint = (elapsed = 0) => {
      if (media.matches) lock.finish();
      else lock.advance(elapsed);
      const word = lock.word;
      if (this.word() !== word) {
        this.word.set(word);
        this.sound.tick();
      }
      if (this.phase() !== lock.phase) {
        if (lock.phase === 'opening' || lock.phase === 'closing') this.sound.slide(lock.phase === 'opening');
        this.phase.set(lock.phase);
      }
      barrel.clearRect(0, 0, barrel.canvas.width, barrel.canvas.height);
      cylinder.draw(barrel, lock.positions, lock.opening);
      extend();
    };
    const animate = (now: number) => {
      const elapsed = last ? Math.min(80, now - last) : 0;
      last = now;
      time += elapsed / 1000;
      if (lock.moving) this.paint(elapsed);
      if (time - lastDust >= 1 / 30) {
        dust(motes, time);
        lastDust = time;
      }
      frame = requestAnimationFrame(animate);
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      last = 0;
      this.paint();
      if (visible && !media.matches && !document.hidden && !this.info().nativeElement.open) {
        frame = requestAnimationFrame(animate);
      }
    };
    const resize = new ResizeObserver(() => {
      extension = Math.max(0, Math.min(0.32, (host.clientWidth * 0.95) / barrel.canvas.clientWidth - 1));
      extend();
      paintSky(this.sky().nativeElement);
      motes.canvas.width = motes.canvas.clientWidth;
      motes.canvas.height = motes.canvas.clientHeight;
      dust(motes, time);
    });
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      schedule();
    });
    const modal = this.info().nativeElement;
    const dialogState = new MutationObserver(schedule);
    dialogState.observe(modal, { attributes: true, attributeFilter: ['open'] });
    visibility.observe(host);
    resize.observe(host);
    media.addEventListener('change', schedule);
    document.addEventListener('visibilitychange', schedule);
    this.paint();
    destroy.onDestroy(() => {
      cancelAnimationFrame(frame);
      resize.disconnect();
      visibility.disconnect();
      dialogState.disconnect();
      media.removeEventListener('change', schedule);
      document.removeEventListener('visibilitychange', schedule);
      this.sound.destroy();
    });
  }

  protected toggleSound() {
    if (this.audible()) {
      this.sound.disable();
      this.audible.set(false);
    } else if (this.sound.enable()) {
      this.audible.set(true);
      this.sound.tick();
    } else this.soundAvailable.set(false);
  }

  protected action(primary: boolean) {
    this.drag = undefined;
    this.pressed.set(-1);
    if (this.phase() === 'open') this.lock.close(primary);
    else if (!primary) this.lock.shuffle();
    else if (this.phase() === 'locked') this.lock.solve();
    else this.lock.finish();
    this.paint();
  }

  protected grab(event: PointerEvent, i: number) {
    if (event.button !== 0 || !event.isPrimary || this.drag || this.phase() !== 'locked') return;
    const ring = event.currentTarget as HTMLElement;
    ring.setPointerCapture(event.pointerId);
    this.lock.grab(i);
    this.pressed.set(i);
    this.drag = {
      pointer: event.pointerId,
      y: event.clientY,
      start: this.lock.positions[i],
      pitch: Math.max(26, ring.clientWidth * 0.51),
      moved: false,
    };
  }

  protected move(event: PointerEvent) {
    const drag = this.drag;
    if (!drag || drag.pointer !== event.pointerId) return;
    const dy = drag.y - event.clientY;
    drag.moved ||= Math.abs(dy) > 4;
    if (!drag.moved) return;
    this.lock.drag(drag.start + dy / drag.pitch);
    this.paint();
  }

  protected release(event: PointerEvent) {
    if (this.drag?.pointer !== event.pointerId) return;
    const bounds = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const tap = !this.drag.moved && event.type === 'pointerup';
    this.lock.release(tap ? (event.clientY < bounds.top + bounds.height / 2 ? -1 : 1) : 0);
    this.pressed.set(-1);
    this.drag = undefined;
    this.paint();
  }

  protected wheel(event: WheelEvent, i: number) {
    if (!event.deltaY || event.ctrlKey || this.phase() !== 'locked') return;
    event.preventDefault();
    const scroll = this.scroll;
    if (i !== scroll.ring || event.timeStamp - scroll.last > 180 || scroll.delta * event.deltaY < 0) {
      scroll.delta = 0;
    }
    scroll.last = event.timeStamp;
    scroll.ring = i;
    scroll.delta += event.deltaY;
    if (event.deltaMode === WheelEvent.DOM_DELTA_PIXEL && Math.abs(scroll.delta) < 35) return;
    this.lock.step(i, Math.sign(scroll.delta));
    scroll.delta = 0;
    this.paint();
  }

  protected key(event: KeyboardEvent, i: number) {
    if (event.altKey || event.ctrlKey || event.metaKey || this.phase() !== 'locked') return;
    const key = event.key;
    const ring = event.currentTarget as HTMLElement;
    const letter = /^[a-z]$/i.test(key);
    if (key === 'ArrowUp' || key === 'ArrowDown') this.lock.step(i, key === 'ArrowUp' ? 1 : -1);
    else if (key === 'Home' || key === 'End') this.lock.step(i, 0, key === 'Home' ? 'A' : 'Z');
    else if (letter) this.lock.step(i, 0, key.toUpperCase());
    else if (key !== 'ArrowLeft' && key !== 'ArrowRight') return;
    if (letter || key === 'ArrowRight') (ring.nextElementSibling as HTMLElement | null)?.focus();
    if (key === 'ArrowLeft') (ring.previousElementSibling as HTMLElement | null)?.focus();
    event.preventDefault();
    this.paint();
  }
}
