import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  NgZone,
  viewChild,
} from '@angular/core';
import { portrait, river } from './artwork';
import { ForestScene } from './forest-scene';

@Component({
  selector: 'forest-home-page',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './forest-home-page.html',
  styleUrl: './forest-home-page.css',
})
export class ForestHomePage {
  protected readonly portrait = portrait;
  protected readonly river = river;

  private readonly landscape = viewChild.required<ElementRef<HTMLElement>>('landscape');
  private readonly painting = viewChild.required<ElementRef<HTMLImageElement>>('painting');
  private readonly water = viewChild.required<ElementRef<HTMLCanvasElement>>('water');
  private readonly wildlife = viewChild.required<ElementRef<HTMLCanvasElement>>('wildlife');

  constructor() {
    const lifetime = inject(DestroyRef);
    const zone = inject(NgZone);
    afterNextRender(() =>
      zone.runOutsideAngular(() => {
        const scene = new ForestScene(
          this.landscape().nativeElement,
          this.painting().nativeElement,
          this.water().nativeElement,
          this.wildlife().nativeElement,
        );
        lifetime.onDestroy(() => scene.destroy());
      }),
    );
  }
}
