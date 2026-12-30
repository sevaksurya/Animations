# Butterfly Trail for Angular

`ButterfliesPage` is a standalone Angular 22.3 component. Move the pointer or drag a finger to draw a slowly fading trail that butterflies follow. Press and hold in one spot for about a quarter of a second to gather them, then move to guide the flock. Release to scatter the butterflies, send out a glowing ripple and change the trail color. A quick click or tap does the same without gathering first.

## Install

Run `npm run pack:butterflies` in this workspace. Copy the archive from `dist` into your app and run

```sh
npm install ./animation-pages-butterflies-0.1.0.tgz
```

## Embed the scene

```ts
import { Component } from '@angular/core';
import { ButterfliesPage } from '@animation-pages/butterflies';

@Component({
  selector: 'app-root',
  imports: [ButterfliesPage],
  template: '<butterflies-page />',
})
export class App {}
```

Focus the scene to steer with the arrow keys. Hold Enter to gather the butterflies and release it to scatter them. Press Space to pause and resume. With reduced motion enabled, choose **Resume animation** to start.

## Artwork and motion

The Blue Morpho, Monarch, Tiger Swallowtail and Purple Emperor use separate wings, undersides, bodies, legs and antennae. The component embeds the four texture atlases for offline use. `anatomy.ts` records the pivots and rectangles from the artwork manifests.

`profiles.ts` contains the motion curves from the Monarch, Tiger Swallowtail and Purple Emperor packs. The wingbeats play at 40% speed to keep the strokes visible. The Blue Morpho uses a procedural wingbeat.

`breeze.ts` draws swaying foreground flowers and grass over the meadow. After seven seconds of inactivity, individual butterflies take turns resting on the moving flowers. Moving the pointer or tapping the meadow interrupts a visit.
