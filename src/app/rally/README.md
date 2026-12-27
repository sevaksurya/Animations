# Loading Rally for Angular

`RallyPage` is a standalone Angular 22.3 loading screen. Move the mouse or drag a finger to hit the ball. Faster swings add speed. The ball rebounds from all four edges. Focus the play area to use the arrow keys and Space to pause or resume. With reduced motion enabled, press play to start.

## Install

Run `npm run pack:rally` in this workspace. Copy the archive from `dist` into your app and run

```sh
npm install ./animation-pages-rally-0.1.0.tgz
```

## Use while loading

Show the component for as long as the parent is waiting. The segmented bar loops independently of progress. Removing the component stops the game and releases the event listeners.

```ts
import { Component, input } from '@angular/core';
import { RallyPage } from '@animation-pages/rally';

@Component({
  selector: 'app-loading-screen',
  imports: [RallyPage],
  template: `
    @if (loading()) {
      <rally-page />
    } @else {
      <ng-content />
    }
  `,
})
export class LoadingScreen {
  readonly loading = input.required<boolean>();
}
```

The game fills its parent's width and uses `100dvh` by default. Set `--rally-height` on `rally-page` to change the height. The paddle, ball and loader use CSS and inline SVG.
