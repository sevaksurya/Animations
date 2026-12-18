# Forest Home for Angular

`ForestHomePage` is a standalone Angular 22.3 component adapted from the `forest-home` app. Move the pointer or tap to guide the fox along the river. Focus the landscape with Tab and use the left and right arrow keys to move one stop at a time. Space pauses or resumes the scene. Reduced motion keeps the water and trees still and moves the fox directly to each destination.

## Install

Run `npm run pack:forest-home` in the animation workspace and copy the archive from `dist` into your application. Then run

```sh
npm install ./animation-pages-forest-home-0.1.0.tgz
```

```ts
import { Component } from '@angular/core';
import { ForestHomePage } from '@animation-pages/forest-home';

@Component({
  selector: 'app-home',
  imports: [ForestHomePage],
  template: '<forest-home-page />',
})
export class Home {}
```

The scene fills the available width. Set `--forest-home-height` to override its default minimum height of `100dvh`. Place content between the component tags to display it above the scene.

## Artwork

The package includes the original landscape and portrait JPEGs as data URLs in `artwork.ts`. No public asset folder is needed. The browser selects the portrait painting for viewports at or below a 4∶5 aspect ratio. Each painting has its own river mask, tree outlines and fox landing points in `landscape.ts`. WebGL animates the water and foliage with a Canvas 2D fallback.
