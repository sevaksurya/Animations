# Cryptex for Angular

`CryptexPage` is a standalone Angular component inspired by the mechanical lock in Dan Brown’s _The Da Vinci Code_. The page draws its own artwork and synthesizes optional sound effects locally.

Run `npm run pack:cryptex` in the animation workspace, copy the archive from `dist` to your Angular app and install it with `npm install ./animation-pages-cryptex-0.1.0.tgz`.

```ts
import { Component } from '@angular/core';
import { CryptexPage } from '@animation-pages/cryptex';

@Component({
  selector: 'app-vault',
  imports: [CryptexPage],
  template: '<cryptex-page />',
})
export class Vault {}
```

The component fills the available width and uses a minimum height of `100dvh`. Set `--cryptex-height` on the element to change the minimum. The animation pauses when the page is offscreen or the guide is open. The operating system’s reduced-motion preference skips spinning and sliding.

In `mechanism.ts`, `initial` and `passcode` are five uppercase letters each. The rings accept A–Z and open automatically when the code lines up. The passcode is visible in the app and has no security function.
