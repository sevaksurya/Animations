import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';

const [, , url = pathToFileURL('dist/gallery.html').href, output] = process.argv;
if (output) await mkdir(output, { recursive: true });
const browser = await chromium.launch(
  process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : { channel: 'chrome' },
);
const issues = [];

async function check(name, viewport, options = {}) {
  const page = await browser.newPage({ viewport, ...options });
  page.setDefaultTimeout(10000);
  page.on('pageerror', (error) => issues.push(error.stack));
  page.on('console', (msg) => {
    if (['error', 'warning'].includes(msg.type())) issues.push(msg.text());
  });
  const capture = async (state) => {
    if (output) await page.screenshot({ path: join(output, name + '-' + state + '.png'), fullPage: true });
  };
  const link = (name) => page.getByRole('link', { name, exact: true });
  const button = (name) => page.getByRole('button', { name, exact: true });
  const reduced = options.reducedMotion === 'reduce';
  const fit = async () => {
    assert.deepEqual(
      await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]),
      [viewport.width, viewport.height],
      name + ' should fit',
    );
  };
  await page.goto(url);
  await link('Lotus Lock').waitFor();
  assert.equal(await page.title(), 'Motion Gallery');
  assert.equal(await page.locator('nav a').count(), 6);
  await page.waitForFunction(
    () => document.images.length === 6 && [...document.images].every((img) => img.naturalWidth > 0),
  );
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), viewport.width);
  await capture('gallery');

  for (const [label, selector] of [
    ['Forest River', 'forest-page'],
    ['Cryptex', 'cryptex-page'],
    ['Forest Home', 'forest-home-page'],
    ['Loading Rally', 'rally-page'],
    ['Butterfly Trail', 'butterflies-page'],
  ]) {
    await link(label).click();
    const scene = page.locator(selector);
    await scene.waitFor();
    assert.equal(await page.title(), label);
    if (label === 'Butterfly Trail') {
      await fit();
      if (!reduced) await button('Pause animation').click();
      await button('Resume animation').click();
      await button('Pause animation').waitFor();
      assert.equal(await scene.getByRole('group', { name: 'Trail color' }).count(), 0);
      const color = scene.getByRole('status');
      await color.filter({ hasText: 'Trail color: Prism' }).waitFor({ state: 'attached' });
      const point = [viewport.width * 0.64, viewport.height * 0.4];
      if (options.hasTouch) await page.touchscreen.tap(...point);
      else {
        await page.mouse.move(...point, { steps: 15 });
        await page.mouse.click(...point);
      }
      await color.filter({ hasText: 'Trail color: Violet' }).waitFor({ state: 'attached' });
      if (output) await page.waitForTimeout(250);
      await capture('butterflies');
      if (!options.hasTouch) {
        // Only a held press should still scatter after travelling across the meadow.
        await page.mouse.down();
        await page.waitForTimeout(450);
        await page.mouse.move(viewport.width * 0.36, viewport.height * 0.55, { steps: 5 });
        assert.equal(await color.textContent(), 'Trail color: Violet');
        await page.mouse.up();
        await color.filter({ hasText: 'Trail color: Rose' }).waitFor({ state: 'attached' });
        await scene.locator('canvas').focus();
        await page.keyboard.down('Enter');
        await page.keyboard.press('Space');
        await page.keyboard.up('Enter');
        await button('Resume animation').waitFor();
        assert.equal(await color.textContent(), 'Trail color: Rose');
      }
    }
    if (label === 'Loading Rally') {
      await fit();
      const table = scene.locator('.table');
      const ball = scene.locator('.ball');
      const bat = scene.locator('.bat');
      const position = () => ball.evaluate((el) => el.style.transform);
      if (!reduced) await table.press('Space');
      await button('Resume game').waitFor();
      const paused = await position();
      await page.waitForTimeout(120);
      assert.equal(await position(), paused, 'The ball should stay still while paused');
      await button('Resume game').click();
      await button('Pause game').waitFor();
      const x = Math.round(viewport.width * 0.23);
      const y = Math.round(viewport.height * 0.75);
      if (options.hasTouch) await page.touchscreen.tap(x, y);
      else await page.mouse.move(x, y);
      await page.waitForFunction(
        ([x, y]) => {
          const box = document.querySelector('rally-page .bat').getBoundingClientRect();
          return Math.abs(box.x + box.width / 2 - x) < 1 && Math.abs(box.y + box.height / 2 - y) < 1;
        },
        [x, y],
      );
      await page.waitForTimeout(120);
      assert.notEqual(await position(), paused, 'The ball should move after resuming');
      await capture('rally');
      await table.focus();
      await page.keyboard.down('ArrowRight');
      await page.waitForTimeout(150);
      await page.keyboard.up('ArrowRight');
      const box = await bat.boundingBox();
      assert.ok(box.x + box.width / 2 > x, 'The arrow keys should move the bat');
    }
    if (label === 'Forest Home') {
      await fit();
      await page.waitForFunction(() => document.querySelector('.painting img')?.naturalWidth);
      const portrait = await scene.locator('img').evaluate((img) => img.naturalHeight > img.naturalWidth);
      assert.equal(portrait, viewport.width / viewport.height <= 0.8);
      const landscape = scene.locator('.landscape');
      await landscape.press('Space');
      const canvas = scene.locator('.riverbank');
      const frame = () => canvas.evaluate((el) => el.toDataURL());
      const before = await frame();
      const point = [viewport.width * 0.7, viewport.height * 0.6];
      if (options.hasTouch) await page.touchscreen.tap(...point);
      else await page.mouse.move(...point);
      await page.waitForTimeout(180);
      assert.equal(before, await frame(), 'The fox should stay still while paused');
      await landscape.press('Space');
      await landscape.press('ArrowRight');
      await page.waitForTimeout(350);
      assert.notEqual(before, await frame(), 'The fox should move after resuming');
      await capture('forest-home');
    }
    await link('Back to gallery').click();
    await link(label).waitFor();
    assert.equal(await page.locator('canvas').count(), 0);
  }
  await link('Lotus Lock').click();
  const fields = page.locator('lotus-page input');
  const first = fields.first();
  const values = () => fields.evaluateAll((inputs) => inputs.map((field) => field.value).join(''));
  // Compare positions in the SVG coordinate system, including any ancestor transforms.
  const padsAtCentre = async (count) => {
    await page.waitForFunction((count) => {
      const pads = document.querySelectorAll('.flower .pad');
      return (
        pads.length === 3 &&
        Array.from(pads).every((pad, i) => {
          const offset = pad.ownerSVGElement.getCTM().inverse().multiply(pad.getCTM());
          const distance = Math.hypot(offset.e, offset.f);
          return i < count ? distance < 0.1 : distance > 70;
        })
      );
    }, count);
  };
  await first.waitFor();
  assert.equal(new URL(page.url()).hash, '#/lotus');
  assert.equal(await page.title(), 'Lotus Lock');
  assert.equal(await button('Unlock').isDisabled(), true);
  await fit();
  await padsAtCentre(0);
  await capture('locked');

  // Clear the entry ripple. Only a new pointer event can restart the canvas now.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  if (!reduced) await page.emulateMedia({ reducedMotion: 'no-preference' });
  const point = [viewport.width * 0.2, viewport.height * 0.4];
  if (options.hasTouch) await page.touchscreen.tap(...point);
  else await page.mouse.move(...point);
  await page.waitForTimeout(200);
  const rippled = await page.locator('lotus-page canvas').evaluate((canvas) => {
    const ctx = canvas.getContext('2d');
    return ctx.getImageData(0, 0, canvas.width, canvas.height).data.some((channel) => channel !== 0);
  });
  assert.equal(rippled, !reduced);

  await first.click();
  await page.keyboard.type('x1');
  assert.equal(await values(), '1');
  await page.keyboard.press('Backspace');
  assert.equal(await values(), '');
  await padsAtCentre(0);
  await page.keyboard.type('999');
  await page.keyboard.press('Enter');
  await page.getByText(/Incorrect PIN/).waitFor();
  assert.equal(await values(), '');
  await padsAtCentre(0);
  assert.ok(await first.evaluate((input) => input === document.activeElement));
  if (options.hasTouch) {
    await page.keyboard.insertText('1-2-3');
    await padsAtCentre(3);
    await button('Unlock').tap();
  } else {
    for (const digit of '123') {
      await page.keyboard.type(digit);
      await padsAtCentre(Number(digit));
      await capture('digit-' + digit);
    }
    await page.keyboard.press('Backspace');
    await padsAtCentre(2);
    await page.keyboard.type('3');
    await page.keyboard.press('Enter');
  }
  await button('Relock').waitFor();
  const bloom = async (open) =>
    page.waitForFunction((open) => {
      const petal = document.querySelector('.outer .petal');
      const scale = new DOMMatrix(getComputedStyle(petal).transform).a;
      const opacity = getComputedStyle(document.querySelector('.core')).opacity;
      return open ? scale > 1 && opacity === '1' : scale < 0.4 && opacity === '0';
    }, open);
  await bloom(true);
  await padsAtCentre(3);
  await page.getByText('Journal unlocked').waitFor();
  assert.match(await page.getByRole('status').innerText(), /Their ripples meet/);
  assert.equal(await page.locator('lotus-koi svg:visible').count(), 2);
  await capture('open');
  await fit();
  await button('Relock').click();
  await first.waitFor();
  assert.equal(await values(), '');
  assert.equal(await button('Unlock').isDisabled(), true);
  assert.equal(await page.locator('lotus-koi').count(), 0);
  assert.equal(await page.getByText('Journal unlocked').isVisible(), false);
  await padsAtCentre(0);
  await bloom(false);
  await link('Back to gallery').click();
  await link('Lotus Lock').waitFor();
  assert.equal(await page.locator('lotus-page').count(), 0);
  if (name === 'desktop') {
    await button('Surprise me').click();
    await link('Back to gallery').waitFor();
    assert.match(new URL(page.url()).hash, /^#\/(forest|forest-home|cryptex|lotus|rally|butterflies)$/);
  }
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
