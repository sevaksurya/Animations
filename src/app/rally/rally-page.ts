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
import { Point, Rally } from './rally';

@Component({
  selector: 'rally-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './rally-page.html',
  styleUrl: './rally-page.css',
})
export class RallyPage {
  protected readonly paused = signal(false);
  protected readonly hits = signal(0);

  private readonly table = viewChild.required<ElementRef<HTMLElement>>('table');
  private readonly bat = viewChild.required<ElementRef<HTMLElement>>('bat');
  private readonly ball = viewChild.required<ElementRef<HTMLElement>>('ball');
  private readonly keys = new Set<string>();
  private game?: Rally;
  private target?: Point;
  private lastTick = 0;
  private frame = 0;

  constructor() {
    const destroy = inject(DestroyRef);
    const zone = inject(NgZone);
    afterNextRender(() =>
      zone.runOutsideAngular(() => {
        const table = this.table().nativeElement;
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
        table.addEventListener('pointermove', this.point, options);
        table.addEventListener('pointerdown', this.point, options);
        table.addEventListener('pointerleave', this.release, options);
        table.addEventListener('pointercancel', this.release, options);
        table.addEventListener('keydown', this.key, options);
        table.addEventListener('keyup', this.key, options);
        table.addEventListener('blur', () => this.keys.clear(), options);
        window.addEventListener('blur', this.release, options);
        document.addEventListener('visibilitychange', this.refresh, options);
        const observer = new ResizeObserver(this.layout);
        observer.observe(table);
        this.layout();
        destroy.onDestroy(() => {
          events.abort();
          observer.disconnect();
          cancelAnimationFrame(this.frame);
        });
      }),
    );
  }

  protected space(event: Event) {
    event.preventDefault();
    if (!(event as KeyboardEvent).repeat) this.toggle();
  }

  protected toggle() {
    this.paused.update((paused) => !paused);
    this.refresh();
  }

  private readonly layout = () => {
    const table = this.table().nativeElement;
    const { width, height } = table.getBoundingClientRect();
    if (!width || !height) return;
    if (this.game?.width === width && this.game.height === height) return;
    if (this.game) this.game.resize(width, height);
    else this.game = new Rally(width, height);
    const { bat, ball } = this.game;
    table.style.setProperty('--bat-width', bat.width + 'px');
    table.style.setProperty('--bat-height', bat.radius * 2 + 'px');
    table.style.setProperty('--ball', ball.radius * 2 + 'px');
    this.refresh();
  };

  private readonly refresh = () => {
    cancelAnimationFrame(this.frame);
    this.release();
    this.lastTick = 0;
    if (!this.game || document.hidden) return;
    this.paint(this.game);
    if (!this.paused()) this.frame = requestAnimationFrame(this.tick);
  };

  private readonly release = () => {
    this.keys.clear();
    this.target = undefined;
  };

  private readonly point = (event: PointerEvent) => {
    if (!event.isPrimary || !this.game || this.paused()) return;
    const table = this.table().nativeElement;
    const { left, top } = table.getBoundingClientRect();
    if (event.type === 'pointerdown') table.setPointerCapture(event.pointerId);
    const x = event.clientX - left;
    const y = event.clientY - top;
    if (!this.target || (event.type === 'pointerdown' && event.pointerType !== 'mouse')) {
      this.game.place(x, y);
    }
    this.target = { x, y };
  };

  private readonly key = (event: KeyboardEvent) => {
    if (!event.key.startsWith('Arrow') || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    if (event.type === 'keyup') this.keys.delete(event.key);
    else if (!this.paused()) {
      this.target = undefined;
      this.keys.add(event.key);
    }
  };

  private readonly tick = (now: number) => {
    const game = this.game!;
    const dt = this.lastTick ? Math.min(0.06, (now - this.lastTick) / 1000) : 0;
    this.lastTick = now;
    let aim = this.target;
    if (this.keys.size) {
      const pressed = (direction: string) => Number(this.keys.has('Arrow' + direction));
      const step = game.speed * 1.65 * dt;
      aim = {
        x: game.bat.x + step * (pressed('Right') - pressed('Left')),
        y: game.bat.y + step * (pressed('Down') - pressed('Up')),
      };
    }
    game.advance(dt, aim);
    this.paint(game);
    this.frame = requestAnimationFrame(this.tick);
  };

  private paint({ bat, ball, hits }: Rally) {
    this.hits.set(hits);
    this.bat().nativeElement.style.transform = `translate(${bat.x}px, ${bat.y}px)`;
    const style = this.ball().nativeElement.style;
    style.transform = `translate(${ball.x}px, ${ball.y}px)`;
    style.setProperty('--direction', Math.atan2(ball.vy, ball.vx) + 'rad');
  }
}
