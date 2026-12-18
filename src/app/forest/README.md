# Forest River for Angular

`ForestPage` is a standalone Angular 22.3 component. It renders a full-width animated scene with evening and night modes. The package includes all artwork as code. No external images, fonts, global styles, or router setup are required.

## Install

Copy the built archive into your application's directory and run

```sh
npm install ./animation-pages-forest-0.1.0.tgz
```

Import the component and place your own tiles inside it. Leave the element empty for just the landscape.

```ts
import { Component, signal } from '@angular/core';
import { ForestPage, type ForestMode } from '@animation-pages/forest';

@Component({
  selector: 'app-home',
  imports: [ForestPage],
  template: `
    <forest-page [(mode)]="lighting">
      <main class="tiles"><ng-content /></main>
    </forest-page>
  `,
  styles: '.tiles { width: min(90%, 52rem); margin-inline: auto; padding-top: 16dvh; }',
})
export class Home {
  readonly lighting = signal<ForestMode>('evening');
}
```

| Setting           | Default     | Behavior                                                                                |
| ----------------- | ----------- | --------------------------------------------------------------------------------------- |
| `[(mode)]`        | `'evening'` | Accepts `'evening'` or `'night'`. The buttons emit `modeChange`.                        |
| `[controls]`      | `true`      | Set to `false` to remove both buttons.                                                  |
| `[paused]`        | `false`     | Freezes motion and fox interaction. The lighting can still change.                      |
| `--forest-height` | `100dvh`    | Sets the minimum height. Use a CSS length such as `calc(100dvh - 64px)` below a header. |

For a host-managed theme, use `<forest-page [controls]="false" [mode]="dark() ? 'night' : 'evening'" />`, where `dark()` returns your app's current dark-mode setting. The component leaves preference storage to your app.

Click or tap the landscape to guide the fox to the nearest stone or riverbank. A click at either edge sends it into the woods for a moment before it returns to the nearest stone. The fox stays where it lands, watching a firefly, lifting a paw, wagging its tail and sniffing the ground. Hovering leaves its destination unchanged.

Focus the landscape with Tab. Press the left or right arrow to step between landing spots, or Enter or Space to cross the river. Projected content and lighting controls remain separate from the fox controls. The animation pauses offscreen. With reduced motion enabled, the landscape stays still and the lighting controls remain available.
