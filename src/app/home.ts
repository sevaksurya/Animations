import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { scenes } from './scenes';
import forest from './previews/forest.webp';
import lotus from './previews/lotus.webp';
import cryptex from './previews/cryptex.webp';
import home from './previews/forest-home.webp';
import rally from './previews/rally.webp';
import butterflies from './previews/butterflies.webp';

@Component({
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home {
  private readonly router = inject(Router);
  protected readonly scenes = scenes;
  protected readonly previews: Record<string, string> = {
    forest,
    lotus,
    cryptex,
    'forest-home': home,
    rally,
    butterflies,
  };
  protected readonly orbits = Array.from({ length: 15 }, (_, i) => i);

  protected surprise() {
    const scene = scenes[Math.floor(Math.random() * scenes.length)];
    this.router.navigateByUrl('/' + scene.path);
  }
}
