// Read-only checks for the client quotes on the home page.
// Run after prisma/sample-data.cjs, with the testimonials section visible.
const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || path.join(os.tmpdir(), 's3olabs-browser-qa/node_modules/playwright-core'));
const base = process.env.MOTION_TEST_URL || 'http://localhost:4001';
const pad = value => String(value).padStart(2, '0');
async function main() {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
  const errors = [];
  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
    const page = await context.newPage();
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '/#testimonials', { waitUntil: 'networkidle' });
    const section = page.locator('#testimonials');
    const quotes = section.locator('figure');
    const total = await quotes.count();
    assert.ok(total >= 2, 'This check needs at least two visible testimonials');
    const shown = () => quotes.evaluateAll(nodes => nodes.map((node, index) => (node.offsetParent ? index : -1)).filter(index => index >= 0));
    const counter = section.locator('.quotes__pager .t-data');
    const next = section.getByRole('button', { name: 'Next quote', exact: true });
    const previous = section.getByRole('button', { name: 'Previous quote', exact: true });
    assert.deepEqual(await shown(), [0], 'The first quote is shown on arrival');
    assert.equal((await counter.textContent()).trim(), `01 / ${pad(total)}`);
    await next.click();
    assert.deepEqual(await shown(), [1]);
    assert.equal((await counter.textContent()).trim(), `02 / ${pad(total)}`);
    await previous.click();
    await previous.click();
    assert.deepEqual(await shown(), [total - 1], 'Going back from the first quote shows the last');
    await next.focus();
    await page.keyboard.press('Enter');
    assert.deepEqual(await shown(), [0], 'The pager works from the keyboard and wraps around');
    assert.equal(await section.locator('.quotes').getAttribute('aria-live'), 'polite');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Desktop page overflow');
    await section.screenshot({ path: path.join(os.tmpdir(), 's3olabs-testimonials-pager-desktop.png') });
    await context.close();
    console.log('PASS: one quote at a time, next and previous with wrap-around, keyboard use and the live region.');

    for (const reducedMotion of ['no-preference', 'reduce']) {
      const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, reducedMotion });
      const view = await mobile.newPage();
      view.on('pageerror', error => errors.push(error.message));
      await view.goto(base + '/#testimonials', { waitUntil: 'networkidle' });
      const area = view.locator('#testimonials');
      await area.scrollIntoViewIfNeeded();
      const button = area.getByRole('button', { name: 'Next quote', exact: true });
      const box = await button.boundingBox();
      assert.ok(box.width >= 44 && box.height >= 44, 'Pager buttons are large enough to tap');
      await button.tap();
      assert.equal(await area.locator('figure:visible').count(), 1);
      if (reducedMotion === 'reduce') {
        assert.equal(await area.locator('figure:visible').evaluate(node => getComputedStyle(node).animationName), 'none', 'No entrance movement with reduced motion');
      }
      assert.ok(await view.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Mobile page overflow');
      await area.screenshot({ path: path.join(os.tmpdir(), 's3olabs-testimonials-pager-mobile-' + reducedMotion + '.png') });
      await mobile.close();
    }

    const noJs = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 390, height: 844 } });
    const staticPage = await noJs.newPage();
    await staticPage.goto(base + '/#testimonials');
    assert.equal(await staticPage.locator('#testimonials figure:visible').count(), total, 'Every quote can be read without JavaScript');
    assert.equal(await staticPage.locator('#testimonials .pager:visible').count(), 0, 'Controls that need JavaScript are not shown without it');
    await noJs.close();
    assert.deepEqual(errors, []);
    console.log('PASS: touch use, reduced motion, no-JavaScript content and no browser errors.');
  } finally {
    await browser.close();
  }
}
main().catch(error => {
  console.error(error.stack);
  process.exitCode = 1;
});
