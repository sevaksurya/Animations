import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  model,
  NgZone,
  viewChild,
} from '@angular/core';
import { ForestScene } from './scene';

export type ForestMode = 'evening' | 'night';

@Component({
  selector: 'forest-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './forest-page.html',
  styleUrl: './forest-page.css',
  host: { '[class.night]': "mode() === 'night'" },
})
export class ForestPage {
  readonly mode = model<ForestMode>('evening');
  readonly controls = input(true);
  readonly paused = input(false);

  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('landscape');
  private scene?: ForestScene;

  protected callFox(event: MouseEvent) {
    if (event.detail === 0) {
      this.scene?.follow('cross');
      return;
    }
    const { left, width } = this.canvas().nativeElement.getBoundingClientRect();
    if (width) this.scene?.follow((event.clientX - left) / width);
  }

  protected step(event: Event, direction: 'left' | 'right') {
    event.preventDefault();
    this.scene?.follow(direction);
  }

  constructor() {
    const zone = inject(NgZone);
    const destroy = inject(DestroyRef);
    effect(() => {
      const night = this.mode() === 'night';
      const paused = this.paused();
      zone.runOutsideAngular(() => {
        this.scene?.setPaused(paused);
        this.scene?.setMode(night);
      });
    });

    afterNextRender(() =>
      zone.runOutsideAngular(() => {
        this.scene = new ForestScene(this.canvas().nativeElement, this.mode() === 'night', this.paused());
        destroy.onDestroy(() => this.scene?.destroy());
      }),
    );
  }
}
