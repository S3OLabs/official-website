// Run after prisma/sample-data.cjs. Temporary edits are restored in finally.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || path.join(os.tmpdir(), 's3olabs-browser-qa/node_modules/playwright-core'));
const base = 'http://localhost:4001';
async function main() {
  const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errors = []; page.on('pageerror', error => errors.push(error.message));
  let original, csrf;
  const request = (url, method = 'get', data) => context.request[method](base + '/api/v1/' + url, { headers: { Origin: base, 'x-csrf-token': csrf || '' }, ...(data ? { data } : {}) });
  async function publish() {
    const pending = page.waitForResponse(response => response.url().endsWith('/admin/content') && response.request().method() === 'PUT');
    await page.getByRole('button', { name: 'Publish changes', exact: true }).first().click();
    assert.equal((await pending).status(), 200);
  }
  try {
    assert.equal((await request('admin/content', 'put', {})).status(), 401);
    const projects = await (await request('content/projects')).json();
    const posts = await (await request('content/blog')).json();
    assert.equal(projects.items.filter(item => item.slug.startsWith('sample-')).length, 3);
    assert.equal(posts.items.filter(item => item.slug.startsWith('sample-')).length, 3);
    for (const item of projects.items.filter(item => item.slug.startsWith('sample-'))) {
      assert.match(item.overview, /^Sample project/);
      const cover = await context.request.get(base + item.image);
      assert.equal(cover.status(), 200);
      assert.match(cover.headers()['content-type'], /image\/webp/);
    }

    await page.goto(base + '/#testimonials');
    // Every quote is in the page and one is shown at a time.
    const quotes = page.locator('#testimonials figure');
    await quotes.first().waitFor();
    assert.equal(await quotes.count(), 3);
    assert.equal(await quotes.getByText('Sample, not a real client', { exact: true }).count(), 3, 'Every sample is labelled');
    assert.equal(await page.locator('#testimonials figure:visible').count(), 1, 'One quote is shown at a time');
    await page.locator('#work').screenshot({ path: path.join(os.tmpdir(), 's3olabs-sample-projects.png') });
    await page.locator('#testimonials').screenshot({ path: path.join(os.tmpdir(), 's3olabs-testimonials-desktop.png') });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Desktop overflow');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#testimonials').screenshot({ path: path.join(os.tmpdir(), 's3olabs-testimonials-mobile.png') });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Mobile overflow');
    await page.setViewportSize({ width: 1440, height: 1000 });

    const credentials = fs.readFileSync(path.join(__dirname, '../../../admin-credentials.local.txt'), 'utf8');
    await page.goto(base + '/login');
    await page.getByLabel(/^Email/).fill(credentials.match(/Email: (.+)/)[1].trim());
    await page.getByLabel(/^Password/).fill(credentials.match(/Password: (.+)/)[1].trim());
    await page.getByRole('button', { name: 'Sign in', exact: true }).click();
    await page.waitForURL('**/admin');
    csrf = (await (await request('auth/me')).json()).csrfToken;
    original = (await (await request('admin/content')).json()).seo;
    const section = original.sections.find(s => s.type === 'testimonials');
    assert.ok(section);
    for (const invalid of [{ rating: 6 }, { description: '' }, { isSample: 'yes' }, { href: 'javascript:alert(1)' }]) {
      const body = structuredClone(original);
      Object.assign(body.sections.find(s => s.id === section.id).cards[0], invalid);
      assert.equal((await request('admin/content', 'put', body)).status(), 400, 'Invalid testimonial rejected');
    }
    await page.getByRole('link', { name: 'Testimonials', exact: true }).click();
    await page.waitForURL('**/admin/testimonials');
    await page.getByRole('heading', { name: 'Client testimonials', exact: true }).waitFor();
    const firstName = section.cards[0].title;
    await page.getByRole('button', { name: firstName, exact: true }).click();
    const editor = page.locator('.MuiAccordion-root').filter({ has: page.getByRole('button', { name: firstName, exact: true }) });
    await editor.getByLabel(/^Client quote/).waitFor();
    await page.screenshot({ path: path.join(os.tmpdir(), 's3olabs-testimonials-admin.png'), fullPage: true });
    await editor.getByLabel(/^Client quote/).fill('Temporary sample quote for publishing verification.');
    await editor.getByRole('combobox', { name: 'Rating', exact: true }).click();
    await page.getByRole('option', { name: '3 stars', exact: true }).click();
    await editor.getByRole('button', { name: 'Move testimonial down', exact: true }).click();
    await publish();
    const saved = (await (await request('admin/content')).json()).seo.sections.find(s => s.id === section.id);
    assert.equal(saved.cards[1].title, firstName);
    const publicPage = await context.newPage();
    publicPage.on('pageerror', error => errors.push(error.message));
    await publicPage.goto(base + '/#testimonials');
    const quote = publicPage.locator('#testimonials figure').filter({ hasText: 'Temporary sample quote for publishing verification.' });
    await quote.waitFor({ state: 'attached' });
    assert.equal(await quote.getByText('3 / 5', { exact: true }).count(), 1, 'The rating is shown with the quote');
    // It was moved down one place, so one step of the pager brings it into view.
    await publicPage.locator('#testimonials').getByRole('button', { name: 'Next quote', exact: true }).click();
    await quote.waitFor({ state: 'visible' });

    await page.getByRole('button', { name: 'Add testimonial', exact: true }).click();
    const added = page.locator('.MuiAccordion-root:visible').last();
    await added.getByRole('button', { name: 'Untitled card', exact: true }).click();
    await added.getByLabel(/^Client name/).fill('QA sample client');
    await added.getByLabel(/^Client quote/).fill('A temporary sample quote to verify creation and deletion.');
    await added.getByLabel('Job title', { exact: true }).fill('Demo reviewer');
    await added.getByLabel('Company', { exact: true }).fill('Sample company');
    await publish();
    await publicPage.reload();
    assert.equal(await publicPage.locator('#testimonials figure').count(), 4);
    await added.getByRole('button', { name: 'Delete testimonial', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
    await publish();
    await publicPage.reload();
    assert.equal(await publicPage.locator('#testimonials figure').count(), 3);
    await page.getByLabel('Visible', { exact: true }).first().uncheck();
    await publish();
    await publicPage.reload();
    assert.equal(await publicPage.locator('#testimonials').count(), 0);
    await publicPage.close();
    assert.deepEqual(errors, []);
    console.log('PASS: seeded projects/articles/images, public testimonials, sample labels, desktop/mobile layout, admin CRUD, reorder, rating validation, publishing and visibility.');
  } finally {
    if (original) assert.equal((await request('admin/content', 'put', original)).status(), 200, 'Restore homepage');
    if (csrf) await request('auth/logout', 'post');
    await browser.close();
  }
}
main().catch(error => { console.error(error.stack); process.exitCode = 1; });

