import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { chromium } from 'playwright-core';

const [, , url = 'http://localhost:4200', output] = process.argv;
const forest = new URL(url);
forest.hash = '/forest';
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch(
  process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' },
);
const issues = [];

async function checkScene(name, viewport, options = {}) {
  const page = await browser.newPage({ viewport, ...options });
  page.setDefaultTimeout(10_000);
  page.on('pageerror', (error) => issues.push(`${name} ${error.stack}`));
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) issues.push(`${name} ${message.text()}`);
  });
  const mode = (name, pressed) => page.getByRole('button', { name, exact: true, pressed });
  const checkMode = async (evening) => {
    await mode('Evening', evening).waitFor();
    await mode('Night', !evening).waitFor();
  };
  const capture = async (state) => {
    if (output) await page.screenshot({ path: join(output, `${name}-${state}.png`) });
  };

  const scene = page.locator('forest-page');
  const ready = async (evening) => {
    await checkMode(evening);
    await scene.locator('canvas:visible').first().waitFor();
    await page.evaluate(
      () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))),
    );
  };
  await page.goto(forest.href);
  await ready(true);
  const layout = await scene.evaluate((element) => {
    const { x, y, width, height } = element.getBoundingClientRect();
    const { scrollWidth, scrollHeight } = document.documentElement;
    return [x, y, width, height, scrollWidth, scrollHeight];
  });
  const { width, height } = viewport;
  assert.deepEqual(layout, [0, 0, width, height, width, height], `${name} should fill the viewport`);

  // Compare rendered pixels independently of any CSS transitions on the controls.
  const frame = () =>
    scene.locator('canvas:visible').evaluateAll((layers) => layers.map((canvas) => canvas.toDataURL()));
  const changed = (a, b) => a.length !== b.length || a.some((data, index) => data !== b[index]);
  const evening = await frame();
  if (!options.hasTouch) await page.mouse.move(width * 0.7, height * 0.84);
  await page.waitForTimeout(500);
  assert.equal(
    changed(evening, await frame()),
    options.reducedMotion !== 'reduce',
    `${name} motion preference`,
  );
  await capture('evening');

  // Check the dark torso above each stone so flowing water and idle gestures
  // cannot be mistaken for a crossing.
  const foxAt = await scene.locator('canvas').evaluateHandle((canvas) => {
    const patch = document.createElement('canvas');
    patch.width = patch.height = 10;
    const ctx = patch.getContext('2d', { willReadFrequently: true });
    const [first, last] =
      canvas.width / canvas.height < 830 / 900
        ? [
            [0.289, 754],
            [0.706, 742],
          ]
        : [
            [0.32, 733],
            [0.701, 754],
          ];
    return (far) => {
      const [x, y] = far ? last : first;
      ctx.drawImage(canvas, canvas.width * x - 5, (canvas.height * y) / 900 - 5, 10, 10, 0, 0, 10, 10);
      const pixels = ctx.getImageData(0, 0, 10, 10).data;
      let dark = 0;
      for (let i = 0; i < pixels.length; i += 4) if (pixels[i] < 70) dark++;
      return dark > 65;
    };
  });
  assert.ok(await foxAt.evaluate((read) => read(false)), 'Hover should leave the fox on the first stone');
  assert.equal(await foxAt.evaluate((read) => read(true)), false);
  if (options.hasTouch) await page.touchscreen.tap(width * 0.7, height * 0.84);
  else await page.mouse.click(width * 0.7, height * 0.84);
  if (options.reducedMotion === 'reduce') {
    await page.waitForTimeout(180);
    assert.equal(changed(evening, await frame()), false);
  } else {
    await page.waitForFunction((read) => read(true), foxAt, { polling: 100, timeout: 6500 });
    await capture('arrival');
  }
  await foxAt.dispose();

  for (const x of [4, width - 4]) {
    if (options.hasTouch) await page.touchscreen.tap(x, height * 0.87);
    else await page.mouse.click(x, height * 0.87);
  }
  await mode('Night', false).click();
  await checkMode(false);
  await page.reload();
  await ready(false);
  if (options.reducedMotion === 'reduce') {
    assert.ok(changed(evening, await frame()), 'Night should change the static canvas');
  }
  await capture('night');
  await mode('Evening', false).click();
  await checkMode(true);
  await page.close();
  console.log(`${name} passed`);
}

try {
  await checkScene('desktop', { width: 1440, height: 900 });
  await checkScene('phone', { width: 390, height: 844 }, { isMobile: true, hasTouch: true });
  await checkScene('reduced', { width: 1024, height: 768 }, { reducedMotion: 'reduce' });
  assert.deepEqual(issues, [], 'Unexpected browser warnings or errors');
} finally {
  await browser.close();
}
