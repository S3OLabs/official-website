// Local integration check: publishes temporary values, then restores the saved content.
const assert = require('node:assert/strict');
const fs = require('node:fs'), os = require('node:os'), path = require('node:path');
const { chromium } = require(process.env.PLAYWRIGHT_CORE_PATH || path.join(os.tmpdir(), 's3olabs-browser-qa/node_modules/playwright-core'));
const base = process.env.ADMIN_TEST_URL || 'http://localhost:4001';
const tag = 'cms-check-' + Date.now();
const credentialFile = path.resolve(__dirname, '../../../admin-credentials.local.txt');
const credentials = fs.existsSync(credentialFile) ? fs.readFileSync(credentialFile, 'utf8') : '';
let browser, context, original, currentVersion, csrf, fixtureId;
async function api(route, options = {}) {
  const response = await context.request.fetch(base + '/api/v1/' + route, { ...options, headers: { Origin: base, 'x-csrf-token': csrf || '', ...options.headers } });
  assert.ok(response.ok(), route + ': ' + response.status() + ' ' + (response.ok() ? '' : await response.text()));
  return response.json();
}
async function publish(content) {
  const saved = await api('admin/content', { method: 'PUT', data: content });
  currentVersion = saved.updatedAt;
  return saved.seo;
}
// Headings on the website are wrapped word by word for their entrance, so pages are also compared as plain text.
const plain = markup => markup.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, ' ');
async function html(route) { const response = await context.request.get(base + route); assert.equal(response.status(), 200, route); const markup = await response.text(); return markup + '\n' + plain(markup); }
const area = (site, id) => site.sections.find(section => (section.module || section.id) === id);
const card = (id, title, description) => ({ id, title, description, image: '', button: '', href: '' });
(async () => {
  try {
    browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'msedge', headless: true });
    context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
    const deadline = Date.now() + 30000;
    while (true) {
      try { if ((await context.request.get(base + '/api/v1/health')).ok()) break; } catch {}
      assert.ok(Date.now() < deadline, 'API startup timed out');
      await new Promise(resolve => setTimeout(resolve, 250));
    }
    const email = process.env.ADMIN_TEST_EMAIL || credentials.match(/^Email:\s*(.+)$/im)?.[1].trim();
    const password = process.env.ADMIN_TEST_PASSWORD || credentials.match(/^Password:\s*(.+)$/im)?.[1].trim();
    await api('auth/login', { method: 'POST', data: { email, password } });
    csrf = (await api('auth/me')).csrfToken;
    const baseline = await api('admin/content'); original = baseline.seo;
    const backup = fs.mkdtempSync(path.join(os.tmpdir(), 's3olabs-publishing-check-'));
    fs.writeFileSync(path.join(backup, 'content-before.json'), JSON.stringify(baseline, null, 2));
    const page = await context.newPage(), errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base + '/admin/hero', { waitUntil: 'networkidle' });
    // The hero may have no video (the website then shows its console), so the heading field marks the editor as ready.
    await page.getByRole('textbox', { name: 'Heading', exact: true }).first().waitFor();
    assert.equal(await page.getByText('Floating cards alongside your hero.', { exact: true }).count(), 0);
    assert.equal(await page.getByRole('button', { name: 'Add card', exact: true }).count(), 0, 'Hero has no unused card editor');
    await page.getByRole('textbox', { name: 'Heading', exact: true }).first().fill(tag + ' Hero heading');
    const savedResponse = page.waitForResponse(response => response.request().method() === 'PUT' && response.url().endsWith('/api/v1/admin/content'));
    await page.locator('.cms-page-heading').getByRole('button', { name: 'Publish changes', exact: true }).click();
    const saved = await (await savedResponse).json(); currentVersion = saved.updatedAt;
    assert.ok((await html('/')).includes(tag + ' Hero heading'), 'Admin Hero edit reaches the homepage');

    await page.goto(base + '/admin/services', { waitUntil: 'networkidle' });
    await page.locator('.cms-main .cms-panel').first().getByRole('button', { name: 'Add service', exact: true }).click();
    assert.equal(await page.locator('.cms-introduction-editor').count(), 1, 'One collapsed page-introduction editor');
    let dialog = page.getByRole('dialog', { name: 'New service', exact: true });
    await dialog.getByLabel('Service title').fill(tag);
    await dialog.getByLabel('Short description').fill(tag + ' summary');
    await dialog.getByLabel('Full description').fill(tag + ' detailed description');
    await dialog.getByLabel('Image URL', { exact: true }).fill('/images/service-custom.jpg');
    await dialog.getByRole('button', { name: 'Save draft', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    let records = await api('admin/collections/services?q=' + tag);
    assert.equal(records.items.length, 1); fixtureId = records.items[0].id;
    assert.equal((await api('content/services?q=' + tag)).total, 0, 'Draft service is private');
    assert.equal((await context.request.get(base + '/services/' + tag)).status(), 404, 'Draft service page is 404');
    await page.getByRole('button', { name: 'Edit ' + tag, exact: true }).click();
    dialog = page.getByRole('dialog', { name: 'Edit service', exact: true });
    await dialog.getByRole('combobox', { name: 'Publication status' }).click();
    await page.getByRole('option', { name: 'Published', exact: true }).click();
    await dialog.getByRole('button', { name: 'Save & publish', exact: true }).click();
    await dialog.waitFor({ state: 'hidden' });
    for (const route of ['/', '/services', '/services/' + tag]) assert.ok((await html(route)).includes(tag), 'Published service appears on ' + route);
    assert.ok((await html('/services/' + tag)).includes(tag + ' detailed description'));
    await page.getByRole('button', { name: 'Delete ' + tag, exact: true }).click();
    // While the confirmation is open the row's button is outside the accessibility tree, so the check also waits for the server's answer.
    const deleted = page.waitForResponse(response => response.request().method() === 'DELETE' && response.url().includes('/api/v1/admin/collections/services/'));
    await page.getByRole('dialog').getByRole('button', { name: 'Delete', exact: true }).click();
    assert.ok((await deleted).ok(), 'Service delete is accepted');
    await page.getByRole('button', { name: 'Delete ' + tag, exact: true }).waitFor({ state: 'hidden' });
    fixtureId = null;
    assert.equal((await api('content/services?q=' + tag)).total, 0);
    console.log('PASS real admin publishing and service create/draft/publish/delete across homepage, listing and detail.');

    const candidate = structuredClone(original);
    candidate.footer = tag + ' footer'; candidate.contactEmail = tag + '@example.test';
    candidate.contactPhone = '+94115550123'; candidate.contactAddress = tag + ' office'; candidate.responseTime = tag + ' response';
    candidate.social = { github: 'https://example.com/' + tag, linkedin: '', twitter: '' };
    for (const id of ['features', 'values', 'process']) {
      const section = area(candidate, id); section.visible = true; section.cards[0].title = tag + ' ' + id; section.cards[0].description = tag + ' ' + id + ' description';
    }
    area(candidate, 'mission').description = tag + ' mission';
    for (const id of ['cta', 'about-cta', 'services', 'projects', 'blog']) area(candidate, id).title = tag + ' ' + id;
    area(candidate, 'statistics').visible = true; area(candidate, 'statistics').cards = [card(tag + '-stat', '42+', tag + ' metric')];
    area(candidate, 'faq').visible = true; area(candidate, 'faq').cards = [card(tag + '-question', tag + ' question', tag + ' answer')];
    area(candidate, 'tech-stack').visible = true; area(candidate, 'tech-stack').cards = [card(tag + '-technology', tag + ' technology', '')];
    area(candidate, 'hero').autoplay = false;
    await publish(candidate);
    const home = await html('/'), about = await html('/about');
    for (const value of ['features', 'process', 'metric', 'question', 'answer', 'technology', 'cta', 'office', 'response']) assert.ok(home.includes(tag + ' ' + value), 'Homepage renders ' + value);
    for (const value of ['features', 'mission', 'values', 'metric', 'about-cta']) assert.ok(about.includes(tag + ' ' + value), 'About renders ' + value);
    for (const route of ['/', '/about', '/services', '/projects', '/blog']) {
      const text = await html(route); assert.ok(text.includes(tag + ' footer'), 'Shared footer on ' + route); assert.ok(text.includes('https://example.com/' + tag), 'Social link on ' + route); assert.ok(text.includes(tag + '@example.test'), 'Contact email on ' + route);
    }
    assert.ok((await html('/services')).includes(tag + ' services'));
    assert.ok((await html('/projects')).includes(tag + ' projects'));
    assert.ok((await html('/blog')).includes(tag + ' blog'));
    const empty = structuredClone(candidate);
    for (const id of ['features', 'values', 'process', 'statistics', 'faq', 'tech-stack']) area(empty, id).cards = [];
    for (const id of ['mission', 'cta', 'about-cta']) area(empty, id).visible = false;
    await publish(empty);
    const emptyHome = await html('/'), emptyAbout = await html('/about');
    for (const value of ['features', 'process', 'metric', 'question', 'technology', 'cta']) assert.ok(!emptyHome.includes(tag + ' ' + value), 'Empty or hidden area does not return defaults: ' + value);
    for (const value of ['values', 'mission', 'metric', 'about-cta']) assert.ok(!emptyAbout.includes(tag + ' ' + value), 'About area hides: ' + value);
    for (const bad of [{ ...original, social: { github: 'javascript:alert(1)' } }, { ...original, sections: original.sections.map(section => section.module === 'hero' ? { ...section, videos: ['javascript:alert(1)'] } : section) }]) {
      const rejected = await context.request.put(base + '/api/v1/admin/content', { headers: { Origin: base, 'x-csrf-token': csrf }, data: bad }); assert.equal(rejected.status(), 400);
    }
    assert.deepEqual(errors, [], 'No browser errors');
    console.log('PASS editable page defaults, shared contact/social/footer, empty/hidden areas and input validation.');
  } finally {
    if (context && csrf) {
      try {
        if (fixtureId) await api('admin/collections/services/' + fixtureId, { method: 'DELETE' });
        if (original && currentVersion) {
          const latest = await api('admin/content');
          assert.equal(latest.updatedAt, currentVersion, 'Content changed concurrently; do not overwrite another edit');
          await publish(original);
          assert.deepEqual((await api('admin/content')).seo, original, 'Original content restored');
          console.log('PASS all temporary content and service fixtures removed; original content restored.');
        }
      } finally { await api('auth/logout', { method: 'POST' }).catch(() => {}); }
    }
    if (browser) await browser.close();
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
