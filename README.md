# Animation pages

This Angular workspace is a gallery of six independently buildable animation pages. Choose a preview or **Surprise me**, then use **Gallery** to return. Each page loads its own animation on demand.

## Preview

Run `npm run build:preview` and open `dist/gallery.html` directly. The gallery and all six scenes work offline. For development, use an Angular 22 compatible Node version such as Node 24.15+ or 26 and open the [gallery](http://localhost:4200/) after starting the server.

```sh
npm ci
npm start
```

### [Forest River](http://localhost:4200/#/forest)

Click or tap to guide the fox to a bank or stepping stone. The outer edges lead into the woods. Focus the landscape and use the arrow keys to step or Enter to cross. When idle, the fox watches a firefly, lifts a paw and sniffs. The sun and moon buttons switch between evening and night. The scene stays still when the operating system requests reduced motion.

### [Lotus Lock](http://localhost:4200/#/lotus)

Enter **123** one digit at a time to see each lily pad glide to the centre of the lotus. Backspace sends a pad back. Pasting the PIN also works. Choose **Unlock** or press Enter to see the bloom, two koi and a journal entry. Choose **Relock** to start again. Move the pointer or tap the pond to make ripples. The PIN is a local animation demo and has no security function.

### [Cryptex](http://localhost:4200/#/cryptex)

Choose **Auto-solve** to watch the five marble rings turn and the cylinder slide open. To solve it yourself, drag the rings vertically, scroll, or tap their upper and lower halves to align **APPLE** between the pointers. Focus a ring to type the word or use the arrow keys. The speaker button enables mechanical sounds. Reduced motion makes the changes instant.

### [Forest Home](http://localhost:4200/#/forest-home)

This painted scene comes from the `forest-home` project. Move the pointer or tap to guide the fox between stones. Focus the scene to use the left and right arrows or press Space to pause and resume. The landscape and portrait paintings are included in the component.

### [Loading Rally](http://localhost:4200/#/rally)

Move the mouse without clicking or drag on a touchscreen to guide the slim paddle. The ball bounces off all four screen edges. Faster swings give it more speed. Focus the play area to use the arrow keys and Space to pause or resume. The game starts paused with reduced motion. The gallery loops the loading animation so you can keep playing.

### [Butterfly Trail](http://localhost:4200/#/butterflies)

Move the mouse or drag a finger to draw a fading trail of light. Hold still for a moment to gather the butterflies, then move the flock or release to scatter them. Each release, quick click or tap sends out a glowing ripple and changes the trail color. Focus the scene to steer with the arrow keys, hold Enter to gather, or press Space to pause and resume. The scene starts paused with reduced motion.

## Commands

| Command | Output |
| --- | --- |
| `npm run build` | Production app in `dist/gallery/browser` |
| `npm run build:preview` | Production app plus self-contained `gallery.html`, `forest.html`, `lotus.html`, `cryptex.html`, `forest-home.html`, `rally.html` and `butterflies.html` in `dist/` |
| `npm run build:lotus` | Angular library in `dist/lotus` |
| `npm run pack:lotus` | Installable `dist/animation-pages-lotus-0.1.0.tgz` |
| `npm run build:cryptex` | Angular library in `dist/cryptex` |
| `npm run pack:cryptex` | Installable `dist/animation-pages-cryptex-0.1.0.tgz` |
| `npm run build:forest` | Angular library in `dist/forest` |
| `npm run pack:forest` | Installable `dist/animation-pages-forest-0.1.0.tgz` |
| `npm run build:forest-home` | Angular library in `dist/forest-home` |
| `npm run pack:forest-home` | Installable `dist/animation-pages-forest-home-0.1.0.tgz` |
| `npm run build:rally` | Angular library in `dist/rally` |
| `npm run pack:rally` | Installable `dist/animation-pages-rally-0.1.0.tgz` |
| `npm run build:butterflies` | Angular library in `dist/butterflies` |
| `npm run pack:butterflies` | Installable `dist/animation-pages-butterflies-0.1.0.tgz` |
| `npm test` | Ring mechanism, fox movement, rally physics and butterfly flight tests |
| `npm run smoke:gallery` | Chrome checks on the offline gallery, including pad positions, the unlocked journal, Forest Home, Loading Rally and Butterfly Trail controls, navigation and reduced motion |
| `npm run smoke:cryptex` | Chrome checks on the offline Cryptex preview |
| `npm run smoke -- http://localhost:4200 artifacts/screens` | Forest River Chrome checks with screenshots, while the dev server runs |

The smoke checks use installed Chrome. Set `CHROME_BIN` to use another Chromium executable. Each accepts an absolute page URL (including `file://`) and an optional screenshot output directory.

## Use in another app

See the [Lotus Lock](src/app/lotus/README.md), [Cryptex](src/app/cryptex/README.md), [Forest River](src/app/forest/README.md), [Forest Home](src/app/forest-home/README.md), [Loading Rally](src/app/rally/README.md) and [Butterfly Trail](src/app/butterflies/README.md) guides for embedding each component. Only the Forest River demo wrapper in `src/app/forest-demo.ts` reads or writes a lighting preference.

## Add a page

1. Give the page its own folder under `src/app`. Keep its renderer, tests, component styles and dependencies inside that folder. Use the forest library's `public-api.ts`, `package.json` and `tsconfig.lib.json` as a pattern, with a unique package name.
2. Add a library project in `angular.json` with that folder as its root and a distinct output path. Export the standalone component through its public entry point.
3. Add the route, title, description and lazy component loader to `src/app/scenes.ts`. Import a WebP preview in `src/app/home.ts` and register it under the route name. The empty route opens the gallery. Add the route to `tools/standalone.mjs` for a separate offline entry point.
4. Build with `ng build <project>` and pack its own output with `npm pack ./dist/<project> --pack-destination dist`. The library has no dependency on the preview app or its router.

## Forest River source map

- `forest-page.*` provides projected content, click, touch and keyboard handling, accessible lighting controls and lifecycle cleanup.
- `scene.ts` uses a single animation clock. Cached landscape layers are recreated on size or lighting changes. The clock stops in a background tab or when the page leaves the viewport.
- `sky.ts`, `woods.ts`, `canopy.ts`, `banks.ts` and `river.ts` draw the scene from back to front. `drawing.ts` holds the common drawing helpers and seeded random generator.
- `crossing.ts` defines the stepping stones, bank landing points and fox movement. `fox.ts` draws the pose using a running gait, leap, idle breathing and a pivoting head and tail.
