import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const [, , url = pathToFileURL('dist/cryptex.html').href, output] = process.argv;
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch(
  process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' },
);
const issues = [];

async function check(name, viewport, options = {}) {
  const page = await browser.newPage({ viewport, ...options });
  page.setDefaultTimeout(10_000);
  page.on('pageerror', (error) => issues.push(error.stack));
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') issues.push(msg.text());
  });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const ring = page.getByRole('spinbutton').first();
  const capture = async (state) => {
    if (output) await page.screenshot({ path: join(output, name + '-' + state + '.png') });
  };
  const read = () =>
    page
      .getByRole('spinbutton')
      .evaluateAll((rings) => rings.map((ring) => ring.getAttribute('aria-valuetext')).join(''));
  const fit = async () => {
    const size = await page.evaluate(() => [
      document.documentElement.scrollWidth,
      document.documentElement.scrollHeight,
    ]);
    assert.deepEqual(size, [viewport.width, viewport.height], name + ' should fit the viewport');
  };

  await page.goto(url);
  await ring.waitFor();
  assert.equal(await page.title(), 'Cryptex');
  await page.waitForFunction(
    () =>
      Array.from(document.querySelectorAll('[role="spinbutton"]'), (ring) =>
        ring.getAttribute('aria-valuetext'),
      ).join('') === 'VINCI',
  );
  await page.waitForTimeout(500);
  await fit();
  await capture('locked');
  const { x, y, width, height } = await ring.boundingBox();
  const cx = x + width / 2;
  const cy = y + height / 2;

  if (options.hasTouch) {
    await page.touchscreen.tap(cx, cy - height / 4);
    await page.waitForTimeout(250);
    assert.equal(await read(), 'UINCI');
    const client = await page.context().newCDPSession(page);
    const touch = (type, y) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: y === undefined ? [] : [{ x: cx, y }],
      });
    await touch('touchStart', cy);
    // Send a drag. A full swipe in one frame triggers Chrome's fling handling,
    // which suppresses the click on the next button even after pointerup.
    for (let i = 1; i <= 6; i++) {
      await page.waitForTimeout(30);
      await touch('touchMove', cy - (52 * i) / 6);
    }
    await page.waitForTimeout(80);
    await touch('touchEnd');
    await page.waitForTimeout(250);
    assert.equal(await read(), 'WINCI');
  } else if (options.reducedMotion === 'reduce') {
    const pixels = () =>
      page.locator('cryptex-page canvas').evaluateAll((layers) => layers.map((c) => c.toDataURL()));
    const still = await pixels();
    await page.waitForTimeout(300);
    assert.deepEqual(await pixels(), still);
    await ring.focus();
    await page.keyboard.type('APPLE');
    await button('Relock').waitFor();
    assert.equal(await button('Replay').isVisible(), false);
  } else {
    await button('About the cryptex').click();
    await page.getByRole('dialog').waitFor();
    await page.keyboard.press('Escape');
    await button('Sound').click();
    assert.equal(await button('Sound').getAttribute('aria-pressed'), 'true');
    await page.mouse.click(cx, cy + height / 4, { clickCount: 5 });
    await page.waitForTimeout(275);
    assert.equal(await read(), 'AINCI');
    await page.mouse.wheel(0, -100);
    await page.waitForTimeout(380);
    assert.equal(await read(), 'ZINCI');
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx, cy - width, { steps: 6 });
    await page.mouse.up();
    await page.waitForTimeout(260);
    assert.equal(await read(), 'BINCI');
    await button('Shuffle').click();
    await page.waitForTimeout(250);
    await button('Auto-solve').click();
    await page.getByText('Unlocking the cryptex…').waitFor();
    await page.waitForTimeout(840);
    await capture('opening');
  }

  if (options.hasTouch) {
    await button('Auto-solve').tap();
    await button('Skip').tap();
  }
  await button('Relock').waitFor();
  await fit();
  await capture('open');
  if (name === 'desktop') {
    await button('Replay').click();
    await button('Skip').click();
    await button('Replay').waitFor();
    await button('Sound').click();
  }
  await button('Relock').click();
  await ring.waitFor();
  assert.equal(await page.getByRole('spinbutton').count(), 5);
  await page.close();
  console.log(name + ' passed');
}

try {
  await check('desktop', { width: 1440, height: 900 });
  await check('phone', { width: 390, height: 844 }, { isMobile: true, hasTouch: true });
  await check('landscape', { width: 568, height: 320 }, { reducedMotion: 'reduce' });
  assert.deepEqual(issues, []);
} finally {
  await browser.close();
}
