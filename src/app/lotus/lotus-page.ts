import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  NgZone,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { LotusKoi } from './koi';
import { RipplePond } from './pond';

@Component({
  selector: 'lotus-page',
  imports: [LotusKoi],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './lotus-page.html',
  styleUrl: './lotus-page.css',
  host: { '[class.open]': 'unlocked()' },
})
export class LotusPage {
  private readonly injector = inject(Injector);
  protected readonly pin = '123';
  protected readonly digits = signal(['', '', '']);
  protected readonly count = computed(() => this.digits().filter(Boolean).length);
  protected readonly error = signal(false);
  protected readonly unlocked = signal(false);
  protected readonly angles = Array.from({ length: 8 }, (_, i) => i * 45);
  protected readonly stamen = Array.from({ length: 24 }, (_, i) => i * 15);
  protected readonly pads = [
    'translate(115 -25) rotate(45) scale(.9)',
    'translate(-95 -54) rotate(190) scale(1.1)',
    'translate(-10 134) rotate(310) scale(.65)',
  ];

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('surface');
  private readonly flower = viewChild.required<ElementRef<SVGSVGElement>>('flower');
  private readonly fields = viewChildren<ElementRef<HTMLInputElement>>('digit');
  private pond?: RipplePond;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroy = inject(DestroyRef);
    const zone = inject(NgZone);
    afterNextRender(() => {
      if (matchMedia('(pointer: fine)').matches) this.focus(0);
      zone.runOutsideAngular(() => {
        const pond = (this.pond = new RipplePond(this.canvas().nativeElement));
        const events = new AbortController();
        const options = { passive: true, signal: events.signal };
        host.addEventListener('pointermove', (e) => pond.move(e.clientX, e.clientY), options);
        host.addEventListener(
          'pointerdown',
          (e) => {
            if (!(e.target as Element).closest('form')) pond.splash(e.clientX, e.clientY);
          },
          options,
        );
        host.addEventListener('pointerleave', () => pond.leave(), options);
        host.addEventListener('pointercancel', () => pond.leave(), options);
        this.ripple();
        destroy.onDestroy(() => {
          events.abort();
          pond.destroy();
        });
      });
    });
  }

  private ripple() {
    const { x, y, width, height } = this.flower().nativeElement.getBoundingClientRect();
    this.pond?.splash(x + width / 2, y + height / 2);
  }

  private focus(index: number) {
    this.fields()[index].nativeElement.focus({ preventScroll: true });
  }

  protected enter(i: number, field: HTMLInputElement) {
    const values = field.value.replace(/\D/g, '');
    const next = this.digits().slice();
    // A paste or mobile autofill can supply all three digits in one input event.
    const index = values.length >= next.length ? 0 : i;
    const digits = values.slice(0, next.length - index);
    if (!field.value) next[index] = '';
    for (let j = 0; j < digits.length; j++) next[index + j] = digits[j];
    field.value = next[i];
    this.digits.set(next);
    this.error.set(false);
    if (digits.length) this.focus(Math.min(index + digits.length, next.length - 1));
    if (field === document.activeElement) field.select();
  }

  protected backspace(e: Event, i: number) {
    if (!i || this.digits()[i]) return;
    e.preventDefault();
    this.fields()[i - 1].nativeElement.value = '';
    this.focus(i - 1);
    this.digits.update((values) => values.map((digit, index) => (index === i - 1 ? '' : digit)));
  }

  protected submit(e: Event, button: HTMLButtonElement) {
    e.preventDefault();
    if (this.unlocked()) {
      this.unlocked.set(false);
      this.ripple();
    } else if (this.count() !== this.pin.length) {
      this.focus(this.digits().indexOf(''));
      return;
    } else if (this.digits().join('') === this.pin) {
      this.unlocked.set(true);
      this.ripple();
    } else {
      this.error.set(true);
    }
    // Enter can arrive before Angular has rendered the last input event.
    button.form?.reset();
    this.digits.set(['', '', '']);
    afterNextRender(
      () => {
        if (this.unlocked()) button.focus({ preventScroll: true });
        else this.focus(0);
      },
      { injector: this.injector },
    );
  }
}
