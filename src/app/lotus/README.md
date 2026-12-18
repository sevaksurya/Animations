# Lotus Lock for Angular

`LotusPage` is a standalone Angular 22.3 component. Its SVG petals and lily pads react to a three-digit demo PIN. The canvas draws expanding ripples under the flower. The component respects reduced motion and needs no external images or router.

Run `npm run pack:lotus` in the animation workspace, copy the archive into your application and install it with `npm install ./animation-pages-lotus-0.1.0.tgz`.

```ts
import { Component } from '@angular/core';
import { LotusPage } from '@animation-pages/lotus';

@Component({
  selector: 'app-pond',
  imports: [LotusPage],
  template: '<lotus-page />',
})
export class Pond {}
```

The page fills the available width. Set `--lotus-height` to override its default minimum height of `100dvh`.

Each digit moves one lily pad to the centre under the flower. Deleting a digit reverses the movement. Enter or paste **123**, then press Enter or choose **Unlock**. The lotus blooms, two koi swim into view and a short entry appears on a journal page. Choose **Relock** to hide the entry, fold the petals and return the pads to their starting positions.

The PIN is visible in the page and checked entirely in memory. This component provides no authentication or data protection.
