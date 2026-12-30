import { build } from 'esbuild';
import { readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// Inline the compiled lazy routes and Angular runtime so the previews can open on file://.
const dir = 'dist/gallery/browser';
const files = await readdir(dir);
const main = files.find((file) => /^main-.*\.js$/.test(file));
const css = files.find((file) => /^styles-.*\.css$/.test(file));
if (!main || !css) throw new Error('Build the production gallery first.');
const bundle = await build({
  entryPoints: [join(dir, main)],
  bundle: true,
  minify: true,
  format: 'iife',
  write: false,
});
const html = (await readFile('src/index.html', 'utf8'))
  // Keep hash navigation on the current file even when the user renames it.
  .replace(/<base\b[^>]*>/i, '')
  .replace('</head>', `<style>${await readFile(join(dir, css), 'utf8')}</style></head>`)
  .replace('</body>', () => `<script>${bundle.outputFiles[0].text}</script></body>`);
await writeFile('dist/gallery.html', html);
for (const [path, title] of Object.entries({
  forest: 'Forest River',
  lotus: 'Lotus Lock',
  cryptex: 'Cryptex',
  'forest-home': 'Forest Home',
  rally: 'Loading Rally',
  butterflies: 'Butterfly Trail',
})) {
  const preview = html.replace(
    /<title>.*?<\/title>/,
    `<title>${title}</title><script>if (!location.hash) location.replace("#/${path}");</script>`,
  );
  await writeFile(`dist/${path}.html`, preview);
}
console.log('Wrote the offline gallery and individual scene previews to dist/');
