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
import { meadow, portrait } from './artwork';
import type { Species } from './anatomy';
import { Flight } from './flight';
import { colors, Light } from './light';
import { morphoAtlas } from './morpho-atlas';
import { monarchAtlas, purpleAtlas, tigerAtlas } from './specimens';

const holdDelay = 260;

@Component({
  selector: 'butterflies-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './butterflies-page.html',
  styleUrl: './butterflies-page.css',
})
export class ButterfliesPage {
  protected readonly meadow = meadow;
  protected readonly portrait = portrait;
  protected readonly selected = signal(colors[0]);
  protected readonly paused = signal(false);
  protected readonly drawing = signal(false);
  protected readonly expandable = signal(false);
  protected readonly expanded = signal(false);
  private readonly host = inject(ElementRef<HTMLElement>).nativeElement;
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly keys = new Set<string>();
  private readonly atlases = {} as Record<Species, HTMLImageElement>;
  private press?: { id: number | 'keyboard'; x: number; y: number; since: number };
  private flight?: Flight;
  private light?: Light;
  private last = 0;
  private frame = 0;

  constructor() {
    const lifetime = inject(DestroyRef);
    const zone = inject(NgZone);
    afterNextRender(() =>
      zone.runOutsideAngular(() => {
        const canvas = this.canvas().nativeElement;
        const events = new AbortController();
        const options = { signal: events.signal };
        const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
        this.paused.set(motion.matches);
        motion.addEventListener(
          'change',
          () => {
            if (motion.matches && !this.paused()) this.toggle();
          },
          options,
        );
        this.expandable.set(document.fullscreenEnabled);
        document.addEventListener(
          'fullscreenchange',
          () => {
            this.expanded.set(document.fullscreenElement === this.host);
          },
          options,
        );
        document.addEventListener('visibilitychange', this.refresh, options);
        canvas.addEventListener('pointermove', this.point, options);
        canvas.addEventListener('pointerdown', this.point, options);
        canvas.addEventListener('pointerup', this.release, options);
        canvas.addEventListener('pointercancel', this.cancelPointer, options);
        canvas.addEventListener('lostpointercapture', this.cancelPointer, options);
        canvas.addEventListener(
          'contextmenu',
          (event) => {
            if (this.press) event.preventDefault();
          },
          options,
        );
        canvas.addEventListener('keydown', this.key, options);
        canvas.addEventListener('keyup', this.key, options);
        canvas.addEventListener('blur', this.cancel, options);
        window.addEventListener('blur', this.cancel, options);
        const observer = new ResizeObserver(this.layout);
        const sources = { morpho: morphoAtlas, monarch: monarchAtlas, tiger: tigerAtlas, emperor: purpleAtlas };
        let pending = Object.keys(sources).length;
        const ready = () => {
          if (--pending === 0) {
            observer.observe(canvas);
            this.layout();
          }
        };
        for (const species of Object.keys(sources) as Species[]) {
          const image = new Image();
          this.atlases[species] = image;
          image.addEventListener('load', ready, options);
          image.src = sources[species];
        }
        lifetime.onDestroy(() => {
          events.abort();
          observer.disconnect();
          cancelAnimationFrame(this.frame);
        });
      }),
    );
  }

  protected async fullscreen() {
    try {
      if (this.expanded()) await document.exitFullscreen();
      else await this.host.requestFullscreen();
    } catch {
      // Embedded galleries can restrict fullscreen access.
      this.expandable.set(false);
    }
  }

  private scatter() {
    this.press = undefined;
    if (!this.light || !this.flight || this.paused()) return;
    const color = colors[(colors.indexOf(this.selected()) + 1) % colors.length];
    this.selected.set(color);
    this.light.hue = color.hue;
    const { x, y } = this.flight.pointer;
    this.flight.move(x, y);
    this.drawing.set(true);
    this.flight.scatter();
    this.light.burst(x, y);
  }

  protected toggle() {
    this.paused.update((value) => !value);
    this.refresh();
  }

  private readonly layout = () => {
    const canvas = this.canvas().nativeElement;
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio, 2);
    if (
      this.flight?.width === width &&
      this.flight.height === height &&
      canvas.width === Math.round(width * ratio)
    )
      return;
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    const c = canvas.getContext('2d')!;
    c.scale(ratio, ratio);
    this.flight = new Flight(width, height);
    this.light = new Light(c, this.flight, this.atlases);
    this.light.hue = this.selected().hue;
    this.drawing.set(false);
    this.refresh();
  };

  private readonly point = (event: PointerEvent) => {
    if (!event.isPrimary || this.paused() || !this.flight) return;
    if (this.press && this.press.id !== event.pointerId) return;
    const canvas = this.canvas().nativeElement;
    const { left, top } = canvas.getBoundingClientRect();
    const x = event.clientX - left,
      y = event.clientY - top;
    const down = event.type === 'pointerdown';
    if (down && event.button !== 0) return;
    if (down) {
      canvas.setPointerCapture(event.pointerId);
      this.press = { id: event.pointerId, x, y, since: event.timeStamp };
    } else if (
      this.press &&
      event.timeStamp - this.press.since < holdDelay &&
      Math.hypot(x - this.press.x, y - this.press.y) > 9
    ) {
      // A drag that starts before the hold threshold is just a drawing stroke.
      this.press = undefined;
    }
    this.drawing.set(true);
    this.flight.move(x, y, down && event.pointerType !== 'mouse');
  };

  private readonly release = (event: PointerEvent) => {
    if (!event.isPrimary || event.button !== 0 || this.press?.id !== event.pointerId) return;
    this.point(event);
    if (!this.press) return;
    this.scatter();
  };

  private readonly cancelPointer = (event: PointerEvent) => {
    if (this.press?.id === event.pointerId) this.cancel();
  };

  private readonly cancel = () => {
    this.press = undefined;
    this.keys.clear();
    this.flight?.stopGathering();
  };

  private readonly key = (event: KeyboardEvent) => {
    if (event.type === 'keydown' && (event.ctrlKey || event.metaKey || event.altKey)) return;
    if (event.code === 'Space') {
      event.preventDefault();
      if (event.type === 'keydown' && !event.repeat) this.toggle();
    } else if (event.key === 'Enter') {
      event.preventDefault();
      if (event.type === 'keydown' && !event.repeat && !this.press && !this.paused() && this.flight) {
        this.press = { id: 'keyboard', ...this.flight.pointer, since: event.timeStamp };
      } else if (event.type === 'keyup' && this.press?.id === 'keyboard') this.scatter();
    } else if (event.key.startsWith('Arrow')) {
      event.preventDefault();
      if (event.type === 'keyup') this.keys.delete(event.key);
      else if (!this.paused()) this.keys.add(event.key);
    }
  };

  private readonly refresh = () => {
    cancelAnimationFrame(this.frame);
    this.cancel();
    this.last = 0;
    if (document.hidden || !this.light) return;
    this.light.draw();
    if (!this.paused()) this.frame = requestAnimationFrame(this.tick);
  };

  private readonly tick = (now: number) => {
    const dt = this.last ? Math.min(0.065, (now - this.last) / 1000) : 0;
    this.last = now;
    const flight = this.flight!;
    if (this.press && !flight.gathering && now - this.press.since >= holdDelay) {
      this.drawing.set(true);
      flight.gather();
    }
    if (this.keys.size) {
      const { x, y } = flight.pointer;
      const step = (direction: string) => (this.keys.has('Arrow' + direction) ? dt * flight.scale * 450 : 0);
      this.drawing.set(true);
      flight.move(
        Math.max(0, Math.min(flight.width, x + step('Right') - step('Left'))),
        Math.max(0, Math.min(flight.height, y + step('Down') - step('Up'))),
      );
    }
    flight.advance(dt);
    this.light!.draw();
    this.frame = requestAnimationFrame(this.tick);
  };
}
