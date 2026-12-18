import { Component, signal } from '@angular/core';
import { ForestPage, type ForestMode } from './forest/public-api';

const key = 'animation-pages.forest.mode';

function initialMode(): ForestMode {
  try {
    return localStorage.getItem(key) === 'night' ? 'night' : 'evening';
  } catch {
    return 'evening';
  }
}

@Component({
  imports: [ForestPage],
  template: '<forest-page [mode]="lighting()" (modeChange)="change($event)" />',
})
export class ForestDemo {
  protected readonly lighting = signal(initialMode());

  protected change(mode: ForestMode) {
    this.lighting.set(mode);
    try {
      localStorage.setItem(key, mode);
    } catch {
      // Storage may be blocked. The current tab still follows the selected mode.
    }
  }
}
